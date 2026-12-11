import {
  createTemplateThesis,
  DEFAULT_DEGREES_OF_FREEDOM,
  DEFAULT_SIMULATION_SEED,
  DEFAULT_SIMULATION_TRIALS,
  DILIGENCE_MULTIPLIERS,
  runSimulation,
} from '../engine/index';
import type {
  AuditVerificationResult,
  ConfluenceSyncResult,
  CreateDiligenceTaskInput,
  GateStatus,
  JiraBinding,
  ShockDelta,
  SimulationResult,
  ThesisBundle,
  ThesisGraph,
  ThesisMeta,
  ThesisSummaryItem,
  TriggerSource,
  UpdateNodeInput,
  ValuationModelType,
} from '../shared/types';
import { createAuditSnapshot, verifyAuditChain } from './audit';
import {
  buildConfluenceMemoXhtml,
  getConfluencePage,
  parseConfluenceAssumptionTable,
  updateConfluencePage,
} from './confluence';
import {
  buildDiligenceDescriptionAdf,
  buildGateTransitionAdfComment,
  classifyJiraIssueState,
  createDefaultProductClient,
  createJiraIssue,
  discoverCreateIssueTypeId,
  getJiraIssue,
  mergeClassifiedIntoBinding,
  postJiraComment,
  type JiraIssueResponse,
  type ProductRequestClient,
} from './jira';
import { HurdleStore } from './storage';

export interface OrchestratorOptions {
  store?: HurdleStore;
  client?: ProductRequestClient;
  nowMs?: () => number;
}

export interface JiraUpdatedEventPayload {
  issue?: JiraIssueResponse;
  atlassianId?: string;
  associatedUsers?: Array<{ accountId?: string }>;
  changelog?: {
    items?: Array<{
      field?: string;
      fromString?: string | null;
      toString?: string | null;
    }>;
  };
}

export interface JiraTriggerHandleResult {
  handled: boolean;
  changed: boolean;
  thesisId?: string;
  issueKey?: string;
  prevGateStatus?: GateStatus;
  nextGateStatus?: GateStatus;
  commentPosted?: boolean;
  confluenceSynced?: boolean;
  reason?: string;
}

export interface ShockCommitOptions {
  triggerSource?: TriggerSource;
  actor?: string;
  note?: string;
  trials?: number;
  degreesOfFreedom?: number;
  seed?: number;
  postJiraComment?: boolean;
  syncConfluence?: boolean;
}

export class HurdleOrchestrator {
  public readonly store: HurdleStore;
  public readonly client: ProductRequestClient;
  private readonly nowMs: () => number;

  constructor(options: OrchestratorOptions = {}) {
    this.store = options.store ?? new HurdleStore();
    this.client = options.client ?? createDefaultProductClient();
    this.nowMs = options.nowMs ?? (() => Date.now());
  }

  async listThesisSummaries(): Promise<ThesisSummaryItem[]> {
    const ids = await this.store.listThesisIds();
    const pairs = await Promise.all(
      ids.map(async (id) => {
        const [meta, latest] = await Promise.all([
          this.store.getMeta(id),
          this.store.getLatestResult(id),
        ]);
        return { meta, latest };
      }),
    );

    const summaries: ThesisSummaryItem[] = [];
    for (const { meta, latest } of pairs) {
      if (!meta || !latest) continue;
      summaries.push({
        id: meta.id,
        code: meta.code,
        title: meta.title,
        sector: meta.sector,
        template: meta.template,
        projectKey: meta.projectKey,
        icIssueKey: meta.icIssueKey,
        confluencePageId: meta.confluencePageId,
        confluenceSpaceKey: meta.confluenceSpaceKey,
        gateStatus: latest.gateStatus,
        pHurdleMet: latest.pHurdleMet,
        cvar5UpsidePct: latest.cvar5UpsidePct,
        baseUpsidePct: latest.baseUpsidePct,
        openBlockerCount: latest.openBlockerCount,
        staleNodeCount: latest.staleNodeCount,
        updatedAt: meta.updatedAt,
        isDemo: meta.isDemo,
      });
    }

    summaries.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
    return summaries;
  }

