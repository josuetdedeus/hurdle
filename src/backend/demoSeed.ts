import {
  createDemoThesis,
  DEFAULT_DEGREES_OF_FREEDOM,
  DEFAULT_SIMULATION_SEED,
  DEFAULT_SIMULATION_TRIALS,
  DILIGENCE_MULTIPLIERS,
  runSimulation,
} from '../engine/index';
import type {
  AssumptionNode,
  DemoResetResult,
  DemoSeedInput,
  DemoSeedResult,
  JiraBinding,
  JiraDiligenceState,
  ThesisGraph,
  ThesisMeta,
} from '../shared/types';
import { createAuditSnapshot } from './audit';
import {
  buildConfluenceMemoXhtml,
  createConfluencePage,
  deleteConfluencePage,
  discoverConfluenceSpaces,
} from './confluence';
import {
  buildDiligenceDescriptionAdf,
  buildIcTicketDescriptionAdf,
  createDefaultProductClient,
  createJiraIssue,
  deleteJiraIssue,
  discoverCreateIssueTypeId,
  discoverJiraProjects,
  transitionJiraIssueToDone,
  type ProductRequestClient,
} from './jira';
import { HurdleStore } from './storage';

export interface DemoSeedDependencies {
  store?: HurdleStore;
  client?: ProductRequestClient;
  nowMs?: () => number;
}

/**
 * 1-click Institutional Demo Seed:
 * Discovers any available Jira project (and Confluence space if installed),
 * creates 1 real IC Approval ticket + 4 linked Jira diligence issues,
 * optionally publishes a parseable Confluence Investment Memo, runs the
 * 5,000-trial Cholesky baseline, and writes the genesis SHA-256 snapshot.
 */
