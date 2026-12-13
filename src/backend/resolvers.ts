import Resolver from '@forge/resolver';
import {
  buildDamodaranDefaults,
  listDamodaranIndustries,
  MACRO_SHOCK_PRESETS,
} from '../engine/index';
import type {
  AuditVerificationResult,
  ConfluenceSyncResult,
  CreateDiligenceTaskInput,
  DemoResetResult,
  DemoSeedInput,
  DemoSeedResult,
  PostCloseMilestone,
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
import { createAuditSnapshot, sanitizeActorReference } from './audit';
import { discoverConfluenceSpaces, getConfluencePage } from './confluence';
import { resetDemoWorkspace, seedDemoWorkspace } from './demoSeed';
import {
  assertUserJiraPermissions,
  buildIcTicketDescriptionAdf,
  createJiraIssue,
  deleteJiraIssue,
  discoverCreateIssueTypeId,
  discoverJiraProjects,
  downloadJiraAttachmentBuffer,
  listJiraIssueAttachments,
  setJiraIssueGateProperty,
} from './jira';
import { HurdleOrchestrator } from './orchestrator';
import {
  buildAcquirerDealFromInputs,
  buildHurdleTemplateWorkbookBuffer,
  parseConfluenceHtmlProposal,
  parseSpreadsheetProposal,
  type ConfirmedDealImportInput,
  type SavedImportMapping,
} from './spreadsheetImport';

export const APP_VERSION = '5.0.0';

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
  return sanitizeActorReference(
    typeof accountId === 'string' && accountId.length > 0 ? accountId : 'analyst',
  );
}

/**
 * Translates raw Jira/Confluence HTTP or runtime errors into calm, plain-English
 * messages so no screen ever breaks or exposes raw stack traces.
 */
export function toCalmErrorMessage(err: unknown, fallback: string): string {
  const raw = err instanceof Error ? err.message : String(err ?? '');
  const lower = raw.toLowerCase();
  if (lower.startsWith('permission denied:')) {
    return raw.trim();
  }
  if (lower.includes('401') || lower.includes('403') || lower.includes('permission')) {
    return `${fallback} Check that Hurdle has permission on this Jira project or Confluence space.`;
  }
  if (lower.includes('404') || lower.includes('not found')) {
    return `${fallback} The requested deal, Jira ticket, or Confluence page was not found.`;
  }
  if (lower.includes('429') || lower.includes('rate limit')) {
    return 'Atlassian API rate limit reached. Wait a few seconds and try again.';
  }
  if (lower.includes('500') || lower.includes('502') || lower.includes('503') || lower.includes('timeout')) {
    return 'Jira or Confluence is temporarily slow or unavailable. Try again in a moment.';
  }
  return raw.trim() || fallback;
}