  async resolveThesisId(context: {
    thesisId?: string;
    issueKey?: string;
    contentId?: string;
    projectKey?: string;
  }): Promise<string | null> {
    if (context.thesisId) {
      const exists = await this.store.getMeta(context.thesisId);
      if (exists) return exists.id;
    }

    if (context.issueKey) {
      const mapped = await this.store.findThesisIdByIssue(context.issueKey);
      if (mapped) {
        const exists = await this.store.getMeta(mapped);
        if (exists) return exists.id;
      }
    }

    if (context.contentId) {
      const mapped = await this.store.findThesisIdByPage(context.contentId);
      if (mapped) {
        const exists = await this.store.getMeta(mapped);
        if (exists) return exists.id;
      }
    }

    const ids = await this.store.listThesisIds();
    if (context.projectKey) {
      for (const id of ids) {
        const meta = await this.store.getMeta(id);
        if (
          meta &&
          meta.projectKey.toUpperCase() === context.projectKey.toUpperCase()
        ) {
          return meta.id;
        }
      }
    }

    return ids[0] ?? null;
  }

  async getThesisBundle(thesisId: string): Promise<ThesisBundle | undefined> {
    return this.store.getBundle(thesisId);
  }

  async verifyAuditTrail(thesisId: string): Promise<AuditVerificationResult> {
    const log = await this.store.getAuditLog(thesisId);
    return verifyAuditChain(log.snapshots, log.anchorPrevHash);
  }

  async previewShock(
    thesisId: string,
    shocks: ShockDelta[],
    options: {
      trials?: number;
      degreesOfFreedom?: number;
      seed?: number;
      triggerSource?: TriggerSource;
    } = {},
  ): Promise<SimulationResult> {
    const [meta, graph] = await Promise.all([
      this.store.getMeta(thesisId),
      this.store.getGraph(thesisId),
    ]);
    if (!meta || !graph) {
      throw new Error(`Thesis "${thesisId}" not found.`);
    }

    return runSimulation(
      meta,
      graph,
      {
        trials: options.trials ?? DEFAULT_SIMULATION_TRIALS,
        degreesOfFreedom:
          options.degreesOfFreedom ?? DEFAULT_DEGREES_OF_FREEDOM,
        seed: options.seed ?? DEFAULT_SIMULATION_SEED,
        shocks,
        triggerSource: options.triggerSource ?? 'shock_lab',
      },
      this.nowMs(),
    );
  }

  async commitShock(
    thesisId: string,
    shocks: ShockDelta[],
    options: ShockCommitOptions = {},
  ): Promise<ThesisBundle> {
    const [meta, graph, previousTrail] = await Promise.all([
      this.store.getMeta(thesisId),
      this.store.getGraph(thesisId),
      this.store.getAuditTrail(thesisId),
    ]);
    if (!meta || !graph) {
      throw new Error(`Thesis "${thesisId}" not found.`);
    }

    const now = this.nowMs();
    const nowIso = new Date(now).toISOString();
    const triggerSource = options.triggerSource ?? 'shock_lab';
    const actor = options.actor ?? 'analyst';

    const result = runSimulation(
      meta,
      graph,
      {
        trials: options.trials ?? DEFAULT_SIMULATION_TRIALS,
        degreesOfFreedom:
          options.degreesOfFreedom ?? DEFAULT_DEGREES_OF_FREEDOM,
        seed: options.seed ?? DEFAULT_SIMULATION_SEED,
        shocks,
        triggerSource,
        actor,
        note: options.note,
      },
      now,
    );

    const updatedMeta: ThesisMeta = { ...meta, updatedAt: nowIso };
    const previousSnapshot = previousTrail[previousTrail.length - 1];
    const shockDesc =
      shocks.length > 0
        ? shocks
            .map(
              (s) =>
                `${s.nodeKey} ${s.delta >= 0 ? '+' : ''}${s.delta}${s.mode === 'relative_pct' ? '%' : ''}`,
            )
            .join(', ')
        : 'baseline reset (no shocks)';

    const summary = options.note
      ? `${options.note} (${shockDesc})`
      : `Committed scenario: ${shockDesc}`;

    const auditSnapshot = createAuditSnapshot({
      thesisId,
      result,
      previousSnapshot,
      triggerSource,
      actor,
      summary,
      timestamp: nowIso,
    });

    const bundle = await this.store.saveBundle(
      updatedMeta,
      graph,
      result,
      auditSnapshot,
    );

    const gateChanged =
      previousSnapshot !== undefined &&
      previousSnapshot.gateStatus !== result.gateStatus;

    if (
      updatedMeta.icIssueKey &&
      (options.postJiraComment === true ||
        (options.postJiraComment !== false && gateChanged))
    ) {
      await this.tryPostGateComment({
        meta: updatedMeta,
        result,
        prevGateStatus: previousSnapshot?.gateStatus,
        triggerLabel: `Scenario Stress-Test (${triggerSource})`,
        detailLine: summary,
        auditHash: auditSnapshot.hash,
      });
    }

    if (updatedMeta.confluencePageId && options.syncConfluence !== false && gateChanged) {
      await this.tryPushConfluenceMemo(bundle, auditSnapshot.hash);
    }

    return bundle;
  }

