import {
  DEFAULT_DEGREES_OF_FREEDOM,
  DEFAULT_SIMULATION_SEED,
  DEFAULT_SIMULATION_TRIALS,
} from '../engine/index';
import { HurdleOrchestrator } from '../backend/orchestrator';
import type {
  AssumptionNode,
  ShockDelta,
  SimulationResult,
  ThesisBundle,
  ThesisGraph,
} from '../shared/types';

export interface RovoActionContext {
  accountId?: string;
  cloudId?: string;
  moduleKey?: string;
  context?: {
    jira?: { issueKey?: string; projectKey?: string };
    confluence?: { contentId?: string; spaceKey?: string };
  };
  [key: string]: unknown;
}

const NODE_KEY_ALIASES: Record<string, string> = {
  fx: 'fx_rate',
  fxrate: 'fx_rate',
  usdmyr: 'fx_rate',
  usdeur: 'fx_rate',
  exchangerate: 'fx_rate',
  discountrate: 'wacc',
  costofcapital: 'wacc',
  revenuecagr: 'rev_cagr',
  revenuegrowth: 'rev_cagr',
  revcagr: 'rev_cagr',
  growth: 'rev_cagr',
  margin: 'ebitda_margin',
  ebitdamargin: 'ebitda_margin',
  fcf: 'fcf_conversion',
  fcfconversion: 'fcf_conversion',
  terminalgrowth: 'term_growth',
  termgrowth: 'term_growth',
  retention: 'customer_retention',
  customerretention: 'customer_retention',
  customers: 'customer_retention',
  multiple: 'exit_multiple',
  exitmultiple: 'exit_multiple',
  evebitda: 'exit_multiple',
  interestrate: 'interest_rate',
  debtrate: 'interest_rate',
};

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

function readString(val: unknown): string | undefined {
  if (typeof val !== 'string') return undefined;
  const trimmed = val.trim();
  return trimmed.length > 0 ? trimmed : undefined;
}

function readNumber(val: unknown): number | undefined {
  if (typeof val === 'number' && Number.isFinite(val)) return val;
  if (typeof val === 'string') {
    const cleaned = val.trim().replace(/,/g, '').replace(/%$/, '');
    const parsed = Number(cleaned);
    if (Number.isFinite(parsed)) return parsed;
  }
  return undefined;
}

function readBoolean(val: unknown, fallback: boolean = false): boolean {
  if (typeof val === 'boolean') return val;
  if (typeof val === 'string') {
    const lower = val.trim().toLowerCase();
    if (lower === 'true' || lower === 'yes' || lower === '1') return true;
    if (lower === 'false' || lower === 'no' || lower === '0') return false;
  }
  return fallback;
}

function extractActor(
  payload: Record<string, unknown>,
  context?: RovoActionContext,
): string {
  const fromContext = readString(context?.accountId);
  if (fromContext) return fromContext;
  const fromPayload = readString(payload.actor);
  if (fromPayload) return fromPayload;
  return 'rovo-assistant';
}

function extractContextHints(
  payload: Record<string, unknown>,
  context?: RovoActionContext,
): { issueKey?: string; contentId?: string; projectKey?: string } {
  const nestedCtx = (payload.context ?? context?.context ?? {}) as Record<
    string,
    unknown
  >;
  const jira = (nestedCtx.jira ?? {}) as Record<string, unknown>;
  const confluence = (nestedCtx.confluence ?? {}) as Record<string, unknown>;

  return {
    issueKey: readString(payload.issueKey) ?? readString(jira.issueKey),
    projectKey: readString(payload.projectKey) ?? readString(jira.projectKey),
    contentId:
      readString(payload.contentId) ?? readString(confluence.contentId),
  };
}

