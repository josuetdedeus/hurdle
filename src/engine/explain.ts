import type {
  AcquirerMetrics,
  AuditSnapshot,
  GateRuleProof,
  GateStatus,
  SnapshotDiffResult,
  ThesisGraph,
  ThesisMeta,
  UncorrelatedSensitivity,
} from '../shared/types';
import { clampNodeValue, type ResolvedDriver } from './drivers';
import { createNormalSampler, createRng, sampleChiSquare, studentTVarianceScale } from './math';
import { compileValuationLayout, evaluateValuation } from './valuation';

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

/**
 * Runs an independent Gaussian (zero correlation, thin-tailed) reference
 * simulation with the same seed and marginal volatilities so "Show the math"
 * can demonstrate the exact tail-risk gap exposed by Cholesky + Student-t.
 */
export function computeNaiveNormalCvar5(
  graph: ThesisGraph,
  resolvedDrivers: ResolvedDriver[],
  seed: number,
  trials: number,
): number {
  const n = resolvedDrivers.length;
  if (n === 0 || trials <= 0) return 0;

  const layout = compileValuationLayout(graph);
  const rng = createRng((seed ^ 0x9e3779b9) >>> 0);
  const nextNormal = createNormalSampler(rng);
  const drawn = new Float64Array(n);
  const upsides = new Float64Array(trials);

  for (let t = 0; t < trials; t++) {
    for (let i = 0; i < n; i++) {
      const d = resolvedDrivers[i];
      const val = d.shockedValue + d.effectiveStdDev * nextNormal();
      drawn[i] = clampNodeValue(d.node, val);
    }
    upsides[t] = evaluateValuation(graph.model, layout, drawn).upsidePct;
  }

  upsides.sort();
  const tailCount = Math.max(1, Math.floor(trials * 0.05));
  let sum = 0;
  for (let i = 0; i < tailCount; i++) {
    sum += upsides[i];
  }
  return round2(sum / tailCount);
}

/**
 * Computes "Result with correlations off" sensitivity check: same marginal
 * distributions and Student-t degrees of freedom, with zero pairwise correlations
 * AND independent per-driver chi-square tail scaling (true independent Student-t
 * marginals, eliminating shared tail dependence). Uses Common Random Numbers (CRN)
 * seeded from the active run across the full trial count.
 */
export function computeUncorrelatedSensitivity(
  meta: ThesisMeta,
  graph: ThesisGraph,
  resolvedDrivers: ResolvedDriver[],
  df: number,
  seed: number,
  trials: number,
): UncorrelatedSensitivity {
  const n = resolvedDrivers.length;
  if (n === 0 || trials <= 0) {
    return {
      pHurdleMet: 0,
      pNpvPositive: 0,
      cvar5UpsidePct: 0,
      rounded5Pct: 0,
      summarySentence: 'Correlations off sensitivity unavailable.',
    };
  }

  const layout = compileValuationLayout(graph);
  // Common Random Numbers: draw the same standard normal base stream as runSimulation,
  // while drawing independent per-driver chi-square variables from a separate stream.
  const zRng = createRng(seed >>> 0);
  const nextBaseNormal = createNormalSampler(zRng);
  const chiRng = createRng((seed ^ 0x517cc1b7) >>> 0);
  const nextChiNormal = createNormalSampler(chiRng);
  const useStudentT = Number.isFinite(df) && df > 2 && df < 1000;
  const varianceScale = studentTVarianceScale(df);
  const drawn = new Float64Array(n);
  const upsides = new Float64Array(trials);
  const targetUpsidePct =
    graph.model.type === 'ma_acquirer' ? 0 : meta.thresholds.targetUpsidePct;

  let hurdleHits = 0;
  let npvHits = 0;

  for (let t = 0; t < trials; t++) {
    for (let i = 0; i < n; i++) {
      const d = resolvedDrivers[i];
      const z = nextBaseNormal();
      let tScale = 1.0;
      if (useStudentT) {
        // Independent chi-square draw per driver -> true independent Student-t marginals
        const chi2 = sampleChiSquare(df, chiRng, nextChiNormal);
        tScale = varianceScale / Math.sqrt(chi2 / df);
      }
      const val = d.shockedValue + d.effectiveStdDev * z * tScale;
      drawn[i] = clampNodeValue(d.node, val);
    }
    // Consume one chi2 draw on zRng if Student-t would have drawn on the base stream?
    // Keep zRng purely aligned on standard normals by keeping separate streams.
    const pt = evaluateValuation(graph.model, layout, drawn);
    upsides[t] = pt.upsidePct;
    if (pt.upsidePct >= targetUpsidePct) hurdleHits++;
    if (pt.upsidePct > 0) npvHits++;
  }

  upsides.sort();
  const tailCount = Math.max(1, Math.floor(trials * 0.05));
  let sum = 0;
  for (let i = 0; i < tailCount; i++) {
    sum += upsides[i];
  }
  const pHurdleMet = Math.round((hurdleHits / trials) * 10000) / 10000;
  const pNpvPositive = Math.round((npvHits / trials) * 10000) / 10000;
  const cvar5UpsidePct = round2(sum / tailCount);
  const rounded5Pct = Math.round((pHurdleMet * 100) / 5) * 5;
  const cvarStr = `${cvar5UpsidePct >= 0 ? '+' : ''}${cvar5UpsidePct.toFixed(1)}%`;

  return {
    pHurdleMet,
    pNpvPositive,
    cvar5UpsidePct,
    rounded5Pct,
    summarySentence: `With correlations off: ~${rounded5Pct}% chance of clearing, ${cvarStr} downside case.`,
  };
}

