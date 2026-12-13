import { invoke as forgeInvoke, router, rovo } from '@forge/bridge';
import type {
  AuditVerificationResult,
  ConfluenceSyncResult,
  DemoResetResult,
  DemoSeedResult,
  ShockDelta,
  SimulationResult,
  SiteBootstrapResponse,
  SnapshotDiffResult,
  ThesisBundle,
  ValuationModelType,
} from './types';

async function invoke<T>(fnKey: string, payload?: Record<string, unknown>): Promise<T> {
  const mock = (
    window as unknown as {
      __HURDLE_MOCK_INVOKE__?: (key: string, body?: Record<string, unknown>) => Promise<unknown>;
    }
  ).__HURDLE_MOCK_INVOKE__;
  const res = mock
    ? ((await mock(fnKey, payload)) as T)
    : ((await forgeInvoke<T>(fnKey, payload)) as T);
  if (
    res &&
    typeof res === 'object' &&
    'ok' in (res as Record<string, unknown>) &&
    (res as Record<string, unknown>).ok === false &&
    typeof (res as Record<string, unknown>).error === 'string'
  ) {
    throw new Error(String((res as Record<string, unknown>).error));
  }
  return res;
}

export const hurdleApi = {
  getBootstrap(): Promise<SiteBootstrapResponse> {
    return invoke<SiteBootstrapResponse>('getSiteBootstrap');
  },

  getThesisBundle(thesisId?: string): Promise<{ ok: boolean; bundle: ThesisBundle | null }> {
    return invoke<{ ok: boolean; bundle: ThesisBundle | null }>('getThesisBundle', {
      thesisId,
    });
  },

  runShockPreview(params: {
    thesisId: string;
    shocks: ShockDelta[];
    degreesOfFreedom?: number;
  }): Promise<{ ok: boolean; result: SimulationResult }> {
    return invoke<{ ok: boolean; result: SimulationResult }>('runShockPreview', params);
  },

  commitShock(params: {
    thesisId: string;
    shocks: ShockDelta[];
    note?: string;
    degreesOfFreedom?: number;
    postJiraComment?: boolean;
  }): Promise<{ ok: boolean; bundle: ThesisBundle }> {
    return invoke<{ ok: boolean; bundle: ThesisBundle }>('commitShock', params);
  },

  updateNodeAssumption(params: {
    thesisId: string;
    nodeKey: string;
    baseValue?: number;
    downsideValue?: number;
    upsideValue?: number;
    stdDev?: number;
    ttlDays?: number;
    markVerified?: boolean;
  }): Promise<{ ok: boolean; bundle: ThesisBundle }> {
    return invoke<{ ok: boolean; bundle: ThesisBundle }>('updateNodeAssumption', params);
  },

  refreshJiraBindings(params: {
    thesisId: string;
    force?: boolean;
  }): Promise<{
    ok: boolean;
    changed: boolean;
    updatedKeys: string[];
    bundle: ThesisBundle;
  }> {
    return invoke('refreshJiraBindings', params);
  },

  createAndBindDiligenceTask(params: {
    thesisId: string;
    nodeKey: string;
    summary: string;
    isCritical?: boolean;
  }): Promise<{ ok: boolean; issueKey: string; bundle: ThesisBundle }> {
    return invoke('createAndBindDiligenceTask', params);
  },

  syncFromConfluence(params: {
    thesisId: string;
    pageId?: string;
  }): Promise<ConfluenceSyncResult> {
    return invoke<ConfluenceSyncResult>('syncFromConfluence', params);
  },

  createThesisFromTemplate(params: {
    template: ValuationModelType;
    projectKey?: string;
    title?: string;
    code?: string;
  }): Promise<{ ok: boolean; bundle: ThesisBundle }> {
    return invoke('createThesisFromTemplate', params);
  },

  seedDemoWorkspace(params: {
    projectKey?: string;
    spaceId?: string;
    spaceKey?: string;
    includeConfluence?: boolean;
  }): Promise<DemoSeedResult> {
    return invoke<DemoSeedResult>('seedDemoWorkspace', params);
  },

  resetDemoWorkspace(params: {
    deleteAtlassianArtifacts?: boolean;
    projectKey?: string;
  } = {}): Promise<DemoResetResult> {
    return invoke<DemoResetResult>('resetDemoWorkspace', params);
  },

  deleteThesis(params: {
    thesisId: string;
    deleteJiraIssue?: boolean;
  }): Promise<{
    ok: boolean;
    deletedThesisId: string;
    deletedIssueKey?: string;
    warnings: string[];
  }> {
    return invoke('deleteThesis', params);
  },

  verifyAuditTrail(thesisId: string): Promise<AuditVerificationResult> {
    return invoke<AuditVerificationResult>('verifyAuditTrail', { thesisId });
  },

  getChangesSinceLastReview(thesisId: string): Promise<{ ok: boolean; diff: SnapshotDiffResult | null }> {
    return invoke('getChangesSinceLastReview', { thesisId });
  },

  markCommitteeReview(params: {
    thesisId: string;
    reviewLabel?: string;
  }): Promise<{ ok: boolean; bundle: ThesisBundle }> {
    return invoke('markCommitteeReview', params);
  },

  recordCommitteeOverride(params: {
    thesisId: string;
    reason: string;
  }): Promise<{ ok: boolean; bundle: ThesisBundle }> {
    return invoke('recordCommitteeOverride', params);
  },

  clearCommitteeOverride(params: {
    thesisId: string;
  }): Promise<{ ok: boolean; bundle: ThesisBundle }> {
    return invoke('clearCommitteeOverride', params);
  },

  listJiraAttachments(issueKey: string): Promise<{
    ok: boolean;
    issueKey: string;
    attachments: Array<{
      id: string;
      filename: string;
      mimeType: string;
      size: number;
      created: string;
      isSpreadsheet: boolean;
    }>;
    allCount: number;
  }> {
    return invoke('listJiraAttachments', { issueKey });
  },

  inspectSpreadsheetAttachment(params: {
    attachmentId: string;
    filename: string;
    thesisId?: string;
  }): Promise<{
    ok: boolean;
    proposal: {
      filename: string;
      format: 'xlsx' | 'csv' | 'confluence';
      sheetNames: string[];
      mapped: Array<{
        field: string;
        label: string;
        kind: 'text' | 'money_m' | 'percent';
        sheetName: string;
        cellRef: string;
        rawLabel: string;
        rawValue: string;
        parsedValue: string | number;
        confidence: 'exact' | 'saved' | 'matched';
      }>;
      unmatchedRequired: string[];
      warnings: string[];
    };
  }> {
    return invoke('inspectSpreadsheetAttachment', params);
  },

  inspectConfluencePageImport(pageId: string): Promise<{
    ok: boolean;
    pageId: string;
    pageTitle: string;
    proposal: {
      filename: string;
      format: 'xlsx' | 'csv' | 'confluence';
      sheetNames: string[];
      mapped: Array<{
        field: string;
        label: string;
        kind: 'text' | 'money_m' | 'percent';
        sheetName: string;
        cellRef: string;
        rawLabel: string;
        rawValue: string;
        parsedValue: string | number;
        confidence: 'exact' | 'saved' | 'matched';
      }>;
      unmatchedRequired: string[];
      warnings: string[];
    };
  }> {
    return invoke('inspectConfluencePageImport', { pageId });
  },

  getGuidedFormDefaults(industryName?: string): Promise<{
    ok: boolean;
    industries: string[];
    defaults: {
      industry: string;
      wacc: number;
      ebitdaMargin: number;
      taxRate: number;
      citationWacc: string;
      citationMargin: string;
    };
  }> {
    return invoke('getGuidedFormDefaults', { industryName });
  },

  downloadDealTemplate(): Promise<{
    ok: boolean;
    filename: string;
    mimeType: string;
    base64: string;
  }> {
    return invoke('downloadDealTemplate');
  },

  commitImportedDeal(
    payload: Record<string, unknown>,
  ): Promise<{ ok: boolean; bundle: ThesisBundle }> {
    return invoke('commitImportedDeal', payload);
  },

  setAutoRevertGuard(params: {
    thesisId: string;
    enabled: boolean;
  }): Promise<{ ok: boolean; updatedCount: number; autoRevertEnabled: boolean }> {
    return invoke('setAutoRevertGuard', params);
  },

  savePostCloseMilestone(params: {
    thesisId: string;
    id?: string;
    title: string;
    category: 'cost_synergy' | 'revenue_synergy' | 'integration' | 'financial_target';
    promisedAmountM: number;
    deliveredAmountM: number;
    targetDate: string;
    status: 'on_track' | 'at_risk' | 'delivered' | 'behind';
    notes?: string;
    jiraIssueKey?: string;
    createJiraTicket?: boolean;
  }): Promise<{ ok: boolean; bundle: ThesisBundle }> {
    return invoke('savePostCloseMilestone', params);
  },

  syncPostCloseMilestones(
    thesisId: string,
  ): Promise<{ ok: boolean; bundle: ThesisBundle }> {
    return invoke('syncPostCloseMilestones', { thesisId });
  },

  updateGateThresholds(params: {
    thesisId: string;
    minHurdleProbability?: number;
    driftHurdleProbability?: number;
    maxCvar5LossPct?: number;
    minRoicSpreadBps?: number | null;
  }): Promise<{ ok: boolean; bundle: ThesisBundle }> {
    return invoke('updateGateThresholds', params);
  },
};