  async updateNodeAssumption(
    thesisId: string,
    input: UpdateNodeInput,
    actor: string = 'analyst',
  ): Promise<ThesisBundle> {
    const [meta, graph, previousTrail] = await Promise.all([
      this.store.getMeta(thesisId),
      this.store.getGraph(thesisId),
      this.store.getAuditTrail(thesisId),
    ]);
    if (!meta || !graph) {
      throw new Error(`Thesis "${thesisId}" not found.`);
    }

    const nodeIdx = graph.nodes.findIndex((n) => n.key === input.nodeKey);
    if (nodeIdx === -1) {
      throw new Error(
        `Assumption node "${input.nodeKey}" not found in thesis "${thesisId}".`,
      );
    }

    const now = this.nowMs();
    const nowIso = new Date(now).toISOString();
    const target = graph.nodes[nodeIdx];
    const updatedNode = {
      ...target,
      ...(input.baseValue !== undefined && Number.isFinite(input.baseValue)
        ? { baseValue: input.baseValue }
        : {}),
      ...(input.downsideValue !== undefined &&
      Number.isFinite(input.downsideValue)
        ? { downsideValue: input.downsideValue }
        : {}),
      ...(input.upsideValue !== undefined && Number.isFinite(input.upsideValue)
        ? { upsideValue: input.upsideValue }
        : {}),
      ...(input.stdDev !== undefined &&
      Number.isFinite(input.stdDev) &&
      input.stdDev >= 0
        ? { stdDev: input.stdDev }
        : {}),
      ...(input.ttlDays !== undefined &&
      Number.isFinite(input.ttlDays) &&
      input.ttlDays > 0
        ? { ttlDays: Math.round(input.ttlDays) }
        : {}),
      ...(input.markVerified || input.baseValue !== undefined
        ? { lastVerifiedAt: nowIso }
        : {}),
    };

    const nextNodes = [...graph.nodes];
    nextNodes[nodeIdx] = updatedNode;
    const nextGraph: ThesisGraph = {
      ...graph,
      nodes: nextNodes,
      updatedAt: nowIso,
    };
    const nextMeta: ThesisMeta = { ...meta, updatedAt: nowIso };

    const result = runSimulation(
      nextMeta,
      nextGraph,
      {
        trials: DEFAULT_SIMULATION_TRIALS,
        degreesOfFreedom: DEFAULT_DEGREES_OF_FREEDOM,
        seed: DEFAULT_SIMULATION_SEED,
        shocks: [],
        triggerSource: 'manual',
        actor,
      },
      now,
    );

    const previousSnapshot = previousTrail[previousTrail.length - 1];
    const summary = input.markVerified
      ? `Verified and updated "${updatedNode.label}" (${updatedNode.key})`
      : `Updated assumption "${updatedNode.label}" (${updatedNode.key}) to ${updatedNode.baseValue}`;

    const auditSnapshot = createAuditSnapshot({
      thesisId,
      result,
      previousSnapshot,
      triggerSource: 'manual',
      actor,
      summary,
      timestamp: nowIso,
    });

    const bundle = await this.store.saveBundle(
      nextMeta,
      nextGraph,
      result,
      auditSnapshot,
    );

    const gateChanged =
      previousSnapshot !== undefined &&
      previousSnapshot.gateStatus !== result.gateStatus;

    if (nextMeta.icIssueKey && gateChanged) {
      await this.tryPostGateComment({
        meta: nextMeta,
        result,
        prevGateStatus: previousSnapshot?.gateStatus,
        triggerLabel: 'Manual Assumption Update',
        detailLine: summary,
        auditHash: auditSnapshot.hash,
      });
    }

    if (nextMeta.confluencePageId) {
      await this.tryPushConfluenceMemo(bundle, auditSnapshot.hash);
    }

    return bundle;
  }