export function formatMoneyM(amountM: number, sym: string = '$'): string {
  const abs = Math.abs(amountM);
  const sign = amountM < 0 ? '-' : '';
  if (abs >= 1000) {
    return `${sign}${sym}${(abs / 1000).toFixed(1)}B`;
  }
  return `${sign}${sym}${abs.toFixed(0)}M`;
}

export function buildSynergyCoverageSentence(params: {
  premiumPaidM: number;
  pvSynergiesM: number;
  synergyCoverageRatio: number | null;
  currencySymbol: string;
}): string {
  const { premiumPaidM, pvSynergiesM, synergyCoverageRatio, currencySymbol } = params;
  if (premiumPaidM <= 1e-6) {
    return `Purchase price sits at or below standalone value; no synergies are required to break even (${formatMoneyM(pvSynergiesM, currencySymbol)} modeled).`;
  }
  const premText = formatMoneyM(premiumPaidM, currencySymbol);
  const synText = formatMoneyM(pvSynergiesM, currencySymbol);
  const covPct = Math.round((synergyCoverageRatio ?? 0) * 100);
  if (covPct >= 100) {
    return `Paying ${premText} over standalone value; risk-adjusted synergies cover ${covPct}% (${synText}).`;
  }
  return `Paying ${premText} over standalone value; modeled synergies cover ${covPct}% (${synText} vs ${premText} needed).`;
}

/**
 * Generates a single crisp, non-jargon analyst sentence summarizing why a deal
 * currently Clears hurdle, is At risk, or is Blocked. Used consistently across
 * UI headers, Jira comments, Confluence footer notes, and the workflow validator.
 */
