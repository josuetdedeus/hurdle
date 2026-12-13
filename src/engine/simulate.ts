import type {
  AcquirerMetrics,
  HistogramBin,
  SimulationParams,
  SimulationResult,
  ThesisGraph,
  ThesisMeta,
  TornadoSensitivity,
} from '../shared/types';
import { computeBreakevens } from './breakeven';
import { clampNodeValue, resolveDrivers } from './drivers';
import {
  buildPlainVerdictSentence,
  buildSynergyCoverageSentence,
  computeNaiveNormalCvar5,
  computeUncorrelatedSensitivity,
} from './explain';
import { evaluateGate } from './gate';
import { buildHonestProbabilityBand } from './irr';
import {
  buildCorrelationMatrix,
  createNormalSampler,
  createRng,
  ensurePositiveDefiniteCholesky,
  prepareRankStats,
  sampleChiSquare,
  sortedQuantile,
  spearmanWithPrecomputedTarget,
  studentTVarianceScale,
} from './math';
import {
  compileValuationLayout,
  computeDriverSensitivity,
  evaluateValuation,
} from './valuation';

const HISTOGRAM_BINS = 50;

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

function round4(n: number): number {
  return Math.round(n * 10000) / 10000;
}

function buildHistogram(
  sortedUpsides: Float64Array,
  var5Cutoff: number,
  targetUpsidePct: number,
): HistogramBin[] {
  const n = sortedUpsides.length;
  if (n === 0) {
    return [];
  }

  // Display span between P0.5 and P99.5 prevents extreme Student-t outliers
  // from compressing the body of the density curve into 2 bins.
  let minEdge = sortedQuantile(sortedUpsides, 0.005);
  let maxEdge = sortedQuantile(sortedUpsides, 0.995);

  if (maxEdge - minEdge < 1e-6) {
    minEdge -= 1;
    maxEdge += 1;
  }

  const width = (maxEdge - minEdge) / HISTOGRAM_BINS;
  const counts = new Int32Array(HISTOGRAM_BINS);
  let visibleCount = 0;

  for (let i = 0; i < n; i++) {
    const val = sortedUpsides[i];
    // Skip extreme P0.5/P99.5 outliers from edge-bin clamping so endpoints never artificially spike
    if (val < minEdge || val > maxEdge) continue;
    let binIdx = Math.floor((val - minEdge) / width);
    if (binIdx >= HISTOGRAM_BINS) binIdx = HISTOGRAM_BINS - 1;
    if (binIdx < 0) binIdx = 0;
    counts[binIdx]++;
    visibleCount++;
  }
  const denom = Math.max(1, visibleCount);

  const bins: HistogramBin[] = new Array(HISTOGRAM_BINS);
  for (let b = 0; b < HISTOGRAM_BINS; b++) {
    const binMin = minEdge + b * width;
    const binMax = binMin + width;
    const mid = (binMin + binMax) / 2;
    const count = counts[b];
    bins[b] = {
      minUpsidePct: round2(binMin),
      maxUpsidePct: round2(binMax),
      midUpsidePct: round2(mid),
      count,
      density: round4(count / denom),
      inCvarTail: mid <= var5Cutoff,
      meetsHurdle: mid >= targetUpsidePct,
    };
  }

  return bins;
}

/**
 * Executes a deterministic Cholesky-correlated Multivariate Student-t
 * Monte Carlo simulation over the thesis Assumption DAG, computes exact
 * P(Hurdle Met), CVaR 5%, 50-bin density histogram, Spearman variance
 * attribution tornado, and evaluates the Investment Committee Ship Gate.
 */