  async createAndBindDiligenceTask(
    input: CreateDiligenceTaskInput,
    actor: string = 'analyst',
    triggerSource: TriggerSource = 'manual',
  ): Promise<{ issueKey: string; bundle: ThesisBundle }> {
    const resolvedId = await this.resolveThesisId({ thesisId: input.thesisId });
    if (!resolvedId) {
      throw new Error('No active thesis found. Seed or create a thesis first.');
    }

    const [meta, graph, previousTrail] = await Promise.all([
      this.store.getMeta(resolvedId),
      this.store.getGraph(resolvedId),
      this.store.getAuditTrail(resolvedId),
    ]);
    if (!meta || !graph) {
      throw new Error(`Thesis "${resolvedId}" not found.`);
    }

    const nodeIdx = graph.nodes.findIndex((n) => n.key === input.nodeKey);
    if (nodeIdx === -1) {
      throw new Error(
        `Assumption node "${input.nodeKey}" not found in thesis "${meta.code}".`,
      );
    }

    const targetNode = graph.nodes[nodeIdx];
    const isCritical = Boolean(input.isCritical);
    const downsideHaircutPct = input.downsideHaircutPct ?? (isCritical ? 35 : 20);
    const issueTypeId = await discoverCreateIssueTypeId(
      meta.projectKey,
      this.client,
    );

    const created = await createJiraIssue(
      {
        projectKey: meta.projectKey,
        issueTypeId,
        summary: input.summary,
        description: buildDiligenceDescriptionAdf({
          thesisTitle: meta.title,
          thesisCode: meta.code,
          nodeKey: targetNode.key,
          nodeLabel: targetNode.label,
          isCritical,
          downsideHaircutPct,
        }),
        labels: [
          'hurdle-diligence',
          `hurdle-${targetNode.key.replace(/_/g, '-')}`,
          ...(isCritical ? ['hurdle-critical'] : []),
        ],
      },
      this.client,
    );

    const now = this.nowMs();
    const nowIso = new Date(now).toISOString();
    const newBinding: JiraBinding = {
      issueKey: created.key,
      summary: input.summary,
      statusName: 'To Do',
      diligenceState: 'in_progress',
      isCritical,
      varianceMultiplier: DILIGENCE_MULTIPLIERS.in_progress,
      downsideHaircutPct,
      updatedAt: nowIso,
    };

    const nextNodes = [...graph.nodes];
    nextNodes[nodeIdx] = {
      ...targetNode,
      jiraBindings: [...targetNode.jiraBindings, newBinding],
    };

    const nextGraph: ThesisGraph = {
      ...graph,
      nodes: nextNodes,
      updatedAt: nowIso,
    };
    const nextMeta: ThesisMeta = { ...meta, updatedAt: nowIso };
    const latestPrev = await this.store.getLatestResult(resolvedId);

    const result = runSimulation(
      nextMeta,
      nextGraph,
      {
        trials: DEFAULT_SIMULATION_TRIALS,
        degreesOfFreedom: DEFAULT_DEGREES_OF_FREEDOM,
        seed: DEFAULT_SIMULATION_SEED,
        shocks: latestPrev?.appliedShocks ?? [],
        triggerSource,
        actor,
      },
      now,
    );

    const previousSnapshot = previousTrail[previousTrail.length - 1];
    const summary = `Bound new Jira diligence task ${created.key} ("${input.summary}") to ${targetNode.key}`;
    const auditSnapshot = createAuditSnapshot({
      thesisId: resolvedId,
      result,
      previousSnapshot,
      triggerSource,
      actor,
      summary,
      timestamp: nowIso,
    });

    const bundle = await this.store.saveBundle(
      nextMeta,
      nextGraph,
      result,
      auditSnapshot,
    );

    if (
      nextMeta.icIssueKey &&
      previousSnapshot &&
      previousSnapshot.gateStatus !== result.gateStatus
    ) {
      await this.tryPostGateComment({
        meta: nextMeta,
        result,
        prevGateStatus: previousSnapshot.gateStatus,
        triggerLabel: `New Diligence Binding (${created.key})`,
        detailLine: summary,
        auditHash: auditSnapshot.hash,
      });
    }

    return { issueKey: created.key, bundle };
  }