export async function seedDemoWorkspace(
  input: DemoSeedInput = {},
  actor: string = 'analyst',
  deps: DemoSeedDependencies = {},
): Promise<DemoSeedResult> {
  const store = deps.store ?? new HurdleStore();
  const client = deps.client ?? createDefaultProductClient();
  const now = deps.nowMs ? deps.nowMs() : Date.now();
  const nowIso = new Date(now).toISOString();
  const warnings: string[] = [];

  // 1. Resolve target Jira project dynamically (zero hardcoded keys)
  let projectKey = input.projectKey?.trim().toUpperCase();
  if (!projectKey) {
    const projects = await discoverJiraProjects(client);
    if (projects.length === 0) {
      throw new Error(
        'No accessible Jira projects found on this site. Create a Jira project first, then retry Demo Seed.',
      );
    }
    projectKey = projects[0].key;
  }

  // Clean up any existing demo thesis entry in storage before re-seeding
  const existingDemo = await store.getDemoRegistry();
  if (existingDemo) {
    await store.deleteThesis(existingDemo.thesisId);
  }

  const issueTypeId = await discoverCreateIssueTypeId(projectKey, client);
  const thesisId = 'thesis-apx-my-demo';
  const seed = createDemoThesis(projectKey, nowIso, thesisId);

  // 2. Create the Investment Committee Approval Gate ticket in Jira
  const icTicket = await createJiraIssue(
    {
      projectKey,
      issueTypeId,
      summary: `[IC Gate] ${seed.meta.title} (${seed.meta.code})`,
      description: buildIcTicketDescriptionAdf(seed.meta),
      labels: ['hurdle-ic-gate', 'hurdle-demo'],
    },
    client,
  );

  const createdIssueKeys: string[] = [icTicket.key];
  const diligenceIssueKeys: string[] = [];

  // 3. Create 4 real Jira diligence tickets and wire their live keys to nodes
  const updatedNodes: AssumptionNode[] = [];
  for (const node of seed.graph.nodes) {
    const updatedBindings: JiraBinding[] = [];
    for (const templateBinding of node.jiraBindings) {
      const created = await createJiraIssue(
        {
          projectKey,
          issueTypeId,
          summary: `[Diligence] ${templateBinding.summary}`,
          description: buildDiligenceDescriptionAdf({
            thesisTitle: seed.meta.title,
            thesisCode: seed.meta.code,
            nodeKey: node.key,
            nodeLabel: node.label,
            isCritical: templateBinding.isCritical,
            downsideHaircutPct: templateBinding.downsideHaircutPct,
          }),
          labels: [
            'hurdle-diligence',
            'hurdle-demo',
            `hurdle-${node.key.replace(/_/g, '-')}`,
            ...(templateBinding.isCritical ? ['hurdle-critical'] : []),
          ],
        },
        client,
      );

      createdIssueKeys.push(created.key);
      diligenceIssueKeys.push(created.key);

      // Transition diligence items to Done so baseline starts CLEARED
      const transition = await transitionJiraIssueToDone(created.key, client);
      const diligenceState: JiraDiligenceState = transition.transitioned
        ? 'verified'
        : 'in_progress';

      if (!transition.transitioned) {
        warnings.push(
          `Could not auto-transition ${created.key} to Done in project ${projectKey}; kept as ${transition.statusName}.`,
        );
      }

      updatedBindings.push({
        ...templateBinding,
        issueKey: created.key,
        statusName: transition.statusName,
        diligenceState,
        varianceMultiplier: DILIGENCE_MULTIPLIERS[diligenceState],
        updatedAt: nowIso,
      });
    }

    updatedNodes.push({
      ...node,
      jiraBindings: updatedBindings,
    });
  }

  const meta: ThesisMeta = {
    ...seed.meta,
    icIssueKey: icTicket.key,
    updatedAt: nowIso,
  };
  const graph: ThesisGraph = {
    ...seed.graph,
    nodes: updatedNodes,
    updatedAt: nowIso,
  };

  // 4. Compute baseline 5,000-trial Cholesky Student-t simulation + genesis audit hash
  const baselineResult = runSimulation(
    meta,
    graph,
    {
      trials: DEFAULT_SIMULATION_TRIALS,
      degreesOfFreedom: DEFAULT_DEGREES_OF_FREEDOM,
      seed: DEFAULT_SIMULATION_SEED,
      shocks: [],
      triggerSource: 'demo_seed',
      actor,
    },
    now,
  );

  const genesisAudit = createAuditSnapshot({
    thesisId: meta.id,
    result: baselineResult,
    triggerSource: 'demo_seed',
    actor,
    summary: `Seeded Apex Photonics Malaysia (${meta.code}) demo with IC ticket ${icTicket.key} and ${diligenceIssueKeys.length} Jira diligence checks`,
    timestamp: nowIso,
  });

  // 5. Optional Confluence Investment Memo (gracefully skipped on Jira-only sites)
  let confluencePageId: string | undefined;
  let confluencePageTitle: string | undefined;
  let confluenceSpaceId: string | undefined;
  let confluenceSpaceKey: string | undefined;

  if (input.includeConfluence !== false) {
    const conf = await discoverConfluenceSpaces(client);
    if (conf.available && conf.spaces.length > 0) {
      const chosenSpace =
        (input.spaceId
          ? conf.spaces.find((s) => s.id === input.spaceId)
          : undefined) ??
        (input.spaceKey
          ? conf.spaces.find(
              (s) => s.key.toUpperCase() === input.spaceKey?.toUpperCase(),
            )
          : undefined) ??
        conf.spaces.find((s) => s.type === 'global') ??
        conf.spaces[0];

      if (chosenSpace) {
        try {
          const provisionalBundle = {
            meta,
            graph,
            latest: baselineResult,
            auditTrail: [genesisAudit],
          };
          const xhtml = buildConfluenceMemoXhtml(
            provisionalBundle,
            genesisAudit.hash,
          );
          const uniqueSuffix = nowIso.slice(11, 16).replace(':', '');
          const page = await createConfluencePage(
            {
              spaceId: chosenSpace.id,
              title: `${meta.title} (${meta.code}) - IC Memo [${uniqueSuffix}]`,
              storageValue: xhtml,
            },
            client,
          );
          confluencePageId = page.id;
          confluencePageTitle = page.title;
          confluenceSpaceId = chosenSpace.id;
          confluenceSpaceKey = chosenSpace.key;
        } catch (err) {
          warnings.push(
            `Confluence memo creation skipped: ${err instanceof Error ? err.message : 'permission denied'}.`,
          );
        }
      }
    } else {
      warnings.push(
        'Confluence not detected on this site; running in full Jira-only mode.',
      );
    }
  }

  const finalMeta: ThesisMeta = {
    ...meta,
    ...(confluencePageId ? { confluencePageId } : {}),
    ...(confluenceSpaceKey ? { confluenceSpaceKey } : {}),
  };

  const bundle = await store.saveBundle(
    finalMeta,
    graph,
    baselineResult,
    genesisAudit,
  );

  await store.saveDemoRegistry({
    thesisId: finalMeta.id,
    projectKey,
    icIssueKey: icTicket.key,
    diligenceIssueKeys,
    confluencePageId,
    confluenceSpaceId,
    confluenceSpaceKey,
    seededAt: nowIso,
  });

  return {
    ok: true,
    bundle,
    createdIssueKeys,
    icIssueKey: icTicket.key,
    confluencePageId,
    confluencePageTitle,
    warnings,
  };
}

