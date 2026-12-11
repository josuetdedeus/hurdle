import { invoke, router } from '@forge/bridge';
import type {
  AuditVerificationResult,
  ConfluenceSyncResult,
  DemoResetResult,
  DemoSeedResult,
  ShockDelta,
  SimulationResult,
  SiteBootstrapResponse,
  ThesisBundle,
  ValuationModelType,
} from './types';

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

  pushToConfluence(params: {
    thesisId: string;
  }): Promise<{ ok: boolean; pageId: string; versionNumber: number }> {
    return invoke('pushToConfluence', params);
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
  } = {}): Promise<DemoResetResult> {
    return invoke<DemoResetResult>('resetDemoWorkspace', params);
  },

  verifyAuditTrail(thesisId: string): Promise<AuditVerificationResult> {
    return invoke<AuditVerificationResult>('verifyAuditTrail', { thesisId });
  },
};

export function openJiraIssue(issueKey: string): void {
  router.open(`/browse/${encodeURIComponent(issueKey)}`).catch(() => {});
}

export function openConfluencePage(pageId: string, spaceKey?: string): void {
  const path = spaceKey
    ? `/wiki/spaces/${encodeURIComponent(spaceKey)}/pages/${encodeURIComponent(pageId)}`
    : `/wiki/pages/viewpage.action?pageId=${encodeURIComponent(pageId)}`;
  router.open(path).catch(() => {});
}
