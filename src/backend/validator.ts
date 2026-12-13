import type { GateStatus } from '../shared/types';
import { HurdleOrchestrator } from './orchestrator';

export interface WorkflowValidatorEvent {
  issue?: {
    id?: string;
    key?: string;
  };
  transition?: {
    id?: string;
    name?: string;
    from_status?: string;
    to_status?: string;
  };
  configuration?: Record<string, unknown>;
}

export interface WorkflowValidatorResponse {
  result: boolean;
  errorMessage?: string;
}

export function humanGateStatusLabel(status: GateStatus): string {
  if (status === 'CLEARED') return 'Clears hurdle';
  if (status === 'DRIFT') return 'At risk';
  return 'Blocked';
}

const NON_APPROVAL_STATUS_RE =
  /\b(disapproved?|not\s+approved|unapproved|rejected?|declined?|to\s*do|backlog|open|in\s+progress|in\s+review|reopen(?:ed)?|blocked|flagged|on\s+hold|cancel(?:led|ed)?)\b/i;

const APPROVAL_STATUS_RE =
  /\b(done|approved?|closed?|complete(?:d)?|resolved?|ready\s+for\s+close|sign[\s-]?off|signed\s+off|cleared)\b/i;

/**
 * Determines whether a Jira workflow transition targets an approval/completion
 * status. Backward or non-approval transitions (for example moving a blocked
 * ticket back to In Progress or Rejected/Disapproved) always pass untouched.
 */
export function isApprovalTransitionTarget(
  transition?: WorkflowValidatorEvent['transition'],
): boolean {
  const toStatus = transition?.to_status?.trim();
  const transName = transition?.name?.trim();
  if (!toStatus && !transName) {
    // Transition metadata omitted: enforce gate on the deal's IC ticket
    return true;
  }
  if (toStatus) {
    if (NON_APPROVAL_STATUS_RE.test(toStatus)) return false;
    if (APPROVAL_STATUS_RE.test(toStatus)) return true;
  }
  if (transName) {
    if (NON_APPROVAL_STATUS_RE.test(transName)) return false;
    if (APPROVAL_STATUS_RE.test(transName)) return true;
  }
  return false;
}

async function safeRecordHeartbeat(
  orchestrator: HurdleOrchestrator,
  issueKey: string,
  entry: Parameters<HurdleOrchestrator['store']['recordValidatorHeartbeat']>[0],
): Promise<void> {
  try {
    await orchestrator.store.recordValidatorHeartbeat(entry);
  } catch (hbErr) {
    console.warn(
      `[Hurdle] Failed to record validator heartbeat on ${issueKey} (gate decision preserved):`,
      hbErr instanceof Error ? hbErr.message : String(hbErr),
    );
  }
}

/**
 * Forge `jira:workflowValidator` function handler.
 * Security & reliability guarantees:
 *   1. Reads enforcement truth strictly from app-owned Forge KVS (never editable Jira issue properties).
 *   2. Pass-through (`result: true`) for all non-deal issues, child diligence tickets, and non-approval/backward transitions.
 *   3. Computes the gate decision FIRST and logs heartbeat AFTER inside an isolated try/catch so a logging write failure can NEVER allow a Blocked deal.
 *   4. Honors a logged Committee Override strictly for the exact snapshot hash it was recorded against.
 */
