import Resolver from '@forge/resolver';
import { MACRO_SHOCK_PRESETS } from '../engine/index';
import type {
  AuditVerificationResult,
  ConfluenceSyncResult,
  CreateDiligenceTaskInput,
  DemoResetResult,
  DemoSeedInput,
  DemoSeedResult,
  ResolverHealthResponse,
  ShockDelta,
  SimulationResult,
  SiteBootstrapResponse,
  SiteCapabilities,
  SnapshotDiffResult,
  ThesisBundle,
  ThesisSummaryItem,
  UpdateNodeInput,
  ValuationModelType,
} from '../shared/types';
import { discoverConfluenceSpaces } from './confluence';
import { resetDemoWorkspace, seedDemoWorkspace } from './demoSeed';
import { discoverJiraProjects } from './jira';
import { HurdleOrchestrator } from './orchestrator';

export const APP_VERSION = '3.0.0';

function extractCapabilities(context: Record<string, unknown>): SiteCapabilities {
  const ext = (context.extension ?? {}) as Record<string, unknown>;
  const project = ext.project as { key?: string } | undefined;
  const issue = ext.issue as { key?: string } | undefined;
  const content = ext.content as { id?: string } | undefined;
  const space = ext.space as { key?: string } | undefined;

  return {
    hasJira: true,
    hasConfluence: Boolean(content?.id || space?.key),
    moduleKey: String(context.moduleKey ?? 'unknown'),
    projectKey: project?.key,
    issueKey: issue?.key,
    contentId: content?.id,
    spaceKey: space?.key,
  };
}

function extractActor(context: Record<string, unknown>): string {
  const accountId = context.accountId;
  return typeof accountId === 'string' && accountId.length > 0
    ? accountId
    : 'analyst';
}

