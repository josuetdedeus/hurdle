import type {
  AcquirerMetrics,
  GateRuleProof,
  GateStatus,
  GateThresholds,
} from '../shared/types';
import type { ResolvedDriver } from './drivers';

export interface GateEvaluationInput {
  thresholds: GateThresholds;
  pHurdleMet: number;
  cvar5UpsidePct: number;
  drivers: ResolvedDriver[];
  acquirerMetrics?: AcquirerMetrics;
}

export interface GateEvaluationResult {
  gateStatus: GateStatus;
  gateProofs: GateRuleProof[];
  openBlockerCount: number;
  staleNodeCount: number;
}

function uniqueKeys(keys: string[]): string[] {
  return Array.from(new Set(keys));
}

/**
 * Deterministic Investment Committee Ship Gate state machine.
 * Evaluates four auditable rules with zero black-box weighting:
 *   1. Probability of clearing the return hurdle P(Hurdle Met)
 *   2. Expected Shortfall tail risk budget (CVaR 5%)
 *   3. Critical Jira due-diligence blockers
 *   4. Assumption freshness (TTL) and overdue diligence items
 */
export function evaluateGate(input: GateEvaluationInput): GateEvaluationResult {
  const { thresholds, pHurdleMet, cvar5UpsidePct, drivers, acquirerMetrics } = input;

  const criticalFlagged = uniqueKeys(
    drivers.flatMap((d) => d.criticalFlaggedIssueKeys),
  );
  const nonCriticalFlagged = uniqueKeys(
    drivers.flatMap((d) => d.nonCriticalFlaggedIssueKeys),
  );
  const overdueIssues = uniqueKeys(drivers.flatMap((d) => d.overdueIssueKeys));
  const staleNodes = drivers.filter((d) => d.isStale);

  const proofs: GateRuleProof[] = [];

  // Rule 1: Hurdle Probability (NPV > 0 / IRR > Hurdle for ma_acquirer)
  const pPct = pHurdleMet * 100;
  const minPct = thresholds.minHurdleProbability * 100;
  const driftPct = thresholds.driftHurdleProbability * 100;
  let probStatus: 'pass' | 'warn' | 'fail' = 'pass';
  const metricPhrase = acquirerMetrics
    ? `positive NPV (IRR > ${(acquirerMetrics.hurdleRate * 100).toFixed(1)}% hurdle)`
    : `+${thresholds.targetUpsidePct.toFixed(1)}% margin`;
  let probDetail = `Clears committee target (>= ${driftPct.toFixed(0)}%) for ${metricPhrase}.`;

  if (pHurdleMet < thresholds.minHurdleProbability) {
    probStatus = 'fail';
    probDetail = `Below committee minimum (${Math.round(pPct)}% < ${minPct.toFixed(0)}%) for ${metricPhrase}. Deal blocked.`;
  } else if (pHurdleMet < thresholds.driftHurdleProbability) {
    probStatus = 'warn';
    probDetail = `Inside At risk band (${minPct.toFixed(0)}% to ${driftPct.toFixed(0)}%). Review required before approval.`;
  }

  proofs.push({
    id: 'rule_hurdle_prob',
    label: acquirerMetrics
      ? 'Chance NPV is positive'
      : `P(Upside >= +${thresholds.targetUpsidePct.toFixed(0)}%)`,
    status: probStatus,
    actualText: `${Math.round(pPct)}%`,
    thresholdText: `>= ${driftPct.toFixed(0)}% (Blocked < ${minPct.toFixed(0)}%)`,
    detail: probDetail,
  });

  // Rule 2: Downside Case (Worst-5% average / CVaR 5%)
  const cvarFloor = -Math.abs(thresholds.maxCvar5LossPct);
  const warnBuffer =
    thresholds.cvarWarningBufferPct !== undefined &&
    Number.isFinite(thresholds.cvarWarningBufferPct)
      ? Math.max(1, Math.min(25, thresholds.cvarWarningBufferPct))
      : 10.0;
  const cvarWarnFloor = cvarFloor + warnBuffer;
  let cvarStatus: 'pass' | 'warn' | 'fail' = 'pass';
  let cvarDetail = `Average outcome across worst 5% of scenarios (${cvar5UpsidePct.toFixed(1)}%) stays within committee limit (${cvarFloor.toFixed(1)}%).`;

  if (cvar5UpsidePct < cvarFloor) {
    cvarStatus = 'fail';
    cvarDetail = `Downside case (${cvar5UpsidePct.toFixed(1)}%) breaches committee loss limit (${cvarFloor.toFixed(1)}%).`;
  } else if (cvar5UpsidePct < cvarWarnFloor) {
    cvarStatus = 'warn';
    cvarDetail = `Downside case (${cvar5UpsidePct.toFixed(1)}%) sits within ${warnBuffer.toFixed(0)} points of loss limit (${cvarFloor.toFixed(1)}%).`;
  }

  proofs.push({
    id: 'rule_cvar5',
    label: 'Downside case (worst 5% average)',
    status: cvarStatus,
    actualText: `${cvar5UpsidePct >= 0 ? '+' : ''}${cvar5UpsidePct.toFixed(1)}%`,
    thresholdText: `>= ${cvarFloor.toFixed(1)}%`,
    detail: cvarDetail,
  });

  // Optional Acquirer Rule: Year-3 ROIC vs WACC
  if (acquirerMetrics && thresholds.minRoicSpreadBps !== undefined) {
    const spreadBps = Math.round(acquirerMetrics.year3RoicSpreadVsWacc * 10000);
    const minSpread = thresholds.minRoicSpreadBps;
    let roicStatus: 'pass' | 'warn' | 'fail' = 'pass';
    if (spreadBps < minSpread) {
      roicStatus = spreadBps < minSpread - 100 ? 'fail' : 'warn';
    }
    proofs.push({
      id: 'rule_roic',
      label: 'Year-3 ROIC vs WACC',
      status: roicStatus,
      actualText: `${(acquirerMetrics.year3Roic * 100).toFixed(1)}% vs ${(acquirerMetrics.wacc * 100).toFixed(1)}%`,
      thresholdText: `>= WACC ${minSpread >= 0 ? '+' : ''}${minSpread} bps`,
      detail:
        roicStatus === 'pass'
          ? `Year-3 deal ROIC (${(acquirerMetrics.year3Roic * 100).toFixed(1)}%) exceeds cost of capital (${(acquirerMetrics.wacc * 100).toFixed(1)}%).`
          : `Year-3 deal ROIC (${(acquirerMetrics.year3Roic * 100).toFixed(1)}%) trails target spread over WACC (${(acquirerMetrics.wacc * 100).toFixed(1)}%).`,
    });
  }

  // Optional Acquirer Rule: Synergy Coverage of Premium Paid
  if (
    acquirerMetrics &&
    thresholds.minSynergyCoverageRatio !== undefined &&
    acquirerMetrics.premiumPaidM > 0
  ) {
    const cov = acquirerMetrics.synergyCoverageRatio ?? 0;
    const minCov = thresholds.minSynergyCoverageRatio;
    let synStatus: 'pass' | 'warn' | 'fail' = 'pass';
    if (cov < minCov) {
      synStatus = cov < minCov * 0.8 ? 'fail' : 'warn';
    }
    proofs.push({
      id: 'rule_synergy_coverage',
      label: 'Synergy coverage of premium',
      status: synStatus,
      actualText: `${Math.round(cov * 100)}%`,
      thresholdText: `>= ${Math.round(minCov * 100)}% of premium paid`,
      detail: acquirerMetrics.synergyCoverageSentence,
    });
  }

  // Rule 3: Critical Jira Diligence Blockers
  let jiraStatus: 'pass' | 'warn' | 'fail' = 'pass';
  let jiraDetail = 'Zero flagged Jira due-diligence blockers linked to model assumptions.';
  let jiraKeys: string[] | undefined;

  if (thresholds.blockOnCriticalJira && criticalFlagged.length > 0) {
    jiraStatus = 'fail';
    jiraKeys = criticalFlagged;
    jiraDetail = `${criticalFlagged.length} critical Jira diligence issue(s) flagged (${criticalFlagged.join(', ')}), widening assumption variance and locking approval.`;
  } else if (criticalFlagged.length > 0 || nonCriticalFlagged.length > 0) {
    jiraStatus = 'warn';
    jiraKeys = uniqueKeys([...criticalFlagged, ...nonCriticalFlagged]);
    jiraDetail = `${jiraKeys.length} Jira diligence issue(s) flagged (${jiraKeys.join(', ')}).`;
  }

  proofs.push({
    id: 'rule_critical_jira',
    label: 'Critical Jira Diligence Gate',
    status: jiraStatus,
    actualText:
      criticalFlagged.length > 0
        ? `${criticalFlagged.length} critical flagged`
        : nonCriticalFlagged.length > 0
          ? `${nonCriticalFlagged.length} non-critical flagged`
          : '0 blockers',
    thresholdText: thresholds.blockOnCriticalJira
      ? '0 critical flagged'
      : 'Advisory only',
    detail: jiraDetail,
    linkedIssueKeys: jiraKeys,
  });

  // Rule 4: Assumption Freshness & Overdue Checks
  const hasFreshnessIssue = staleNodes.length > 0 || overdueIssues.length > 0;
  const freshnessParts: string[] = [];
  if (staleNodes.length > 0) {
    freshnessParts.push(`${staleNodes.length} expired assumption(s)`);
  }
  if (overdueIssues.length > 0) {
    freshnessParts.push(`${overdueIssues.length} overdue Jira check(s)`);
  }

  proofs.push({
    id: 'rule_freshness',
    label: 'Evidence freshness',
    status: hasFreshnessIssue ? 'warn' : 'pass',
    actualText: hasFreshnessIssue ? freshnessParts.join(', ') : 'All current',
    thresholdText: '0 stale, 0 overdue',
    detail: hasFreshnessIssue
      ? `Items past their review window or due date: ${freshnessParts.join(' and ')}.`
      : 'All assumptions verified within their review window and all Jira diligence checks on schedule.',
    linkedIssueKeys: overdueIssues.length > 0 ? overdueIssues : undefined,
  });

  let gateStatus: GateStatus = 'CLEARED';
  if (proofs.some((p) => p.status === 'fail')) {
    gateStatus = 'BLOCKED';
  } else if (proofs.some((p) => p.status === 'warn')) {
    gateStatus = 'DRIFT';
  }

  return {
    gateStatus,
    gateProofs: proofs,
    openBlockerCount: criticalFlagged.length + nonCriticalFlagged.length,
    staleNodeCount: staleNodes.length,
  };
}
