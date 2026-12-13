import {
  createTemplateThesis,
  DEFAULT_DEGREES_OF_FREEDOM,
  DEFAULT_SIMULATION_SEED,
  DEFAULT_SIMULATION_TRIALS,
  diffAuditSnapshots,
  DILIGENCE_MULTIPLIERS,
  evaluateDealTimelineReplay,
  runSimulation,
} from '../engine/index';
import { formatTicketBlockerSubject } from '../shared/gateLabel';
import type {
  AuditVerificationResult,
  CommitteeOverride,
  ConfluenceSyncResult,
  CreateDiligenceTaskInput,
  GateStatus,
  JiraBinding,
  PostCloseMilestone,
  ShockDelta,
  SimulationResult,
  SnapshotDiffResult,
  ThesisBundle,
  ThesisGraph,
  ThesisMeta,
  ThesisSummaryItem,
  TriggerSource,
  UpdateNodeInput,
  ValuationModelType,
} from '../shared/types';
import {
  createAuditSnapshot,
  sanitizeActorReference,
  verifyAuditChain,
} from './audit';
import {
  buildDecisionRecordXhtml,
  buildGateFooterCommentHtml,
  createConfluencePage,
  discoverConfluenceSpaces,
  getConfluencePage,
  parseConfluenceAssumptionTable,
  postConfluenceFooterComment,
  updateConfluencePage,
} from './confluence';
import {
  buildAutoRevertAdfComment,
  buildDiligenceDescriptionAdf,
  buildGateTransitionAdfComment,
  classifyJiraIssueState,
  createDefaultProductClient,
  createUserProductClient,
  createJiraIssue,
  discoverCreateIssueTypeId,
  getJiraIssue,
  mergeClassifiedIntoBinding,
  postJiraComment,
  setJiraIssueGateProperty,
  transitionJiraIssueToStatus,
  type JiraIssueResponse,
  type ProductRequestClient,
} from './jira';
import { HurdleStore } from './storage';

export interface OrchestratorOptions {
  store?: HurdleStore;
  client?: ProductRequestClient;
  userClient?: ProductRequestClient;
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
  confluenceCommentPosted?: boolean;
  reviewTagged?: boolean;
  autoReverted?: boolean;
  revertedToStatus?: string;
  autoRevertCommentPosted?: boolean;
  reason?: string;
}

const AUTO_REVERT_COOLDOWN_MS = 20_000;

function isDoneOrApprovalStatus(
  statusName?: string | null,
  statusCategoryKey?: string | null,
): boolean {
  const s = (statusName ?? '').trim().toLowerCase();
  if (
    s &&
    /\b(disapproved?|not\s+approved|unapproved|rejected?|declined?|cancel(?:led|ed)?)\b/.test(
      s,
    )
  ) {
    return false;
  }
  if ((statusCategoryKey ?? '').toLowerCase() === 'done') return true;
  if (!s) return false;
  return (
    s === 'done' ||
    /\bapproved?\b/.test(s) ||
    s === 'closed' ||
    s === 'completed' ||
    s === 'complete' ||
    s === 'signed'
  );
}

export interface ShockCommitOptions {
  triggerSource?: TriggerSource;
  actor?: string;
  note?: string;
  trials?: number;
  degreesOfFreedom?: number;
  seed?: number;
  postJiraComment?: boolean;
  postConfluenceComment?: boolean;
}

function gateLabelWords(status: GateStatus): 'Clears hurdle' | 'At risk' | 'Blocked' {
  if (status === 'CLEARED') return 'Clears hurdle';
  if (status === 'DRIFT') return 'At risk';
  return 'Blocked';
}

function shortenDriverForSummary(label: string): string {
  const lower = label.toLowerCase();
  if (lower.includes('revenue cagr') || lower.includes('revenue growth')) return 'Revenue growth';
  if (lower.includes('ebitda margin')) return 'EBITDA margin';
  if (lower.includes('wacc') || lower.includes('discount rate')) return 'Discount rate';
  if (lower.includes('eur/usd')) return 'EUR/USD';
  if (lower.includes('usd/eur')) return 'USD/EUR';
  if (lower.includes('synergy')) return 'Synergy realization';
  if (lower.includes('regulatory')) return 'Regulatory remedy';
  if (lower.includes('pipeline')) return 'Clinical pipeline';
  if (lower.includes('cash flow') || lower.includes('fcf')) return 'Cash flow conversion';
  if (lower.includes('terminal growth')) return 'Terminal growth';
  return label;
}

function shortenTicketSummary(summary: string): string {
  return formatTicketBlockerSubject(summary);
}

function formatThresholdBrief(value: number, unit: string): string {
  if (unit === 'percent') return `${(value * 100).toFixed(1)}%`;
  if (unit === 'fx_rate') return value.toFixed(2);
  if (unit === 'multiple' || unit === 'ratio') return `${value.toFixed(2)}x`;
  if (unit === 'currency') return `$${value.toFixed(2)}`;
  return value.toFixed(2);
}

