import type {
  AssumptionNode,
  DriverSnapshot,
  JiraDiligenceState,
  ShockDelta,
} from '../shared/types';

export const DILIGENCE_MULTIPLIERS: Record<JiraDiligenceState, number> = {
  verified: 1.0,
  in_progress: 1.25,
  overdue: 1.5,
  flagged: 2.0,
};

export const MAX_VARIANCE_MULTIPLIER = 2.5;
export const STALENESS_VARIANCE_BUMP = 1.15;

export interface ResolvedDriver {
  node: AssumptionNode;
  snapshot: DriverSnapshot;
  shockedValue: number;
  effectiveStdDev: number;
  varianceMultiplier: number;
  isStale: boolean;
  criticalFlaggedIssueKeys: string[];
  nonCriticalFlaggedIssueKeys: string[];
  overdueIssueKeys: string[];
}

export function clampNodeValue(node: AssumptionNode, value: number): number {
  let out = Number.isFinite(value) ? value : node.baseValue;
  if (node.minValue !== undefined && out < node.minValue) {
    out = node.minValue;
  }
  if (node.maxValue !== undefined && out > node.maxValue) {
    out = node.maxValue;
  }
  return out;
}

export function isNodeStale(node: AssumptionNode, nowMs: number): boolean {
  const verifiedMs = Date.parse(node.lastVerifiedAt);
  if (!Number.isFinite(verifiedMs)) {
    return true;
  }
  const ageDays = (nowMs - verifiedMs) / (1000 * 60 * 60 * 24);
  return ageDays > node.ttlDays;
}

export function resolveDriver(
  node: AssumptionNode,
  shocks: ShockDelta[] = [],
  nowMs: number = Date.now(),
): ResolvedDriver {
  let value = node.baseValue;

  for (const shock of shocks) {
    if (shock.nodeKey !== node.key) {
      continue;
    }
    if (shock.mode === 'absolute') {
      value += shock.delta;
    } else if (shock.mode === 'relative_pct') {
      value = value * (1 + shock.delta / 100);
    }
  }

  let varianceMultiplier = 1.0;
  let totalHaircutWeight = 0;
  const flaggedIssueKeys: string[] = [];
  const criticalFlaggedIssueKeys: string[] = [];
  const nonCriticalFlaggedIssueKeys: string[] = [];
  const overdueIssueKeys: string[] = [];

  for (const binding of node.jiraBindings) {
    const bindingMult =
      binding.varianceMultiplier && binding.varianceMultiplier > 0
        ? binding.varianceMultiplier
        : DILIGENCE_MULTIPLIERS[binding.diligenceState];

    varianceMultiplier *= Math.max(1.0, bindingMult);

    if (binding.diligenceState === 'flagged') {
      flaggedIssueKeys.push(binding.issueKey);
      if (binding.isCritical) {
        criticalFlaggedIssueKeys.push(binding.issueKey);
      } else {
        nonCriticalFlaggedIssueKeys.push(binding.issueKey);
      }
      if (binding.downsideHaircutPct && binding.downsideHaircutPct > 0) {
        totalHaircutWeight += binding.downsideHaircutPct / 100;
      }
    } else if (binding.diligenceState === 'overdue') {
      overdueIssueKeys.push(binding.issueKey);
    }
  }

  if (totalHaircutWeight > 0) {
    const cappedWeight = Math.min(1.0, totalHaircutWeight);
    value += cappedWeight * (node.downsideValue - node.baseValue);
  }

  const stale = isNodeStale(node, nowMs);
  if (stale) {
    varianceMultiplier *= STALENESS_VARIANCE_BUMP;
  }

  varianceMultiplier = Math.min(
    MAX_VARIANCE_MULTIPLIER,
    Math.max(1.0, varianceMultiplier),
  );

  const shockedValue = clampNodeValue(node, value);
  const effectiveStdDev = Math.max(0, node.stdDev * varianceMultiplier);

  const snapshot: DriverSnapshot = {
    key: node.key,
    label: node.label,
    baseValue: node.baseValue,
    shockedValue,
    effectiveStdDev,
    varianceMultiplier: Number(varianceMultiplier.toFixed(4)),
    isStale: stale,
    flaggedIssueKeys,
  };

  return {
    node,
    snapshot,
    shockedValue,
    effectiveStdDev,
    varianceMultiplier,
    isStale: stale,
    criticalFlaggedIssueKeys,
    nonCriticalFlaggedIssueKeys,
    overdueIssueKeys,
  };
}

export function resolveDrivers(
  nodes: AssumptionNode[],
  shocks: ShockDelta[] = [],
  nowMs: number = Date.now(),
): ResolvedDriver[] {
  return nodes.map((node) => resolveDriver(node, shocks, nowMs));
}
