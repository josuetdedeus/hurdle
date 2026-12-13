import {
  createPortfolioDemoDeals,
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
  GateStatus,
  JiraBinding,
  JiraDiligenceState,
  ThesisBundle,
  ThesisGraph,
  ThesisMeta,
} from '../shared/types';
import { createAuditSnapshot } from './audit';
import {
  buildConfluenceMemoXhtml,
  createConfluencePage,
  deleteConfluencePageDetailed,
  discoverConfluenceSpaces,
  findConfluenceDemoPageIds,
} from './confluence';
import {
  buildDiligenceDescriptionAdf,
  buildIcTicketDescriptionAdf,
  createDefaultProductClient,
  createJiraIssue,
  deleteJiraIssue,
  discoverCreateIssueTypeId,
  discoverJiraProjects,
  searchJiraIssuesByLabel,
  setJiraIssueGateProperty,
  transitionJiraIssueToDone,
  type ProductRequestClient,
} from './jira';
import { HurdleStore } from './storage';

export const DEMO_RESERVED_LABEL = 'hurdle-demo';

export interface DemoSeedDependencies {
  store?: HurdleStore;
  client?: ProductRequestClient;
  userClient?: ProductRequestClient;
  nowMs?: () => number;
}

function gateLabelWords(status: GateStatus): 'Clears hurdle' | 'At risk' | 'Blocked' {
  if (status === 'CLEARED') return 'Clears hurdle';
  if (status === 'DRIFT') return 'At risk';
  return 'Blocked';
}

async function runInBatches<T, R>(
  items: T[],
  concurrency: number,
  fn: (item: T, idx: number) => Promise<R>,
): Promise<R[]> {
  const results = new Array<R>(items.length);
  let cursor = 0;
  const workerCount = Math.max(1, Math.min(concurrency, items.length));
  await Promise.all(
    Array.from({ length: workerCount }, async () => {
      while (cursor < items.length) {
        const idx = cursor++;
        results[idx] = await fn(items[idx], idx);
      }
    }),
  );
  return results;
}

/**
 * 1-click Public Filings Portfolio Demo Seed:
 * Cleans up any earlier/legacy demo tickets first, then seeds all demo deals
 * in bounded parallel batches so seeding scales cleanly to 12 deals well
 * inside Forge's 25-second synchronous resolver timeout.
 */