export async function resolveThesisFlexible(
  orchestrator: HurdleOrchestrator,
  rawThesisRef: unknown,
  payload: Record<string, unknown>,
  context?: RovoActionContext,
): Promise<ThesisBundle | null> {
  const ref = readString(rawThesisRef);
  const hints = extractContextHints(payload, context);

  // 1. Direct ID or context mapping resolution
  if (ref) {
    const direct = await orchestrator.getThesisBundle(ref);
    if (direct) return direct;

    // 2. Match by thesis code (e.g., "APX-MY") or title substring
    const summaries = await orchestrator.listThesisSummaries();
    const refLower = ref.toLowerCase();
    const byCode = summaries.find((s) => s.code.toLowerCase() === refLower);
    if (byCode) {
      return (await orchestrator.getThesisBundle(byCode.id)) ?? null;
    }
    const byTitle = summaries.find((s) =>
      s.title.toLowerCase().includes(refLower),
    );
    if (byTitle) {
      return (await orchestrator.getThesisBundle(byTitle.id)) ?? null;
    }
  }

  // 3. Context-based fallback (Jira issue, Confluence page, project, or primary thesis)
  const resolvedId = await orchestrator.resolveThesisId({
    issueKey: hints.issueKey,
    contentId: hints.contentId,
    projectKey: hints.projectKey,
  });
  if (!resolvedId) return null;
  return (await orchestrator.getThesisBundle(resolvedId)) ?? null;
}

export function resolveNodeFlexible(
  graph: ThesisGraph,
  rawNodeKey: unknown,
): AssumptionNode | undefined {
  const raw = readString(rawNodeKey);
  if (!raw) return undefined;

  const lower = raw.toLowerCase();
  const exact = graph.nodes.find((n) => n.key.toLowerCase() === lower);
  if (exact) return exact;

  const snake = lower.replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '');
  const bySnake = graph.nodes.find((n) => n.key.toLowerCase() === snake);
  if (bySnake) return bySnake;

  const compact = lower.replace(/[^a-z0-9]/g, '');
  const aliasedKey = NODE_KEY_ALIASES[compact];
  if (aliasedKey) {
    const byAlias = graph.nodes.find((n) => n.key === aliasedKey);
    if (byAlias) return byAlias;
  }

  return graph.nodes.find(
    (n) =>
      n.label.toLowerCase().includes(lower) ||
      n.key.toLowerCase().includes(snake),
  );
}

function summarizeResultMetrics(result: SimulationResult) {
  return {
    gateStatus: result.gateStatus,
    pHurdleMetPct: round2(result.pHurdleMet * 100),
    cvar5UpsidePct: result.cvar5UpsidePct,
    baseTargetPrice: result.baseTargetPrice,
    baseUpsidePct: result.baseUpsidePct,
    p10Price: result.p10Price,
    p50Price: result.p50Price,
    p90Price: result.p90Price,
    p10UpsidePct: result.p10UpsidePct,
    p50UpsidePct: result.p50UpsidePct,
    p90UpsidePct: result.p90UpsidePct,
    openBlockerCount: result.openBlockerCount,
    staleNodeCount: result.staleNodeCount,
    trials: result.trials,
    degreesOfFreedom: result.degreesOfFreedom,
    seed: result.seed,
    matrixRepaired: result.matrixRepaired,
    durationMs: result.durationMs,
  };
}

function noActiveThesisResponse() {
  return {
    ok: false,
    code: 'NO_ACTIVE_THESIS',
    message:
      'No investment theses are stored in Hurdle yet. Open the Hurdle page in Jira and click "Seed Institutional Demo" (or create a thesis from a template) first.',
  };
}

export interface RovoActionHandlers {
  getThesisState(
    payload?: Record<string, unknown>,
    context?: RovoActionContext,
  ): Promise<Record<string, unknown>>;
  listTheses(
    payload?: Record<string, unknown>,
    context?: RovoActionContext,
  ): Promise<Record<string, unknown>>;
  checkIcGate(
    payload?: Record<string, unknown>,
    context?: RovoActionContext,
  ): Promise<Record<string, unknown>>;
  runMacroShock(
    payload?: Record<string, unknown>,
    context?: RovoActionContext,
  ): Promise<Record<string, unknown>>;
  createDiligenceTask(
    payload?: Record<string, unknown>,
    context?: RovoActionContext,
  ): Promise<Record<string, unknown>>;
  pathToClear(
    payload?: Record<string, unknown>,
    context?: RovoActionContext,
  ): Promise<Record<string, unknown>>;
  biggestRisk(
    payload?: Record<string, unknown>,
    context?: RovoActionContext,
  ): Promise<Record<string, unknown>>;
  draftIcSummary(
    payload?: Record<string, unknown>,
    context?: RovoActionContext,
  ): Promise<Record<string, unknown>>;
}

