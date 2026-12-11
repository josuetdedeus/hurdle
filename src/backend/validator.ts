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

/**
 * Forge `jira:workflowValidator` function handler.
 * Security & reliability guarantees:
 *   1. Reads enforcement truth strictly from app-owned Forge KVS (never editable Jira issue properties).
 *   2. Pass-through (`result: true`) for all non-deal issues and child diligence tickets so normal Jira workflows never jam.
 *   3. Fail-open (`result: true`) on unexpected storage errors with a logged warning.
 *   4. Honors a logged Committee Override strictly for the exact snapshot hash it was recorded against.
 *   5. Records a lightweight heartbeat in KVS so the setup card honestly confirms blocking is active.
 */
export async function validateDealApprovalTransition(
  event: WorkflowValidatorEvent,
  orchestrator: HurdleOrchestrator = new HurdleOrchestrator(),
): Promise<WorkflowValidatorResponse> {
  const rawKey = event?.issue?.key;
  if (!rawKey) {
    return { result: true };
  }

  const issueKey = rawKey.toUpperCase();
  const nowIso = new Date().toISOString();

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
      await orchestrator.store.recordValidatorHeartbeat({
        lastCheckedAt: nowIso,
        lastIssueKey: issueKey,
        lastResult: 'override_allowed',
        lastMessage: msg,
      });
      return { result: true };
    }

    if (latest.gateStatus === 'BLOCKED') {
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
        parts.push(
          `Open blocker: ${blockerKeys.join(', ')} is flagged.`,
        );
      }

      const detail =
        parts.length > 0
          ? parts.join(' ')
          : latest.verdictSentence ?? 'Deal does not clear committee approval rules.';
      const errorMessage = `Hurdle blocked this approval. ${detail} See the Hurdle panel on ${issueKey}.`;

      await orchestrator.store.recordValidatorHeartbeat({
        lastCheckedAt: nowIso,
        lastIssueKey: issueKey,
        lastResult: 'blocked',
        lastMessage: errorMessage,
      });

      return {
        result: false,
        errorMessage,
      };
    }

    const allowMsg = `Approved transition check passed (${humanGateStatusLabel(latest.gateStatus)}, ${(latest.pHurdleMet * 100).toFixed(0)}% chance of clearing).`;
    await orchestrator.store.recordValidatorHeartbeat({
      lastCheckedAt: nowIso,
      lastIssueKey: issueKey,
      lastResult: 'allowed',
      lastMessage: allowMsg,
    });

    return { result: true };
  } catch (err) {
    // Fail open on unexpected platform/storage errors so normal Jira operations never jam
    console.warn(
      `[Hurdle] Workflow validator failed open on ${issueKey}:`,
      err instanceof Error ? err.message : String(err),
    );
    return { result: true };
  }
}
