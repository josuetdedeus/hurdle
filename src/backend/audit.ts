import { createHash } from 'node:crypto';
import type {
  AuditSnapshot,
  AuditVerificationResult,
  GateStatus,
  JiraDiligenceState,
  ShockDelta,
  SimulationResult,
  ThesisGraph,
  TriggerSource,
} from '../shared/types';

export const GENESIS_PREV_HASH = '0'.repeat(64);

export type SafeActorRole =
  | 'Analyst'
  | 'Committee reviewer'
  | 'Jira automation'
  | 'Rovo assistant'
  | 'System';

/**
 * Replaces any caller identifier, Atlassian accountId, email, or free-text string
 * with a closed, non-personal role enum before persisting to Forge KVS so Hurdle
 * stores zero personal data.
 */
export function sanitizeActorReference(raw?: string): SafeActorRole {
  const trimmed = (raw ?? '').trim();
  if (!trimmed) return 'Analyst';
  const lower = trimmed.toLowerCase();
  if (lower.includes('rovo') || lower.includes('mcp') || lower.includes('assistant')) {
    return 'Rovo assistant';
  }
  if (
    lower.includes('jira') ||
    lower.includes('trigger') ||
    lower.includes('automation') ||
    lower.includes('validator')
  ) {
    return 'Jira automation';
  }
  if (
    lower.includes('committee') ||
    lower.includes('chair') ||
    lower.includes('override') ||
    lower.includes('reviewer')
  ) {
    return 'Committee reviewer';
  }
  if (lower === 'system' || lower === 'demo' || lower.includes('seed')) {
    return 'System';
  }
  if (lower === 'analyst' || lower === 'user') {
    return 'Analyst';
  }
  // Never persist arbitrary strings, names, emails, or accountIds: default to a closed role
  return 'Committee reviewer';
}

/**
 * Deterministic canonical JSON serializer with recursively sorted keys.
 * Ensures identical audit payloads always yield identical SHA-256 digests
 * regardless of JavaScript object property insertion order.
 */
export function canonicalizeJson(value: unknown): string {
  if (value === null || value === undefined) {
    return 'null';
  }
  if (typeof value === 'number') {
    if (!Number.isFinite(value)) {
      return 'null';
    }
    return JSON.stringify(Object.is(value, -0) ? 0 : value);
  }
  if (typeof value !== 'object') {
    return JSON.stringify(value);
  }
  if (Array.isArray(value)) {
    return `[${value.map((item) => canonicalizeJson(item)).join(',')}]`;
  }

  const record = value as Record<string, unknown>;
  const keys = Object.keys(record)
    .filter((k) => record[k] !== undefined)
    .sort();
  const pairs = keys.map(
    (k) => `${JSON.stringify(k)}:${canonicalizeJson(record[k])}`,
  );
  return `{${pairs.join(',')}}`;
}

export interface AuditHashPayload {
  thesisId: string;
  timestamp: string;
  sequence: number;
  prevHash: string;
  triggerSource: TriggerSource;
  actor: string;
  summary: string;
  gateStatus: GateStatus;
  prevGateStatus?: GateStatus;
  pHurdleMet: number;
  cvar5UpsidePct: number;
  baseUpsidePct: number;
  appliedShocks: ShockDelta[];
  isCommitteeReview?: boolean;
  reviewLabel?: string;
  driverValues?: Record<string, number>;
  jiraStates?: Record<string, JiraDiligenceState>;
  openBlockerKeys?: string[];
}

export function extractAuditHashPayload(
  snapshot: AuditHashPayload,
): AuditHashPayload {
  return {
    thesisId: snapshot.thesisId,
    timestamp: snapshot.timestamp,
    sequence: snapshot.sequence,
    prevHash: snapshot.prevHash,
    triggerSource: snapshot.triggerSource,
    actor: snapshot.actor,
    summary: snapshot.summary,
    gateStatus: snapshot.gateStatus,
    ...(snapshot.prevGateStatus !== undefined
      ? { prevGateStatus: snapshot.prevGateStatus }
      : {}),
    pHurdleMet: snapshot.pHurdleMet,
    cvar5UpsidePct: snapshot.cvar5UpsidePct,
    baseUpsidePct: snapshot.baseUpsidePct,
    appliedShocks: snapshot.appliedShocks.map((s) => ({
      nodeKey: s.nodeKey,
      delta: s.delta,
      mode: s.mode,
    })),
    ...(snapshot.isCommitteeReview !== undefined
      ? { isCommitteeReview: snapshot.isCommitteeReview }
      : {}),
    ...(snapshot.reviewLabel !== undefined
      ? { reviewLabel: snapshot.reviewLabel }
      : {}),
    ...(snapshot.driverValues !== undefined
      ? { driverValues: snapshot.driverValues }
      : {}),
    ...(snapshot.jiraStates !== undefined
      ? { jiraStates: snapshot.jiraStates }
      : {}),
    ...(snapshot.openBlockerKeys !== undefined
      ? { openBlockerKeys: snapshot.openBlockerKeys }
      : {}),
  };
}

export function computeAuditHash(payload: AuditHashPayload): string {
  const canonical = canonicalizeJson(extractAuditHashPayload(payload));
  return createHash('sha256').update(canonical, 'utf8').digest('hex');
}

