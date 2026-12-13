import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import {
  createPortfolioDemoDeals,
  runSimulation,
  DEFAULT_DEGREES_OF_FREEDOM,
  DEFAULT_SIMULATION_SEED,
  DEFAULT_SIMULATION_TRIALS,
} from '../../../src/engine/index.ts';

const CASES_DIR = join(process.cwd(), 'src/engine/cases');
const CASE_FILES = [
  'broadcom-vmware.json',
  'pfizer-seagen.json',
  'microsoft-activision.json',
  'novo-catalent.json',
];

// Independent deterministic LCG PRNG + Box-Muller + Gamma(df/2) for Student-t (df=5)
function makeRng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (Math.imul(1664525, s) + 1013904223) >>> 0;
    return (s + 0.5) / 4294967296;
  };
}
function randNormal(rng: () => number): number {
  const u1 = Math.max(1e-12, rng());
  const u2 = rng();
  return Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2);
}
function randChiSq(rng: () => number, df: number): number {
  let sum = 0;
  for (let i = 0; i < df; i++) {
    const z = randNormal(rng);
    sum += z * z;
  }
  return sum;
}
function cholesky(mat: number[][]): number[][] {
  const n = mat.length;
  const L = Array.from({ length: n }, () => new Array(n).fill(0));
  for (let i = 0; i < n; i++) {
    for (let j = 0; j <= i; j++) {
      let sum = 0;
      for (let k = 0; k < j; k++) sum += L[i][k] * L[j][k];
      if (i === j) L[i][j] = Math.sqrt(Math.max(1e-12, mat[i][i] - sum));
      else L[i][j] = (mat[i][j] - sum) / L[j][j];
    }
  }
  return L;
}

// Independent bisection IRR solver
function indepIrr(cfs: number[]): number | null {
  const npvAt = (r: number) => cfs.reduce((acc, cf, t) => acc + cf / Math.pow(1 + r, t), 0);
  let lo = -0.9, hi = 5.0;
  let flo = npvAt(lo), fhi = npvAt(hi);
  if (flo * fhi > 0) return null;
  for (let i = 0; i < 100; i++) {
    const mid = 0.5 * (lo + hi);
    const fm = npvAt(mid);
    if (Math.abs(fm) < 1e-8) return mid;
    if (flo * fm <= 0) { hi = mid; fhi = fm; } else { lo = mid; flo = fm; }
  }
  return 0.5 * (lo + hi);
}

// Independent textbook DCF / M&A valuation (matching Hurdle's stated equations in METHODOLOGY.md)
function indepEval(rawCase: any, vals: Record<string, number>, opts: { noSynGrowth?: boolean; ctaInRoic?: boolean } = {}) {
  const m = rawCase.model;
  const years = m.forecastYears || 5;
  const pricePaid = m.equityPurchasePriceM + (m.netDebtAssumedM ?? m.netDebtM ?? 0) + (m.transactionFeesM ?? 0);
  const wacc = Math.max(0.025, vals.wacc ?? 0.085);
  const hurdle = Math.max(0.03, wacc + (m.hurdleRiskPremium ?? 0));
  const termG = Math.min(hurdle - 0.015, vals.term_growth ?? 0.025);
  const spread = Math.max(0.015, hurdle - termG);
  const tax = m.taxRate ?? 0.21;
  const daPct = m.daPctOfRevenue ?? 0.04;
  const capexPct = m.capexPctOfRevenue ?? 0.04;
  const nwcPct = m.nwcPctOfDeltaRevenue ?? 0;
  const fxFactor = (m.baseFxRate || 1) / Math.max(1e-4, vals.fx_rate ?? m.baseFxRate ?? 1);
  const ret = Math.max(0.2, vals.customer_retention ?? 1.0);
  const cagr = vals.rev_cagr ?? 0.08;
  const margin = Math.max(0.01, vals.ebitda_margin ?? 0.25);
  const synReal = Math.max(0, vals.synergy_realization ?? 1.0);
  const phaseIn = m.synergyPhaseIn ?? [0.25, 0.6, 0.9, 1.0, 1.0];
  const cta = m.costToAchieveM ?? 0;

  let rev = m.baseRevenueM * ret;
  let pvStandalone = 0;
  let pvSyn = 0;
  let lastStandFcf = 0;
  let lastSteadySynFcf = 0;
  let y3Nopat = 0;
  const cfs = [-pricePaid];

  for (let t = 1; t <= years; t++) {
    const prevRev = rev;
    rev = rev * (1 + cagr);
    const ebitda = rev * margin;
    const da = rev * daPct;
    const ebit = ebitda - da;
    const fcf = ebit * (1 - tax) + da - rev * capexPct - Math.max(0, rev - prevRev) * nwcPct;
    const p = phaseIn[Math.min(t - 1, phaseIn.length - 1)] ?? 1;
    const grossSyn = ((m.runRateCostSynergiesM ?? 0) + (m.runRateRevenueSynergiesM ?? 0) * margin) * p * synReal;
    const ctaYr = t === 1 ? cta * 0.6 : t === 2 ? cta * 0.4 : 0;
    const netSynFcf = (grossSyn - ctaYr) * (1 - tax);

    const df = 1 / Math.pow(1 + hurdle, t);
    pvStandalone += fcf * fxFactor * df;
    pvSyn += netSynFcf * fxFactor * df;
    cfs.push((fcf + netSynFcf) * fxFactor);
    if (t === Math.min(3, years)) y3Nopat = (ebit + grossSyn) * (1 - tax) * fxFactor;
    lastStandFcf = fcf;
    lastSteadySynFcf = grossSyn * (1 - tax);
  }

  const dfN = 1 / Math.pow(1 + hurdle, years);
  const tvStand = ((lastStandFcf * (1 + termG)) / spread) * fxFactor;
  const tvSyn = opts.noSynGrowth
    ? (lastSteadySynFcf / hurdle) * fxFactor
    : ((lastSteadySynFcf * (1 + termG)) / spread) * fxFactor;

  const standaloneEV = pvStandalone + tvStand * dfN;
  const pvSynergies = pvSyn + tvSyn * dfN;
  const totalValue = standaloneEV + pvSynergies;
  const npv = totalValue - pricePaid;
  const upsidePct = (npv / pricePaid) * 100;
  cfs[years] += tvStand + tvSyn;
  const irr = indepIrr(cfs);
  const roicDenom = opts.ctaInRoic ? pricePaid + cta * (1 - tax) : pricePaid;
  const y3Roic = y3Nopat / roicDenom;
  const premium = pricePaid - standaloneEV;
  const synCoveragePct = premium > 0 ? (pvSynergies / premium) * 100 : null;

  return { pricePaid, standaloneEV, pvSynergies, totalValue, npv, upsidePct, irr, y3Roic, hurdle, wacc, synCoveragePct };
}

