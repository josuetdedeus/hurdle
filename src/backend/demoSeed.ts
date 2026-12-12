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
  setJiraIssueGateProperty,
  transitionJiraIssueToDone,
  type ProductRequestClient,
} from './jira';
import { HurdleStore } from './storage';

export interface DemoSeedDependencies {
  store?: HurdleStore;
  client?: ProductRequestClient;
  nowMs?: () => number;
}

function gateLabelWords(status: GateStatus): 'Clears hurdle' | 'At risk' | 'Blocked' {
  if (status === 'CLEARED') return 'Clears hurdle';
  if (status === 'DRIFT') return 'At risk';
  return 'Blocked';
}

/**
 * 1-click Public Filings Portfolio Demo Seed:
 * Discovers an available Jira project (and Confluence space if installed)
 * and seeds 4 illustrative public acquisitions built from SEC filings and
 * Aswath Damodaran's Jan 2026 NYU Stern data:
 *   1. AVGO-VMW (Broadcom / VMware) - $61B equity + $8B net debt, $8.5B EBITDA target
 *   2. PFE-SGEN (Pfizer / Seagen) - $43B EV, $31B new debt, oncology pipeline
 *   3. MSFT-ATVI (Microsoft / Activision Blizzard) - $68.7B EV, UK CMA / US FTC review
 *   4. NOVO-CTLT (Novo Holdings / Catalent) - $16.5B EV, EUR/USD cross-border FX
 * Writes indexed Jira entity properties (`hurdleGate`, `hurdleChance`, `hurdleBlockers`)
 * so native Jira JQL filters work immediately.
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

  // Clear any prior demo entries in KVS
  const existingDemo = await store.getDemoRegistry();
  if (existingDemo) {
    const oldIds = existingDemo.thesisIds ?? [existingDemo.thesisId];
    for (const id of oldIds) {
      await store.deleteThesis(id);
    }
  }

  const issueTypeId = await discoverCreateIssueTypeId(projectKey, client);
  const portfolioSeeds = createPortfolioDemoDeals(projectKey, nowIso);

  const createdIssueKeys: string[] = [];
  const allDiligenceKeys: string[] = [];
  const seededThesisIds: string[] = [];

  let flagshipBundle: ThesisBundle | null = null;
  let flagshipIcKey: string | undefined;
  let confluencePageId: string | undefined;
  let confluencePageTitle: string | undefined;
  let confluenceSpaceId: string | undefined;
  let confluenceSpaceKey: string | undefined;

  for (let dealIdx = 0; dealIdx < portfolioSeeds.length; dealIdx++) {
    const seed = portfolioSeeds[dealIdx];
    const isFlagship = dealIdx === 0;

    // 1. Create real Jira Deal Approval ticket
    const icTicket = await createJiraIssue(
      {
        projectKey,
        issueTypeId,
        summary: `[Acquisition Gate] ${seed.meta.title} (${seed.meta.code})`,
        description: buildIcTicketDescriptionAdf(seed.meta),
        labels: ['hurdle-deal-gate', 'hurdle-demo'],
      },
      client,
    );
    createdIssueKeys.push(icTicket.key);
    if (isFlagship) {
      flagshipIcKey = icTicket.key;
    }

    // 2. Create real linked Jira diligence checks
    const updatedNodes: AssumptionNode[] = [];
    for (const node of seed.graph.nodes) {
      const updatedBindings: JiraBinding[] = [];
      for (const tpl of node.jiraBindings) {
        const labels = [
          'hurdle-diligence',
          'hurdle-demo',
          `hurdle-${node.key.replace(/_/g, '-')}`,
          ...(tpl.isCritical ? ['hurdle-critical'] : []),
          ...(tpl.diligenceState === 'flagged' ? ['flagged'] : []),
        ];

        const created = await createJiraIssue(
          {
            projectKey,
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

        createdIssueKeys.push(created.key);
        allDiligenceKeys.push(created.key);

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

        updatedBindings.push({
          ...tpl,
          issueKey: created.key,
          statusName: finalStatusName,
          diligenceState: finalState,
          varianceMultiplier: DILIGENCE_MULTIPLIERS[finalState],
          updatedAt: nowIso,
        });
      }
      updatedNodes.push({ ...node, jiraBindings: updatedBindings });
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

    // Write indexed Jira entity property for native JQL (`hurdleGate = "Blocked"`)
    await setJiraIssueGateProperty(
      icTicket.key,
      {
        gate: gateLabelWords(baselineResult.gateStatus),
        rawStatus: baselineResult.gateStatus,
        chanceOfClearing: Math.round(baselineResult.pHurdleMet * 1000) / 10,
        cvar5: baselineResult.cvar5UpsidePct,
        openBlockers: baselineResult.openBlockerCount,
        updatedAt: baselineResult.computedAt,
      },
      client,
    );

    // Optional Confluence IC Memo for the flagship deal (gracefully skipped on Jira-only sites)
    let pageMetaPatch: Partial<ThesisMeta> = {};
    if (isFlagship && input.includeConfluence !== false) {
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
          conf.spaces.find((s) => /hurdle/i.test(s.name) || /hurdle/i.test(s.key)) ??
          conf.spaces.find((s) => s.type === 'global') ??
          conf.spaces[0];

        if (chosenSpace) {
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
            pageMetaPatch = {
              confluencePageId: page.id,
              confluenceSpaceKey: chosenSpace.key,
            };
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
      ...pageMetaPatch,
      lastReviewSequence: genesisAudit.sequence,
    };

    const bundle = await store.saveBundle(
      finalMeta,
      graph,
      baselineResult,
      genesisAudit,
    );
    seededThesisIds.push(finalMeta.id);

    if (isFlagship) {
      flagshipBundle = bundle;
    }
  }

  await store.saveDemoRegistry({
    thesisId: seededThesisIds[0],
    thesisIds: seededThesisIds,
    projectKey,
    icIssueKey: flagshipIcKey,
    diligenceIssueKeys: allDiligenceKeys,
    allIssueKeys: createdIssueKeys,
    confluencePageId,
    confluenceSpaceId,
    confluenceSpaceKey,
    seededAt: nowIso,
  });

  return {
    ok: true,
    bundle: flagshipBundle!,
    createdIssueKeys,
    icIssueKey: flagshipIcKey,
    confluencePageId,
    confluencePageTitle,
    warnings,
  };
}

/**
 * Cleanly resets all seeded demo deals in Forge Storage and removes seeded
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
  if (registry?.thesisId) demoIds.add(registry.thesisId);
  for (const id of registry?.thesisIds ?? []) {
    demoIds.add(id);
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
    for (const k of registry.diligenceIssueKeys ?? []) {
      issueKeysToDelete.add(k);
    }
    for (const k of registry.allIssueKeys ?? []) {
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
    if (meta?.decisionRecordPageId) pageIdsToDelete.add(meta.decisionRecordPageId);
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