/**
 * Cleanly resets seeded demo state in Forge Storage and removes seeded
 * Jira issues and Confluence memo page for repeatable judging and video takes.
 */
export async function resetDemoWorkspace(
  options: { deleteAtlassianArtifacts?: boolean } = {},
  deps: DemoSeedDependencies = {},
): Promise<DemoResetResult> {
  const store = deps.store ?? new HurdleStore();
  const client = deps.client ?? createDefaultProductClient();
  const deleteArtifacts = options.deleteAtlassianArtifacts !== false;

  const removedThesisIds: string[] = [];
  const deletedIssueKeys: string[] = [];
  const deletedPageIds: string[] = [];
  const warnings: string[] = [];

  const registry = await store.getDemoRegistry();
  const allIds = await store.listThesisIds();

  const demoIds = new Set<string>();
  if (registry?.thesisId) {
    demoIds.add(registry.thesisId);
  }
  for (const id of allIds) {
    const meta = await store.getMeta(id);
    if (meta?.isDemo) {
      demoIds.add(id);
    }
  }

  const issueKeysToDelete = new Set<string>();
  const pageIdsToDelete = new Set<string>();

  if (registry) {
    if (registry.icIssueKey) issueKeysToDelete.add(registry.icIssueKey);
    for (const k of registry.diligenceIssueKeys) {
      issueKeysToDelete.add(k);
    }
    if (registry.confluencePageId) {
      pageIdsToDelete.add(registry.confluencePageId);
    }
  }

  for (const id of demoIds) {
    const meta = await store.getMeta(id);
    if (meta?.icIssueKey) issueKeysToDelete.add(meta.icIssueKey);
    if (meta?.confluencePageId) pageIdsToDelete.add(meta.confluencePageId);
    await store.deleteThesis(id);
    removedThesisIds.push(id);
  }

  await store.clearDemoRegistry();

  if (deleteArtifacts) {
    for (const issueKey of issueKeysToDelete) {
      try {
        const ok = await deleteJiraIssue(issueKey, client);
        if (ok) {
          deletedIssueKeys.push(issueKey);
        } else {
          warnings.push(`Could not delete Jira issue ${issueKey}.`);
        }
      } catch {
        warnings.push(`Error while deleting Jira issue ${issueKey}.`);
      }
    }

    for (const pageId of pageIdsToDelete) {
      const ok = await deleteConfluencePage(pageId, client);
      if (ok) {
        deletedPageIds.push(pageId);
      } else {
        warnings.push(`Could not delete Confluence page ${pageId}.`);
      }
    }
  }

  return {
    ok: true,
    removedThesisIds,
    deletedIssueKeys,
    deletedPageIds,
    warnings,
  };
}