function main() {
  const demoTheses = createPortfolioDemoDeals('CD', '2026-12-12T00:00:00.000Z');
  const results: any[] = [];

  for (const file of CASE_FILES) {
    const raw = JSON.parse(readFileSync(join(CASES_DIR, file), 'utf8'));
    const entry = demoTheses.find((t) => t.meta.code === raw.code)!;
    const hurdleOut = runSimulation(
      entry.meta,
      entry.graph,
      { trials: DEFAULT_SIMULATION_TRIALS, degreesOfFreedom: DEFAULT_DEGREES_OF_FREEDOM, seed: DEFAULT_SIMULATION_SEED },
      Date.parse('2026-12-12T00:00:00.000Z'),
    );

    // Base deterministic rebuild
    const baseVals: Record<string, number> = {};
    for (const d of raw.drivers) baseVals[d.key] = d.baseValue;
    const indepBase = indepEval(raw, baseVals);
    const indepNoSynG = indepEval(raw, baseVals, { noSynGrowth: true, ctaInRoic: true });

    // Independent 50,000-trial Student-t (df=5) MC with exact diligence variance multipliers
    const n = raw.drivers.length;
    const corr = Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => (i === j ? 1 : 0)));
    for (const c of raw.correlations ?? []) {
      const i = raw.drivers.findIndex((d: any) => d.key === c.fromKey);
      const j = raw.drivers.findIndex((d: any) => d.key === c.toKey);
      if (i >= 0 && j >= 0) { corr[i][j] = c.rho; corr[j][i] = c.rho; }
    }
    const L = cholesky(corr);

    // Derive stdDev from (upside - downside)/(2 * 1.28155) matching Hurdle's P10/P90 rule + diligence multiplier from thesis nodes
    const stds = raw.drivers.map((d: any) => {
      const node = entry.graph.nodes.find((tn) => tn.key === d.key)!;
      const baseStd = Math.abs(d.upsideValue - d.downsideValue) / (2 * 1.2815515655);
      const binding = node.jiraBindings[0];
      const state = binding?.state ?? 'verified';
      const lvl = binding?.impactLevel ?? 'medium';
      const multTable: Record<string, Record<string, number>> = {
        low: { verified: 1.0, in_progress: 1.1, overdue: 1.25, flagged: 1.5 },
        medium: { verified: 1.0, in_progress: 1.25, overdue: 1.5, flagged: 2.0 },
        high: { verified: 1.0, in_progress: 1.35, overdue: 1.75, flagged: 2.5 },
      };
      const mult = multTable[lvl]?.[state] ?? 1.0;
      const hNode = hurdleOut.drivers.find((s) => s.key === d.key);
      return { key: d.key, baseStd, state, lvl, mult, effStd: baseStd * mult, hurdleStd: hNode?.effectiveStdDev };
    });

    const rng = makeRng(987654321);
    const N_MC = 50000;
    const upsides = new Float64Array(N_MC);
    let clears = 0;
    const tScale = Math.sqrt(3 / 5);
    let clearsUnscaled = 0;
    const upsidesUnscaled = new Float64Array(N_MC);

    for (let trial = 0; trial < N_MC; trial++) {
      const z = Array.from({ length: n }, () => randNormal(rng));
      const chi = randChiSq(rng, 5);
      const tFac = Math.sqrt(5 / chi);
      const vScaled: Record<string, number> = {};
      const vUnscaled: Record<string, number> = {};
      for (let i = 0; i < n; i++) {
        let corrZ = 0;
        for (let k = 0; k <= i; k++) corrZ += L[i][k] * z[k];
        const d = raw.drivers[i];
        const s = stds[i].hurdleStd ?? stds[i].effStd;
        const val1 = Math.max(d.minValue, Math.min(d.maxValue, d.baseValue + corrZ * tFac * tScale * s));
        const val2 = Math.max(d.minValue, Math.min(d.maxValue, d.baseValue + corrZ * tFac * s));
        vScaled[d.key] = val1;
        vUnscaled[d.key] = val2;
      }
      const r1 = indepEval(raw, vScaled);
      upsides[trial] = r1.upsidePct;
      if (r1.upsidePct >= 0) clears++;

      const r2 = indepEval(raw, vUnscaled);
      upsidesUnscaled[trial] = r2.upsidePct;
      if (r2.upsidePct >= 0) clearsUnscaled++;
    }

    upsides.sort();
    upsidesUnscaled.sort();
    const k5 = Math.floor(N_MC * 0.05);
    let cvarScaled = 0, cvarUnscaled = 0;
    for (let i = 0; i < k5; i++) { cvarScaled += upsides[i]; cvarUnscaled += upsidesUnscaled[i]; }
    cvarScaled /= k5;
    cvarUnscaled /= k5;

    const acq = hurdleOut.acquirerMetrics!;
    const row = {
      code: raw.code,
      title: raw.title,
      gate: hurdleOut.gateStatus,
      gateReason: hurdleOut.verdictSentence,
      hurdle: {
        pricePaidM: Math.round(acq.totalPricePaidM),
        standaloneM: Math.round(acq.standaloneValueM),
        pvSynergiesM: Math.round(acq.pvSynergiesM),
        npvM: Math.round(acq.npvToAcquirerM),
        irrPct: acq.baseDealIrr !== null ? Number((acq.baseDealIrr * 100).toFixed(2)) : null,
        hurdlePct: Number((acq.hurdleRate * 100).toFixed(2)),
        y3RoicPct: Number((acq.year3Roic * 100).toFixed(2)),
        synCovPct: acq.synergyCoverageRatio !== null ? Number((acq.synergyCoverageRatio * 100).toFixed(1)) : null,
        clearProbPct: Number((hurdleOut.pHurdleMet * 100).toFixed(2)),
        cvar5Pct: Number(hurdleOut.cvar5UpsidePct.toFixed(2)),
        medianValueM: Math.round(hurdleOut.p50Price),
      },
      independent_exact: {
        pricePaidM: Math.round(indepBase.pricePaid),
        standaloneM: Math.round(indepBase.standaloneEV),
        pvSynergiesM: Math.round(indepBase.pvSynergies),
        npvM: Math.round(indepBase.npv),
        irrPct: indepBase.irr !== null ? Number((indepBase.irr * 100).toFixed(2)) : null,
        hurdlePct: Number((indepBase.hurdle * 100).toFixed(2)),
        y3RoicPct: Number((indepBase.y3Roic * 100).toFixed(2)),
        synCovPct: indepBase.synCoveragePct !== null ? Number(indepBase.synCoveragePct.toFixed(1)) : null,
        clearProb_unitVar_50k: Number(((clears / N_MC) * 100).toFixed(2)),
        cvar5_unitVar_50k: Number(cvarScaled.toFixed(2)),
        clearProb_rawT_50k: Number(((clearsUnscaled / N_MC) * 100).toFixed(2)),
        cvar5_rawT_50k: Number(cvarUnscaled.toFixed(2)),
      },
      textbook_alt_noSynGrowth_ctaInRoic: {
        pvSynergiesM: Math.round(indepNoSynG.pvSynergies),
        npvM: Math.round(indepNoSynG.npv),
        y3RoicPct: Number((indepNoSynG.y3Roic * 100).toFixed(2)),
      },
      stdCheck: stds,
      breakevens: (hurdleOut.breakevens ?? []).map((b) => ({
        key: b.nodeKey,
        condition: b.plainEnglish,
        threshold: b.thresholdValue,
        base: b.currentValue,
        met: b.isMet,
      })),
    };
    results.push(row);
  }

  const outPath = join(process.cwd(), 'qa/t3-audit/part_b1_results.json');
  writeFileSync(outPath, JSON.stringify(results, null, 2), 'utf8');
  console.log(JSON.stringify(results.map((r) => ({
    code: r.code,
    gate: r.gate,
    hurdle: r.hurdle,
    indep: r.independent_exact,
    alt_noSynG: r.textbook_alt_noSynGrowth_ctaInRoic,
  })), null, 2));
}

main();