  async refreshJiraBindings(
    thesisId: string,
    actor: string = 'system',
    forceRecompute: boolean = false,
  ): Promise<{ changed: boolean; updatedKeys: string[]; bundle: ThesisBundle }> {
    const [meta, graph, latestPrev, previousTrail] = await Promise.all([
      this.store.getMeta(thesisId),
      this.store.getGraph(thesisId),
      this.store.getLatestResult(thesisId),
      this.store.getAuditTrail(thesisId),
    ]);
    if (!meta || !graph || !latestPrev) {
      throw new Error(`Thesis "${thesisId}" not found.`);
    }

    const now = this.nowMs();
    const nowIso = new Date(now).toISOString();
    const issueCache = new Map<string, JiraIssueResponse | null>();
    const uniqueKeys = new Set<string>();

    for (const node of graph.nodes) {
      for (const b of node.jiraBindings) {
        uniqueKeys.add(b.issueKey.toUpperCase());
      }
    }

    await Promise.all(
      Array.from(uniqueKeys).map(async (key) => {
        try {
          const issue = await getJiraIssue(key, this.client);
          issueCache.set(key, issue);
        } catch {
          issueCache.set(key, null);
        }
      }),
    );

    const updatedKeys: string[] = [];
    const nextNodes = graph.nodes.map((node) => {
      const nextBindings = node.jiraBindings.map((binding) => {
        const live = issueCache.get(binding.issueKey.toUpperCase());
        if (!live) return binding;
        const classified = classifyJiraIssueState(live, now);
        const merged = mergeClassifiedIntoBinding(binding, classified);
        if (merged.changed) {
          updatedKeys.push(binding.issueKey.toUpperCase());
        }
        return merged.binding;
      });
      return { ...node, jiraBindings: nextBindings };
    });

    if (updatedKeys.length === 0 && !forceRecompute) {
      return {
        changed: false,
        updatedKeys: [],
        bundle: { meta, graph, latest: latestPrev, auditTrail: previousTrail },
      };
    }

    const nextGraph: ThesisGraph = {
      ...graph,
      nodes: nextNodes,
      updatedAt: nowIso,
    };
    const nextMeta: ThesisMeta = { ...meta, updatedAt: nowIso };
    const result = runSimulation(
      nextMeta,
      nextGraph,
      {
        trials: DEFAULT_SIMULATION_TRIALS,
        degreesOfFreedom: DEFAULT_DEGREES_OF_FREEDOM,
        seed: DEFAULT_SIMULATION_SEED,
        shocks: latestPrev.appliedShocks,
        triggerSource: 'jira_event',
        actor,
      },
      now,
    );

    const previousSnapshot = previousTrail[previousTrail.length - 1];
    const dedupedKeys = Array.from(new Set(updatedKeys));
    const summary =
      dedupedKeys.length > 0
        ? `Synced live Jira diligence state for ${dedupedKeys.join(', ')}`
        : 'Recomputed thesis against live Jira diligence state';

    const auditSnapshot = createAuditSnapshot({
      thesisId,
      result,
      previousSnapshot,
      triggerSource: 'jira_event',
      actor,
      summary,
      timestamp: nowIso,
    });

    const bundle = await this.store.saveBundle(
      nextMeta,
      nextGraph,
      result,
      auditSnapshot,
    );

    if (
      nextMeta.icIssueKey &&
      previousSnapshot &&
      previousSnapshot.gateStatus !== result.gateStatus
    ) {
      await this.tryPostGateComment({
        meta: nextMeta,
        result,
        prevGateStatus: previousSnapshot.gateStatus,
        triggerLabel: 'Live Jira Diligence Sync',
        detailLine: summary,
        auditHash: auditSnapshot.hash,
      });
    }

    if (nextMeta.confluencePageId) {
      await this.tryPushConfluenceMemo(bundle, auditSnapshot.hash);
    }

    return { changed: true, updatedKeys: dedupedKeys, bundle };
  }

