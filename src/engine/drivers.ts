import type {
  AssumptionNode,
  AssumptionUnit,
  DiligenceImpactLevel,
  DiligenceImpactRules,
  DriverSnapshot,
  JiraDiligenceState,
  ShockDelta,
} from '../shared/types';

export const DEFAULT_DILIGENCE_IMPACT_RULES: DiligenceImpactRules = {
  low: 1.25,
  medium: 1.5,
  high: 2.0,
  staleWideningEnabled: true,
  staleWideningFactor: 1.15,
};

export const DILIGENCE_MULTIPLIERS: Record<JiraDiligenceState, number> = {
  verified: 1.0,
  in_progress: DEFAULT_DILIGENCE_IMPACT_RULES.low,
  overdue: DEFAULT_DILIGENCE_IMPACT_RULES.medium,
  flagged: DEFAULT_DILIGENCE_IMPACT_RULES.high,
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

function defaultImpactLevelForState(
  state: JiraDiligenceState,
): DiligenceImpactLevel | null {
  if (state === 'flagged') return 'high';
  if (state === 'overdue') return 'medium';
  if (state === 'in_progress') return 'low';
  return null;
}

function formatStdDevForUnit(stdDev: number, unit: AssumptionUnit): string {
  if (unit === 'percent') return `${(stdDev * 100).toFixed(1)}%`;
  if (unit === 'bps') return `${Math.round(stdDev * 10000)} bps`;
  if (unit === 'multiple') return `${stdDev.toFixed(2)}x`;
  if (unit === 'currency') return `$${stdDev.toFixed(2)}`;
  if (unit === 'fx_rate') return stdDev.toFixed(2);
  return `${(stdDev * 100).toFixed(1)}%`;
}

export function resolveDriver(
  node: AssumptionNode,
  shocks: ShockDelta[] = [],
  nowMs: number = Date.now(),
  diligenceRules?: DiligenceImpactRules,
): ResolvedDriver {
  const rules: DiligenceImpactRules = diligenceRules ?? DEFAULT_DILIGENCE_IMPACT_RULES;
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
  const impactReasons: string[] = [];

  for (const binding of node.jiraBindings) {
    const level =
      binding.diligenceState === 'verified'
        ? null
        : (binding.impactLevel ?? defaultImpactLevelForState(binding.diligenceState));
    const ruleMult = level ? rules[level] : 1.0;
    const bindingMult =
      binding.diligenceState === 'verified'
        ? 1.0
        : binding.impactLevel !== undefined
          ? ruleMult
          : binding.varianceMultiplier && binding.varianceMultiplier > 0
            ? binding.varianceMultiplier
            : ruleMult;

    if (bindingMult > 1.0) {
      varianceMultiplier *= bindingMult;
      const levelWord = level ?? 'custom';
      impactReasons.push(`${binding.issueKey} (${levelWord} impact, ${bindingMult.toFixed(2)}x)`);
    }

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
  if (stale && rules.staleWideningEnabled && rules.staleWideningFactor > 1.0) {
    varianceMultiplier *= rules.staleWideningFactor;
    impactReasons.push(
      `past review window (${rules.staleWideningFactor.toFixed(2)}x)`,
    );
  }

  varianceMultiplier = Math.min(
    MAX_VARIANCE_MULTIPLIER,
    Math.max(1.0, varianceMultiplier),
  );

  const shockedValue = clampNodeValue(node, value);
  const effectiveStdDev = Math.max(0, node.stdDev * varianceMultiplier);

  const impactExplanation =
    impactReasons.length > 0 && node.stdDev > 0
      ? `${impactReasons.join(', ')}: widened range from +/-${formatStdDevForUnit(node.stdDev, node.unit)} to +/-${formatStdDevForUnit(effectiveStdDev, node.unit)}`
      : undefined;

  const snapshot: DriverSnapshot = {
    key: node.key,
    label: node.label,
    baseValue: node.baseValue,
    shockedValue,
    baseStdDev: node.stdDev,
    effectiveStdDev,
    varianceMultiplier: Number(varianceMultiplier.toFixed(4)),
    isStale: stale,
    flaggedIssueKeys,
    impactExplanation,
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
  diligenceRules?: DiligenceImpactRules,
): ResolvedDriver[] {
  return nodes.map((node) => resolveDriver(node, shocks, nowMs, diligenceRules));
}