export async function validateDealApprovalTransition(
  event: WorkflowValidatorEvent,
  orchestrator: HurdleOrchestrator = new HurdleOrchestrator(),
): Promise<WorkflowValidatorResponse> {
  const rawKey = event?.issue?.key;
  if (!rawKey) {
    return { result: true };
  }

  // Allow backward or non-approval transitions (To Do, In Progress, Rejected, Disapproved, etc.)
  if (!isApprovalTransitionTarget(event?.transition)) {
    return { result: true };
  }

  const issueKey = rawKey.toUpperCase();
  const nowIso = new Date().toISOString();

  let decision: WorkflowValidatorResponse = { result: true };
  let heartbeatEntry:
    | Parameters<HurdleOrchestrator['store']['recordValidatorHeartbeat']>[0]
    | null = null;

  try {
    const thesisId = await orchestrator.store.findThesisIdByIssue(issueKey);
    if (!thesisId) {
      return { result: true };
    }

    const [meta, latest, trail] = await Promise.all([
      orchestrator.store.getMeta(thesisId),
      orchestrator.store.getLatestResult(thesisId),
      orchestrator.store.getAuditTrail(thesisId),
    ]);

    if (!meta || !latest) {
      return { result: true };
    }

    // Only enforce approval blocking on the deal's primary IC Approval ticket
    if (!meta.icIssueKey || meta.icIssueKey.toUpperCase() !== issueKey) {
      return { result: true };
    }

    const headAudit = trail[trail.length - 1];

    // Honor Committee Override only if it matches the exact current snapshot hash
    if (
      latest.gateStatus === 'BLOCKED' &&
      meta.activeOverride &&
      headAudit &&
      meta.activeOverride.snapshotHash === headAudit.hash
    ) {
      const msg = `Committee override honored for snapshot #${headAudit.sequence}: ${meta.activeOverride.reason}`;
      decision = { result: true };
      heartbeatEntry = {
        lastCheckedAt: nowIso,
        lastIssueKey: issueKey,
        lastResult: 'override_allowed',
        lastMessage: msg,
      };
    } else if (latest.gateStatus === 'BLOCKED') {
      const pPct = (latest.pHurdleMet * 100).toFixed(0);
      const minPct = (meta.thresholds.minHurdleProbability * 100).toFixed(0);
      const hurdle = meta.thresholds.targetUpsidePct.toFixed(0);
      const blockerRule = latest.gateProofs.find(
        (p) => p.id === 'rule_critical_jira' && p.status === 'fail',
      );
      const blockerKeys = blockerRule?.linkedIssueKeys ?? [];

      const parts: string[] = [];
      if (latest.pHurdleMet < meta.thresholds.minHurdleProbability) {
        parts.push(
          `${pPct}% of scenarios clear the +${hurdle}% hurdle; committee requires ${minPct}%.`,
        );
      }
      if (latest.cvar5UpsidePct < -Math.abs(meta.thresholds.maxCvar5LossPct)) {
        parts.push(
          `Worst-5% outcomes average ${latest.cvar5UpsidePct.toFixed(1)}% (limit: -${meta.thresholds.maxCvar5LossPct.toFixed(0)}%).`,
        );
      }
      if (blockerKeys.length > 0) {
        parts.push(`Open blocker: ${blockerKeys.join(', ')} is flagged.`);
      }

      const detail =
        parts.length > 0
          ? parts.join(' ')
          : latest.verdictSentence ??
            'Deal does not clear committee approval rules.';
      const errorMessage = `Hurdle blocked this approval. ${detail} See the Hurdle panel on ${issueKey}.`;

      decision = {
        result: false,
        errorMessage,
      };
      heartbeatEntry = {
        lastCheckedAt: nowIso,
        lastIssueKey: issueKey,
        lastResult: 'blocked',
        lastMessage: errorMessage,
      };
    } else {
      const allowMsg = `Approved transition check passed (${humanGateStatusLabel(latest.gateStatus)}, ${(latest.pHurdleMet * 100).toFixed(0)}% chance of clearing).`;
      decision = { result: true };
      heartbeatEntry = {
        lastCheckedAt: nowIso,
        lastIssueKey: issueKey,
        lastResult: 'allowed',
        lastMessage: allowMsg,
      };
    }
  } catch (err) {
    // Fail open ONLY on unexpected read/storage lookup errors before a decision is reached
    console.warn(
      `[Hurdle] Workflow validator failed open on ${issueKey}:`,
      err instanceof Error ? err.message : String(err),
    );
    return { result: true };
  }

  // Heartbeat write is strictly isolated AFTER decision so a write error can NEVER override a BLOCKED decision
  if (heartbeatEntry) {
    await safeRecordHeartbeat(orchestrator, issueKey, heartbeatEntry);
  }

  return decision;
}