/**
 * Creates the 5 shared Rovo Agent & Forge MCP Server action handlers backed
 * directly by HurdleOrchestrator (Cholesky Student-t engine + Forge KVS +
 * Jira/Confluence sync + SHA-256 audit chain).
 */
export function createRovoActionHandlers(
  orchestrator: HurdleOrchestrator = new HurdleOrchestrator(),
): RovoActionHandlers {
  return {
    async getThesisState(payload = {}, context) {
      const bundle = await resolveThesisFlexible(
        orchestrator,
        payload.thesisId,
        payload,
        context,
      );
      if (!bundle) return noActiveThesisResponse();

      const auditCheck = await orchestrator.verifyAuditTrail(bundle.meta.id);
      const driverByKey = new Map(
        bundle.latest.drivers.map((d) => [d.key, d]),
      );

      return {
        ok: true,
        thesis: {
          id: bundle.meta.id,
          code: bundle.meta.code,
          title: bundle.meta.title,
          sector: bundle.meta.sector,
          template: bundle.meta.template,
          projectKey: bundle.meta.projectKey,
          icIssueKey: bundle.meta.icIssueKey ?? null,
          confluencePageId: bundle.meta.confluencePageId ?? null,
          currentPrice: bundle.graph.model.currentPrice,
          currencyPair: bundle.graph.model.currencyPair,
          updatedAt: bundle.meta.updatedAt,
        },
        verdict: summarizeResultMetrics(bundle.latest),
        thresholds: bundle.meta.thresholds,
        assumptions: bundle.graph.nodes.map((node) => {
          const snap = driverByKey.get(node.key);
          return {
            key: node.key,
            label: node.label,
            kind: node.kind,
            unit: node.unit,
            baseValue: node.baseValue,
            downsideValue: node.downsideValue,
            upsideValue: node.upsideValue,
            effectiveStdDev: snap?.effectiveStdDev ?? node.stdDev,
            varianceMultiplier: snap?.varianceMultiplier ?? 1.0,
            isStale: snap?.isStale ?? false,
            ttlDays: node.ttlDays,
            jiraBindings: node.jiraBindings.map((b) => ({
              issueKey: b.issueKey,
              summary: b.summary,
              statusName: b.statusName,
              diligenceState: b.diligenceState,
              isCritical: b.isCritical,
              varianceMultiplier: b.varianceMultiplier,
            })),
          };
        }),
        topVarianceDrivers: bundle.latest.tornado.slice(0, 5),
        correlations: bundle.graph.correlations,
        auditIntegrity: {
          valid: auditCheck.valid,
          snapshotCount: auditCheck.checkedCount,
          headHashPrefix: auditCheck.headHash?.slice(0, 16) ?? null,
        },
        availableShockKeys: bundle.graph.nodes.map((n) => n.key),
        humanReviewNote:
          'Quantitative diagnostics for human reviewers; all capital approval decisions remain with the Investment Committee.',
      };
    },

    async listTheses() {
      const summaries = await orchestrator.listThesisSummaries();
      return {
        ok: true,
        count: summaries.length,
        theses: summaries.map((s) => ({
          id: s.id,
          code: s.code,
          title: s.title,
          sector: s.sector,
          template: s.template,
          projectKey: s.projectKey,
          icIssueKey: s.icIssueKey ?? null,
          confluencePageId: s.confluencePageId ?? null,
          gateStatus: s.gateStatus,
          pHurdleMetPct: round2(s.pHurdleMet * 100),
          cvar5UpsidePct: s.cvar5UpsidePct,
          baseUpsidePct: s.baseUpsidePct,
          openBlockerCount: s.openBlockerCount,
          staleNodeCount: s.staleNodeCount,
          updatedAt: s.updatedAt,
        })),
      };
    },

    async checkIcGate(payload = {}, context) {
      const bundle = await resolveThesisFlexible(
        orchestrator,
        payload.thesisId,
        payload,
        context,
      );
      if (!bundle) return noActiveThesisResponse();

      const auditCheck = await orchestrator.verifyAuditTrail(bundle.meta.id);
      const failingRules = bundle.latest.gateProofs.filter(
        (p) => p.status === 'fail',
      );
      const warningRules = bundle.latest.gateProofs.filter(
        (p) => p.status === 'warn',
      );

      return {
        ok: true,
        thesisId: bundle.meta.id,
        code: bundle.meta.code,
        title: bundle.meta.title,
        icIssueKey: bundle.meta.icIssueKey ?? null,
        gateStatus: bundle.latest.gateStatus,
        summary:
          bundle.latest.gateStatus === 'CLEARED'
            ? `All ${bundle.latest.gateProofs.length} IC readiness rules pass.`
            : `${bundle.latest.gateStatus}: ${failingRules.length} failing rule(s) and ${warningRules.length} warning(s).`,
        metrics: {
          pHurdleMetPct: round2(bundle.latest.pHurdleMet * 100),
          cvar5UpsidePct: bundle.latest.cvar5UpsidePct,
          p50TargetPrice: bundle.latest.p50Price,
          p50UpsidePct: bundle.latest.p50UpsidePct,
          openBlockerCount: bundle.latest.openBlockerCount,
          staleNodeCount: bundle.latest.staleNodeCount,
        },
        thresholds: bundle.meta.thresholds,
        proofs: bundle.latest.gateProofs,
        auditIntegrity: {
          valid: auditCheck.valid,
          snapshotCount: auditCheck.checkedCount,
          headHashPrefix: auditCheck.headHash?.slice(0, 16) ?? null,
          ...(auditCheck.reason ? { reason: auditCheck.reason } : {}),
        },
        humanReviewNote:
          'Rule checklist provided for human Investment Committee sign-off.',
      };
    },

    async runMacroShock(payload = {}, context) {
      const bundle = await resolveThesisFlexible(
        orchestrator,
        payload.thesisId,
        payload,
        context,
      );
      if (!bundle) return noActiveThesisResponse();

      const targetNode = resolveNodeFlexible(bundle.graph, payload.nodeKey);
      if (!targetNode) {
        return {
          ok: false,
          code: 'INVALID_NODE_KEY',
          message: `Assumption key "${String(payload.nodeKey ?? '')}" was not found in ${bundle.meta.code}.`,
          availableShockKeys: bundle.graph.nodes.map((n) => ({
            key: n.key,
            label: n.label,
            unit: n.unit,
            baseValue: n.baseValue,
          })),
        };
      }

      const rawDelta = readNumber(payload.delta);
      if (rawDelta === undefined) {
        return {
          ok: false,
          code: 'INVALID_DELTA',
          message:
            'A finite numeric "delta" is required (for example: 6 with mode="relative_pct", or 0.01 with mode="absolute").',
        };
      }

      const rawMode = (readString(payload.mode) ?? 'absolute').toLowerCase();
      let mode: ShockDelta['mode'] = 'absolute';
      let delta = rawDelta;

      if (
        rawMode === 'relative_pct' ||
        rawMode === 'relative' ||
        rawMode === 'pct' ||
        rawMode === 'percent'
      ) {
        mode = 'relative_pct';
      } else if (rawMode === 'bps') {
        mode = 'absolute';
        delta = rawDelta / 10000;
      }

      const shock: ShockDelta = {
        nodeKey: targetNode.key,
        delta,
        mode,
      };

      const persist = readBoolean(payload.persist, false);
      const before = bundle.latest;
      const actor = extractActor(payload, context);

      let after: SimulationResult;
      let auditHashPrefix: string | null = null;

      if (persist) {
        const committed = await orchestrator.commitShock(
          bundle.meta.id,
          [shock],
          {
            triggerSource: 'mcp_tool',
            actor,
            note: `Shock applied via Rovo/MCP: ${targetNode.key} ${delta >= 0 ? '+' : ''}${delta} (${mode})`,
            trials: DEFAULT_SIMULATION_TRIALS,
            degreesOfFreedom: DEFAULT_DEGREES_OF_FREEDOM,
            seed: DEFAULT_SIMULATION_SEED,
          },
        );
        after = committed.latest;
        auditHashPrefix =
          committed.auditTrail[committed.auditTrail.length - 1]?.hash.slice(
            0,
            16,
          ) ?? null;
      } else {
        after = await orchestrator.previewShock(bundle.meta.id, [shock], {
          trials: DEFAULT_SIMULATION_TRIALS,
          degreesOfFreedom: DEFAULT_DEGREES_OF_FREEDOM,
          seed: DEFAULT_SIMULATION_SEED,
          triggerSource: 'rovo_audit',
        });
      }

      const shockedDriver = after.drivers.find(
        (d) => d.key === targetNode.key,
      );

      return {
        ok: true,
        thesisId: bundle.meta.id,
        code: bundle.meta.code,
        persisted: persist,
        ...(auditHashPrefix ? { auditHashPrefix } : {}),
        appliedShock: {
          nodeKey: targetNode.key,
          label: targetNode.label,
          unit: targetNode.unit,
          mode,
          delta,
          baseValue: targetNode.baseValue,
          shockedValue: shockedDriver?.shockedValue ?? targetNode.baseValue,
        },
        before: {
          gateStatus: before.gateStatus,
          pHurdleMetPct: round2(before.pHurdleMet * 100),
          cvar5UpsidePct: before.cvar5UpsidePct,
          p50Price: before.p50Price,
          p50UpsidePct: before.p50UpsidePct,
        },
        after: {
          gateStatus: after.gateStatus,
          pHurdleMetPct: round2(after.pHurdleMet * 100),
          cvar5UpsidePct: after.cvar5UpsidePct,
          p50Price: after.p50Price,
          p50UpsidePct: after.p50UpsidePct,
          p10Price: after.p10Price,
          p90Price: after.p90Price,
        },
        deltaImpact: {
          gateTransition:
            before.gateStatus === after.gateStatus
              ? `${after.gateStatus} (unchanged)`
              : `${before.gateStatus} -> ${after.gateStatus}`,
          pHurdleMetPctChange: round2(
            (after.pHurdleMet - before.pHurdleMet) * 100,
          ),
          cvar5UpsidePctChange: round2(
            after.cvar5UpsidePct - before.cvar5UpsidePct,
          ),
          p50PriceChange: round2(after.p50Price - before.p50Price),
        },
        topVarianceDrivers: after.tornado.slice(0, 4),
        gateProofs: after.gateProofs,
        simulationMeta: {
          trials: after.trials,
          degreesOfFreedom: after.degreesOfFreedom,
          seed: after.seed,
          durationMs: after.durationMs,
        },
      };
    },

    async createDiligenceTask(payload = {}, context) {
      const bundle = await resolveThesisFlexible(
        orchestrator,
        payload.thesisId,
        payload,
        context,
      );
      if (!bundle) return noActiveThesisResponse();

      const targetNode = resolveNodeFlexible(bundle.graph, payload.nodeKey);
      if (!targetNode) {
        return {
          ok: false,
          code: 'INVALID_NODE_KEY',
          message: `Assumption key "${String(payload.nodeKey ?? '')}" was not found in ${bundle.meta.code}.`,
          availableNodeKeys: bundle.graph.nodes.map((n) => n.key),
        };
      }

      const summary = readString(payload.summary);
      if (!summary) {
        return {
          ok: false,
          code: 'MISSING_SUMMARY',
          message: 'A concise Jira diligence task "summary" is required.',
        };
      }

      const isCritical = readBoolean(payload.isCritical, false);
      const prevGateStatus = bundle.latest.gateStatus;
      const prevCvar5 = bundle.latest.cvar5UpsidePct;
      const actor = extractActor(payload, context);

      const created = await orchestrator.createAndBindDiligenceTask(
        {
          thesisId: bundle.meta.id,
          nodeKey: targetNode.key,
          summary,
          isCritical,
        },
        actor,
        'rovo_audit',
      );

      const headAudit =
        created.bundle.auditTrail[created.bundle.auditTrail.length - 1];

      return {
        ok: true,
        thesisId: bundle.meta.id,
        code: bundle.meta.code,
        issueKey: created.issueKey,
        summary,
        boundNodeKey: targetNode.key,
        boundNodeLabel: targetNode.label,
        isCritical,
        initialVarianceMultiplier: 1.25,
        gateTransition:
          prevGateStatus === created.bundle.latest.gateStatus
            ? `${created.bundle.latest.gateStatus} (unchanged)`
            : `${prevGateStatus} -> ${created.bundle.latest.gateStatus}`,
        metrics: {
          pHurdleMetPct: round2(created.bundle.latest.pHurdleMet * 100),
          cvar5UpsidePct: created.bundle.latest.cvar5UpsidePct,
          cvar5ChangePct: round2(
            created.bundle.latest.cvar5UpsidePct - prevCvar5,
          ),
          openBlockerCount: created.bundle.latest.openBlockerCount,
        },
        auditHashPrefix: headAudit?.hash.slice(0, 16) ?? null,
        message: `Created Jira diligence task ${created.issueKey} bound to ${targetNode.label} (${targetNode.key}).`,
      };
    },

    async pathToClear(payload = {}, context) {
      const bundle = await resolveThesisFlexible(
        orchestrator,
        payload.thesisId,
        payload,
        context,
      );
      if (!bundle) return noActiveThesisResponse();

      const head = bundle.auditTrail[bundle.auditTrail.length - 1];
      const latest = bundle.latest;
      const openBlockers = bundle.graph.nodes.flatMap((n) =>
        n.jiraBindings
          .filter((b) => b.diligenceState === 'flagged' || b.diligenceState === 'overdue')
          .map((b) => ({
            issueKey: b.issueKey,
            summary: b.summary,
            nodeLabel: n.label,
            state: b.diligenceState,
            isCritical: b.isCritical,
            varianceMultiplier: b.varianceMultiplier,
          })),
      );

      const breakevens = (latest.breakevens ?? []).map((b) => ({
        driver: b.label,
        key: b.nodeKey,
        today: b.currentValue,
        threshold: b.breakevenValue,
        direction: b.direction,
        headroomPct: b.headroomPct,
        varianceSharePct: b.varianceSharePct,
        statement: b.plainSentence,
      }));

      return {
        ok: true,
        snapshotNumber: head?.sequence ?? 1,
        snapshotHashPrefix: head?.hash.slice(0, 12) ?? null,
        dealCode: bundle.meta.code,
        dealTitle: bundle.meta.title,
        gateStatus: latest.gateStatus,
        verdict: latest.verdictSentence,
        chanceOfClearingPct: round2(latest.pHurdleMet * 100),
        requiredChancePct: round2(bundle.meta.thresholds.minHurdleProbability * 100),
        worst5PctAverage: latest.cvar5UpsidePct,
        openDiligenceIssues: openBlockers,
        whatHasToBeTrue: breakevens,
        citationNote: `All thresholds computed deterministically from snapshot #${head?.sequence ?? 1} (${latest.trials.toLocaleString()} Student-t trials, seed ${latest.seed}).`,
      };
    },

    async biggestRisk(payload = {}, context) {
      const bundle = await resolveThesisFlexible(
        orchestrator,
        payload.thesisId,
        payload,
        context,
      );
      if (!bundle) return noActiveThesisResponse();

      const head = bundle.auditTrail[bundle.auditTrail.length - 1];
      const latest = bundle.latest;
      const topDrivers = (latest.breakevens ?? []).slice(0, 3);
      const fatTailGapPp =
        latest.naiveNormalCvar5UpsidePct !== undefined
          ? round2(latest.naiveNormalCvar5UpsidePct - latest.cvar5UpsidePct)
          : null;

      const flaggedTickets = bundle.graph.nodes.flatMap((n) =>
        n.jiraBindings
          .filter((b) => b.diligenceState === 'flagged')
          .map((b) => ({
            issueKey: b.issueKey,
            summary: b.summary,
            driver: n.label,
            isCritical: b.isCritical,
            effect: `Widens ${n.label} uncertainty range 2.0x${b.isCritical ? ' and blocks approval' : ''}`,
          })),
      );

      return {
        ok: true,
        snapshotNumber: head?.sequence ?? 1,
        snapshotHashPrefix: head?.hash.slice(0, 12) ?? null,
        dealCode: bundle.meta.code,
        dealTitle: bundle.meta.title,
        gateStatus: latest.gateStatus,
        verdict: latest.verdictSentence,
        topRiskDrivers: topDrivers.map((d) => ({
          driver: d.label,
          riskSharePct: d.varianceSharePct,
          breakevenStatement: d.plainSentence,
          unitSensitivity: d.deltaPerUnitText,
        })),
        tailRiskComparison: {
          correlatedStudentTCvar5Pct: latest.cvar5UpsidePct,
          naiveIndependentNormalCvar5Pct: latest.naiveNormalCvar5UpsidePct ?? null,
          additionalTailDownsidePp: fatTailGapPp,
          explanation:
            fatTailGapPp !== null
              ? `Correlated Student-t tails (df=${latest.degreesOfFreedom}) widen worst-5% downside by ${fatTailGapPp.toFixed(1)} points compared with an independent normal bell curve.`
              : null,
        },
        flaggedDiligenceTickets: flaggedTickets,
        citationNote: `Computed from snapshot #${head?.sequence ?? 1}. Final risk sign-off stays with human reviewers.`,
      };
    },

    async draftIcSummary(payload = {}, context) {
      const bundle = await resolveThesisFlexible(
        orchestrator,
        payload.thesisId,
        payload,
        context,
      );
      if (!bundle) return noActiveThesisResponse();

      const head = bundle.auditTrail[bundle.auditTrail.length - 1];
      const latest = bundle.latest;
      const diff = await orchestrator.getChangesSinceLastReview(bundle.meta.id);
      const topTruths = (latest.breakevens ?? [])
        .slice(0, 3)
        .map((b) => b.plainSentence);

      const gateWord =
        latest.gateStatus === 'CLEARED'
          ? 'Clears hurdle'
          : latest.gateStatus === 'DRIFT'
            ? 'At risk'
            : 'Blocked';

      const markdownDraft = [
        `## Investment Committee Summary: ${bundle.meta.title} (${bundle.meta.code})`,
        `- **Approval Gate Status:** ${gateWord} (Snapshot #${head?.sequence ?? 1}, verified \`${head?.hash.slice(0, 12) ?? 'pending'}\`)`,
        `- **Verdict:** ${latest.verdictSentence}`,
        `- **Valuation Margin (Offer $${bundle.graph.model.currentPrice.toFixed(2)}):** Median $${latest.p50Price.toFixed(2)} (${latest.p50UpsidePct >= 0 ? '+' : ''}${latest.p50UpsidePct.toFixed(1)}%), P10-P90 range $${latest.p10Price.toFixed(2)} to $${latest.p90Price.toFixed(2)}.`,
        `- **Worst 5% of Scenarios (CVaR):** ${latest.cvar5UpsidePct >= 0 ? '+' : ''}${latest.cvar5UpsidePct.toFixed(1)}% (committee floor: -${bundle.meta.thresholds.maxCvar5LossPct.toFixed(0)}%).`,
        `- **What Has to Be True:**`,
        ...topTruths.map((s) => `  - ${s}`),
        ...(diff
          ? [`- **Since Last Committee Review:** ${diff.plainSummary}`]
          : []),
        `- **Decision Authority:** Draft summary for human Investment Committee sign-off.`,
      ].join('\n');

      return {
        ok: true,
        snapshotNumber: head?.sequence ?? 1,
        snapshotHashPrefix: head?.hash.slice(0, 12) ?? null,
        dealCode: bundle.meta.code,
        gateStatus: latest.gateStatus,
        markdownSummary: markdownDraft,
      };
    },
  };
}