function extractPrimaryBlocker(
  meta: ThesisMeta,
  graph: ThesisGraph | undefined,
  result: SimulationResult,
): string {
  if (result.gateStatus === 'CLEARED') {
    return '';
  }

  // 1. Flagged critical Jira diligence check takes top priority
  if (graph) {
    for (const node of graph.nodes) {
      const flagged = node.jiraBindings.find(
        (b) => b.diligenceState === 'flagged' && b.isCritical,
      );
      if (flagged) {
        return `${shortenTicketSummary(flagged.summary)} flagged`;
      }
    }
  }

  const jiraFail = result.gateProofs.find(
    (p) => p.id === 'rule_critical_jira' && p.status === 'fail',
  );
  if (jiraFail?.linkedIssueKeys?.length) {
    return `${jiraFail.linkedIssueKeys[0]} flagged`;
  }

  // 2. Failing or warning hurdle probability: cite top breached driver or probability threshold
  const probRule = result.gateProofs.find((p) => p.id === 'rule_hurdle_prob');
  if (probRule?.status === 'fail') {
    const topRecovery = result.breakevens?.find(
      (b) => b.failureMode === 'needs_recovery' && b.breakevenValue !== null,
    );
    if (topRecovery && topRecovery.breakevenValue !== null) {
      const name = shortenDriverForSummary(topRecovery.label);
      const val = formatThresholdBrief(topRecovery.breakevenValue, topRecovery.unit);
      return topRecovery.direction === 'above'
        ? `${name} below ${val}`
        : `${name} above ${val}`;
    }
    return `Chance of clearing below ${Math.round(meta.thresholds.minHurdleProbability * 100)}%`;
  }

  // 3. Failing downside case (CVaR 5%)
  const cvarRule = result.gateProofs.find((p) => p.id === 'rule_cvar5');
  if (cvarRule?.status === 'fail') {
    return `Downside case worse than -${Math.abs(meta.thresholds.maxCvar5LossPct).toFixed(0)}%`;
  }

  // 4. At-risk warnings
  if (probRule?.status === 'warn') {
    return `Chance of clearing below ${Math.round(meta.thresholds.driftHurdleProbability * 100)}%`;
  }
  if (cvarRule?.status === 'warn') {
    return `Downside case near -${Math.abs(meta.thresholds.maxCvar5LossPct).toFixed(0)}% limit`;
  }

  const staleRule = result.gateProofs.find(
    (p) => p.id === 'rule_freshness' && p.status !== 'pass',
  );
  if (staleRule) {
    return 'Assumptions need re-verification';
  }

  return 'Review required';
}

export class HurdleOrchestrator {
  public readonly store: HurdleStore;
  public readonly client: ProductRequestClient;
  public readonly userClient: ProductRequestClient;
  private readonly nowMs: () => number;

  constructor(options: OrchestratorOptions = {}) {
    this.store = options.store ?? new HurdleStore();
    this.client = options.client ?? createDefaultProductClient();
    this.userClient =
      options.userClient ??
      (options.client ? options.client : createUserProductClient());
    this.nowMs = options.nowMs ?? (() => Date.now());
  }

