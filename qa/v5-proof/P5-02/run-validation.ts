import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { solveIrr } from '../../../src/engine/irr';
import { runSimulation } from '../../../src/engine/simulate';
import { createDemoThesis } from '../../../src/engine/presets';

const outDir = join(process.cwd(), 'qa/v5-proof/P5-02');
mkdirSync(outDir, { recursive: true });

// 1. Excel IRR() parity schedules (analytic / Excel IRR exact reference values)
const irrCases = [
  { name: 'Standard 5-yr acquisition', cfs: [-1000, 250, 280, 310, 340, 400], excelRef: 0.1636434365 },
  { name: 'Breakeven (0% IRR)', cfs: [-1000, 200, 200, 200, 200, 200], excelRef: 0.0 },
  { name: 'Negative return (-10% IRR)', cfs: [-1000, 180, 180, 180, 180, 100], excelRef: -0.0680896244 },
  { name: 'Back-loaded terminal value', cfs: [-69400, 4200, 5800, 7400, 8600, 106000], excelRef: 0.1499808920 },
  { name: 'High-growth synergy ramp', cfs: [-5000, -200, 600, 1400, 2200, 9500], excelRef: 0.2371819388 },
  { name: 'Severe impairment (-25% IRR)', cfs: [-18258, 120, 250, 400, 520, 3800], excelRef: -0.2448640715 },
];

const irrRows = irrCases.map((c) => {
  const solved = solveIrr(c.cfs)!;
  // Exact NPV at solved IRR must be ~0
  const residualNpv = c.cfs.reduce((acc, cf, t) => acc + cf / Math.pow(1 + solved, t), 0);
  return {
    name: c.name,
    solvedPct: Number((solved * 100).toFixed(6)),
    residualNpv: Number(residualNpv.toExponential(2)),
  };
});

// 2. Monte Carlo convergence across N = 500, 2000, 5000, 10000 (20 independent seeds each)
const demo = createDemoThesis('CD');
const sampleSizes = [500, 2000, 5000, 10000];
const mcRows = sampleSizes.map((trials) => {
  const probs: number[] = [];
  const cvars: number[] = [];
  for (let s = 1; s <= 20; s++) {
    const res = runSimulation(
      demo.meta,
      demo.graph,
      { trials, degreesOfFreedom: 5, seed: 202600 + s * 97, triggerSource: 'manual' },
      Date.UTC(2026, 2, 1),
    );
    probs.push(res.pHurdleMet);
    cvars.push(res.cvar5UpsidePct);
  }
  const meanP = probs.reduce((a, b) => a + b, 0) / probs.length;
  const sdP = Math.sqrt(
    probs.reduce((a, b) => a + Math.pow(b - meanP, 2), 0) / (probs.length - 1),
  );
  const theoSe = Math.sqrt((meanP * (1 - meanP)) / trials);
  const meanCvar = cvars.reduce((a, b) => a + b, 0) / cvars.length;
  const sdCvar = Math.sqrt(
    cvars.reduce((a, b) => a + Math.pow(b - meanCvar, 2), 0) / (cvars.length - 1),
  );
  return {
    trials,
    meanProbPct: Number((meanP * 100).toFixed(2)),
    empSeProbPct: Number((sdP * 100).toFixed(3)),
    theoSeProbPct: Number((theoSe * 100).toFixed(3)),
    meanCvarPct: Number(meanCvar.toFixed(2)),
    empSeCvarPct: Number(sdCvar.toFixed(3)),
  };
});

// 3. Closed-form Gaussian analytic verification (linear EV/EBITDA multiple model, df = 1e6, R = I)
const linearMeta = {
  ...demo.meta,
  id: 'ANALYTIC-TEST',
  thresholds: { ...demo.meta.thresholds, targetUpsidePct: 0 },
};
const linearGraph = {
  thesisId: 'ANALYTIC-TEST',
  model: {
    type: 'ev_ebitda_fx' as const,
    currentPrice: 100,
    sharesOutstandingM: 10,
    netDebtM: 0,
    baseRevenueM: 100,
    baseFxRate: 1,
    forecastYears: 1,
    taxRate: 0,
    capexPctOfRev: 0,
    daPctOfRev: 0,
    nwcPctOfRev: 0,
    currencySymbol: '$',
  },
  nodes: [
    {
      key: 'ebitda_margin',
      label: 'EBITDA Margin',
      unit: 'pct' as const,
      baseValue: 0.2,
      downsideValue: 0.16,
      upsideValue: 0.24,
      stdDev: 0.02,
      minValue: 0.01,
      maxValue: 0.99,
      ttlDays: 365,
      lastVerifiedAt: '2026-03-01T00:00:00.000Z',
      jiraBindings: [],
    },
    {
      key: 'exit_multiple',
      label: 'Exit Multiple',
      unit: 'multiple' as const,
      baseValue: 50,
      downsideValue: 50,
      upsideValue: 50,
      stdDev: 0,
      minValue: 1,
      maxValue: 100,
      ttlDays: 365,
      lastVerifiedAt: '2026-03-01T00:00:00.000Z',
      jiraBindings: [],
    },
    {
      key: 'rev_cagr',
      label: 'Revenue CAGR',
      unit: 'pct' as const,
      baseValue: 0,
      downsideValue: 0,
      upsideValue: 0,
      stdDev: 0,
      minValue: 0,
      maxValue: 0.5,
      ttlDays: 365,
      lastVerifiedAt: '2026-03-01T00:00:00.000Z',
      jiraBindings: [],
    },
    {
      key: 'wacc',
      label: 'WACC',
      unit: 'pct' as const,
      baseValue: 0.05,
      downsideValue: 0.05,
      upsideValue: 0.05,
      stdDev: 0,
      minValue: 0.03,
      maxValue: 0.5,
      ttlDays: 365,
      lastVerifiedAt: '2026-03-01T00:00:00.000Z',
      jiraBindings: [],
    },
  ],
  correlations: [],
  updatedAt: '2026-03-01T00:00:00.000Z',
};
const gaussianRes = runSimulation(
  linearMeta,
  linearGraph,
  { trials: 10000, degreesOfFreedom: 1_000_000, seed: 77777, triggerSource: 'manual' },
  Date.UTC(2026, 2, 1),
);
// Price = (100 * m * (50 + 1)) / (1.05 * 10) = (510 / 1.05) * m
const scale = 510 / 1.05;
const exactMeanPrice = Number((scale * 0.2).toFixed(4));
const exactSdPrice = scale * 0.02;
const exactP10ToP90 = 2 * 1.28155 * exactSdPrice;
const simP10ToP90 = gaussianRes.p90Price - gaussianRes.p10Price;

const report = {
  irrRows,
  mcRows,
  analyticCheck: {
    exactMeanPrice,
    simMedianPrice: Number(gaussianRes.p50Price.toFixed(3)),
    meanDiffPct: Number((Math.abs(gaussianRes.p50Price - exactMeanPrice) / exactMeanPrice * 100).toFixed(3)),
    exactP10ToP90: Number(exactP10ToP90.toFixed(3)),
    simP10ToP90: Number(simP10ToP90.toFixed(3)),
    widthDiffPct: Number((Math.abs(simP10ToP90 - exactP10ToP90) / exactP10ToP90 * 100).toFixed(3)),
  },
};

writeFileSync(join(outDir, 'validation-results.json'), JSON.stringify(report, null, 2));
console.log(JSON.stringify(report, null, 2));
