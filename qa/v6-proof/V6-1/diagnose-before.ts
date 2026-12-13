import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import {
  compileValuationLayout,
  createPortfolioDemoDeals,
  evaluateValuation,
  runSimulation,
} from '../../../src/engine/index';

const outDir = join(process.cwd(), 'qa/v6-proof/V6-1');
mkdirSync(outDir, { recursive: true });

const deals = createPortfolioDemoDeals('CD');
const FIXED_NOW = Date.UTC(2026, 2, 1);

const rows = deals.map(({ meta, graph }) => {
  // 1. Baseline full run (current v5: df=5, correlations on, flags on)
  const baseRes = runSimulation(
    meta,
    graph,
    { trials: 5000, degreesOfFreedom: 5, seed: 42, triggerSource: 'manual' },
    FIXED_NOW,
  );

  // 2. Run WITHOUT Jira flags (all tickets verified/clean)
  const cleanGraph = {
    ...graph,
    nodes: graph.nodes.map((n) => ({
      ...n,
      jiraBindings: n.jiraBindings.map((b) => ({
        ...b,
        diligenceState: 'verified' as const,
      })),
    })),
  };
  const noFlagsRes = runSimulation(
    meta,
    cleanGraph,
    { trials: 5000, degreesOfFreedom: 5, seed: 42, triggerSource: 'manual' },
    FIXED_NOW,
  );

  // 3. Run WITHOUT fat tails (Gaussian df=1e6) & clean flags
  const gaussianCleanRes = runSimulation(
    meta,
    cleanGraph,
    { trials: 5000, degreesOfFreedom: 1_000_000, seed: 42, triggerSource: 'manual' },
    FIXED_NOW,
  );

  // 4. Run WITHOUT correlations (R = I) & clean flags & df=5
  const uncorrCleanGraph = { ...cleanGraph, correlations: [] };
  const uncorrCleanRes = runSimulation(
    meta,
    uncorrCleanGraph,
    { trials: 5000, degreesOfFreedom: 5, seed: 42, triggerSource: 'manual' },
    FIXED_NOW,
  );

  // 5. Inspect NSC-USS or any deal with CVaR < -100%: evaluate extreme negative draw
  const layout = compileValuationLayout(graph);
  const baseValues: number[] = [];
  const minus2Sigma: number[] = [];
  for (const n of graph.nodes) {
    baseValues.push(n.baseValue);
    const adverse =
      n.key === 'wacc' || n.key === 'fx_rate'
        ? n.baseValue + 2 * n.stdDev
        : n.baseValue - 2 * n.stdDev;
    minus2Sigma.push(Math.max(n.minValue, Math.min(n.maxValue, adverse)));
  }
  const baseEval = evaluateValuation(graph.model, graph.nodes, baseValues, layout);
  const stress2sEval = evaluateValuation(graph.model, graph.nodes, minus2Sigma, layout);

  return {
    code: meta.code,
    title: meta.title,
    announcedDate: meta.announcedDate,
    outcome: meta.whatHappenedNext?.outcomeLabel,
    pricePaidM: baseRes.acquirerMetrics?.totalPricePaidM,
    standaloneM: baseRes.acquirerMetrics?.standaloneValueM,
    pvSynM: baseRes.acquirerMetrics?.synergyValueM,
    npvM: baseRes.acquirerMetrics?.npvToAcquirerM,
    baseIrrPct: baseRes.acquirerMetrics?.baseDealIrr !== null && baseRes.acquirerMetrics?.baseDealIrr !== undefined
      ? Number((baseRes.acquirerMetrics.baseDealIrr * 100).toFixed(2))
      : null,
    waccPct: baseRes.acquirerMetrics ? Number((baseRes.acquirerMetrics.wacc * 100).toFixed(2)) : null,
    hurdlePct: baseRes.acquirerMetrics ? Number((baseRes.acquirerMetrics.hurdleRate * 100).toFixed(2)) : null,
    hurdlePremiumBps: Math.round((graph.model.hurdleRiskPremium ?? 0) * 10000),
    v5_gate: baseRes.gateStatus,
    v5_prob: Number((baseRes.pHurdleMet * 100).toFixed(1)),
    v5_cvar5: Number(baseRes.cvar5UpsidePct.toFixed(1)),
    v5_blockers: (baseRes.gateProofs ?? []).filter((r) => !r.passed).map((r) => `${r.ruleId}:${r.severity}(${r.actual})`),
    cleanFlags_gate: noFlagsRes.gateStatus,
    cleanFlags_prob: Number((noFlagsRes.pHurdleMet * 100).toFixed(1)),
    cleanFlags_cvar5: Number(noFlagsRes.cvar5UpsidePct.toFixed(1)),
    gaussianClean_prob: Number((gaussianCleanRes.pHurdleMet * 100).toFixed(1)),
    gaussianClean_cvar5: Number(gaussianCleanRes.cvar5UpsidePct.toFixed(1)),
    uncorrClean_prob: Number((uncorrCleanRes.pHurdleMet * 100).toFixed(1)),
    uncorrClean_cvar5: Number(uncorrCleanRes.cvar5UpsidePct.toFixed(1)),
    stress2sStandaloneM: Math.round(stress2sEval.standaloneValueM ?? 0),
    stress2sSynM: Math.round(stress2sEval.synergyValueM ?? 0),
    stress2sNpvPct: Number((((stress2sEval.npvToAcquirerM ?? 0) / Math.max(1, baseEval.totalPricePaidM ?? 1)) * 100).toFixed(1)),
    drivers: graph.nodes.map((n) => ({
      key: n.key,
      label: n.label,
      base: n.baseValue,
      down: n.downsideValue,
      up: n.upsideValue,
      stdDev: Number(n.stdDev.toFixed(4)),
      min: n.minValue,
      max: n.maxValue,
      effStdDev: Number(
        (baseRes.drivers.find((d) => d.key === n.key)?.effectiveStdDev ?? n.stdDev).toFixed(4),
      ),
      varMult: baseRes.drivers.find((d) => d.key === n.key)?.varianceMultiplier ?? 1,
      tickets: n.jiraBindings.map((b) => ({
        summary: b.summary,
        state: b.diligenceState,
        critical: b.isCritical,
      })),
    })),
  };
});

writeFileSync(join(outDir, 'before-diagnosis.json'), JSON.stringify(rows, null, 2));
console.log(
  JSON.stringify(
    rows.map((r) => ({
      code: r.code,
      npvM: Math.round(r.npvM ?? 0),
      irr_vs_wacc: `${r.baseIrrPct}% vs ${r.waccPct}% (+${r.hurdlePremiumBps}bps)`,
      v5: `${r.v5_gate} (${r.v5_prob}%, CVaR ${r.v5_cvar5}%)`,
      noFlags: `${r.cleanFlags_gate} (${r.cleanFlags_prob}%, CVaR ${r.cleanFlags_cvar5}%)`,
      gaussClean: `${r.gaussianClean_prob}%, CVaR ${r.gaussianClean_cvar5}%`,
      uncorrClean: `${r.uncorrClean_prob}%, CVaR ${r.uncorrClean_cvar5}%`,
      stress2sNpvPct: r.stress2sNpvPct,
      tickets: r.drivers.flatMap((d) => d.tickets),
    })),
    null,
    2,
  ),
);
