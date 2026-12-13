import type {
  AssumptionUnit,
  BreakevenDriver,
  ThesisGraph,
  ThesisMeta,
  TornadoSensitivity,
} from '../shared/types';
import { clampNodeValue, type ResolvedDriver } from './drivers';
import {
  compileValuationLayout,
  evaluateValuation,
  type ValuationLayout,
} from './valuation';

function round4(n: number): number {
  return Math.round(n * 10000) / 10000;
}

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

function formatDriverNum(value: number, unit: AssumptionUnit): string {
  if (unit === 'percent') return `${(value * 100).toFixed(1)}%`;
  if (unit === 'bps') return `${Math.round(value * 10000)} bps`;
  if (unit === 'multiple') return `${value.toFixed(2)}x`;
  if (unit === 'currency') return `$${value.toFixed(2)}`;
  if (unit === 'fx_rate') return value.toFixed(2);
  return `${value.toFixed(2)}x`;
}

/**
 * Evaluates P(Hurdle Met) and CVaR 5% for a single candidate mean of driver `driverIdx`
 * using Common Random Numbers (the exact pre-generated correlated Student-t shock matrix
 * from the active simulation) so the objective is smooth, monotone, and fast (~1.5ms).
 */
function evaluateCandidateMean(params: {
  driverIdx: number;
  candidateMean: number;
  rawNodeSamples: Float64Array[];
  clampedNodeSamples: Float64Array[];
  baseMeans: Float64Array;
  resolvedDrivers: ResolvedDriver[];
  graph: ThesisGraph;
  layout: ValuationLayout;
  meta: ThesisMeta;
  upsideScratch: Float64Array;
  vectorScratch: Float64Array;
}): {
  pHurdle: number;
  cvar5: number;
  passes: boolean;
  reason: 'hurdle_prob' | 'cvar5' | 'roic' | 'synergy_coverage' | 'pass';
} {
  const {
    driverIdx,
    candidateMean,
    rawNodeSamples,
    clampedNodeSamples,
    baseMeans,
    resolvedDrivers,
    graph,
    layout,
    meta,
    upsideScratch,
    vectorScratch,
  } = params;

  const trials = upsideScratch.length;
  const nodeCount = resolvedDrivers.length;
  const shift = candidateMean - baseMeans[driverIdx];
  const targetNode = resolvedDrivers[driverIdx].node;
  const targetUpsidePct =
    graph.model.type === 'ma_acquirer' ? 0 : meta.thresholds.targetUpsidePct;

  // Check deterministic acquirer gate rules (ROIC spread, synergy coverage) at candidateMean
  if (
    graph.model.type === 'ma_acquirer' &&
    (meta.thresholds.minRoicSpreadBps !== undefined ||
      meta.thresholds.minSynergyCoverageRatio !== undefined)
  ) {
    for (let i = 0; i < nodeCount; i++) {
      vectorScratch[i] =
        i === driverIdx ? clampNodeValue(targetNode, candidateMean) : baseMeans[i];
    }
    const detPt = evaluateValuation(graph.model, layout, vectorScratch, false);
    if (
      meta.thresholds.minRoicSpreadBps !== undefined &&
      detPt.year3Roic !== undefined &&
      detPt.wacc !== undefined
    ) {
      const spreadBps = Math.round((detPt.year3Roic - detPt.wacc) * 10000);
      if (spreadBps < meta.thresholds.minRoicSpreadBps - 100) {
        return { pHurdle: 0, cvar5: 0, passes: false, reason: 'roic' };
      }
    }
    if (
      meta.thresholds.minSynergyCoverageRatio !== undefined &&
      detPt.totalPricePaidM !== undefined &&
      detPt.standaloneValueM !== undefined &&
      detPt.pvSynergiesM !== undefined
    ) {
      const prem = Math.max(0, detPt.totalPricePaidM - detPt.standaloneValueM);
      if (prem > 0) {
        const cov = detPt.pvSynergiesM / prem;
        if (cov < meta.thresholds.minSynergyCoverageRatio * 0.8) {
          return { pHurdle: 0, cvar5: 0, passes: false, reason: 'synergy_coverage' };
        }
      }
    }
  }

  let hits = 0;
  for (let t = 0; t < trials; t++) {
    for (let i = 0; i < nodeCount; i++) {
      if (i === driverIdx) {
        // Shift the pre-clamp raw draw, then clamp once (no double-clamping distortion)
        vectorScratch[i] = clampNodeValue(targetNode, rawNodeSamples[i][t] + shift);
      } else {
        vectorScratch[i] = clampedNodeSamples[i][t];
      }
    }
    const pt = evaluateValuation(graph.model, layout, vectorScratch);
    upsideScratch[t] = pt.upsidePct;
    if (pt.upsidePct >= targetUpsidePct) {
      hits++;
    }
  }

  upsideScratch.sort();
  const tailCount = Math.max(1, Math.floor(trials * 0.05));
  let tailSum = 0;
  for (let i = 0; i < tailCount; i++) {
    tailSum += upsideScratch[i];
  }

  const pHurdle = hits / trials;
  const cvar5 = tailSum / tailCount;
  const cvarFloor = -Math.abs(meta.thresholds.maxCvar5LossPct);

  if (pHurdle < meta.thresholds.minHurdleProbability) {
    return { pHurdle, cvar5, passes: false, reason: 'hurdle_prob' };
  }
  if (cvar5 < cvarFloor) {
    return { pHurdle, cvar5, passes: false, reason: 'cvar5' };
  }
  return { pHurdle, cvar5, passes: true, reason: 'pass' };
}