  async syncFromConfluenceMemo(
    thesisId: string,
    overridePageId?: string,
    actor: string = 'analyst',
  ): Promise<ConfluenceSyncResult> {
    const [meta, graph, previousTrail] = await Promise.all([
      this.store.getMeta(thesisId),
      this.store.getGraph(thesisId),
      this.store.getAuditTrail(thesisId),
    ]);
    if (!meta || !graph) {
      throw new Error(`Thesis "${thesisId}" not found.`);
    }

    const pageId = overridePageId ?? meta.confluencePageId;
    if (!pageId) {
      throw new Error(
        `Thesis "${meta.code}" is not linked to a Confluence memo page yet.`,
      );
    }

    const page = await getConfluencePage(pageId, this.client);
    const parsed = parseConfluenceAssumptionTable(page.storageValue);
    if (parsed.rows.length === 0) {
      throw new Error(
        parsed.warnings[0] ??
          `No structured Assumption table found on Confluence page "${page.title}".`,
      );
    }

    const now = this.nowMs();
    const nowIso = new Date(now).toISOString();
    const updatedNodeKeys: string[] = [];
    const addedNodeKeys: string[] = [];
    const linkedIssueKeys = new Set<string>();
    const warnings = [...parsed.warnings];

    const nextNodes = graph.nodes.map((n) => ({
      ...n,
      jiraBindings: [...n.jiraBindings],
    }));

    for (const row of parsed.rows) {
      let existingIdx = nextNodes.findIndex((n) => n.key === row.key);
      if (existingIdx === -1) {
        nextNodes.push({
          id: `node-${row.key}`,
          key: row.key,
          label: row.label,
          kind: row.kind,
          unit: row.unit,
          baseValue: row.baseValue,
          downsideValue: row.downsideValue,
          upsideValue: row.upsideValue,
          stdDev: row.stdDev,
          tooltip: `Synced from Confluence page "${page.title}".`,
          lastVerifiedAt: nowIso,
          ttlDays: row.ttlDays ?? 30,
          jiraBindings: [],
        });
        existingIdx = nextNodes.length - 1;
        addedNodeKeys.push(row.key);
      } else {
        const cur = nextNodes[existingIdx];
        nextNodes[existingIdx] = {
          ...cur,
          label: row.label || cur.label,
          baseValue: row.baseValue,
          downsideValue: row.downsideValue,
          upsideValue: row.upsideValue,
          stdDev: row.stdDev > 0 ? row.stdDev : cur.stdDev,
          ttlDays: row.ttlDays ?? cur.ttlDays,
          lastVerifiedAt: nowIso,
        };
        updatedNodeKeys.push(row.key);
      }

      // Bind any newly listed Jira issue keys from the Confluence table
      const targetNode = nextNodes[existingIdx];
      const existingKeys = new Set(
        targetNode.jiraBindings.map((b) => b.issueKey.toUpperCase()),
      );

      for (const issueKey of row.linkedIssueKeys) {
        linkedIssueKeys.add(issueKey);
        if (existingKeys.has(issueKey)) continue;

        try {
          const liveIssue = await getJiraIssue(issueKey, this.client);
          const classified = classifyJiraIssueState(liveIssue, now);
          targetNode.jiraBindings.push({
            issueKey: classified.issueKey,
            summary: classified.summary,
            statusName: classified.statusName,
            diligenceState: classified.diligenceState,
            isCritical: targetNode.kind === 'macro' || targetNode.kind === 'binary_catalyst',
            varianceMultiplier: classified.varianceMultiplier,
            downsideHaircutPct: 25,
            updatedAt: classified.updatedAt,
          });
          existingKeys.add(issueKey);
        } catch {
          warnings.push(
            `Could not read Jira issue ${issueKey} referenced in Confluence table.`,
          );
        }
      }
    }

    const nextMeta: ThesisMeta = {
      ...meta,
      confluencePageId: page.id,
      updatedAt: nowIso,
    };
    const nextGraph: ThesisGraph = {
      ...graph,
      nodes: nextNodes,
      updatedAt: nowIso,
    };

    const result = runSimulation(
      nextMeta,
      nextGraph,
      {
        trials: DEFAULT_SIMULATION_TRIALS,
        degreesOfFreedom: DEFAULT_DEGREES_OF_FREEDOM,
        seed: DEFAULT_SIMULATION_SEED,
        shocks: [],
        triggerSource: 'confluence_sync',
        actor,
      },
      now,
    );

    const previousSnapshot = previousTrail[previousTrail.length - 1];
    const summary = `Synced ${updatedNodeKeys.length} updated and ${addedNodeKeys.length} new assumptions from Confluence memo "${page.title}"`;
    const auditSnapshot = createAuditSnapshot({
      thesisId,
      result,
      previousSnapshot,
      triggerSource: 'confluence_sync',
      actor,
      summary,
      timestamp: nowIso,
    });

    const bundle = await this.store.saveBundle(
      nextMeta,
      nextGraph,
      result,
      auditSnapshot,
    );

    if (
      nextMeta.icIssueKey &&
      previousSnapshot &&
      previousSnapshot.gateStatus !== result.gateStatus
    ) {
      await this.tryPostGateComment({
        meta: nextMeta,
        result,
        prevGateStatus: previousSnapshot.gateStatus,
        triggerLabel: `Confluence Memo Sync ("${page.title}")`,
        detailLine: summary,
        auditHash: auditSnapshot.hash,
      });
    }

    return {
      ok: true,
      pageId: page.id,
      pageTitle: page.title,
      updatedNodeKeys,
      addedNodeKeys,
      linkedIssueKeys: Array.from(linkedIssueKeys),
      bundle,
      warnings,
    };
  }