export function runSimulation(
  meta: ThesisMeta,
  graph: ThesisGraph,
  params: SimulationParams,
  nowMs: number = Date.now(),
): SimulationResult {
  const startTime = performance.now();

  const trials = Math.max(100, Math.min(50000, Math.round(params.trials || 5000)));
  const df = params.degreesOfFreedom;
  const seed = params.seed >>> 0;
  const appliedShocks = params.shocks ? [...params.shocks] : [];

  const resolvedDrivers = resolveDrivers(
    graph.nodes,
    appliedShocks,
    nowMs,
    meta.thresholds.diligenceRules,
  );
  const nodeCount = resolvedDrivers.length;
  const nodeKeys = resolvedDrivers.map((d) => d.node.key);

  const rawCorr = buildCorrelationMatrix(nodeKeys, graph.correlations);
  const { correlationMatrix, choleskyLower, matrixRepaired } =
    ensurePositiveDefiniteCholesky(rawCorr);

  const layout = compileValuationLayout(graph);

  const baseValues = new Float64Array(nodeCount);
  const stdDevs = new Float64Array(nodeCount);
  for (let i = 0; i < nodeCount; i++) {
    baseValues[i] = resolvedDrivers[i].shockedValue;
    stdDevs[i] = resolvedDrivers[i].effectiveStdDev;
  }

  const baseEval = evaluateValuation(graph.model, layout, baseValues, true);

  // Flatten lower-triangular Cholesky matrix for cache-friendly inner loop
  const flatL = new Float64Array(nodeCount * nodeCount);
  for (let i = 0; i < nodeCount; i++) {
    const rowOffset = i * nodeCount;
    for (let j = 0; j <= i; j++) {
      flatL[rowOffset + j] = choleskyLower[i][j];
    }
  }

  const rng = createRng(seed);
  const nextNormal = createNormalSampler(rng);
  const useStudentT = Number.isFinite(df) && df > 2 && df < 1000;
  const varianceScale = studentTVarianceScale(df);

  const upsideTrials = new Float64Array(trials);
  const priceTrials = new Float64Array(trials);
  const npvTrials = new Float64Array(trials);
  const unsortedUpsides = new Float64Array(trials);
  const nodeSamples: Float64Array[] = Array.from(
    { length: nodeCount },
    () => new Float64Array(trials),
  );
  const rawNodeSamples: Float64Array[] = Array.from(
    { length: nodeCount },
    () => new Float64Array(trials),
  );

  const z = new Float64Array(nodeCount);
  const drawnValues = new Float64Array(nodeCount);

  const targetUpsidePct =
    graph.model.type === 'ma_acquirer' ? 0 : meta.thresholds.targetUpsidePct;
  let hurdleHits = 0;
  let npvPositiveHits = 0;

  for (let t = 0; t < trials; t++) {
    for (let i = 0; i < nodeCount; i++) {
      z[i] = nextNormal();
    }

    let tScale = 1.0;
    if (useStudentT) {
      const chi2 = sampleChiSquare(df, rng, nextNormal);
      tScale = varianceScale / Math.sqrt(chi2 / df);
    }

    for (let i = 0; i < nodeCount; i++) {
      let corrZ = 0;
      const rowOffset = i * nodeCount;
      for (let j = 0; j <= i; j++) {
        corrZ += flatL[rowOffset + j] * z[j];
      }
      const rawDraw = baseValues[i] + stdDevs[i] * corrZ * tScale;
      const clamped = clampNodeValue(resolvedDrivers[i].node, rawDraw);
      drawnValues[i] = clamped;
      rawNodeSamples[i][t] = rawDraw;
      nodeSamples[i][t] = clamped;
    }

    const pt = evaluateValuation(graph.model, layout, drawnValues);
    priceTrials[t] = pt.targetPrice;
    upsideTrials[t] = pt.upsidePct;
    unsortedUpsides[t] = pt.upsidePct;
    npvTrials[t] = pt.npvToAcquirerM ?? 0;
    if (pt.upsidePct >= targetUpsidePct) {
      hurdleHits++;
    }
    if (pt.upsidePct > 0) {
      npvPositiveHits++;
    }
  }

  // Spearman rank correlation must run BEFORE sorting upsideTrials
  const upsideRankStats = prepareRankStats(upsideTrials);
  const rankCorrelations = new Float64Array(nodeCount);
  let r2Sum = 0;

  for (let i = 0; i < nodeCount; i++) {
    const rho =
      stdDevs[i] > 0
        ? spearmanWithPrecomputedTarget(nodeSamples[i], upsideRankStats)
        : 0;
    rankCorrelations[i] = rho;
    r2Sum += rho * rho;
  }

  const tornado: TornadoSensitivity[] = resolvedDrivers.map((driver, idx) => {
    const rho = rankCorrelations[idx];
    const varianceSharePct =
      r2Sum > 1e-12 ? ((rho * rho) / r2Sum) * 100 : 0;
    const sens = computeDriverSensitivity(
      graph.model,
      layout,
      baseValues,
      baseEval,
      driver.node,
      idx,
      driver.effectiveStdDev,
    );

    return {
      nodeKey: driver.node.key,
      label: driver.node.label,
      varianceSharePct: round2(varianceSharePct),
      rankCorrelation: round4(rho),
      downsideImpactPct: sens.downsideImpactPct,
      upsideImpactPct: sens.upsideImpactPct,
      deltaPerUnitText: sens.deltaPerUnitText,
    };
  });

  tornado.sort((a, b) => b.varianceSharePct - a.varianceSharePct);

  // Sort outcome arrays for exact quantiles, CVaR 5%, and histogram
  upsideTrials.sort();
  priceTrials.sort();
  npvTrials.sort();

  const p10Price = round2(sortedQuantile(priceTrials, 0.1));
  const p50Price = round2(sortedQuantile(priceTrials, 0.5));
  const p90Price = round2(sortedQuantile(priceTrials, 0.9));

  const p10UpsidePct = round2(sortedQuantile(upsideTrials, 0.1));
  const p50UpsidePct = round2(sortedQuantile(upsideTrials, 0.5));
  const p90UpsidePct = round2(sortedQuantile(upsideTrials, 0.9));

  const pHurdleMet = round4(hurdleHits / trials);

  const tailCount = Math.max(1, Math.floor(trials * 0.05));
  let tailSum = 0;
  for (let i = 0; i < tailCount; i++) {
    tailSum += upsideTrials[i];
  }
  const cvar5UpsidePct = round2(tailSum / tailCount);
  const var5Cutoff = upsideTrials[tailCount - 1];

  const histogram = buildHistogram(upsideTrials, var5Cutoff, targetUpsidePct);

  let acquirerMetrics: AcquirerMetrics | undefined;
  if (
    graph.model.type === 'ma_acquirer' &&
    baseEval.totalPricePaidM !== undefined &&
    baseEval.standaloneValueM !== undefined &&
    baseEval.pvSynergiesM !== undefined &&
    baseEval.npvToAcquirerM !== undefined
  ) {
    const currencySymbol = graph.model.currencySymbol ?? '$';
    const totalPricePaidM = round2(baseEval.totalPricePaidM);
    const equityPurchasePriceM = round2(
      graph.model.equityPurchasePriceM ??
        graph.model.currentPrice * Math.max(1, graph.model.sharesOutstandingM),
    );
    const netDebtAssumedM = round2(
      graph.model.netDebtAssumedM ?? graph.model.netDebtM ?? 0,
    );
    const transactionFeesM = round2(graph.model.transactionFeesM ?? 0);
    const standaloneValueM = round2(baseEval.standaloneValueM);
    const pvSynergiesM = round2(baseEval.pvSynergiesM);
    const npvToAcquirerM = round2(baseEval.npvToAcquirerM);
    const premiumPaidM = round2(Math.max(0, totalPricePaidM - standaloneValueM));
    const synergyCoverageRatio =
      premiumPaidM > 0 ? round4(pvSynergiesM / premiumPaidM) : null;
    const wacc = round4(baseEval.wacc ?? 0.085);
    const hurdleRate = round4(baseEval.hurdleRate ?? wacc);
    const year3Roic = round4(baseEval.year3Roic ?? 0);
    const pNpvPositive = round4(npvPositiveHits / trials);
    let npvTailSum = 0;
    for (let i = 0; i < tailCount; i++) {
      npvTailSum += npvTrials[i];
    }
    const cvar5NpvM = round2(npvTailSum / tailCount);

    // Solve exact IRR for the median trial (closest trial to p50UpsidePct) rather than an ad-hoc heuristic
    let medianTrialIdx = 0;
    let bestDiff = Infinity;
    for (let t = 0; t < trials; t++) {
      const diff = Math.abs(unsortedUpsides[t] - p50UpsidePct);
      if (diff < bestDiff) {
        bestDiff = diff;
        medianTrialIdx = t;
      }
    }
    const medianVec = new Float64Array(nodeCount);
    for (let i = 0; i < nodeCount; i++) {
      medianVec[i] = nodeSamples[i][medianTrialIdx];
    }
    const medianEval = evaluateValuation(graph.model, layout, medianVec, true);
    const p50DealIrr: number | null =
      medianEval.dealIrr !== null && medianEval.dealIrr !== undefined
        ? round4(medianEval.dealIrr)
        : baseEval.dealIrr !== null && baseEval.dealIrr !== undefined
          ? round4(baseEval.dealIrr)
          : null;

    acquirerMetrics = {
      totalPricePaidM,
      equityPurchasePriceM,
      netDebtAssumedM,
      transactionFeesM,
      standaloneValueM,
      pvSynergiesM,
      npvToAcquirerM,
      npvPctOfPrice: round2(baseEval.upsidePct),
      pNpvPositive,
      pIrrBeatsHurdle: pNpvPositive,
      baseDealIrr:
        baseEval.dealIrr !== null && baseEval.dealIrr !== undefined
          ? round4(baseEval.dealIrr)
          : null,
      p50DealIrr,
      wacc,
      hurdleRate,
      year3Roic,
      year3RoicSpreadVsWacc: round4(year3Roic - wacc),
      premiumPaidM,
      synergiesNeededM: premiumPaidM,
      synergyCoverageRatio,
      synergyCoverageSentence: buildSynergyCoverageSentence({
        premiumPaidM,
        pvSynergiesM,
        synergyCoverageRatio,
        currencySymbol,
      }),
      cvar5NpvM,
      epsAccretionY1Pct:
        baseEval.epsAccretionY1Pct !== null &&
        baseEval.epsAccretionY1Pct !== undefined
          ? round2(baseEval.epsAccretionY1Pct)
          : null,
      epsAccretionY2Pct:
        baseEval.epsAccretionY2Pct !== null &&
        baseEval.epsAccretionY2Pct !== undefined
          ? round2(baseEval.epsAccretionY2Pct)
          : null,
      isPublicTarget: Boolean(graph.model.isPublicTarget),
      currencySymbol,
    };
  }

  const probabilityEstimate = buildHonestProbabilityBand(pHurdleMet, trials);

  const gate = evaluateGate({
    thresholds: meta.thresholds,
    pHurdleMet,
    cvar5UpsidePct,
    drivers: resolvedDrivers,
    acquirerMetrics,
  });

  const naiveNormalCvar5UpsidePct = params.skipExtras
    ? undefined
    : computeNaiveNormalCvar5(
        graph,
        resolvedDrivers,
        seed,
        Math.min(trials, 2000),
      );

  const uncorrelatedSensitivity = params.skipExtras
    ? undefined
    : computeUncorrelatedSensitivity(
        meta,
        graph,
        resolvedDrivers,
        df,
        seed,
        trials,
      );

  const quantRuleIds = new Set([
    'rule_hurdle_prob',
    'rule_cvar5',
    'rule_roic',
    'rule_synergy_coverage',
  ]);
  const quantPassesNow = !gate.gateProofs.some(
    (p) => quantRuleIds.has(p.id) && p.status === 'fail',
  );

  const breakevens = params.skipExtras
    ? []
    : computeBreakevens({
        meta,
        graph,
        resolvedDrivers,
        tornado,
        nodeSamples,
        rawNodeSamples,
        currentPHurdle: pHurdleMet,
        currentCvar5: cvar5UpsidePct,
        quantPassesOverride: quantPassesNow,
      });

  const verdictSentence = buildPlainVerdictSentence({
    meta,
    gateStatus: gate.gateStatus,
    pHurdleMet,
    cvar5UpsidePct,
    gateProofs: gate.gateProofs,
    openBlockerCount: gate.openBlockerCount,
    staleNodeCount: gate.staleNodeCount,
    acquirerMetrics,
  });

  const durationMs = round2(performance.now() - startTime);

  return {
    thesisId: meta.id,
    computedAt: new Date(nowMs).toISOString(),
    durationMs,
    trials,
    degreesOfFreedom: df,
    seed,
    matrixRepaired,
    choleskyLower: choleskyLower.map((row) => row.map(round4)),
    correlationMatrix: correlationMatrix.map((row) => row.map(round4)),
    nodeKeys,
    baseTargetPrice: round2(baseEval.targetPrice),
    baseUpsidePct: round2(baseEval.upsidePct),
    p10Price,
    p50Price,
    p90Price,
    p10UpsidePct,
    p50UpsidePct,
    p90UpsidePct,
    pHurdleMet,
    probabilityEstimate,
    acquirerMetrics,
    uncorrelatedSensitivity,
    cvar5UpsidePct,
    naiveNormalCvar5UpsidePct,
    gateStatus: gate.gateStatus,
    verdictSentence,
    gateProofs: gate.gateProofs,
    histogram,
    tornado,
    breakevens,
    drivers: resolvedDrivers.map((d) => d.snapshot),
    openBlockerCount: gate.openBlockerCount,
    staleNodeCount: gate.staleNodeCount,
    appliedShocks,
  };
}