export function createHurdleResolver(
  orchestrator: HurdleOrchestrator = new HurdleOrchestrator(),
) {
  const rawResolver = new Resolver();
  const resolver = {
    define: (
      name: string,
      fn: Parameters<Resolver['define']>[1],
    ) => {
      rawResolver.define(name, async (req) => {
        try {
          return await fn(req);
        } catch (err) {
          return {
            ok: false,
            error: toCalmErrorMessage(err, `Could not complete ${name}.`),
          };
        }
      });
    },
    getDefinitions: () => rawResolver.getDefinitions(),
  };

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

  async function resolveProjectKeyForThesis(
    thesisId: string | undefined,
    fallbackProjectKey?: string,
  ): Promise<string | undefined> {
    if (thesisId) {
      const meta = await orchestrator.store.getMeta(thesisId);
      if (meta?.projectKey) return meta.projectKey;
    }
    return fallbackProjectKey;
  }

  async function getAccessibleProjectKeys(): Promise<Set<string> | null> {
    try {
      const projects = await discoverJiraProjects(orchestrator.userClient);
      return new Set(projects.map((p) => p.key.toUpperCase()));
    } catch {
      return new Set<string>();
    }
  }

  resolver.define(
    'getSiteBootstrap',
    async ({ context }): Promise<SiteBootstrapResponse & { macroPresets: typeof MACRO_SHOCK_PRESETS }> => {
      const capabilities = extractCapabilities(
        context as Record<string, unknown>,
      );

      const [projects, conf, allTheses, validatorHeartbeat] = await Promise.all([
        discoverJiraProjects(orchestrator.userClient).catch(() => []),
        discoverConfluenceSpaces(orchestrator.userClient),
        orchestrator.listThesisSummaries(),
        orchestrator.store.getValidatorHeartbeat(),
      ]);

      // Only expose deals belonging to Jira projects the invoking user can browse
      const accessibleKeys = new Set(projects.map((p) => p.key.toUpperCase()));
      const theses = allTheses.filter(
        (t) =>
          accessibleKeys.size > 0 &&
          accessibleKeys.has(t.projectKey.toUpperCase()),
      );

      const rawActiveId = await orchestrator.resolveThesisId({
        issueKey: capabilities.issueKey,
        contentId: capabilities.contentId,
        projectKey: capabilities.projectKey,
      });
      const activeThesisId =
        rawActiveId && theses.some((t) => t.id === rawActiveId)
          ? rawActiveId
          : (theses[0]?.id ?? null);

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
    const [accessibleKeys, allTheses] = await Promise.all([
      getAccessibleProjectKeys(),
      orchestrator.listThesisSummaries(),
    ]);
    if (!accessibleKeys) return allTheses;
    return allTheses.filter((t) =>
      accessibleKeys.has(t.projectKey.toUpperCase()),
    );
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
      if (!bundle) {
        return { ok: true, bundle: null };
      }
      await assertUserJiraPermissions(
        bundle.meta.projectKey,
        ['BROWSE_PROJECTS'],
        'view deals',
        orchestrator.userClient,
      );
      return { ok: true, bundle };
    },
  );

  resolver.define(
    'runShockPreview',
    async ({ payload, context }): Promise<{ ok: boolean; result: SimulationResult }> => {
      const capabilities = extractCapabilities(context as Record<string, unknown>);
      const input = (payload ?? {}) as {
        thesisId: string;
        shocks?: ShockDelta[];
        trials?: number;
        degreesOfFreedom?: number;
        seed?: number;
      };
      const projectKey = await resolveProjectKeyForThesis(
        input.thesisId,
        capabilities.projectKey,
      );
      await assertUserJiraPermissions(
        projectKey,
        ['BROWSE_PROJECTS'],
        'preview scenarios',
        orchestrator.userClient,
      );
      const safeTrials =
        input.trials !== undefined
          ? Math.max(200, Math.min(20000, Math.round(Number(input.trials))))
          : undefined;
      const safeDf =
        input.degreesOfFreedom !== undefined
          ? Math.max(3, Math.min(100, Math.round(Number(input.degreesOfFreedom))))
          : undefined;
      const result = await orchestrator.previewShock(
        input.thesisId,
        input.shocks ?? [],
        {
          trials: Number.isFinite(safeTrials) ? safeTrials : undefined,
          degreesOfFreedom: Number.isFinite(safeDf) ? safeDf : undefined,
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
      const capabilities = extractCapabilities(context as Record<string, unknown>);
      const input = (payload ?? {}) as {
        thesisId: string;
        shocks?: ShockDelta[];
        note?: string;
        trials?: number;
        degreesOfFreedom?: number;
        seed?: number;
        postJiraComment?: boolean;
      };
      const projectKey = await resolveProjectKeyForThesis(
        input.thesisId,
        capabilities.projectKey,
      );
      await assertUserJiraPermissions(
        projectKey,
        ['EDIT_ISSUES'],
        'commit scenarios',
        orchestrator.userClient,
      );
      const safeTrials =
        input.trials !== undefined
          ? Math.max(200, Math.min(20000, Math.round(Number(input.trials))))
          : undefined;
      const safeDf =
        input.degreesOfFreedom !== undefined
          ? Math.max(3, Math.min(100, Math.round(Number(input.degreesOfFreedom))))
          : undefined;
      const bundle = await orchestrator.commitShock(
        input.thesisId,
        input.shocks ?? [],
        {
          actor: extractActor(context as Record<string, unknown>),
          note: input.note,
          trials: Number.isFinite(safeTrials) ? safeTrials : undefined,
          degreesOfFreedom: Number.isFinite(safeDf) ? safeDf : undefined,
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
      const capabilities = extractCapabilities(context as Record<string, unknown>);
      const input = (payload ?? {}) as UpdateNodeInput & { thesisId: string };
      const projectKey = await resolveProjectKeyForThesis(
        input.thesisId,
        capabilities.projectKey,
      );
      await assertUserJiraPermissions(
        projectKey,
        ['EDIT_ISSUES'],
        'edit deal assumptions',
        orchestrator.userClient,
      );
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
      const capabilities = extractCapabilities(context as Record<string, unknown>);
      const input = (payload ?? {}) as { thesisId: string; force?: boolean };
      const projectKey = await resolveProjectKeyForThesis(
        input.thesisId,
        capabilities.projectKey,
      );
      await assertUserJiraPermissions(
        projectKey,
        ['BROWSE_PROJECTS'],
        'refresh Jira diligence checks',
        orchestrator.userClient,
      );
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
      const capabilities = extractCapabilities(context as Record<string, unknown>);
      const input = (payload ?? {}) as CreateDiligenceTaskInput;
      const projectKey = await resolveProjectKeyForThesis(
        input.thesisId,
        capabilities.projectKey,
      );
      await assertUserJiraPermissions(
        projectKey,
        ['CREATE_ISSUES', 'EDIT_ISSUES'],
        'create linked diligence tasks',
        orchestrator.userClient,
      );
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
      const capabilities = extractCapabilities(context as Record<string, unknown>);
      const input = (payload ?? {}) as { thesisId: string; pageId?: string };
      const projectKey = await resolveProjectKeyForThesis(
        input.thesisId,
        capabilities.projectKey,
      );
      await assertUserJiraPermissions(
        projectKey,
        ['EDIT_ISSUES'],
        'sync Confluence assumptions',
        orchestrator.userClient,
      );
      return orchestrator.syncFromConfluenceMemo(
        input.thesisId,
        input.pageId,
        extractActor(context as Record<string, unknown>),
      );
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
      await assertUserJiraPermissions(
        projectKey,
        ['EDIT_ISSUES'],
        'create deals',
        orchestrator.userClient,
      );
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
      const targetProjectKey = input.projectKey ?? capabilities.projectKey;
      await assertUserJiraPermissions(
        targetProjectKey,
        ['CREATE_ISSUES', 'EDIT_ISSUES'],
        'load the demo portfolio',
        orchestrator.userClient,
      );
      return seedDemoWorkspace(
        {
          projectKey: targetProjectKey,
          spaceId: input.spaceId,
          spaceKey: input.spaceKey ?? capabilities.spaceKey,
          includeConfluence: input.includeConfluence,
        },
        extractActor(context as Record<string, unknown>),
        {
          store: orchestrator.store,
          client: orchestrator.client,
          userClient: orchestrator.userClient,
        },
      );
    },
  );

  resolver.define(
    'resetDemoWorkspace',
    async ({ payload, context }): Promise<DemoResetResult> => {
      const capabilities = extractCapabilities(context as Record<string, unknown>);
      const input = (payload ?? {}) as {
        deleteAtlassianArtifacts?: boolean;
        projectKey?: string;
      };
      const registry = await orchestrator.store.getDemoRegistry();
      const targetProjectKey =
        input.projectKey ?? registry?.projectKey ?? capabilities.projectKey;
      await assertUserJiraPermissions(
        targetProjectKey,
        ['EDIT_ISSUES'],
        'reset the demo portfolio',
        orchestrator.userClient,
      );
      return resetDemoWorkspace(
        {
          deleteAtlassianArtifacts: input.deleteAtlassianArtifacts,
          projectKey: targetProjectKey,
        },
        {
          store: orchestrator.store,
          client: orchestrator.client,
          userClient: orchestrator.userClient,
        },
      );
    },
  );

  resolver.define(
    'deleteThesis',
    async ({
      payload,
      context,
    }): Promise<{
      ok: boolean;
      deletedThesisId: string;
      deletedIssueKey?: string;
      warnings: string[];
    }> => {
      const capabilities = extractCapabilities(context as Record<string, unknown>);
      const input = (payload ?? {}) as {
        thesisId: string;
        deleteJiraIssue?: boolean;
      };
      if (!input.thesisId?.trim()) {
        throw new Error('Select a deal to delete.');
      }
      const meta = await orchestrator.store.getMeta(input.thesisId);
      if (!meta) {
        throw new Error(`Deal "${input.thesisId}" was not found.`);
      }
      const projectKey = meta.projectKey || capabilities.projectKey;
      await assertUserJiraPermissions(
        projectKey,
        ['EDIT_ISSUES'],
        'delete deals',
        orchestrator.userClient,
      );

      const warnings: string[] = [];
      let deletedIssueKey: string | undefined;

      await orchestrator.store.deleteThesis(meta.id);

      // Update demo registry if a demo deal was deleted individually
      const registry = await orchestrator.store.getDemoRegistry();
      if (registry) {
        const remainingDemoIds = (registry.thesisIds ?? [registry.thesisId]).filter(
          (id) => id !== meta.id,
        );
        if (remainingDemoIds.length === 0) {
          await orchestrator.store.clearDemoRegistry();
        } else if (remainingDemoIds.length !== (registry.thesisIds?.length ?? 1)) {
          await orchestrator.store.saveDemoRegistry({
            ...registry,
            thesisId: remainingDemoIds[0],
            thesisIds: remainingDemoIds,
          });
        }
      }

      if (input.deleteJiraIssue && meta.icIssueKey) {
        const ok = await deleteJiraIssue(meta.icIssueKey, orchestrator.userClient);
        if (ok) {
          deletedIssueKey = meta.icIssueKey;
        } else {
          warnings.push(
            `Removed ${meta.code} from Hurdle, but could not delete Jira ticket ${meta.icIssueKey}.`,
          );
        }
      }

      return {
        ok: true,
        deletedThesisId: meta.id,
        deletedIssueKey,
        warnings,
      };
    },
  );

  resolver.define(
    'verifyAuditTrail',
    async ({ payload, context }): Promise<AuditVerificationResult> => {
      const capabilities = extractCapabilities(context as Record<string, unknown>);
      const input = (payload ?? {}) as { thesisId: string };
      const projectKey = await resolveProjectKeyForThesis(
        input.thesisId,
        capabilities.projectKey,
      );
      await assertUserJiraPermissions(
        projectKey,
        ['BROWSE_PROJECTS'],
        'verify audit history',
        orchestrator.userClient,
      );
      return orchestrator.verifyAuditTrail(input.thesisId);
    },
  );

  resolver.define(
    'getChangesSinceLastReview',
    async ({ payload, context }): Promise<{ ok: boolean; diff: SnapshotDiffResult | null }> => {
      const capabilities = extractCapabilities(context as Record<string, unknown>);
      const input = (payload ?? {}) as { thesisId: string };
      const projectKey = await resolveProjectKeyForThesis(
        input.thesisId,
        capabilities.projectKey,
      );
      await assertUserJiraPermissions(
        projectKey,
        ['BROWSE_PROJECTS'],
        'view review changes',
        orchestrator.userClient,
      );
      const diff = await orchestrator.getChangesSinceLastReview(input.thesisId);
      return { ok: true, diff };
    },
  );

  resolver.define(
    'markCommitteeReview',
    async ({ payload, context }): Promise<{ ok: boolean; bundle: ThesisBundle }> => {
      const capabilities = extractCapabilities(context as Record<string, unknown>);
      const input = (payload ?? {}) as { thesisId: string; reviewLabel?: string };
      const projectKey = await resolveProjectKeyForThesis(
        input.thesisId,
        capabilities.projectKey,
      );
      await assertUserJiraPermissions(
        projectKey,
        ['EDIT_ISSUES'],
        'mark committee reviews',
        orchestrator.userClient,
      );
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
      const capabilities = extractCapabilities(context as Record<string, unknown>);
      const input = (payload ?? {}) as { thesisId: string; reason: string };
      const projectKey = await resolveProjectKeyForThesis(
        input.thesisId,
        capabilities.projectKey,
      );
      await assertUserJiraPermissions(
        projectKey,
        ['EDIT_ISSUES'],
        'record committee overrides',
        orchestrator.userClient,
      );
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
      const capabilities = extractCapabilities(context as Record<string, unknown>);
      const input = (payload ?? {}) as { thesisId: string };
      const projectKey = await resolveProjectKeyForThesis(
        input.thesisId,
        capabilities.projectKey,
      );
      await assertUserJiraPermissions(
        projectKey,
        ['EDIT_ISSUES'],
        'clear committee overrides',
        orchestrator.userClient,
      );
      const bundle = await orchestrator.clearCommitteeOverride(
        input.thesisId,
        extractActor(context as Record<string, unknown>),
      );
      return { ok: true, bundle };
    },
  );

  // --- Problem 6: Real Deal Intake (Spreadsheet Attachment, Confluence Import, Guided Damodaran Form) ---

  resolver.define('listJiraAttachments', async ({ payload }) => {
    const input = (payload ?? {}) as { issueKey: string };
    const issueKey = String(input.issueKey ?? '').trim().toUpperCase();
    if (!issueKey) {
      throw new Error('Enter a Jira issue key (for example CD-1) to list attachments.');
    }
    const attachments = await listJiraIssueAttachments(
      issueKey,
      orchestrator.userClient,
    );
    return {
      ok: true,
      issueKey,
      attachments: attachments.filter((a) => a.isSpreadsheet),
      allCount: attachments.length,
    };
  });

  resolver.define('inspectSpreadsheetAttachment', async ({ payload }) => {
    const input = (payload ?? {}) as {
      attachmentId: string;
      filename: string;
      thesisId?: string;
    };
    if (!input.attachmentId || !input.filename) {
      throw new Error('Select a spreadsheet attachment (.xlsx or .csv) first.');
    }
    const buffer = await downloadJiraAttachmentBuffer(
      input.attachmentId,
      orchestrator.userClient,
    );
    const savedMapping = input.thesisId
      ? await orchestrator.store.getSavedImportMapping<SavedImportMapping>(
          input.thesisId,
        )
      : undefined;
    const proposal = await parseSpreadsheetProposal({
      buffer,
      filename: input.filename,
      savedMapping: savedMapping ?? null,
    });
    return { ok: true, proposal };
  });

  resolver.define('inspectConfluencePageImport', async ({ payload }) => {
    const input = (payload ?? {}) as { pageId: string };
    const rawId = String(input.pageId ?? '').trim();
    // Accept either raw numeric page ID or full Confluence page URL
    const urlMatch = rawId.match(/pages\/(\d+)/i);
    const pageId = urlMatch ? urlMatch[1] : rawId.replace(/[^\d]/g, '');
    if (!pageId) {
      throw new Error('Enter a Confluence page ID or paste a Confluence page URL.');
    }
    const page = await getConfluencePage(pageId, orchestrator.userClient);
    const proposal = parseConfluenceHtmlProposal({
      pageTitle: page.title,
      bodyHtml: page.storageValue,
    });
    return { ok: true, pageId: page.id, pageTitle: page.title, proposal };
  });

  resolver.define('getGuidedFormDefaults', async ({ payload }) => {
    const input = (payload ?? {}) as { industryName?: string };
    const industries = listDamodaranIndustries();
    const defaults = buildDamodaranDefaults(
      input.industryName ?? 'Software (System & Application)',
    );
    return { ok: true, industries, defaults };
  });

  resolver.define('downloadDealTemplate', async () => {
    const buf = await buildHurdleTemplateWorkbookBuffer();
    return {
      ok: true,
      filename: 'Hurdle-Deal-Template.xlsx',
      mimeType:
        'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      base64: buf.toString('base64'),
    };
  });

  resolver.define(
    'commitImportedDeal',
    async ({ payload, context }): Promise<{ ok: boolean; bundle: ThesisBundle }> => {
      const capabilities = extractCapabilities(
        context as Record<string, unknown>,
      );
      const input = (payload ?? {}) as ConfirmedDealImportInput;
      const actor = extractActor(context as Record<string, unknown>);
      const projectKey =
        input.projectKey?.trim() || capabilities.projectKey || 'CD';
      await assertUserJiraPermissions(
        projectKey,
        ['EDIT_ISSUES'],
        'create or import deals',
        orchestrator.userClient,
      );

      const built = buildAcquirerDealFromInputs({
        ...input,
        projectKey,
      });

      // Create a Jira approval ticket if the user didn't bind an existing issue
      if (!built.meta.icIssueKey) {
        try {
          const issueTypeId = await discoverCreateIssueTypeId(
            projectKey,
            orchestrator.client,
          );
          const created = await createJiraIssue(
            {
              projectKey,
              issueTypeId,
              summary: `[Deal Gate] ${built.meta.title} (${built.meta.code})`,
              description: buildIcTicketDescriptionAdf(built.meta),
              labels: ['hurdle-deal', 'ic-gate'],
            },
            orchestrator.client,
          );
          built.meta.icIssueKey = created.key;
        } catch {
          // Allow creation even if Jira issue creation permissions are restricted
        }
      }

      const genesis = createAuditSnapshot({
        thesisId: built.meta.id,
        triggerSource: input.confluencePageId ? 'confluence_sync' : 'manual',
        actor,
        summary: input.sourceFilename
          ? `Imported deal model from ${input.sourceFilename}`
          : 'Created deal via guided intake',
        result: built.initialResult,
        graph: built.graph,
        isCommitteeReview: true,
        reviewLabel: 'Initial deal baseline',
      });

      const bundle = await orchestrator.store.saveBundle(
        built.meta,
        built.graph,
        built.initialResult,
        genesis,
      );

      if (built.meta.icIssueKey) {
        await orchestrator.store.mapIssueToThesis(
          built.meta.icIssueKey,
          built.meta.id,
        );
        const gateText =
          built.initialResult.gateStatus === 'CLEARED'
            ? 'Clears hurdle'
            : built.initialResult.gateStatus === 'DRIFT'
              ? 'At risk'
              : 'Blocked';
        await setJiraIssueGateProperty(
          built.meta.icIssueKey,
          {
            gate: gateText,
            rawStatus: built.initialResult.gateStatus,
            chanceOfClearing: Math.round(built.initialResult.pHurdleMet * 100),
            cvar5: built.initialResult.cvar5UpsidePct,
            openBlockers: built.initialResult.openBlockerCount,
            updatedAt: built.meta.updatedAt,
          },
          orchestrator.client,
        );
      }

      if (built.meta.confluencePageId) {
        await orchestrator.store.mapPageToThesis(
          built.meta.confluencePageId,
          built.meta.id,
        );
      }

      if (input.savedCells && Object.keys(input.savedCells).length > 0) {
        await orchestrator.store.saveImportMapping<SavedImportMapping>(
          built.meta.id,
          {
            filename: input.sourceFilename ?? 'imported-model',
            updatedAt: built.meta.updatedAt,
            cells: input.savedCells,
          },
        );
      }

      return { ok: true, bundle };
    },
  );

  resolver.define('setAutoRevertGuard', async (req) => {
    const capabilities = extractCapabilities(req.context as Record<string, unknown>);
    const payload = (req.payload ?? {}) as {
      thesisId?: string;
      enabled?: boolean;
    };
    const thesisId = payload.thesisId || 'all';
    const enabled = payload.enabled !== false;
    const projectKey =
      thesisId !== 'all'
        ? await resolveProjectKeyForThesis(thesisId, capabilities.projectKey)
        : capabilities.projectKey;
    await assertUserJiraPermissions(
      projectKey,
      ['EDIT_ISSUES'],
      'change approval guard settings',
      orchestrator.userClient,
    );
    return orchestrator.setAutoRevertGuard(thesisId, enabled);
  });

  resolver.define('savePostCloseMilestone', async (req) => {
    const capabilities = extractCapabilities(req.context as Record<string, unknown>);
    const payload = (req.payload ?? {}) as {
      thesisId: string;
      id?: string;
      title: string;
      category?: PostCloseMilestone['category'];
      promisedAmountM?: number;
      deliveredAmountM?: number;
      targetDate?: string;
      status?: PostCloseMilestone['status'];
      notes?: string;
      jiraIssueKey?: string;
      createJiraTicket?: boolean;
    };
    if (!payload.thesisId || !payload.title?.trim()) {
      throw new Error('Provide a deal and milestone title.');
    }
    const projectKey = await resolveProjectKeyForThesis(
      payload.thesisId,
      capabilities.projectKey,
    );
    await assertUserJiraPermissions(
      projectKey,
      ['EDIT_ISSUES'],
      'update post-close milestones',
      orchestrator.userClient,
    );
    const bundle = await orchestrator.savePostCloseMilestone(payload.thesisId, {
      id: payload.id,
      title: payload.title,
      category: payload.category ?? 'cost_synergy',
      promisedAmountM: Number(payload.promisedAmountM ?? 0),
      deliveredAmountM: Number(payload.deliveredAmountM ?? 0),
      targetDate: payload.targetDate ?? 'Year 1',
      status: payload.status ?? 'on_track',
      notes: payload.notes,
      jiraIssueKey: payload.jiraIssueKey,
      createJiraTicket: Boolean(payload.createJiraTicket),
    });
    return { ok: true, bundle };
  });

  resolver.define('syncPostCloseMilestones', async (req) => {
    const capabilities = extractCapabilities(req.context as Record<string, unknown>);
    const payload = (req.payload ?? {}) as { thesisId?: string };
    if (!payload.thesisId) {
      throw new Error('Missing deal ID.');
    }
    const projectKey = await resolveProjectKeyForThesis(
      payload.thesisId,
      capabilities.projectKey,
    );
    await assertUserJiraPermissions(
      projectKey,
      ['BROWSE_PROJECTS'],
      'sync post-close milestones',
      orchestrator.userClient,
    );
    const bundle = await orchestrator.syncPostCloseMilestones(payload.thesisId);
    return { ok: true, bundle };
  });

  resolver.define('updateGateThresholds', async (req) => {
    const capabilities = extractCapabilities(req.context as Record<string, unknown>);
    const payload = (req.payload ?? {}) as {
      thesisId?: string;
      minHurdleProbability?: number;
      driftHurdleProbability?: number;
      maxCvar5LossPct?: number;
      minRoicSpreadBps?: number | null;
    };
    if (!payload.thesisId) {
      throw new Error('Missing deal ID.');
    }
    const projectKey = await resolveProjectKeyForThesis(
      payload.thesisId,
      capabilities.projectKey,
    );
    await assertUserJiraPermissions(
      projectKey,
      ['EDIT_ISSUES'],
      'edit committee rules',
      orchestrator.userClient,
    );
    const bundle = await orchestrator.updateGateThresholds(
      payload.thesisId,
      {
        minHurdleProbability: payload.minHurdleProbability,
        driftHurdleProbability: payload.driftHurdleProbability,
        maxCvar5LossPct: payload.maxCvar5LossPct,
        minRoicSpreadBps: payload.minRoicSpreadBps,
      },
      extractActor(req.context as Record<string, unknown>),
    );
    return { ok: true, bundle };
  });

  return rawResolver;
}