export async function seedDemoWorkspace(
  input: DemoSeedInput = {},
  actor: string = 'Analyst',
  deps: DemoSeedDependencies = {},
): Promise<DemoSeedResult> {
  const store = deps.store ?? new HurdleStore();
  const client = deps.client ?? createDefaultProductClient();
  const userClient = deps.userClient ?? client;
  const now = deps.nowMs ? deps.nowMs() : Date.now();
  const nowIso = new Date(now).toISOString();
  const warnings: string[] = [];

  let projectKey = input.projectKey?.trim().toUpperCase();
  if (!projectKey) {
    const projects = await discoverJiraProjects(userClient);
    if (projects.length === 0) {
      throw new Error(
        'No accessible Jira projects found on this site. Create a Jira project first, then retry loading the demo.',
      );
    }
    projectKey = projects[0].key;
  }

  // Cleanly remove any earlier demo deals, legacy `hurdle-demo` tickets, and demo pages before re-seeding
  const existingDemo = await store.getDemoRegistry();
  const priorLegacyKeys = await searchJiraIssuesByLabel(
    DEMO_RESERVED_LABEL,
    projectKey,
    client,
  );
  if (existingDemo || priorLegacyKeys.length > 0) {
    const cleanup = await resetDemoWorkspace(
      { deleteAtlassianArtifacts: true, projectKey },
      { store, client, userClient, nowMs: deps.nowMs },
    );
    for (const w of cleanup.warnings) {
      warnings.push(w);
    }
  }

  const issueTypeId = await discoverCreateIssueTypeId(projectKey, client);
  const portfolioSeeds = createPortfolioDemoDeals(projectKey, nowIso);

  // Discover Confluence once up front if requested (gracefully skipped on Jira-only sites)
  let chosenConfluenceSpace: { id: string; key: string; name: string } | undefined;
  if (input.includeConfluence !== false) {
    const conf = await discoverConfluenceSpaces(userClient);
    if (conf.available && conf.spaces.length > 0) {
      chosenConfluenceSpace =
        (input.spaceId
          ? conf.spaces.find((s) => s.id === input.spaceId)
          : undefined) ??
        (input.spaceKey
          ? conf.spaces.find(
              (s) => s.key.toUpperCase() === input.spaceKey?.toUpperCase(),
            )
          : undefined) ??
        conf.spaces.find((s) => /hurdle/i.test(s.name) || /hurdle/i.test(s.key)) ??
        conf.spaces.find((s) => s.type === 'global') ??
        conf.spaces[0];
    } else {
      warnings.push(
        'Confluence not detected on this site; running in full Jira-only mode.',
      );
    }
  }

  interface SeededDealArtifact {
    bundle: ThesisBundle;
    thesisId: string;
    icIssueKey: string;
    diligenceKeys: string[];
    confluencePageId?: string;
    confluencePageTitle?: string;
  }

  // Seed deals in bounded parallel batches of 6 (with IC + diligence tickets in parallel per deal)
  // so all 12 international deals finish well inside Forge's 25-second timeout.
  const seededArtifacts = await runInBatches(
    portfolioSeeds,
    6,
    async (seed, dealIdx): Promise<SeededDealArtifact> => {
      const isFlagship = dealIdx === 0;

      // 1. Prepare diligence tasks & run IC ticket + diligence tickets concurrently
      const bindingTasks: Array<{
        nodeIdx: number;
        bindingIdx: number;
        node: AssumptionNode;
        tpl: JiraBinding;
      }> = [];
      seed.graph.nodes.forEach((node, nodeIdx) => {
        node.jiraBindings.forEach((tpl, bindingIdx) => {
          bindingTasks.push({ nodeIdx, bindingIdx, node, tpl });
        });
      });

      const [icTicket, createdBindings] = await Promise.all([
        createJiraIssue(
          {
            projectKey: projectKey!,
            issueTypeId,
            summary: `[Acquisition Gate] ${seed.meta.title} (${seed.meta.code})`,
            description: buildIcTicketDescriptionAdf(seed.meta),
            labels: ['hurdle-deal-gate', DEMO_RESERVED_LABEL],
          },
          client,
        ),
        runInBatches(
          bindingTasks,
          4,
          async ({ node, tpl }) => {
            const labels = [
              'hurdle-diligence',
              DEMO_RESERVED_LABEL,
              `hurdle-${node.key.replace(/_/g, '-')}`,
              ...(tpl.isCritical ? ['hurdle-critical'] : []),
              ...(tpl.diligenceState === 'flagged' ? ['flagged'] : []),
            ];

            const created = await createJiraIssue(
              {
                projectKey: projectKey!,
                issueTypeId,
                summary: `[Diligence] ${tpl.summary}`,
                description: buildDiligenceDescriptionAdf({
                  thesisTitle: seed.meta.title,
                  thesisCode: seed.meta.code,
                  nodeKey: node.key,
                  nodeLabel: node.label,
                  isCritical: tpl.isCritical,
                  downsideHaircutPct: tpl.downsideHaircutPct,
                }),
                labels,
              },
              client,
            );

            let finalState: JiraDiligenceState = tpl.diligenceState;
            let finalStatusName = tpl.statusName;

            if (tpl.diligenceState === 'verified') {
              const transition = await transitionJiraIssueToDone(created.key, client);
              if (transition.transitioned) {
                finalState = 'verified';
                finalStatusName = transition.statusName;
              } else {
                finalState = 'in_progress';
                finalStatusName = transition.statusName;
                warnings.push(
                  `Could not auto-transition ${created.key} to Done in ${projectKey}; kept as ${transition.statusName}.`,
                );
              }
            } else if (tpl.diligenceState === 'flagged') {
              finalState = 'flagged';
              finalStatusName = 'Flagged';
            } else {
              finalState = 'in_progress';
              finalStatusName = 'To Do';
            }

            return {
              issueKey: created.key,
              binding: {
                ...tpl,
                issueKey: created.key,
                statusName: finalStatusName,
                diligenceState: finalState,
                varianceMultiplier: DILIGENCE_MULTIPLIERS[finalState],
                updatedAt: nowIso,
              } as JiraBinding,
            };
          },
        ),
      ]);

      // Reassemble updated nodes preserving exact order
      const bindingLookup = new Map<string, JiraBinding>();
      const dealDiligenceKeys: string[] = [];
      bindingTasks.forEach((task, i) => {
        bindingLookup.set(`${task.nodeIdx}:${task.bindingIdx}`, createdBindings[i].binding);
        dealDiligenceKeys.push(createdBindings[i].issueKey);
      });

      const updatedNodes: AssumptionNode[] = seed.graph.nodes.map((node, nodeIdx) => ({
        ...node,
        jiraBindings: node.jiraBindings.map((tpl, bindingIdx) =>
          bindingLookup.get(`${nodeIdx}:${bindingIdx}`) ?? tpl,
        ),
      }));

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
        graph,
        triggerSource: 'demo_seed',
        actor,
        summary: `Seeded ${meta.code} acquisition baseline (${gateLabelWords(baselineResult.gateStatus)}, ${(baselineResult.pHurdleMet * 100).toFixed(0)}% chance of clearing)`,
        timestamp: nowIso,
        isCommitteeReview: true,
        reviewLabel: 'IC Review #1 (Baseline)',
      });

      let dealPageId: string | undefined;
      let dealPageTitle: string | undefined;
      let pageMetaPatch: Partial<ThesisMeta> = {};

      // Run Jira gate property write and optional flagship Confluence memo in parallel
      const propPromise = setJiraIssueGateProperty(
        icTicket.key,
        {
          gate: gateLabelWords(baselineResult.gateStatus),
          rawStatus: baselineResult.gateStatus,
          chanceOfClearing: Math.round(baselineResult.pHurdleMet * 100),
          cvar5: baselineResult.cvar5UpsidePct,
          openBlockers: baselineResult.openBlockerCount,
          updatedAt: baselineResult.computedAt,
        },
        client,
      );

      const confPromise =
        isFlagship && chosenConfluenceSpace
          ? (async () => {
              try {
                const provisionalBundle: ThesisBundle = {
                  meta,
                  graph,
                  latest: baselineResult,
                  auditTrail: [genesisAudit],
                };
                const xhtml = buildConfluenceMemoXhtml(
                  provisionalBundle,
                  genesisAudit.hash,
                );
                const uniqueSuffix = nowIso.slice(11, 19).replace(/:/g, '');
                const page = await createConfluencePage(
                  {
                    spaceId: chosenConfluenceSpace.id,
                    title: `${meta.title} (${meta.code}) - IC Memo [${uniqueSuffix}]`,
                    storageValue: xhtml,
                  },
                  client,
                );
                dealPageId = page.id;
                dealPageTitle = page.title;
                pageMetaPatch = {
                  confluencePageId: page.id,
                  confluenceSpaceKey: chosenConfluenceSpace.key,
                };
              } catch (err) {
                warnings.push(
                  `Confluence memo creation skipped: ${err instanceof Error ? err.message : 'permission denied'}.`,
                );
              }
            })()
          : Promise.resolve();

      await Promise.all([propPromise, confPromise]);

      const finalMeta: ThesisMeta = {
        ...meta,
        ...pageMetaPatch,
        lastReviewSequence: genesisAudit.sequence,
      };

      const bundle = await store.saveBundle(
        finalMeta,
        graph,
        baselineResult,
        genesisAudit,
      );

      return {
        bundle,
        thesisId: finalMeta.id,
        icIssueKey: icTicket.key,
        diligenceKeys: dealDiligenceKeys,
        confluencePageId: dealPageId,
        confluencePageTitle: dealPageTitle,
      };
    },
  );

  // Preserve deterministic deal index order in KVS after parallel seeding
  const existingIds = await store.listThesisIds();
  const seededThesisIds = seededArtifacts.map((a) => a.thesisId);
  const nonDemoIds = existingIds.filter((id) => !seededThesisIds.includes(id));
  await store.setThesisIds([...seededThesisIds, ...nonDemoIds]);

  const createdIssueKeys: string[] = [];
  const allDiligenceKeys: string[] = [];
  for (const a of seededArtifacts) {
    createdIssueKeys.push(a.icIssueKey, ...a.diligenceKeys);
    allDiligenceKeys.push(...a.diligenceKeys);
  }

  const flagship = seededArtifacts[0];

  await store.saveDemoRegistry({
    thesisId: flagship.thesisId,
    thesisIds: seededThesisIds,
    projectKey,
    icIssueKey: flagship.icIssueKey,
    diligenceIssueKeys: allDiligenceKeys,
    allIssueKeys: createdIssueKeys,
    confluencePageId: flagship.confluencePageId,
    confluenceSpaceId: chosenConfluenceSpace?.id,
    confluenceSpaceKey: chosenConfluenceSpace?.key,
    seededAt: nowIso,
  });

  return {
    ok: true,
    bundle: flagship.bundle,
    createdIssueKeys,
    icIssueKey: flagship.icIssueKey,
    confluencePageId: flagship.confluencePageId,
    confluencePageTitle: flagship.confluencePageTitle,
    warnings,
  };
}