export function buildPlainVerdictSentence(params: {
  meta: ThesisMeta;
  gateStatus: GateStatus;
  pHurdleMet: number;
  cvar5UpsidePct: number;
  gateProofs: GateRuleProof[];
  openBlockerCount: number;
  staleNodeCount: number;
  acquirerMetrics?: AcquirerMetrics;
}): string {
  const {
    meta,
    gateStatus,
    pHurdleMet,
    cvar5UpsidePct,
    gateProofs,
    acquirerMetrics,
  } = params;
  const pPct = (pHurdleMet * 100).toFixed(0);
  const minPct = (meta.thresholds.minHurdleProbability * 100).toFixed(0);
  const hurdle = meta.thresholds.targetUpsidePct.toFixed(0);
  const cvarStr = `${cvar5UpsidePct >= 0 ? '+' : ''}${cvar5UpsidePct.toFixed(1)}%`;

  const failedRules = gateProofs.filter((p) => p.status === 'fail');
  const warnRules = gateProofs.filter((p) => p.status === 'warn');
  const jiraBlockerRule = gateProofs.find((p) => p.id === 'rule_critical_jira');
  const blockerKeys = jiraBlockerRule?.linkedIssueKeys ?? [];

  if (acquirerMetrics) {
    const rounded5 = Math.round((pHurdleMet * 100) / 5) * 5;
    const irrText =
      acquirerMetrics.baseDealIrr !== null
        ? `${(acquirerMetrics.baseDealIrr * 100).toFixed(1)}% IRR vs ${(acquirerMetrics.hurdleRate * 100).toFixed(1)}% hurdle`
        : `${formatMoneyM(acquirerMetrics.npvToAcquirerM, acquirerMetrics.currencySymbol)} NPV`;

    if (gateStatus === 'CLEARED') {
      return `Clears hurdle: ~${rounded5}% chance of positive NPV (${irrText}), downside case ${cvarStr}, zero open blockers.`;
    }
    if (gateStatus === 'BLOCKED') {
      const reasons: string[] = [];
      if (failedRules.some((r) => r.id === 'rule_hurdle_prob')) {
        reasons.push(
          `~${rounded5}% chance of positive NPV (committee minimum is ${minPct}%)`,
        );
      }
      if (failedRules.some((r) => r.id === 'rule_cvar5')) {
        reasons.push(
          `downside case averages ${cvarStr} (limit is -${meta.thresholds.maxCvar5LossPct.toFixed(0)}%)`,
        );
      }
      if (failedRules.some((r) => r.id === 'rule_critical_jira')) {
        const keyList = blockerKeys.length > 0 ? blockerKeys.join(', ') : 'a critical check';
        reasons.push(`critical diligence ticket ${keyList} is flagged`);
      }
      if (failedRules.some((r) => r.id === 'rule_roic')) {
        reasons.push(
          `Year-3 ROIC (${(acquirerMetrics.year3Roic * 100).toFixed(1)}%) sits below WACC (${(acquirerMetrics.wacc * 100).toFixed(1)}%)`,
        );
      }
      if (failedRules.some((r) => r.id === 'rule_synergy_coverage')) {
        reasons.push('synergies do not cover the premium paid over standalone value');
      }
      return `Approval blocked: ${reasons.join('; ')}.`;
    }
    const cautions: string[] = [];
    if (warnRules.some((r) => r.id === 'rule_hurdle_prob')) {
      cautions.push(
        `~${rounded5}% chance of positive NPV (target is ${(meta.thresholds.driftHurdleProbability * 100).toFixed(0)}%)`,
      );
    }
    if (warnRules.some((r) => r.id === 'rule_cvar5')) {
      cautions.push(`downside case (${cvarStr}) sits near the -${meta.thresholds.maxCvar5LossPct.toFixed(0)}% limit`);
    }
    if (warnRules.some((r) => r.id === 'rule_roic')) {
      cautions.push(`Year-3 ROIC (${(acquirerMetrics.year3Roic * 100).toFixed(1)}%) is tight against WACC (${(acquirerMetrics.wacc * 100).toFixed(1)}%)`);
    }
    if (warnRules.some((r) => r.id === 'rule_synergy_coverage')) {
      cautions.push('synergy coverage is below 100% of premium paid');
    }
    if (warnRules.some((r) => r.id === 'rule_freshness')) {
      cautions.push('some assumptions or diligence checks need refresh');
    }
    if (warnRules.some((r) => r.id === 'rule_critical_jira')) {
      cautions.push(`open flagged diligence item (${blockerKeys.join(', ')})`);
    }
    return `At risk: ${cautions.join('; ') || `~${rounded5}% chance of positive NPV (${irrText})`}.`;
  }

  if (gateStatus === 'CLEARED') {
    return `${pPct}% of scenarios beat the +${hurdle}% offer margin (worst 5% average: ${cvarStr}) with zero open blockers.`;
  }

  if (gateStatus === 'BLOCKED') {
    const reasons: string[] = [];
    if (failedRules.some((r) => r.id === 'rule_hurdle_prob')) {
      reasons.push(
        `only ${pPct}% of scenarios clear the +${hurdle}% hurdle (committee minimum is ${minPct}%)`,
      );
    }
    if (failedRules.some((r) => r.id === 'rule_cvar5')) {
      reasons.push(
        `worst-5% outcomes average ${cvarStr} (limit is -${meta.thresholds.maxCvar5LossPct.toFixed(0)}%)`,
      );
    }
    if (failedRules.some((r) => r.id === 'rule_critical_jira')) {
      const keyList = blockerKeys.length > 0 ? blockerKeys.join(', ') : 'a critical check';
      reasons.push(`critical diligence ticket ${keyList} is flagged`);
    }
    return `Approval blocked: ${reasons.join('; ')}.`;
  }

  // DRIFT / At risk
  const cautions: string[] = [];
  if (warnRules.some((r) => r.id === 'rule_hurdle_prob')) {
    cautions.push(
      `${pPct}% chance of clearing the +${hurdle}% hurdle (target is ${(meta.thresholds.driftHurdleProbability * 100).toFixed(0)}%)`,
    );
  }
  if (warnRules.some((r) => r.id === 'rule_cvar5')) {
    cautions.push(`worst-5% average (${cvarStr}) sits near the -${meta.thresholds.maxCvar5LossPct.toFixed(0)}% floor`);
  }
  if (warnRules.some((r) => r.id === 'rule_freshness')) {
    cautions.push(`some assumptions or diligence checks need refresh`);
  }
  if (warnRules.some((r) => r.id === 'rule_critical_jira')) {
    cautions.push(`open flagged diligence item (${blockerKeys.join(', ')})`);
  }

  return `At risk: ${cautions.join('; ') || `${pPct}% chance of clearing the +${hurdle}% hurdle`}.`;
}