export function openExternalUrl(url: string): void {
  if (!/^https?:\/\//i.test(url)) return;
  router.open(url).catch(() => {
    if (typeof window !== 'undefined') {
      window.open(url, '_blank', 'noopener,noreferrer');
    }
  });
}

export function openJiraIssue(issueKey: string): void {
  router.open(`/browse/${encodeURIComponent(issueKey)}`).catch(() => {});
}

export function openJiraJql(jql: string): void {
  router.open(`/issues/?jql=${encodeURIComponent(jql)}`).catch(() => {});
}

export function openJiraWorkflowSettings(projectKey: string): void {
  router
    .open(`/jira/software/projects/${encodeURIComponent(projectKey)}/settings/workflows`)
    .catch(() => {});
}

export function openConfluencePage(pageId: string, spaceKey?: string): void {
  const path = spaceKey
    ? `/wiki/spaces/${encodeURIComponent(spaceKey)}/pages/${encodeURIComponent(pageId)}`
    : `/wiki/pages/viewpage.action?pageId=${encodeURIComponent(pageId)}`;
  router.open(path).catch(() => {});
}

export async function openHurdleInRovo(params: {
  dealTitle: string;
  dealCode: string;
  prompt?: string;
}): Promise<{ ok: boolean; reason?: string }> {
  try {
    const enabled = await rovo.isEnabled();
    if (!enabled) {
      return {
        ok: false,
        reason: 'Rovo is not enabled on this Atlassian site.',
      };
    }
    const prompt =
      params.prompt ??
      `Review ${params.dealTitle} (${params.dealCode}): what would it take to clear this deal, and what is the biggest risk right now?`;
    await rovo.open({
      type: 'forge',
      agentKey: 'hurdle-analyst-agent',
      agentName: 'Hurdle Deal Assistant',
      prompt,
    });
    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      reason:
        err instanceof Error
          ? err.message
          : 'Could not open Rovo chat from this page.',
    };
  }
}