  async pushToConfluenceMemo(
    thesisId: string,
  ): Promise<{ ok: boolean; pageId: string; versionNumber: number }> {
    const bundle = await this.store.getBundle(thesisId);
    if (!bundle) {
      throw new Error(`Thesis "${thesisId}" not found.`);
    }
    if (!bundle.meta.confluencePageId) {
      throw new Error(
        `Thesis "${bundle.meta.code}" has no linked Confluence page.`,
      );
    }

    const headHash =
      bundle.auditTrail[bundle.auditTrail.length - 1]?.hash ?? null;
    const xhtml = buildConfluenceMemoXhtml(bundle, headHash);
    const updated = await updateConfluencePage(
      {
        pageId: bundle.meta.confluencePageId,
        storageValue: xhtml,
        versionMessage: `Hurdle Gate: ${bundle.latest.gateStatus} (P=${(bundle.latest.pHurdleMet * 100).toFixed(1)}%, CVaR=${bundle.latest.cvar5UpsidePct.toFixed(1)}%)`,
      },
      this.client,
    );
    return {
      ok: true,
      pageId: updated.id,
      versionNumber: updated.versionNumber,
    };
  }

  async createFromTemplate(
    input: {
      template: ValuationModelType;
      projectKey: string;
      title?: string;
      code?: string;
    },
    actor: string = 'analyst',
  ): Promise<ThesisBundle> {
    const now = this.nowMs();
    const nowIso = new Date(now).toISOString();
    const uniqueId = `thesis-${input.template.replace(/_/g, '-')}-${now.toString(36)}`;
    const seed = createTemplateThesis(
      input.template,
      input.projectKey,
      nowIso,
      uniqueId,
    );

    const meta: ThesisMeta = {
      ...seed.meta,
      ...(input.title ? { title: input.title } : {}),
      ...(input.code ? { code: input.code } : {}),
      isDemo: false,
    };

    const result = runSimulation(
      meta,
      seed.graph,
      {
        trials: DEFAULT_SIMULATION_TRIALS,
        degreesOfFreedom: DEFAULT_DEGREES_OF_FREEDOM,
        seed: DEFAULT_SIMULATION_SEED,
        shocks: [],
        triggerSource: 'manual',
        actor,
      },
      now,
    );

    const genesis = createAuditSnapshot({
      thesisId: meta.id,
      result,
      triggerSource: 'manual',
      actor,
      summary: `Created ${meta.code} thesis from ${meta.template} template`,
      timestamp: nowIso,
    });

    return this.store.saveBundle(meta, seed.graph, result, genesis);
  }