/**
 * Compares any two audit snapshots (typically the latest Committee Review anchor
 * vs current live state) and generates exact input, Jira, and metric diffs.
 */
export function diffAuditSnapshots(
  fromSnapshot: AuditSnapshot,
  toSnapshot: AuditSnapshot,
  graph: ThesisGraph,
): SnapshotDiffResult {
  const pHurdleDeltaPp = round2(
    (toSnapshot.pHurdleMet - fromSnapshot.pHurdleMet) * 100,
  );
  const cvar5DeltaPp = round2(
    toSnapshot.cvar5UpsidePct - fromSnapshot.cvar5UpsidePct,
  );
  const baseUpsideDeltaPct = round2(
    toSnapshot.baseUpsidePct - fromSnapshot.baseUpsidePct,
  );

  const gateTransition =
    fromSnapshot.gateStatus === toSnapshot.gateStatus
      ? `${toSnapshot.gateStatus} (unchanged)`
      : `${fromSnapshot.gateStatus} -> ${toSnapshot.gateStatus}`;

  const nodeByKey = new Map(graph.nodes.map((n) => [n.key, n]));
  const beforeDrivers = fromSnapshot.driverValues ?? {};
  const afterDrivers = toSnapshot.driverValues ?? {};
  const allDriverKeys = Array.from(
    new Set([...Object.keys(beforeDrivers), ...Object.keys(afterDrivers)]),
  );

  const driverChanges: SnapshotDiffResult['driverChanges'] = [];
  for (const key of allDriverKeys) {
    const before = beforeDrivers[key];
    const after = afterDrivers[key];
    const changed =
      (before === undefined && after !== undefined) ||
      (before !== undefined && after === undefined) ||
      (before !== undefined &&
        after !== undefined &&
        Math.abs(after - before) > 1e-6);
    if (changed) {
      const node = nodeByKey.get(key);
      driverChanges.push({
        key,
        label: node?.label ?? key,
        unit: node?.unit ?? 'ratio',
        before: before ?? 0,
        after: after ?? 0,
      });
    }
  }

  const beforeJira = fromSnapshot.jiraStates ?? {};
  const afterJira = toSnapshot.jiraStates ?? {};
  const allIssueKeys = Array.from(
    new Set([...Object.keys(beforeJira), ...Object.keys(afterJira)]),
  );

  const jiraChanges: SnapshotDiffResult['jiraChanges'] = [];
  for (const issueKey of allIssueKeys) {
    const before = beforeJira[issueKey];
    const after = afterJira[issueKey];
    if (before !== after) {
      jiraChanges.push({ issueKey, before, after });
    }
  }

  const summaryParts: string[] = [];
  if (fromSnapshot.gateStatus !== toSnapshot.gateStatus) {
    summaryParts.push(`Gate moved from ${fromSnapshot.gateStatus} to ${toSnapshot.gateStatus}`);
  }
  if (Math.abs(pHurdleDeltaPp) >= 0.1) {
    summaryParts.push(
      `chance of clearing shifted ${pHurdleDeltaPp >= 0 ? '+' : ''}${pHurdleDeltaPp.toFixed(1)} pts`,
    );
  }
  if (Math.abs(cvar5DeltaPp) >= 0.1) {
    summaryParts.push(
      `worst-5% outcomes moved ${cvar5DeltaPp >= 0 ? '+' : ''}${cvar5DeltaPp.toFixed(1)} pts`,
    );
  }
  if (jiraChanges.length > 0) {
    summaryParts.push(
      `${jiraChanges.length} diligence ticket(s) changed status (${jiraChanges.map((j) => j.issueKey).join(', ')})`,
    );
  }
  if (driverChanges.length > 0) {
    summaryParts.push(`${driverChanges.length} model input(s) updated`);
  }

  const plainSummary =
    summaryParts.length > 0
      ? `Since snapshot #${fromSnapshot.sequence}: ${summaryParts.join('; ')}.`
      : `No material change since snapshot #${fromSnapshot.sequence}.`;

  return {
    fromSnapshot,
    toSnapshot,
    pHurdleDeltaPp,
    cvar5DeltaPp,
    baseUpsideDeltaPct,
    gateTransition,
    driverChanges,
    jiraChanges,
    plainSummary,
  };
}