/**
 * Cleanly resets all seeded demo deals in Forge Storage and removes every
 * tracked AND legacy `hurdle-demo` Jira ticket and Confluence demo page,
 * while protecting any Jira issue referenced by a non-demo user deal so no
 * deal is ever left pointing at a deleted ticket.
 */
export async function resetDemoWorkspace(
  options: { deleteAtlassianArtifacts?: boolean; projectKey?: string } = {},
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
  if (registry?.thesisId) demoIds.add(registry.thesisId);
  for (const id of registry?.thesisIds ?? []) {
    demoIds.add(id);
  }

  // Inspect all metas in parallel to classify demo vs non-demo deals and protect non-demo ticket links
  const allMetas = await Promise.all(allIds.map((id) => store.getMeta(id)));
  const protectedNonDemoIssueKeys = new Set<string>();
  const protectedNonDemoPageIds = new Set<string>();

  for (let i = 0; i < allIds.length; i++) {
    const id = allIds[i];
    const meta = allMetas[i];
    if (meta?.isDemo) {
      demoIds.add(id);
    } else if (meta && !demoIds.has(id)) {
      if (meta.icIssueKey) {
        protectedNonDemoIssueKeys.add(meta.icIssueKey.toUpperCase());
      }
      if (meta.confluencePageId) {
        protectedNonDemoPageIds.add(meta.confluencePageId);
      }
      if (meta.decisionRecordPageId) {
        protectedNonDemoPageIds.add(meta.decisionRecordPageId);
      }
    }
  }

  const issueKeysToDelete = new Set<string>();
  const pageIdsToDelete = new Set<string>();
  const targetProjectKey = options.projectKey?.trim().toUpperCase() || registry?.projectKey;

  if (registry) {
    if (registry.icIssueKey) issueKeysToDelete.add(registry.icIssueKey.toUpperCase());
    for (const k of registry.diligenceIssueKeys ?? []) {
      issueKeysToDelete.add(k.toUpperCase());
    }
    for (const k of registry.allIssueKeys ?? []) {
      issueKeysToDelete.add(k.toUpperCase());
    }
    if (registry.confluencePageId) {
      pageIdsToDelete.add(registry.confluencePageId);
    }
  }

  for (const id of demoIds) {
    const [meta, graph] = await Promise.all([
      store.getMeta(id),
      store.getGraph(id),
    ]);
    if (meta?.icIssueKey) issueKeysToDelete.add(meta.icIssueKey.toUpperCase());
    if (graph) {
      for (const node of graph.nodes) {
        for (const b of node.jiraBindings) {
          if (b.issueKey) issueKeysToDelete.add(b.issueKey.toUpperCase());
        }
      }
    }
    if (meta?.confluencePageId) pageIdsToDelete.add(meta.confluencePageId);
    if (meta?.decisionRecordPageId) pageIdsToDelete.add(meta.decisionRecordPageId);
    await store.deleteThesis(id);
    removedThesisIds.push(id);
  }

  await store.clearDemoRegistry();

  if (deleteArtifacts) {
    // Also discover any earlier/legacy Jira issues carrying the reserved `hurdle-demo` label
    const labeledKeys = await searchJiraIssuesByLabel(
      DEMO_RESERVED_LABEL,
      targetProjectKey,
      client,
    );
    for (const k of labeledKeys) {
      issueKeysToDelete.add(k.toUpperCase());
    }

    // Also discover any earlier orphaned Confluence demo pages in the demo space
    if (registry?.confluenceSpaceId) {
      const legacyPageIds = await findConfluenceDemoPageIds(
        registry.confluenceSpaceId,
        client,
      );
      for (const pid of legacyPageIds) {
        pageIdsToDelete.add(pid);
      }
    }

    // Never delete a Jira issue or Confluence page still referenced by an active non-demo user deal
    const safeIssuesToDelete: string[] = [];
    for (const issueKey of issueKeysToDelete) {
      if (protectedNonDemoIssueKeys.has(issueKey)) {
        warnings.push(
          `Kept Jira issue ${issueKey} because it is linked to an active non-demo deal.`,
        );
      } else {
        safeIssuesToDelete.push(issueKey);
      }
    }

    const safePagesToDelete: string[] = [];
    for (const pageId of pageIdsToDelete) {
      if (!protectedNonDemoPageIds.has(pageId)) {
        safePagesToDelete.push(pageId);
      }
    }

    await runInBatches(safeIssuesToDelete, 5, async (issueKey) => {
      try {
        const ok = await deleteJiraIssue(issueKey, client);
        if (ok) {
          deletedIssueKeys.push(issueKey);
        } else {
          warnings.push(`Could not delete Jira issue ${issueKey}.`);
        }
      } catch (err) {
        warnings.push(
          `Error deleting Jira issue ${issueKey}: ${err instanceof Error ? err.message : 'request failed'}.`,
        );
      }
    });

    await runInBatches(safePagesToDelete, 5, async (pageId) => {
      const res = await deleteConfluencePageDetailed(pageId, client);
      if (res.ok) {
        deletedPageIds.push(pageId);
      } else {
        warnings.push(
          `Could not delete Confluence page ${pageId} (${res.status ? `HTTP ${res.status}: ` : ''}${res.error ?? 'permission denied'}).`,
        );
      }
    });
  }

  return {
    ok: true,
    removedThesisIds,
    deletedIssueKeys,
    deletedPageIds,
    warnings,
  };
}