  async listThesisSummaries(): Promise<ThesisSummaryItem[]> {
    const ids = await this.store.listThesisIds();
    const pairs = await Promise.all(
      ids.map(async (id) => {
        const [meta, graph, latest, trail] = await Promise.all([
          this.store.getMeta(id),
          this.store.getGraph(id),
          this.store.getLatestResult(id),
          this.store.getAuditTrail(id),
        ]);
        return { meta, graph, latest, trail };
      }),
    );

    const summaries: ThesisSummaryItem[] = [];
    for (const { meta, graph, latest, trail } of pairs) {
      if (!meta || !latest) continue;
      const head = trail[trail.length - 1];
      const hasActiveOverride = Boolean(
        meta.activeOverride &&
          head &&
          meta.activeOverride.snapshotHash === head.hash,
      );
      summaries.push({
        id: meta.id,
        code: meta.code,
        title: meta.title,
        sector: meta.sector,
        region: meta.region,
        announcedDate: meta.announcedDate,
        outcomeCategory: meta.whatHappenedNext?.outcomeCategory,
        outcomeLabel: meta.whatHappenedNext?.outcomeLabel,
        whatHappenedNext: meta.whatHappenedNext,
        timelineReplay: meta.timelineReplay,
        template: meta.template,
        projectKey: meta.projectKey,
        icIssueKey: meta.icIssueKey,
        confluencePageId: meta.confluencePageId,
        confluenceSpaceKey: meta.confluenceSpaceKey,
        gateStatus: latest.gateStatus,
        verdictSentence: latest.verdictSentence,
        primaryBlocker: extractPrimaryBlocker(meta, graph, latest),
        pHurdleMet: latest.pHurdleMet,
        cvar5UpsidePct: latest.cvar5UpsidePct,
        baseUpsidePct: latest.baseUpsidePct,
        openBlockerCount: latest.openBlockerCount,
        staleNodeCount: latest.staleNodeCount,
        updatedAt: meta.updatedAt,
        isDemo: meta.isDemo,
        autoRevertEnabled: meta.autoRevertEnabled !== false,
        hasActiveOverride,
      });
    }

    // Order cleanly by updatedAt desc, then title asc (no hardcoded single-deal pin)
    summaries.sort((a, b) => {
      const timeCmp = b.updatedAt.localeCompare(a.updatedAt);
      if (timeCmp !== 0) return timeCmp;
      return a.title.localeCompare(b.title);
    });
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

  async getChangesSinceLastReview(
    thesisId: string,
  ): Promise<SnapshotDiffResult | null> {
    const [graph, trail] = await Promise.all([
      this.store.getGraph(thesisId),
      this.store.getAuditTrail(thesisId),
    ]);
    if (!graph || trail.length === 0) return null;

    const latest = trail[trail.length - 1];
    // Anchor on the latest committee review snapshot prior to head (or latest review if it is head, else snapshot #1)
    let anchor = trail[0];
    for (let i = trail.length - 2; i >= 0; i--) {
      if (trail[i].isCommitteeReview) {
        anchor = trail[i];
        break;
      }
    }
    return diffAuditSnapshots(anchor, latest, graph);
  }

  async markCommitteeReview(
    thesisId: string,
    reviewLabel?: string,
    actor: string = 'committee',
  ): Promise<ThesisBundle> {
    const [meta, graph, latest, previousTrail] = await Promise.all([
      this.store.getMeta(thesisId),
      this.store.getGraph(thesisId),
      this.store.getLatestResult(thesisId),
      this.store.getAuditTrail(thesisId),
    ]);
    if (!meta || !graph || !latest) {
      throw new Error(`Deal "${thesisId}" not found.`);
    }

    const now = this.nowMs();
    const nowIso = new Date(now).toISOString();
    const previousSnapshot = previousTrail[previousTrail.length - 1];
    const reviewCount =
      previousTrail.filter((s) => s.isCommitteeReview).length + 1;
    const label = reviewLabel?.trim() || `Committee Review #${reviewCount}`;

    const snap = createAuditSnapshot({
      thesisId,
      result: latest,
      graph,
      previousSnapshot,
      triggerSource: 'manual',
      actor,
      summary: `Marked ${label} baseline (${gateLabelWords(latest.gateStatus)}, ${(latest.pHurdleMet * 100).toFixed(0)}% chance of clearing)`,
      timestamp: nowIso,
      isCommitteeReview: true,
      reviewLabel: label,
    });

    const nextMeta: ThesisMeta = {
      ...meta,
      lastReviewSequence: snap.sequence,
      updatedAt: nowIso,
    };

    let bundle = await this.store.saveBundle(nextMeta, graph, latest, snap);
    const decisionPageId = await this.tryUpsertDecisionRecordPage({
      meta: nextMeta,
      result: latest,
      decisionTitle: `${label} (${gateLabelWords(latest.gateStatus)})`,
      decisionSummary: `Committee recorded review snapshot #${snap.sequence} for ${nextMeta.title} (${nextMeta.code}).`,
      actorLabel: sanitizeActorReference(actor),
      snapshotSequence: snap.sequence,
      auditHash: snap.hash,
    });
    if (decisionPageId && decisionPageId !== nextMeta.decisionRecordPageId) {
      const freshMeta = (await this.store.getMeta(thesisId)) ?? nextMeta;
      const withPage: ThesisMeta = {
        ...freshMeta,
        decisionRecordPageId: decisionPageId,
      };
      await this.store.saveMeta(withPage);
      bundle = { ...bundle, meta: withPage };
    }
    return bundle;
  }

  async recordCommitteeOverride(
    thesisId: string,
    reason: string,
    actor: string = 'committee',
  ): Promise<ThesisBundle> {
    const trimmed = reason.trim();
    if (trimmed.length < 5) {
      throw new Error(
        'A written justification (at least 5 characters) is required to record a committee override.',
      );
    }

    const [meta, graph, latest, previousTrail] = await Promise.all([
      this.store.getMeta(thesisId),
      this.store.getGraph(thesisId),
      this.store.getLatestResult(thesisId),
      this.store.getAuditTrail(thesisId),
    ]);
    if (!meta || !graph || !latest) {
      throw new Error(`Deal "${thesisId}" not found.`);
    }

    const now = this.nowMs();
    const nowIso = new Date(now).toISOString();
    const previousSnapshot = previousTrail[previousTrail.length - 1];

    const overrideSnap = createAuditSnapshot({
      thesisId,
      result: latest,
      graph,
      previousSnapshot,
      triggerSource: 'manual',
      actor,
      summary: `Committee override recorded: "${trimmed}"`,
      timestamp: nowIso,
    });

    const safeActor = sanitizeActorReference(actor);
    const activeOverride: CommitteeOverride = {
      snapshotSequence: overrideSnap.sequence,
      snapshotHash: overrideSnap.hash,
      reason: trimmed,
      actor: safeActor,
      recordedAt: nowIso,
    };

    const nextMeta: ThesisMeta = {
      ...meta,
      activeOverride,
      updatedAt: nowIso,
    };

    let bundle = await this.store.saveBundle(
      nextMeta,
      graph,
      latest,
      overrideSnap,
    );

    if (nextMeta.icIssueKey) {
      await this.tryPostGateComment({
        meta: nextMeta,
        result: latest,
        prevGateStatus: latest.gateStatus,
        triggerLabel: 'Committee Override Recorded',
        detailLine: `Override valid for snapshot #${overrideSnap.sequence} only: "${trimmed}". Any assumption or Jira change automatically revokes this override.`,
        auditHash: overrideSnap.hash,
        snapshotSequence: overrideSnap.sequence,
      });
    }

    const decisionPageId = await this.tryUpsertDecisionRecordPage({
      meta: nextMeta,
      result: latest,
      decisionTitle: 'Committee Override Recorded',
      decisionSummary: `Committee recorded a written override for ${nextMeta.title} (${nextMeta.code}) on snapshot #${overrideSnap.sequence}.`,
      actorLabel: safeActor,
      snapshotSequence: overrideSnap.sequence,
      auditHash: overrideSnap.hash,
      overrideReason: trimmed,
    });
    if (decisionPageId && decisionPageId !== nextMeta.decisionRecordPageId) {
      const freshMeta = (await this.store.getMeta(thesisId)) ?? nextMeta;
      const withPage: ThesisMeta = {
        ...freshMeta,
        decisionRecordPageId: decisionPageId,
      };
      await this.store.saveMeta(withPage);
      bundle = { ...bundle, meta: withPage };
    }

    return bundle;
  }

  async clearCommitteeOverride(
    thesisId: string,
    actor: string = 'committee',
  ): Promise<ThesisBundle> {
    const [meta, graph, latest, previousTrail] = await Promise.all([
      this.store.getMeta(thesisId),
      this.store.getGraph(thesisId),
      this.store.getLatestResult(thesisId),
      this.store.getAuditTrail(thesisId),
    ]);
    if (!meta || !graph || !latest) {
      throw new Error(`Deal "${thesisId}" not found.`);
    }

    const nowIso = new Date(this.nowMs()).toISOString();
    const previousSnapshot = previousTrail[previousTrail.length - 1];
    const snap = createAuditSnapshot({
      thesisId,
      result: latest,
      graph,
      previousSnapshot,
      triggerSource: 'manual',
      actor,
      summary: 'Committee override cleared; standard approval gate re-enforced',
      timestamp: nowIso,
    });

    const nextMeta: ThesisMeta = {
      ...meta,
      activeOverride: undefined,
      updatedAt: nowIso,
    };

    let bundle = await this.store.saveBundle(nextMeta, graph, latest, snap);
    const decisionPageId = await this.tryUpsertDecisionRecordPage({
      meta: nextMeta,
      result: latest,
      decisionTitle: `Override Cleared (${gateLabelWords(latest.gateStatus)})`,
      decisionSummary: `Committee cleared its override on ${nextMeta.title} (${nextMeta.code}); standard approval gate re-enforced on snapshot #${snap.sequence}.`,
      actorLabel: sanitizeActorReference(actor),
      snapshotSequence: snap.sequence,
      auditHash: snap.hash,
    });
    if (decisionPageId && decisionPageId !== nextMeta.decisionRecordPageId) {
      const freshMeta = (await this.store.getMeta(thesisId)) ?? nextMeta;
      const withPage: ThesisMeta = {
        ...freshMeta,
        decisionRecordPageId: decisionPageId,
      };
      await this.store.saveMeta(withPage);
      bundle = { ...bundle, meta: withPage };
    }
    return bundle;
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
      throw new Error(`Deal "${thesisId}" not found.`);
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
      throw new Error(`Deal "${thesisId}" not found.`);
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

    // Committing a new scenario revokes any prior snapshot override
    const updatedMeta: ThesisMeta = {
      ...meta,
      activeOverride: undefined,
      updatedAt: nowIso,
    };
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
      : `Saved scenario: ${shockDesc}`;

    const auditSnapshot = createAuditSnapshot({
      thesisId,
      result,
      graph,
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

    await this.syncJiraEntityProperty(updatedMeta, result);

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
        snapshotSequence: auditSnapshot.sequence,
      });
    }

    if (
      updatedMeta.confluencePageId &&
      options.postConfluenceComment !== false &&
      gateChanged
    ) {
      await this.tryPostConfluenceFooterNote({
        meta: updatedMeta,
        result,
        prevGateStatus: previousSnapshot?.gateStatus,
        detailLine: summary,
        snapshotSequence: auditSnapshot.sequence,
        auditHash: auditSnapshot.hash,
      });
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
      throw new Error(`Deal "${thesisId}" not found.`);
    }

    const nodeIdx = graph.nodes.findIndex((n) => n.key === input.nodeKey);
    if (nodeIdx === -1) {
      throw new Error(
        `Assumption node "${input.nodeKey}" not found in deal "${thesisId}".`,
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
    const nextMeta: ThesisMeta = {
      ...meta,
      activeOverride: undefined,
      updatedAt: nowIso,
    };

    const prevLatest = await this.store.getLatestResult(thesisId);
    const activeShocks = prevLatest?.appliedShocks ?? [];

    const result = runSimulation(
      nextMeta,
      nextGraph,
      {
        trials: DEFAULT_SIMULATION_TRIALS,
        degreesOfFreedom: DEFAULT_DEGREES_OF_FREEDOM,
        seed: DEFAULT_SIMULATION_SEED,
        shocks: activeShocks,
        triggerSource: 'manual',
        actor,
      },
      now,
    );

    const previousSnapshot = previousTrail[previousTrail.length - 1];
    const summary = input.markVerified
      ? `Verified and updated "${updatedNode.label}" (${updatedNode.key})`
      : `Updated "${updatedNode.label}" (${updatedNode.key}) to ${updatedNode.baseValue}`;

    const auditSnapshot = createAuditSnapshot({
      thesisId,
      result,
      graph: nextGraph,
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

    await this.syncJiraEntityProperty(nextMeta, result);

    const gateChanged =
      previousSnapshot !== undefined &&
      previousSnapshot.gateStatus !== result.gateStatus;

    if (nextMeta.icIssueKey && gateChanged) {
      await this.tryPostGateComment({
        meta: nextMeta,
        result,
        prevGateStatus: previousSnapshot?.gateStatus,
        triggerLabel: 'Assumption Updated',
        detailLine: summary,
        auditHash: auditSnapshot.hash,
        snapshotSequence: auditSnapshot.sequence,
      });
    }

    if (nextMeta.confluencePageId && gateChanged) {
      await this.tryPostConfluenceFooterNote({
        meta: nextMeta,
        result,
        prevGateStatus: previousSnapshot?.gateStatus,
        detailLine: summary,
        snapshotSequence: auditSnapshot.sequence,
        auditHash: auditSnapshot.hash,
      });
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
      throw new Error('No active deal found. Seed or create a deal first.');
    }

    const [meta, graph, previousTrail] = await Promise.all([
      this.store.getMeta(resolvedId),
      this.store.getGraph(resolvedId),
      this.store.getAuditTrail(resolvedId),
    ]);
    if (!meta || !graph) {
      throw new Error(`Deal "${resolvedId}" not found.`);
    }

    const nodeIdx = graph.nodes.findIndex((n) => n.key === input.nodeKey);
    if (nodeIdx === -1) {
      throw new Error(
        `Driver "${input.nodeKey}" not found in deal "${meta.code}".`,
      );
    }

    const targetNode = graph.nodes[nodeIdx];
    const isCritical = Boolean(input.isCritical);
    const downsideHaircutPct = input.downsideHaircutPct ?? 0;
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
    const nextMeta: ThesisMeta = {
      ...meta,
      activeOverride: undefined,
      updatedAt: nowIso,
    };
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
    const summary = `Bound new Jira diligence check ${created.key} ("${input.summary}") to ${targetNode.label}`;
    const auditSnapshot = createAuditSnapshot({
      thesisId: resolvedId,
      result,
      graph: nextGraph,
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

    await this.syncJiraEntityProperty(nextMeta, result);

    if (
      nextMeta.icIssueKey &&
      previousSnapshot &&
      previousSnapshot.gateStatus !== result.gateStatus
    ) {
      await this.tryPostGateComment({
        meta: nextMeta,
        result,
        prevGateStatus: previousSnapshot.gateStatus,
        triggerLabel: `New Diligence Check (${created.key})`,
        detailLine: summary,
        auditHash: auditSnapshot.hash,
        snapshotSequence: auditSnapshot.sequence,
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
      throw new Error(`Deal "${thesisId}" not found.`);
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
    const nextMeta: ThesisMeta = {
      ...meta,
      ...(updatedKeys.length > 0 ? { activeOverride: undefined } : {}),
      updatedAt: nowIso,
    };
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
        : 'Recomputed deal against live Jira diligence state';

    const auditSnapshot = createAuditSnapshot({
      thesisId,
      result,
      graph: nextGraph,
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

    await this.syncJiraEntityProperty(nextMeta, result);

    const gateChanged =
      previousSnapshot !== undefined &&
      previousSnapshot.gateStatus !== result.gateStatus;

    if (nextMeta.icIssueKey && gateChanged) {
      await this.tryPostGateComment({
        meta: nextMeta,
        result,
        prevGateStatus: previousSnapshot?.gateStatus,
        triggerLabel: 'Live Jira Diligence Sync',
        detailLine: summary,
        auditHash: auditSnapshot.hash,
        snapshotSequence: auditSnapshot.sequence,
      });
    }

    if (nextMeta.confluencePageId && gateChanged) {
      await this.tryPostConfluenceFooterNote({
        meta: nextMeta,
        result,
        prevGateStatus: previousSnapshot?.gateStatus,
        detailLine: summary,
        snapshotSequence: auditSnapshot.sequence,
        auditHash: auditSnapshot.hash,
      });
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
      throw new Error(`Deal "${thesisId}" not found.`);
    }

    const pageId = overridePageId ?? meta.confluencePageId;
    if (!pageId) {
      throw new Error(
        `Deal "${meta.code}" is not linked to a Confluence memo page yet.`,
      );
    }

    const page = await getConfluencePage(pageId, this.userClient);
    const parsed = parseConfluenceAssumptionTable(page.storageValue);
    if (parsed.rows.length === 0) {
      throw new Error(
        parsed.warnings[0] ??
          `No structured assumption table found on Confluence page "${page.title}".`,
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
          tooltip: `Synced from Confluence memo "${page.title}".`,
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
            isCritical:
              targetNode.kind === 'macro' ||
              targetNode.kind === 'binary_catalyst',
            varianceMultiplier: classified.varianceMultiplier,
            downsideHaircutPct: 0,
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
      activeOverride: undefined,
      updatedAt: nowIso,
    };
    const nextGraph: ThesisGraph = {
      ...graph,
      nodes: nextNodes,
      updatedAt: nowIso,
    };

    const prevLatestForSync = await this.store.getLatestResult(thesisId);
    const activeShocksForSync = prevLatestForSync?.appliedShocks ?? [];

    const result = runSimulation(
      nextMeta,
      nextGraph,
      {
        trials: DEFAULT_SIMULATION_TRIALS,
        degreesOfFreedom: DEFAULT_DEGREES_OF_FREEDOM,
        seed: DEFAULT_SIMULATION_SEED,
        shocks: activeShocksForSync,
        triggerSource: 'confluence_sync',
        actor,
      },
      now,
    );

    const previousSnapshot = previousTrail[previousTrail.length - 1];
    const summary = `Re-read ${updatedNodeKeys.length} driver(s) from Confluence memo "${page.title}"`;
    const auditSnapshot = createAuditSnapshot({
      thesisId,
      result,
      graph: nextGraph,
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

    await this.syncJiraEntityProperty(nextMeta, result);

    const gateChanged =
      previousSnapshot !== undefined &&
      previousSnapshot.gateStatus !== result.gateStatus;

    if (nextMeta.icIssueKey && gateChanged) {
      await this.tryPostGateComment({
        meta: nextMeta,
        result,
        prevGateStatus: previousSnapshot?.gateStatus,
        triggerLabel: `Confluence Memo Re-Read ("${page.title}")`,
        detailLine: summary,
        auditHash: auditSnapshot.hash,
        snapshotSequence: auditSnapshot.sequence,
      });
    }

    if (nextMeta.confluencePageId && gateChanged) {
      await this.tryPostConfluenceFooterNote({
        meta: nextMeta,
        result,
        prevGateStatus: previousSnapshot?.gateStatus,
        detailLine: summary,
        snapshotSequence: auditSnapshot.sequence,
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
    const uniqueId = `deal-${input.template.replace(/_/g, '-')}-${now.toString(36)}`;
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
      graph: seed.graph,
      triggerSource: 'manual',
      actor,
      summary: `Created ${meta.code} deal from ${meta.template} model`,
      timestamp: nowIso,
      isCommitteeReview: true,
      reviewLabel: 'Initial Baseline',
    });

    const metaWithReview: ThesisMeta = {
      ...meta,
      lastReviewSequence: genesis.sequence,
    };

    return this.store.saveBundle(metaWithReview, seed.graph, result, genesis);
  }

  /**
   * Toggles the zero-setup auto-revert guard for one deal or across all deals.
   */
  async setAutoRevertGuard(
    thesisId: string,
    enabled: boolean,
  ): Promise<{ ok: boolean; updatedCount: number; autoRevertEnabled: boolean }> {
    const ids =
      thesisId === 'all' ? await this.store.listThesisIds() : [thesisId];
    let updatedCount = 0;
    const nowIso = new Date(this.nowMs()).toISOString();
    for (const id of ids) {
      const meta = await this.store.getMeta(id);
      if (!meta) continue;
      await this.store.saveMeta({
        ...meta,
        autoRevertEnabled: enabled,
        updatedAt: nowIso,
      });
      updatedCount += 1;
    }
    return { ok: true, updatedCount, autoRevertEnabled: enabled };
  }

  /**
   * Event handler for Forge `avi:jira:updated:issue`.
   * - On deal IC tickets:
   *   1) Zero-setup auto-revert guard: if moved to Done/Approved while BLOCKED without
   *      a valid active override and guard is enabled, moves the ticket back to its
   *      previous status and posts a plain-English explanation comment.
   *   2) If moved into a "Review" status, auto-tags a Committee Review snapshot anchor.
   * - On bound diligence tickets: recomputes 5,000-trial Cholesky simulation + CRN breakevens,
   *   updates Jira entity property for JQL, appends SHA-256 snapshot, posts plain-English
   *   gate note to Jira IC ticket and Confluence footer comment (never rewriting the memo body).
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

    // Handle IC ticket updates:
    // 1. Zero-setup auto-revert guard when moved to Done/Approved while BLOCKED
    // 2. Auto-tag Committee Review snapshot when moved into Review status
    // Otherwise ignore to avoid comment feedback loops.
    if (meta.icIssueKey && meta.icIssueKey.toUpperCase() === issueKey) {
      const statusChange = event.changelog?.items?.find(
        (item) => (item.field ?? '').toLowerCase() === 'status',
      );
      const fromStatus = statusChange?.fromString?.trim() || undefined;
      const toStatus =
        statusChange?.toString?.trim() ||
        event.issue?.fields?.status?.name?.trim() ||
        undefined;
      const toCatKey = event.issue?.fields?.status?.statusCategory?.key;

      // Layer 1: Zero-setup auto-revert guard
      if (
        statusChange &&
        isDoneOrApprovalStatus(toStatus, toCatKey) &&
        !isDoneOrApprovalStatus(fromStatus, undefined)
      ) {
        if (meta.autoRevertEnabled === false) {
          return {
            handled: true,
            changed: false,
            thesisId,
            issueKey,
            prevGateStatus: latestPrev.gateStatus,
            nextGateStatus: latestPrev.gateStatus,
            autoReverted: false,
            reason: 'auto_revert_disabled',
          };
        }

        const head = previousTrail[previousTrail.length - 1];
        const hasValidOverride = Boolean(
          meta.activeOverride &&
            head &&
            meta.activeOverride.snapshotHash === head.hash,
        );

        if (latestPrev.gateStatus === 'BLOCKED' && !hasValidOverride) {
          const now = this.nowMs();
          const lastRevertMs = await this.store.getRevertCooldown(issueKey);
          if (
            typeof lastRevertMs === 'number' &&
            now - lastRevertMs < AUTO_REVERT_COOLDOWN_MS
          ) {
            return {
              handled: true,
              changed: false,
              thesisId,
              issueKey,
              prevGateStatus: latestPrev.gateStatus,
              nextGateStatus: latestPrev.gateStatus,
              autoReverted: false,
              reason: 'auto_revert_cooldown',
            };
          }

          // Record cooldown BEFORE transitioning to guarantee zero loop risk
          await this.store.setRevertCooldown(issueKey, now);

          const revertRes = await transitionJiraIssueToStatus(
            issueKey,
            fromStatus ?? 'In Review',
            this.client,
          );
          const primaryReason = extractPrimaryBlocker(meta, graph, latestPrev);
          const formattedReason = primaryReason.endsWith('.')
            ? primaryReason
            : `${primaryReason}.`;

          let autoRevertCommentPosted = false;
          try {
            const adf = buildAutoRevertAdfComment({
              reverted: revertRes.transitioned,
              targetStatus: revertRes.statusName,
              dealCode: meta.code,
              reason: formattedReason,
            });
            autoRevertCommentPosted = await postJiraComment(
              issueKey,
              adf,
              this.client,
            );
          } catch {
            autoRevertCommentPosted = false;
          }

          return {
            handled: true,
            changed: revertRes.transitioned,
            thesisId,
            issueKey,
            prevGateStatus: latestPrev.gateStatus,
            nextGateStatus: latestPrev.gateStatus,
            autoReverted: revertRes.transitioned,
            revertedToStatus: revertRes.statusName,
            autoRevertCommentPosted,
            reason: revertRes.transitioned
              ? 'auto_reverted_blocked_deal'
              : 'auto_revert_transition_unavailable',
          };
        }

        return {
          handled: true,
          changed: false,
          thesisId,
          issueKey,
          prevGateStatus: latestPrev.gateStatus,
          nextGateStatus: latestPrev.gateStatus,
          autoReverted: false,
          reason: hasValidOverride ? 'approved_with_override' : 'deal_not_blocked',
        };
      }

      const newStatus = (statusChange?.toString ?? '').toLowerCase();
      if (
        newStatus.includes('review') ||
        newStatus.includes('committee') ||
        newStatus.includes('in progress')
      ) {
        // Skip auto-tagging a review if we just auto-reverted this ticket
        const now = this.nowMs();
        const lastRevertMs = await this.store.getRevertCooldown(issueKey);
        if (
          typeof lastRevertMs === 'number' &&
          now - lastRevertMs < AUTO_REVERT_COOLDOWN_MS
        ) {
          return {
            handled: true,
            changed: false,
            thesisId,
            issueKey,
            reason: 'ignored_post_revert_event',
          };
        }
        await this.markCommitteeReview(
          thesisId,
          `Committee Review (${statusChange?.toString ?? 'Status update'})`,
          event.atlassianId ?? 'jira-trigger',
        );
        return {
          handled: true,
          changed: true,
          thesisId,
          issueKey,
          reviewTagged: true,
          reason: 'auto_tagged_committee_review',
        };
      }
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
    const nextMeta: ThesisMeta = {
      ...meta,
      activeOverride: undefined, // Any live diligence shift invalidates a stale committee override
      updatedAt: nowIso,
    };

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
    const nodeText = affectedNodeLabels.join(', ') || 'linked driver';
    const reasonSuffix = classified.flaggedReason
      ? ` (${classified.flaggedReason})`
      : '';
    const detailLine = `${issueKey} moved to "${classified.statusName}" (${classified.varianceMultiplier.toFixed(2)}x uncertainty range on ${nodeText}${reasonSuffix}). Worst-5% average shifted from ${latestPrev.cvar5UpsidePct.toFixed(1)}% to ${result.cvar5UpsidePct.toFixed(1)}%.`;

    const auditSnapshot = createAuditSnapshot({
      thesisId,
      result,
      graph: nextGraph,
      previousSnapshot,
      triggerSource: 'jira_event',
      actor: event.atlassianId ?? 'jira-trigger',
      summary: detailLine,
      timestamp: nowIso,
    });

    await this.store.saveBundle(nextMeta, nextGraph, result, auditSnapshot);
    await this.syncJiraEntityProperty(nextMeta, result);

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
        triggerLabel: `Diligence Ticket Updated (${issueKey})`,
        detailLine,
        auditHash: auditSnapshot.hash,
        snapshotSequence: auditSnapshot.sequence,
      });
    }

    let confluenceCommentPosted = false;
    if (nextMeta.confluencePageId && gateChanged) {
      confluenceCommentPosted = await this.tryPostConfluenceFooterNote({
        meta: nextMeta,
        result,
        prevGateStatus,
        detailLine,
        snapshotSequence: auditSnapshot.sequence,
        auditHash: auditSnapshot.hash,
      });
    }

    return {
      handled: true,
      changed: true,
      thesisId,
      issueKey,
      prevGateStatus,
      nextGateStatus: result.gateStatus,
      commentPosted,
      confluenceCommentPosted,
    };
  }

  async syncJiraEntityProperty(
    meta: ThesisMeta,
    result: SimulationResult,
  ): Promise<boolean> {
    if (!meta.icIssueKey) return false;
    return setJiraIssueGateProperty(
      meta.icIssueKey,
      {
        gate: gateLabelWords(result.gateStatus),
        rawStatus: result.gateStatus,
        chanceOfClearing: Math.round(result.pHurdleMet * 100),
        cvar5: result.cvar5UpsidePct,
        openBlockers: result.openBlockerCount,
        updatedAt: result.computedAt,
      },
      this.client,
    );
  }

  private async tryPostGateComment(params: {
    meta: ThesisMeta;
    result: SimulationResult;
    prevGateStatus?: GateStatus;
    triggerLabel: string;
    detailLine: string;
    auditHash: string;
    snapshotSequence?: number;
  }): Promise<boolean> {
    if (!params.meta.icIssueKey) return false;
    try {
      const adf = buildGateTransitionAdfComment(params);
      return await postJiraComment(params.meta.icIssueKey, adf, this.client);
    } catch {
      return false;
    }
  }

  /**
   * Records or updates a post-approval synergy / integration milestone ("Promised vs delivered")
   * and optionally creates a linked Jira integration ticket.
   */
  async savePostCloseMilestone(
    thesisId: string,
    input: {
      id?: string;
      title: string;
      category: PostCloseMilestone['category'];
      promisedAmountM: number;
      deliveredAmountM: number;
      targetDate: string;
      status: PostCloseMilestone['status'];
      notes?: string;
      jiraIssueKey?: string;
      createJiraTicket?: boolean;
    },
  ): Promise<ThesisBundle> {
    const [meta, graph, latest, trail] = await Promise.all([
      this.store.getMeta(thesisId),
      this.store.getGraph(thesisId),
      this.store.getLatestResult(thesisId),
      this.store.getAuditTrail(thesisId),
    ]);
    if (!meta || !graph || !latest) {
      throw new Error(`Deal "${thesisId}" not found.`);
    }

    const now = this.nowMs();
    const nowIso = new Date(now).toISOString();
    let jiraIssueKey = input.jiraIssueKey?.trim().toUpperCase() || undefined;
    let jiraStatusName: string | undefined;

    if (input.createJiraTicket && !jiraIssueKey) {
      try {
        const issueTypeId = await discoverCreateIssueTypeId(
          meta.projectKey,
          this.client,
        );
        const created = await createJiraIssue(
          {
            projectKey: meta.projectKey,
            issueTypeId,
            summary: `[Post-Close] ${input.title} (${meta.code})`,
            description: buildDiligenceDescriptionAdf({
              thesisTitle: meta.title,
              thesisCode: meta.code,
              nodeKey: 'post_close',
              nodeLabel: `Post-close milestone (${input.targetDate})`,
              isCritical: false,
            }),
            labels: ['hurdle-post-close', 'hurdle-synergy'],
          },
          this.client,
        );
        jiraIssueKey = created.key;
        jiraStatusName = 'To Do';
      } catch {
        // Keep milestone even if Jira issue creation permissions are limited
      }
    } else if (jiraIssueKey) {
      try {
        const issue = await getJiraIssue(jiraIssueKey, this.client);
        jiraStatusName = issue.fields?.status?.name ?? undefined;
      } catch {
        // Optional sync
      }
    }

    const existing = meta.postCloseMilestones ?? [];
    const targetId = input.id || `ms-${now.toString(36)}`;
    const nextItem: PostCloseMilestone = {
      id: targetId,
      title: input.title.trim(),
      category: input.category,
      promisedAmountM: Number.isFinite(input.promisedAmountM)
        ? Math.max(0, input.promisedAmountM)
        : 0,
      deliveredAmountM: Number.isFinite(input.deliveredAmountM)
        ? Math.max(0, input.deliveredAmountM)
        : 0,
      targetDate: input.targetDate.trim() || 'Year 1',
      jiraIssueKey,
      jiraStatusName,
      status: input.status,
      notes: input.notes?.trim() || undefined,
      updatedAt: nowIso,
    };

    const idx = existing.findIndex((m) => m.id === targetId);
    const nextMilestones =
      idx >= 0
        ? existing.map((m, i) => (i === idx ? { ...m, ...nextItem } : m))
        : [...existing, nextItem];

    const nextMeta: ThesisMeta = {
      ...meta,
      postCloseMilestones: nextMilestones,
      updatedAt: nowIso,
    };
    await this.store.saveMeta(nextMeta);
    return { meta: nextMeta, graph, latest, auditTrail: trail };
  }

  /**
   * Syncs live Jira ticket statuses for all post-close integration milestones.
   */
  async syncPostCloseMilestones(thesisId: string): Promise<ThesisBundle> {
    const [meta, graph, latest, trail] = await Promise.all([
      this.store.getMeta(thesisId),
      this.store.getGraph(thesisId),
      this.store.getLatestResult(thesisId),
      this.store.getAuditTrail(thesisId),
    ]);
    if (!meta || !graph || !latest) {
      throw new Error(`Deal "${thesisId}" not found.`);
    }

    const nowIso = new Date(this.nowMs()).toISOString();
    const milestones = meta.postCloseMilestones ?? [];
    const updated: PostCloseMilestone[] = await Promise.all(
      milestones.map(async (m) => {
        if (!m.jiraIssueKey) return m;
        try {
          const issue = await getJiraIssue(m.jiraIssueKey, this.client);
          const statusName = issue.fields?.status?.name ?? m.jiraStatusName;
          const catKey = (
            issue.fields?.status?.statusCategory?.key ?? ''
          ).toLowerCase();
          const nextStatus: PostCloseMilestone['status'] =
            catKey === 'done'
              ? 'delivered'
              : m.status === 'delivered'
                ? 'on_track'
                : m.status;
          return {
            ...m,
            jiraStatusName: statusName,
            status: nextStatus,
            updatedAt: nowIso,
          };
        } catch {
          return m;
        }
      }),
    );

    const nextMeta: ThesisMeta = {
      ...meta,
      postCloseMilestones: updated,
      updatedAt: nowIso,
    };
    await this.store.saveMeta(nextMeta);
    return { meta: nextMeta, graph, latest, auditTrail: trail };
  }

  /**
   * Writes or updates a clean Confluence Decision Record page on every approval,
   * block, or override when Confluence is available (gracefully skipped on Jira-only sites).
   */
  async tryUpsertDecisionRecordPage(params: {
    meta: ThesisMeta;
    result: SimulationResult;
    decisionTitle: string;
    decisionSummary: string;
    actorLabel: string;
    snapshotSequence: number;
    auditHash: string;
    overrideReason?: string;
  }): Promise<string | undefined> {
    try {
      const xhtml = buildDecisionRecordXhtml(params);
      const title = `Decision Record: ${params.meta.title} (${params.meta.code})`;

      if (params.meta.decisionRecordPageId) {
        const existing = await getConfluencePage(
          params.meta.decisionRecordPageId,
          this.client,
        );
        const updated = await updateConfluencePage(
          {
            pageId: existing.id,
            title,
            storageValue: xhtml,
            versionMessage: `Hurdle Decision Record (${params.decisionTitle}, Snapshot #${params.snapshotSequence})`,
          },
          this.client,
        );
        return updated.id;
      }

      const conf = await discoverConfluenceSpaces(this.client);
      if (!conf.available || conf.spaces.length === 0) return undefined;

      const space =
        (params.meta.confluenceSpaceKey
          ? conf.spaces.find(
              (s) =>
                s.key.toUpperCase() ===
                params.meta.confluenceSpaceKey?.toUpperCase(),
            )
          : undefined) ??
        conf.spaces.find((s) => /hurdle/i.test(s.name) || /hurdle/i.test(s.key)) ??
        conf.spaces.find((s) => s.type === 'global') ??
        conf.spaces[0];

      if (!space) return undefined;

      const created = await createConfluencePage(
        {
          spaceId: space.id,
          title,
          storageValue: xhtml,
        },
        this.client,
      );
      return created.id;
    } catch {
      return undefined;
    }
  }

  async updateGateThresholds(
    thesisId: string,
    patch: {
      minHurdleProbability?: number;
      driftHurdleProbability?: number;
      maxCvar5LossPct?: number;
      minRoicSpreadBps?: number | null;
    },
    actor: string = 'committee',
  ): Promise<ThesisBundle> {
    const bundle = await this.getThesisBundle(thesisId);
    if (!bundle) {
      throw new Error(`Thesis "${thesisId}" not found.`);
    }
    const prev = bundle.meta.thresholds;
    const minProb =
      patch.minHurdleProbability !== undefined && Number.isFinite(patch.minHurdleProbability)
        ? Math.max(0.1, Math.min(0.95, patch.minHurdleProbability))
        : prev.minHurdleProbability;
    const driftProb =
      patch.driftHurdleProbability !== undefined && Number.isFinite(patch.driftHurdleProbability)
        ? Math.max(minProb, Math.min(0.99, patch.driftHurdleProbability))
        : Math.max(minProb, prev.driftHurdleProbability);
    const maxCvar =
      patch.maxCvar5LossPct !== undefined && Number.isFinite(patch.maxCvar5LossPct)
        ? Math.max(5, Math.min(80, patch.maxCvar5LossPct))
        : prev.maxCvar5LossPct;
    const minRoic =
      patch.minRoicSpreadBps === null
        ? undefined
        : patch.minRoicSpreadBps !== undefined && Number.isFinite(patch.minRoicSpreadBps)
          ? Math.max(-500, Math.min(1000, patch.minRoicSpreadBps))
          : prev.minRoicSpreadBps;

    const nowIso = new Date(this.nowMs()).toISOString();
    const updatedMeta: ThesisMeta = {
      ...bundle.meta,
      thresholds: {
        ...prev,
        minHurdleProbability: minProb,
        driftHurdleProbability: driftProb,
        maxCvar5LossPct: maxCvar,
        minRoicSpreadBps: minRoic,
      },
      activeOverride: undefined,
      updatedAt: nowIso,
    };

    if (updatedMeta.timelineEvents && updatedMeta.timelineEvents.length > 0) {
      updatedMeta.timelineReplay = evaluateDealTimelineReplay(
        updatedMeta,
        bundle.graph,
        this.nowMs(),
        2000,
      );
    }

    const note = `Updated committee rules: Clears >= ${(driftProb * 100).toFixed(0)}%, Blocked < ${(minProb * 100).toFixed(0)}%, CVaR limit -${maxCvar.toFixed(0)}%${minRoic !== undefined ? `, Y3 ROIC spread >= ${minRoic} bps` : ''}`;
    const nextResult = runSimulation(
      updatedMeta,
      bundle.graph,
      {
        trials: bundle.latest.trials,
        degreesOfFreedom: bundle.latest.degreesOfFreedom,
        seed: bundle.latest.seed,
        shocks: bundle.latest.appliedShocks,
        triggerSource: 'manual',
        actor,
        note,
      },
      this.nowMs(),
    );

    const previousSnapshot = bundle.auditTrail[bundle.auditTrail.length - 1];
    const snap = createAuditSnapshot({
      thesisId,
      result: nextResult,
      graph: bundle.graph,
      previousSnapshot,
      triggerSource: 'manual',
      actor,
      summary: note,
      timestamp: nowIso,
    });

    const savedBundle = await this.store.saveBundle(
      updatedMeta,
      bundle.graph,
      nextResult,
      snap,
    );

    if (updatedMeta.icIssueKey) {
      await setJiraIssueGateProperty(
        updatedMeta.icIssueKey,
        {
          gate: gateLabelWords(nextResult.gateStatus),
          rawStatus: nextResult.gateStatus,
          chanceOfClearing: Math.round(nextResult.pHurdleMet * 100),
          cvar5: nextResult.cvar5UpsidePct,
          openBlockers: nextResult.openBlockerCount,
          updatedAt: nextResult.computedAt,
        },
        this.client,
      ).catch(() => {});
    }

    return savedBundle;
  }

  private async tryPostConfluenceFooterNote(params: {
    meta: ThesisMeta;
    result: SimulationResult;
    prevGateStatus?: GateStatus;
    detailLine: string;
    snapshotSequence?: number;
    auditHash: string;
  }): Promise<boolean> {
    if (!params.meta.confluencePageId) return false;
    const html = buildGateFooterCommentHtml({
      dealTitle: params.meta.title,
      dealCode: params.meta.code,
      gateLabel: gateLabelWords(params.result.gateStatus),
      prevGateLabel: params.prevGateStatus
        ? gateLabelWords(params.prevGateStatus)
        : undefined,
      verdictSentence:
        params.result.verdictSentence ??
        `${(params.result.pHurdleMet * 100).toFixed(0)}% chance of clearing hurdle.`,
      detailLine: params.detailLine,
      snapshotSequence: params.snapshotSequence,
      auditHash: params.auditHash,
    });
    return postConfluenceFooterComment(
      params.meta.confluencePageId,
      html,
      this.client,
    );
  }
}