/**
 * Computes exact "What has to be true" single-variable breakeven thresholds
 * using full-trial Common Random Numbers (pre-clamp raw draws) and 14-step bisection
 * across each driver's full modeled [minValue, maxValue] bounds, enforcing all active
 * quantitative gate rules (hurdle probability, CVaR 5%, ROIC spread, synergy coverage).
 */
export function computeBreakevens(params: {
  meta: ThesisMeta;
  graph: ThesisGraph;
  resolvedDrivers: ResolvedDriver[];
  tornado: TornadoSensitivity[];
  nodeSamples: Float64Array[];
  rawNodeSamples?: Float64Array[];
  currentPHurdle: number;
  currentCvar5: number;
  quantPassesOverride?: boolean;
}): BreakevenDriver[] {
  const {
    meta,
    graph,
    resolvedDrivers,
    tornado,
    nodeSamples,
    rawNodeSamples,
    currentPHurdle,
    currentCvar5,
    quantPassesOverride,
  } = params;

  const nodeCount = resolvedDrivers.length;
  if (nodeCount === 0 || nodeSamples.length === 0) {
    return [];
  }

  const fullTrials = nodeSamples[0].length;
  const rawSamples = rawNodeSamples ?? nodeSamples;

  const layout = compileValuationLayout(graph);
  const baseMeans = new Float64Array(nodeCount);
  for (let i = 0; i < nodeCount; i++) {
    baseMeans[i] = resolvedDrivers[i].shockedValue;
  }

  const upsideScratch = new Float64Array(fullTrials);
  const vectorScratch = new Float64Array(nodeCount);
  const tornadoByKey = new Map(tornado.map((t) => [t.nodeKey, t]));

  const cvarFloor = -Math.abs(meta.thresholds.maxCvar5LossPct);
  const quantPassesNow =
    quantPassesOverride !== undefined
      ? quantPassesOverride
      : currentPHurdle >= meta.thresholds.minHurdleProbability &&
        currentCvar5 >= cvarFloor;

  const results: BreakevenDriver[] = [];

  for (let i = 0; i < nodeCount; i++) {
    const driver = resolvedDrivers[i];
    const node = driver.node;
    const tRow = tornadoByKey.get(node.key);
    const currentVal = driver.shockedValue;
    const rankCorr = tRow?.rankCorrelation ?? 0;
    const varianceSharePct = tRow?.varianceSharePct ?? 0;
    const deltaPerUnitText = tRow?.deltaPerUnitText ?? '';

    // Determine whether higher values help (+1) or hurt (-1)
    let positiveHelps = rankCorr >= 0;
    if (Math.abs(rankCorr) < 0.02) {
      const eps = Math.max(1e-4, Math.abs(currentVal) * 0.01);
      const loVec = new Float64Array(baseMeans);
      const hiVec = new Float64Array(baseMeans);
      loVec[i] = clampNodeValue(node, currentVal - eps);
      hiVec[i] = clampNodeValue(node, currentVal + eps);
      const loVal = evaluateValuation(graph.model, layout, loVec).upsidePct;
      const hiVal = evaluateValuation(graph.model, layout, hiVec).upsidePct;
      positiveHelps = hiVal >= loVal;
    }

    // If passing now, search in adverse direction; if failing now, search in favorable direction
    const searchUp = quantPassesNow ? !positiveHelps : positiveHelps;

    // Search the full declared [minValue, maxValue] range whenever defined on the node
    const fallbackSpan = Math.max(driver.effectiveStdDev * 6, Math.abs(currentVal) * 0.5, 0.1);
    const bound = searchUp
      ? node.maxValue !== undefined
        ? Math.max(currentVal, node.maxValue)
        : currentVal + fallbackSpan
      : node.minValue !== undefined
        ? Math.min(currentVal, node.minValue)
        : currentVal - fallbackSpan;

    const evalAt = (candidateMean: number) =>
      evaluateCandidateMean({
        driverIdx: i,
        candidateMean,
        rawNodeSamples: rawSamples,
        clampedNodeSamples: nodeSamples,
        baseMeans,
        resolvedDrivers,
        graph,
        layout,
        meta,
        upsideScratch,
        vectorScratch,
      });

    const atBound = evalAt(bound);

    // Check if the boundary never crosses the threshold
    if (quantPassesNow && atBound.passes) {
      results.push({
        nodeKey: node.key,
        label: node.label,
        unit: node.unit,
        currentValue: round4(currentVal),
        breakevenValue: null,
        direction: 'none',
        headroomPct: null,
        failureMode: 'resilient',
        plainSentence: `${node.label} stays above the hurdle across its full modeled range.`,
        varianceSharePct,
        rankCorrelation: rankCorr,
        deltaPerUnitText,
      });
      continue;
    }

    if (!quantPassesNow && !atBound.passes) {
      results.push({
        nodeKey: node.key,
        label: node.label,
        unit: node.unit,
        currentValue: round4(currentVal),
        breakevenValue: null,
        direction: 'none',
        headroomPct: null,
        failureMode: 'needs_recovery',
        plainSentence: `${node.label} alone cannot clear the hurdle within its modeled range.`,
        varianceSharePct,
        rankCorrelation: rankCorr,
        deltaPerUnitText,
      });
      continue;
    }

    // 14-step bisection between currentVal and bound
    let lo = currentVal;
    let hi = bound;
    let lastFailReason: 'hurdle_prob' | 'cvar5' =
      atBound.reason === 'cvar5' ? 'cvar5' : 'hurdle_prob';

    for (let step = 0; step < 14; step++) {
      const mid = (lo + hi) / 2;
      const ev = evalAt(mid);
      if (quantPassesNow) {
        if (ev.passes) {
          lo = mid;
        } else {
          hi = mid;
          lastFailReason = ev.reason === 'cvar5' ? 'cvar5' : 'hurdle_prob';
        }
      } else {
        if (!ev.passes) {
          lo = mid;
        } else {
          hi = mid;
        }
      }
    }

    const breakevenValue = round4(hi);
    const headroomPct =
      Math.abs(currentVal) > 1e-6
        ? round2(((breakevenValue - currentVal) / Math.abs(currentVal)) * 100)
        : null;
    const direction: 'above' | 'below' = searchUp ? 'above' : 'below';

    const formattedBreak = formatDriverNum(breakevenValue, node.unit);
    const formattedCurrent = formatDriverNum(currentVal, node.unit);

    let plainSentence: string;
    if (quantPassesNow) {
      const verb = direction === 'above' ? 'rises above' : 'falls below';
      const headroomText =
        node.unit === 'percent'
          ? `${Math.round(Math.abs(breakevenValue - currentVal) * 10000)} bps headroom`
          : headroomPct !== null
            ? `${Math.abs(headroomPct).toFixed(1)}% headroom`
            : '';
      plainSentence = `Deal fails if ${node.label} ${verb} ${formattedBreak}${headroomText ? ` (${headroomText})` : ''}.`;
    } else {
      const verb = direction === 'above' ? 'above' : 'below';
      plainSentence = `Needs ${node.label} ${verb} ${formattedBreak} to clear (today ${formattedCurrent}).`;
    }

    results.push({
      nodeKey: node.key,
      label: node.label,
      unit: node.unit,
      currentValue: round4(currentVal),
      breakevenValue,
      direction,
      headroomPct,
      failureMode: quantPassesNow ? lastFailReason : 'needs_recovery',
      plainSentence,
      varianceSharePct,
      rankCorrelation: rankCorr,
      deltaPerUnitText,
    });
  }

  results.sort((a, b) => b.varianceSharePct - a.varianceSharePct);
  return results;
}
