import type {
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
  const { thresholds, pHurdleMet, cvar5UpsidePct, drivers } = input;

  const criticalFlagged = uniqueKeys(
    drivers.flatMap((d) => d.criticalFlaggedIssueKeys),
  );
  const nonCriticalFlagged = uniqueKeys(
    drivers.flatMap((d) => d.nonCriticalFlaggedIssueKeys),
  );
  const overdueIssues = uniqueKeys(drivers.flatMap((d) => d.overdueIssueKeys));
  const staleNodes = drivers.filter((d) => d.isStale);

  const proofs: GateRuleProof[] = [];

  // Rule 1: Hurdle Probability
  const pPct = pHurdleMet * 100;
  const minPct = thresholds.minHurdleProbability * 100;
  const driftPct = thresholds.driftHurdleProbability * 100;
  let probStatus: 'pass' | 'warn' | 'fail' = 'pass';
  let probDetail = `Clears IC conviction threshold (>= ${driftPct.toFixed(0)}%) for >= +${thresholds.targetUpsidePct.toFixed(1)}% upside.`;

  if (pHurdleMet < thresholds.minHurdleProbability) {
    probStatus = 'fail';
    probDetail = `Breaches minimum IC hurdle probability (${pPct.toFixed(1)}% < ${minPct.toFixed(0)}%). Deal blocked.`;
  } else if (pHurdleMet < thresholds.driftHurdleProbability) {
    probStatus = 'warn';
    probDetail = `Inside drift zone (${minPct.toFixed(0)}% to ${driftPct.toFixed(0)}%). Review required before shipping.`;
  }

  proofs.push({
    id: 'rule_hurdle_prob',
    label: `P(Upside >= +${thresholds.targetUpsidePct.toFixed(0)}%)`,
    status: probStatus,
    actualText: `${pPct.toFixed(1)}%`,
    thresholdText: `>= ${driftPct.toFixed(0)}% (Block < ${minPct.toFixed(0)}%)`,
    detail: probDetail,
  });

  // Rule 2: CVaR 5% Tail Loss Budget
  const cvarFloor = -Math.abs(thresholds.maxCvar5LossPct);
  const cvarWarnFloor = cvarFloor + 3.0;
  let cvarStatus: 'pass' | 'warn' | 'fail' = 'pass';
  let cvarDetail = `Average loss in worst 5% of scenarios (${cvar5UpsidePct.toFixed(1)}%) is within risk limit (${cvarFloor.toFixed(1)}%).`;

  if (cvar5UpsidePct < cvarFloor) {
    cvarStatus = 'fail';
    cvarDetail = `Worst-5% tail loss (${cvar5UpsidePct.toFixed(1)}%) breaches IC loss budget (${cvarFloor.toFixed(1)}%).`;
  } else if (cvar5UpsidePct < cvarWarnFloor) {
    cvarStatus = 'warn';
    cvarDetail = `Tail risk (${cvar5UpsidePct.toFixed(1)}%) is within 3 pts of loss limit (${cvarFloor.toFixed(1)}%).`;
  }

  proofs.push({
    id: 'rule_cvar5',
    label: 'Tail Risk Budget (CVaR 5%)',
    status: cvarStatus,
    actualText: `${cvar5UpsidePct >= 0 ? '+' : ''}${cvar5UpsidePct.toFixed(1)}%`,
    thresholdText: `>= ${cvarFloor.toFixed(1)}%`,
    detail: cvarDetail,
  });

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
    label: 'Evidence Freshness & SLA',
    status: hasFreshnessIssue ? 'warn' : 'pass',
    actualText: hasFreshnessIssue ? freshnessParts.join(', ') : 'All current',
    thresholdText: '0 stale, 0 overdue',
    detail: hasFreshnessIssue
      ? `Stale or overdue items add a 1.15x-1.50x variance penalty: ${freshnessParts.join(' and ')}.`
      : 'All assumptions verified within TTL and all Jira diligence checks on schedule.',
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