  /**
   * Event handler for Forge `avi:jira:updated:issue`.
   * Resolves the bound thesis in O(1), recalculates live node variance and
   * Cholesky Monte Carlo tail risk, appends a SHA-256 audit snapshot, posts
   * an attribution comment to the IC ticket, and updates the Confluence memo.
   */
  async handleJiraIssueUpdatedEvent(
    event: JiraUpdatedEventPayload,
  ): Promise<JiraTriggerHandleResult> {
    const rawKey = event?.issue?.key;
    if (!rawKey) {
      return { handled: false, changed: false, reason: 'missing_issue_key' };
    }

    const issueKey = rawKey.toUpperCase();
    const thesisId = await this.store.findThesisIdByIssue(issueKey);
    if (!thesisId) {
      return {
        handled: false,
        changed: false,
        issueKey,
        reason: 'untracked_issue',
      };
    }

    const [meta, graph, latestPrev, previousTrail] = await Promise.all([
      this.store.getMeta(thesisId),
      this.store.getGraph(thesisId),
      this.store.getLatestResult(thesisId),
      this.store.getAuditTrail(thesisId),
    ]);

    if (!meta || !graph || !latestPrev) {
      return {
        handled: false,
        changed: false,
        thesisId,
        issueKey,
        reason: 'thesis_not_found',
      };
    }

    // Ignore updates on the IC gate ticket itself to avoid comment feedback loops
    if (meta.icIssueKey && meta.icIssueKey.toUpperCase() === issueKey) {
      return {
        handled: false,
        changed: false,
        thesisId,
        issueKey,
        reason: 'ic_ticket_self_update',
      };
    }

    const now = this.nowMs();
    const nowIso = new Date(now).toISOString();

    // Fetch live Jira issue for full customfield Flagged + labels + statusCategory;
    // fall back to event payload if REST call fails.
    let liveIssue: JiraIssueResponse;
    try {
      liveIssue = await getJiraIssue(issueKey, this.client);
    } catch {
      liveIssue = event.issue as JiraIssueResponse;
    }

    const classified = classifyJiraIssueState(liveIssue, now);

    let anyChanged = false;
    const affectedNodeLabels: string[] = [];

    const nextNodes = graph.nodes.map((node) => {
      let nodeTouched = false;
      const nextBindings = node.jiraBindings.map((binding) => {
        if (binding.issueKey.toUpperCase() !== issueKey) {
          return binding;
        }
        const merged = mergeClassifiedIntoBinding(binding, classified);
        if (merged.changed) {
          anyChanged = true;
          nodeTouched = true;
        }
        return merged.binding;
      });
      if (nodeTouched) {
        affectedNodeLabels.push(node.label);
      }
      return { ...node, jiraBindings: nextBindings };
    });

    if (!anyChanged) {
      return {
        handled: true,
        changed: false,
        thesisId,
        issueKey,
        prevGateStatus: latestPrev.gateStatus,
        nextGateStatus: latestPrev.gateStatus,
        reason: 'no_diligence_state_change',
      };
    }

    const nextGraph: ThesisGraph = {
      ...graph,
      nodes: nextNodes,
      updatedAt: nowIso,
    };
    const nextMeta: ThesisMeta = { ...meta, updatedAt: nowIso };

    const result = runSimulation(
      nextMeta,
      nextGraph,
      {
        trials: DEFAULT_SIMULATION_TRIALS,
        degreesOfFreedom: DEFAULT_DEGREES_OF_FREEDOM,
        seed: DEFAULT_SIMULATION_SEED,
        shocks: latestPrev.appliedShocks,
        triggerSource: 'jira_event',
        actor: event.atlassianId ?? 'jira-trigger',
      },
      now,
    );

    const previousSnapshot = previousTrail[previousTrail.length - 1];
    const prevGateStatus = previousSnapshot?.gateStatus ?? latestPrev.gateStatus;
    const nodeText = affectedNodeLabels.join(', ') || 'linked assumption';
    const reasonSuffix = classified.flaggedReason
      ? ` (${classified.flaggedReason})`
      : '';
    const detailLine = `${issueKey} moved to "${classified.statusName}" [${classified.diligenceState}, ${classified.varianceMultiplier.toFixed(2)}x variance] on ${nodeText}${reasonSuffix}. CVaR 5%: ${latestPrev.cvar5UpsidePct.toFixed(1)}% -> ${result.cvar5UpsidePct.toFixed(1)}%.`;

    const auditSnapshot = createAuditSnapshot({
      thesisId,
      result,
      previousSnapshot,
      triggerSource: 'jira_event',
      actor: event.atlassianId ?? 'jira-trigger',
      summary: detailLine,
      timestamp: nowIso,
    });

    const bundle = await this.store.saveBundle(
      nextMeta,
      nextGraph,
      result,
      auditSnapshot,
    );

    const gateChanged = prevGateStatus !== result.gateStatus;
    const shouldComment =
      Boolean(nextMeta.icIssueKey) &&
      (gateChanged ||
        classified.diligenceState === 'flagged' ||
        classified.diligenceState === 'verified');

    let commentPosted = false;
    if (shouldComment && nextMeta.icIssueKey) {
      commentPosted = await this.tryPostGateComment({
        meta: nextMeta,
        result,
        prevGateStatus,
        triggerLabel: `Jira Issue Updated (${issueKey})`,
        detailLine,
        auditHash: auditSnapshot.hash,
      });
    }

    let confluenceSynced = false;
    if (nextMeta.confluencePageId) {
      confluenceSynced = await this.tryPushConfluenceMemo(
        bundle,
        auditSnapshot.hash,
      );
    }

    return {
      handled: true,
      changed: true,
      thesisId,
      issueKey,
      prevGateStatus,
      nextGateStatus: result.gateStatus,
      commentPosted,
      confluenceSynced,
    };
  }

  private async tryPostGateComment(params: {
    meta: ThesisMeta;
    result: SimulationResult;
    prevGateStatus?: GateStatus;
    triggerLabel: string;
    detailLine: string;
    auditHash: string;
  }): Promise<boolean> {
    if (!params.meta.icIssueKey) return false;
    try {
      const adf = buildGateTransitionAdfComment(params);
      return await postJiraComment(params.meta.icIssueKey, adf, this.client);
    } catch {
      return false;
    }
  }

  private async tryPushConfluenceMemo(
    bundle: ThesisBundle,
    auditHash: string,
  ): Promise<boolean> {
    if (!bundle.meta.confluencePageId) return false;
    try {
      const xhtml = buildConfluenceMemoXhtml(bundle, auditHash);
      await updateConfluencePage(
        {
          pageId: bundle.meta.confluencePageId,
          storageValue: xhtml,
          versionMessage: `Hurdle auto-sync: ${bundle.latest.gateStatus} (${auditHash.slice(0, 8)})`,
        },
        this.client,
      );
      return true;
    } catch {
      return false;
    }
  }
}