export interface CreateAuditSnapshotInput {
  thesisId: string;
  result: SimulationResult;
  graph?: ThesisGraph;
  previousSnapshot?: AuditSnapshot;
  triggerSource: TriggerSource;
  actor: string;
  summary: string;
  timestamp?: string;
  isCommitteeReview?: boolean;
  reviewLabel?: string;
}

export function createAuditSnapshot(
  input: CreateAuditSnapshotInput,
): AuditSnapshot {
  const sequence = input.previousSnapshot
    ? input.previousSnapshot.sequence + 1
    : 1;
  const prevHash = input.previousSnapshot
    ? input.previousSnapshot.hash
    : GENESIS_PREV_HASH;
  const timestamp = input.timestamp ?? input.result.computedAt;
  const prevGateStatus = input.previousSnapshot?.gateStatus;

  const driverValues: Record<string, number> = {};
  for (const d of input.result.drivers) {
    driverValues[d.key] = d.shockedValue;
  }

  let jiraStates: Record<string, JiraDiligenceState> | undefined;
  let openBlockerKeys: string[] | undefined;
  if (input.graph) {
    jiraStates = {};
    const blockers = new Set<string>();
    for (const node of input.graph.nodes) {
      for (const b of node.jiraBindings) {
        jiraStates[b.issueKey.toUpperCase()] = b.diligenceState;
        if (b.diligenceState === 'flagged' && b.isCritical) {
          blockers.add(b.issueKey.toUpperCase());
        }
      }
    }
    openBlockerKeys = Array.from(blockers).sort();
  }

  const hashPayload: AuditHashPayload = {
    thesisId: input.thesisId,
    timestamp,
    sequence,
    prevHash,
    triggerSource: input.triggerSource,
    actor: sanitizeActorReference(input.actor),
    summary: input.summary,
    gateStatus: input.result.gateStatus,
    ...(prevGateStatus !== undefined ? { prevGateStatus } : {}),
    pHurdleMet: input.result.pHurdleMet,
    cvar5UpsidePct: input.result.cvar5UpsidePct,
    baseUpsidePct: input.result.baseUpsidePct,
    appliedShocks: input.result.appliedShocks,
    ...(input.isCommitteeReview ? { isCommitteeReview: true } : {}),
    ...(input.reviewLabel ? { reviewLabel: input.reviewLabel } : {}),
    ...(Object.keys(driverValues).length > 0 ? { driverValues } : {}),
    ...(jiraStates && Object.keys(jiraStates).length > 0 ? { jiraStates } : {}),
    ...(openBlockerKeys !== undefined ? { openBlockerKeys } : {}),
  };

  const hash = computeAuditHash(hashPayload);

  return {
    id: `aud-${input.thesisId}-${sequence}-${hash.slice(0, 8)}`,
    ...hashPayload,
    hash,
  };
}

/**
 * Verifies the cryptographic integrity of an ordered SHA-256 audit chain.
 * Detects any altered metric, reordered snapshot, dropped entry, or broken hash link.
 */
export function verifyAuditChain(
  snapshots: AuditSnapshot[],
  expectedAnchorPrevHash: string = GENESIS_PREV_HASH,
): AuditVerificationResult {
  if (snapshots.length === 0) {
    return {
      valid: true,
      checkedCount: 0,
      headHash: null,
    };
  }

  for (let i = 0; i < snapshots.length; i++) {
    const snap = snapshots[i];
    const expectedPrevHash =
      i === 0 ? expectedAnchorPrevHash : snapshots[i - 1].hash;

    if (i === 0 && snap.sequence === 1 && snap.prevHash !== GENESIS_PREV_HASH) {
      return {
        valid: false,
        checkedCount: i + 1,
        headHash: snapshots[snapshots.length - 1].hash,
        brokenAtSequence: snap.sequence,
        reason: `Genesis snapshot #1 prevHash does not match zero anchor.`,
      };
    }

    if (i > 0 && snap.sequence !== snapshots[i - 1].sequence + 1) {
      return {
        valid: false,
        checkedCount: i + 1,
        headHash: snapshots[snapshots.length - 1].hash,
        brokenAtSequence: snap.sequence,
        reason: `Sequence gap detected between #${snapshots[i - 1].sequence} and #${snap.sequence}.`,
      };
    }

    if (snap.prevHash !== expectedPrevHash) {
      return {
        valid: false,
        checkedCount: i + 1,
        headHash: snapshots[snapshots.length - 1].hash,
        brokenAtSequence: snap.sequence,
        reason: `Broken hash link at snapshot #${snap.sequence}: prevHash does not match prior snapshot hash.`,
      };
    }

    const recomputed = computeAuditHash(snap);
    if (recomputed !== snap.hash) {
      return {
        valid: false,
        checkedCount: i + 1,
        headHash: snapshots[snapshots.length - 1].hash,
        brokenAtSequence: snap.sequence,
        reason: `Tampering detected at snapshot #${snap.sequence}: stored SHA-256 digest does not match payload.`,
      };
    }
  }

  return {
    valid: true,
    checkedCount: snapshots.length,
    headHash: snapshots[snapshots.length - 1].hash,
  };
}