export function createHurdleResolver(
  orchestrator: HurdleOrchestrator = new HurdleOrchestrator(),
) {
  const resolver = new Resolver();

  resolver.define(
    'getHealth',
    async ({ context }): Promise<ResolverHealthResponse> => ({
      ok: true,
      app: 'Hurdle',
      version: APP_VERSION,
      timestamp: new Date().toISOString(),
      capabilities: extractCapabilities(context as Record<string, unknown>),
    }),
  );

  resolver.define(
    'getSiteBootstrap',
    async ({ context }): Promise<SiteBootstrapResponse & { macroPresets: typeof MACRO_SHOCK_PRESETS }> => {
      const capabilities = extractCapabilities(
        context as Record<string, unknown>,
      );

      const [projects, conf, theses, validatorHeartbeat] = await Promise.all([
        discoverJiraProjects(orchestrator.client).catch(() => []),
        discoverConfluenceSpaces(orchestrator.client),
        orchestrator.listThesisSummaries(),
        orchestrator.store.getValidatorHeartbeat(),
      ]);

      const activeThesisId = await orchestrator.resolveThesisId({
        issueKey: capabilities.issueKey,
        contentId: capabilities.contentId,
        projectKey: capabilities.projectKey,
      });

      return {
        ok: true,
        capabilities: {
          ...capabilities,
          hasConfluence: capabilities.hasConfluence || conf.available,
        },
        projects,
        confluenceAvailable: conf.available,
        confluenceSpaces: conf.spaces,
        theses,
        activeThesisId,
        validatorHeartbeat,
        macroPresets: MACRO_SHOCK_PRESETS,
      };
    },
  );

  resolver.define('listTheses', async (): Promise<ThesisSummaryItem[]> => {
    return orchestrator.listThesisSummaries();
  });

  resolver.define(
    'getThesisBundle',
    async ({
      payload,
      context,
    }): Promise<{ ok: boolean; bundle: ThesisBundle | null }> => {
      const capabilities = extractCapabilities(
        context as Record<string, unknown>,
      );
      const input = (payload ?? {}) as { thesisId?: string };
      const resolvedId = await orchestrator.resolveThesisId({
        thesisId: input.thesisId,
        issueKey: capabilities.issueKey,
        contentId: capabilities.contentId,
        projectKey: capabilities.projectKey,
      });

      if (!resolvedId) {
        return { ok: true, bundle: null };
      }
      const bundle = await orchestrator.getThesisBundle(resolvedId);
      return { ok: true, bundle: bundle ?? null };
    },
  );

  resolver.define(
    'runShockPreview',
    async ({ payload }): Promise<{ ok: boolean; result: SimulationResult }> => {
      const input = (payload ?? {}) as {
        thesisId: string;
        shocks?: ShockDelta[];
        trials?: number;
        degreesOfFreedom?: number;
        seed?: number;
      };
      const result = await orchestrator.previewShock(
        input.thesisId,
        input.shocks ?? [],
        {
          trials: input.trials,
          degreesOfFreedom: input.degreesOfFreedom,
          seed: input.seed,
        },
      );
      return { ok: true, result };
    },
  );

  resolver.define(
    'commitShock',
    async ({
      payload,
      context,
    }): Promise<{ ok: boolean; bundle: ThesisBundle }> => {
      const input = (payload ?? {}) as {
        thesisId: string;
        shocks?: ShockDelta[];
        note?: string;
        trials?: number;
        degreesOfFreedom?: number;
        seed?: number;
        postJiraComment?: boolean;
      };
      const bundle = await orchestrator.commitShock(
        input.thesisId,
        input.shocks ?? [],
        {
          actor: extractActor(context as Record<string, unknown>),
          note: input.note,
          trials: input.trials,
          degreesOfFreedom: input.degreesOfFreedom,
          seed: input.seed,
          postJiraComment: input.postJiraComment,
          triggerSource: 'shock_lab',
        },
      );
      return { ok: true, bundle };
    },
  );

  resolver.define(
    'updateNodeAssumption',
    async ({
      payload,
      context,
    }): Promise<{ ok: boolean; bundle: ThesisBundle }> => {
      const input = (payload ?? {}) as UpdateNodeInput & { thesisId: string };
      const bundle = await orchestrator.updateNodeAssumption(
        input.thesisId,
        input,
        extractActor(context as Record<string, unknown>),
      );
      return { ok: true, bundle };
    },
  );

  resolver.define(
    'refreshJiraBindings',
    async ({
      payload,
      context,
    }): Promise<{
      ok: boolean;
      changed: boolean;
      updatedKeys: string[];
      bundle: ThesisBundle;
    }> => {
      const input = (payload ?? {}) as { thesisId: string; force?: boolean };
      const out = await orchestrator.refreshJiraBindings(
        input.thesisId,
        extractActor(context as Record<string, unknown>),
        Boolean(input.force),
      );
      return { ok: true, ...out };
    },
  );

  resolver.define(
    'createAndBindDiligenceTask',
    async ({
      payload,
      context,
    }): Promise<{ ok: boolean; issueKey: string; bundle: ThesisBundle }> => {
      const input = (payload ?? {}) as CreateDiligenceTaskInput;
      const out = await orchestrator.createAndBindDiligenceTask(
        input,
        extractActor(context as Record<string, unknown>),
        'manual',
      );
      return { ok: true, ...out };
    },
  );

  resolver.define(
    'syncFromConfluence',
    async ({ payload, context }): Promise<ConfluenceSyncResult> => {
      const input = (payload ?? {}) as { thesisId: string; pageId?: string };
      return orchestrator.syncFromConfluenceMemo(
        input.thesisId,
        input.pageId,
        extractActor(context as Record<string, unknown>),
      );
    },
  );

  resolver.define(
    'pushToConfluence',
    async ({
      payload,
    }): Promise<{ ok: boolean; pageId: string; versionNumber: number }> => {
      const input = (payload ?? {}) as { thesisId: string };
      return orchestrator.pushToConfluenceMemo(input.thesisId);
    },
  );

  resolver.define(
    'createThesisFromTemplate',
    async ({
      payload,
      context,
    }): Promise<{ ok: boolean; bundle: ThesisBundle }> => {
      const capabilities = extractCapabilities(
        context as Record<string, unknown>,
      );
      const input = (payload ?? {}) as {
        template: ValuationModelType;
        projectKey?: string;
        title?: string;
        code?: string;
      };
      const projectKey = input.projectKey ?? capabilities.projectKey ?? 'KAN';
      const bundle = await orchestrator.createFromTemplate(
        {
          template: input.template ?? 'dcf_fx',
          projectKey,
          title: input.title,
          code: input.code,
        },
        extractActor(context as Record<string, unknown>),
      );
      return { ok: true, bundle };
    },
  );

  resolver.define(
    'seedDemoWorkspace',
    async ({ payload, context }): Promise<DemoSeedResult> => {
      const capabilities = extractCapabilities(
        context as Record<string, unknown>,
      );
      const input = (payload ?? {}) as DemoSeedInput;
      return seedDemoWorkspace(
        {
          projectKey: input.projectKey ?? capabilities.projectKey,
          spaceId: input.spaceId,
          spaceKey: input.spaceKey ?? capabilities.spaceKey,
          includeConfluence: input.includeConfluence,
        },
        extractActor(context as Record<string, unknown>),
        {
          store: orchestrator.store,
          client: orchestrator.client,
        },
      );
    },
  );

  resolver.define(
    'resetDemoWorkspace',
    async ({ payload }): Promise<DemoResetResult> => {
      const input = (payload ?? {}) as { deleteAtlassianArtifacts?: boolean };
      return resetDemoWorkspace(
        { deleteAtlassianArtifacts: input.deleteAtlassianArtifacts },
        {
          store: orchestrator.store,
          client: orchestrator.client,
        },
      );
    },
  );

  resolver.define(
    'verifyAuditTrail',
    async ({ payload }): Promise<AuditVerificationResult> => {
      const input = (payload ?? {}) as { thesisId: string };
      return orchestrator.verifyAuditTrail(input.thesisId);
    },
  );

  resolver.define(
    'getChangesSinceLastReview',
    async ({ payload }): Promise<{ ok: boolean; diff: SnapshotDiffResult | null }> => {
      const input = (payload ?? {}) as { thesisId: string };
      const diff = await orchestrator.getChangesSinceLastReview(input.thesisId);
      return { ok: true, diff };
    },
  );

  resolver.define(
    'markCommitteeReview',
    async ({ payload, context }): Promise<{ ok: boolean; bundle: ThesisBundle }> => {
      const input = (payload ?? {}) as { thesisId: string; reviewLabel?: string };
      const bundle = await orchestrator.markCommitteeReview(
        input.thesisId,
        input.reviewLabel,
        extractActor(context as Record<string, unknown>),
      );
      return { ok: true, bundle };
    },
  );

  resolver.define(
    'recordCommitteeOverride',
    async ({ payload, context }): Promise<{ ok: boolean; bundle: ThesisBundle }> => {
      const input = (payload ?? {}) as { thesisId: string; reason: string };
      const bundle = await orchestrator.recordCommitteeOverride(
        input.thesisId,
        input.reason,
        extractActor(context as Record<string, unknown>),
      );
      return { ok: true, bundle };
    },
  );

  resolver.define(
    'clearCommitteeOverride',
    async ({ payload, context }): Promise<{ ok: boolean; bundle: ThesisBundle }> => {
      const input = (payload ?? {}) as { thesisId: string };
      const bundle = await orchestrator.clearCommitteeOverride(
        input.thesisId,
        extractActor(context as Record<string, unknown>),
      );
      return { ok: true, bundle };
    },
  );

  return resolver;
}
