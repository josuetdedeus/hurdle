import {
  DEFAULT_DEGREES_OF_FREEDOM,
  DEFAULT_SIMULATION_SEED,
  DEFAULT_SIMULATION_TRIALS,
} from '../engine/index';
import {
  checkUserJiraPermissions,
  discoverJiraProjects,
} from '../backend/jira';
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
  eurusd: 'fx_rate',
  usdeur: 'fx_rate',
  gbpusd: 'fx_rate',
  exchangerate: 'fx_rate',
  synergy: 'synergy_realization',
  synergies: 'synergy_realization',
  synergyrealization: 'synergy_realization',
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

function roundPctWhole(ratio: number): number {
  return Math.round(ratio * 100);
}

function gateLabelFromStatus(status: string): string {
  if (status === 'CLEARED') return 'Clears hurdle';
  if (status === 'DRIFT') return 'At risk';
  return 'Blocked';
}

function formatDriverValue(val: number, unit: AssumptionNode['unit']): string {
  if (!Number.isFinite(val)) return '--';
  if (unit === 'percent') return `${(val * 100).toFixed(1)}%`;
  if (unit === 'bps') return `${Math.round(val * 10000)} bps`;
  if (unit === 'multiple') return `${val.toFixed(2)}x`;
  if (unit === 'currency') return `$${val.toFixed(2)}`;
  if (unit === 'fx_rate') return val.toFixed(2);
  return `${val.toFixed(2)}x`;
}

function formatThresholdBand(thresholds: ThesisBundle['meta']['thresholds']): string {
  const minPct = roundPctWhole(thresholds.minHurdleProbability);
  const targetPct = roundPctWhole(thresholds.driftHurdleProbability);
  const lossLimit = Math.abs(thresholds.maxCvar5LossPct).toFixed(0);
  return `Below ${minPct}% chance of clearing is Blocked; ${minPct}% to ${targetPct}% is At risk; ${targetPct}% or above Clears hurdle (assuming downside case is within -${lossLimit}% and no critical diligence issue is flagged).`;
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

export type ResolveThesisStrictResult =
  | { ok: true; bundle: ThesisBundle }
  | { ok: false; response: Record<string, unknown> };

async function listAccessibleSummaries(
  orchestrator: HurdleOrchestrator,
): Promise<{ ok: true; summaries: Awaited<ReturnType<HurdleOrchestrator['listThesisSummaries']>> } | { ok: false; response: Record<string, unknown> }> {
  const all = await orchestrator.listThesisSummaries();
  if (all.length === 0) {
    return { ok: true, summaries: [] };
  }
  try {
    const projects = await discoverJiraProjects(orchestrator.userClient);
    const allowed = new Set(projects.map((p) => p.key.toUpperCase()));
    return {
      ok: true,
      summaries: all.filter((s) => allowed.has(s.projectKey.toUpperCase())),
    };
  } catch {
    return {
      ok: false,
      response: {
        ok: false,
        code: 'PERMISSION_DENIED',
        message: 'Permission denied: you do not have access to browse Jira projects on this site.',
      },
    };
  }
}

export async function resolveThesisStrict(
  orchestrator: HurdleOrchestrator,
  rawThesisRef: unknown,
  payload: Record<string, unknown>,
  context?: RovoActionContext,
): Promise<ResolveThesisStrictResult> {
  const access = await listAccessibleSummaries(orchestrator);
  if (!access.ok) return access;
  const summaries = access.summaries;

  if (summaries.length === 0) {
    return { ok: false, response: noActiveThesisResponse() };
  }

  const activeDeals = summaries.map((s) => ({
    id: s.id,
    code: s.code,
    title: s.title,
    gateLabel: gateLabelFromStatus(s.gateStatus),
  }));
  const activeSummaryText = activeDeals
    .map((d) => `${d.title} (${d.code})`)
    .join(', ');

  const hasExplicitRef =
    Object.prototype.hasOwnProperty.call(payload, 'thesisId') &&
    rawThesisRef !== undefined &&
    rawThesisRef !== null;
  const ref = readString(rawThesisRef);

  // If caller explicitly passed thesisId="" (empty/whitespace), never silently fall back
  if (hasExplicitRef && !ref) {
    return {
      ok: false,
      response: {
        ok: false,
        code: 'NOT_FOUND',
        message: `Deal identifier was empty. Active deals in Hurdle: ${activeSummaryText}.`,
        requestedDeal: '',
        activeDeals,
      },
    };
  }

  let matchedId: string | null = null;

  if (ref) {
    const refLower = ref.toLowerCase();
    const byId = summaries.find((s) => s.id.toLowerCase() === refLower);
    if (byId) {
      matchedId = byId.id;
    } else {
      const byCode = summaries.find((s) => s.code.toLowerCase() === refLower);
      if (byCode) {
        matchedId = byCode.id;
      } else {
        const directSubstring = summaries.filter((s) =>
          s.title.toLowerCase().includes(refLower) ||
          s.code.toLowerCase().includes(refLower),
        );
        if (directSubstring.length === 1) {
          matchedId = directSubstring[0].id;
        } else if (directSubstring.length > 1) {
          return {
            ok: false,
            response: {
              ok: false,
              code: 'AMBIGUOUS_DEAL',
              message: `Multiple active deals matched "${ref}". Specify one of: ${directSubstring.map((d) => `${d.title} (${d.code})`).join(', ')}.`,
              requestedDeal: ref,
              matchingDeals: directSubstring.map((d) => ({
                id: d.id,
                code: d.code,
                title: d.title,
              })),
              activeDeals,
            },
          };
        } else {
          // Token-level match (all words >= 3 chars must appear in title or code)
          const tokens = refLower
            .split(/[^a-z0-9]+/)
            .filter((t) => t.length >= 3);
          const tokenMatches =
            tokens.length > 0
              ? summaries.filter((s) => {
                  const hay = `${s.title} ${s.code}`.toLowerCase();
                  return tokens.every((tok) => hay.includes(tok));
                })
              : [];
          if (tokenMatches.length === 1) {
            matchedId = tokenMatches[0].id;
          } else if (tokenMatches.length > 1) {
            return {
              ok: false,
              response: {
                ok: false,
                code: 'AMBIGUOUS_DEAL',
                message: `Multiple active deals matched "${ref}". Specify one of: ${tokenMatches.map((d) => `${d.title} (${d.code})`).join(', ')}.`,
                requestedDeal: ref,
                matchingDeals: tokenMatches.map((d) => ({
                  id: d.id,
                  code: d.code,
                  title: d.title,
                })),
                activeDeals,
              },
            };
          } else {
            return {
              ok: false,
              response: {
                ok: false,
                code: 'NOT_FOUND',
                message: `No active deal matched "${ref}". Active deals in Hurdle: ${activeSummaryText}.`,
                requestedDeal: ref,
                activeDeals,
              },
            };
          }
        }
      }
    }
  } else {
    // No thesisId supplied: resolve strictly from Jira/Confluence page context first
    const hints = extractContextHints(payload, context);
    if (hints.issueKey) {
      const mapped = await orchestrator.store.findThesisIdByIssue(hints.issueKey);
      if (mapped && summaries.some((s) => s.id === mapped)) {
        matchedId = mapped;
      }
    }
    if (!matchedId && hints.contentId) {
      const mapped = await orchestrator.store.findThesisIdByPage(hints.contentId);
      if (mapped && summaries.some((s) => s.id === mapped)) {
        matchedId = mapped;
      }
    }
    if (!matchedId && summaries.length === 1) {
      matchedId = summaries[0].id;
    }
    if (!matchedId) {
      return {
        ok: false,
        response: {
          ok: false,
          code: 'AMBIGUOUS_DEAL',
          message: `Multiple active deals exist in Hurdle (${summaries.length}). Specify a deal code or title. Active deals: ${activeSummaryText}.`,
          activeDeals,
        },
      };
    }
  }

  const bundle = await orchestrator.getThesisBundle(matchedId);
  if (!bundle) {
    return {
      ok: false,
      response: {
        ok: false,
        code: 'NOT_FOUND',
        message: `Deal "${ref ?? matchedId}" could not be loaded. Active deals in Hurdle: ${activeSummaryText}.`,
        activeDeals,
      },
    };
  }

  const perm = await checkUserJiraPermissions(
    bundle.meta.projectKey,
    ['BROWSE_PROJECTS'],
    orchestrator.userClient,
  );
  if (!perm.allowed) {
    return {
      ok: false,
      response: {
        ok: false,
        code: 'PERMISSION_DENIED',
        message: `Permission denied: you do not have access to view deals in Jira project ${bundle.meta.projectKey}.`,
      },
    };
  }

  return { ok: true, bundle };
}

export async function resolveThesisFlexible(
  orchestrator: HurdleOrchestrator,
  rawThesisRef: unknown,
  payload: Record<string, unknown>,
  context?: RovoActionContext,
): Promise<ThesisBundle | null> {
  const res = await resolveThesisStrict(orchestrator, rawThesisRef, payload, context);
  return res.ok ? res.bundle : null;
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
    gateLabel: gateLabelFromStatus(result.gateStatus),
    pHurdleMetPct: roundPctWhole(result.pHurdleMet),
    probabilityEstimate: result.probabilityEstimate ?? null,
    acquirerMetrics: result.acquirerMetrics ?? null,
    uncorrelatedSensitivity: result.uncorrelatedSensitivity ?? null,
    downsideCasePct: round2(result.cvar5UpsidePct),
    cvar5UpsidePct: round2(result.cvar5UpsidePct),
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
      'No acquisition deals are stored in Hurdle yet. Open the Hurdle page in Jira and click "Load the demo portfolio" (or create a deal) first.',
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
  previewMacroShock(
    payload?: Record<string, unknown>,
    context?: RovoActionContext,
  ): Promise<Record<string, unknown>>;
  commitMacroShock(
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
      const resolved = await resolveThesisStrict(
        orchestrator,
        payload.thesisId,
        payload,
        context,
      );
      if (!resolved.ok) return resolved.response;
      const bundle = resolved.bundle;

      const auditCheck = await orchestrator.verifyAuditTrail(bundle.meta.id);
      const head = bundle.auditTrail[bundle.auditTrail.length - 1];
      const driverByKey = new Map(
        bundle.latest.drivers.map((d) => [d.key, d]),
      );

      return {
        ok: true,
        snapshotNumber: head?.sequence ?? auditCheck.checkedCount ?? 1,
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
        gateThresholdBand: formatThresholdBand(bundle.meta.thresholds),
        assumptions: bundle.graph.nodes.map((node) => {
          const snap = driverByKey.get(node.key);
          return {
            key: node.key,
            label: node.label,
            kind: node.kind,
            unit: node.unit,
            baseValue: node.baseValue,
            baseFormatted: formatDriverValue(node.baseValue, node.unit),
            downsideValue: node.downsideValue,
            upsideValue: node.upsideValue,
            effectiveStdDev: snap?.effectiveStdDev ?? node.stdDev,
            uncertaintyRangeMultiplier: snap?.varianceMultiplier ?? 1.0,
            varianceMultiplier: snap?.varianceMultiplier ?? 1.0,
            isStale: snap?.isStale ?? false,
            ttlDays: node.ttlDays,
            jiraBindings: node.jiraBindings.map((b) => ({
              issueKey: b.issueKey,
              summary: b.summary,
              jiraStatus: b.statusName,
              statusName: b.statusName,
              jiraAssignee: b.assigneeName ?? 'Unassigned',
              hurdleDiligenceState: b.diligenceState,
              diligenceState: b.diligenceState,
              isCritical: b.isCritical,
              uncertaintyRangeMultiplier: b.varianceMultiplier,
              varianceMultiplier: b.varianceMultiplier,
            })),
          };
        }),
        topVarianceDrivers: bundle.latest.tornado.slice(0, 5),
        whatHasToBeTrue: (bundle.latest.breakevens ?? []).map((b) => ({
          driver: b.label,
          key: b.nodeKey,
          today: b.currentValue,
          threshold: b.breakevenValue,
          statement: b.plainSentence,
        })),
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
      const access = await listAccessibleSummaries(orchestrator);
      if (!access.ok) return access.response;
      const summaries = access.summaries;
      return {
        ok: true,
        count: summaries.length,
        gateThresholdGuide:
          'Each deal has a gate band: below the minimum chance (default 50%) is Blocked; between minimum and target (50% to 70%) is At risk; at or above target (70%+) Clears hurdle if downside case stays within the committee loss limit (default -50%) and no critical check is flagged.',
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
          gateLabel: gateLabelFromStatus(s.gateStatus),
          pHurdleMetPct: roundPctWhole(s.pHurdleMet),
          downsideCasePct: round2(s.cvar5UpsidePct),
          cvar5UpsidePct: round2(s.cvar5UpsidePct),
          baseUpsidePct: s.baseUpsidePct,
          openBlockerCount: s.openBlockerCount,
          staleNodeCount: s.staleNodeCount,
          updatedAt: s.updatedAt,
        })),
      };
    },

    async checkIcGate(payload = {}, context) {
      const resolved = await resolveThesisStrict(
        orchestrator,
        payload.thesisId,
        payload,
        context,
      );
      if (!resolved.ok) return resolved.response;
      const bundle = resolved.bundle;

      const auditCheck = await orchestrator.verifyAuditTrail(bundle.meta.id);
      const failingRules = bundle.latest.gateProofs.filter(
        (p) => p.status === 'fail',
      );
      const warningRules = bundle.latest.gateProofs.filter(
        (p) => p.status === 'warn',
      );

      return {
        ok: true,
        snapshotNumber: bundle.auditTrail[bundle.auditTrail.length - 1]?.sequence ?? auditCheck.checkedCount ?? 1,
        thesisId: bundle.meta.id,
        code: bundle.meta.code,
        title: bundle.meta.title,
        icIssueKey: bundle.meta.icIssueKey ?? null,
        gateStatus: bundle.latest.gateStatus,
        gateLabel: gateLabelFromStatus(bundle.latest.gateStatus),
        gateThresholdBand: formatThresholdBand(bundle.meta.thresholds),
        summary:
          bundle.latest.gateStatus === 'CLEARED'
            ? `All ${bundle.latest.gateProofs.length} committee approval checks pass.`
            : `${gateLabelFromStatus(bundle.latest.gateStatus)}: ${failingRules.length} failing check(s) and ${warningRules.length} warning(s).`,
        metrics: {
          pHurdleMetPct: roundPctWhole(bundle.latest.pHurdleMet),
          downsideCasePct: round2(bundle.latest.cvar5UpsidePct),
          cvar5UpsidePct: round2(bundle.latest.cvar5UpsidePct),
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
      const resolved = await resolveThesisStrict(
        orchestrator,
        payload.thesisId,
        payload,
        context,
      );
      if (!resolved.ok) return resolved.response;
      const bundle = resolved.bundle;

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
      if (rawDelta === undefined || Math.abs(rawDelta) > 100000) {
        return {
          ok: false,
          code: 'INVALID_DELTA',
          message:
            'A finite numeric "delta" within +/-100,000 is required (for example: 6 with mode="relative_pct", or 100 with mode="bps").',
        };
      }

      const rawMode = (readString(payload.mode) ?? 'absolute').toLowerCase();
      let mode: ShockDelta['mode'] = 'absolute';
      let delta = rawDelta;
      let normalizedFromPercentagePoints = false;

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
      } else if (
        rawMode === 'percentage_points' ||
        rawMode === 'pp' ||
        rawMode === 'points'
      ) {
        mode = 'absolute';
        if (targetNode.unit === 'percent' || targetNode.unit === 'ratio') {
          delta = rawDelta / 100;
          normalizedFromPercentagePoints = true;
        }
      } else if (
        mode === 'absolute' &&
        targetNode.unit === 'percent' &&
        Math.abs(rawDelta) >= 0.5
      ) {
        // Percentage drivers are stored as decimals (0.145 = 14.5%).
        // An absolute delta like -2 or +1.5 means percentage points (-0.02 / +0.015).
        delta = rawDelta / 100;
        normalizedFromPercentagePoints = true;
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
      let nextSnapshotSeq: number =
        bundle.auditTrail[bundle.auditTrail.length - 1]?.sequence ?? 1;

      if (persist) {
        const perm = await checkUserJiraPermissions(
          bundle.meta.projectKey,
          ['EDIT_ISSUES'],
          orchestrator.userClient,
        );
        if (!perm.allowed) {
          return {
            ok: false,
            code: 'PERMISSION_DENIED',
            message: `Permission denied: you do not have permission to save scenario changes in Jira project ${bundle.meta.projectKey}.`,
          };
        }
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
        const committedHead =
          committed.auditTrail[committed.auditTrail.length - 1];
        nextSnapshotSeq = committedHead?.sequence ?? nextSnapshotSeq + 1;
        auditHashPrefix = committedHead?.hash.slice(0, 16) ?? null;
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
        snapshotNumber: nextSnapshotSeq,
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
          baseFormatted: formatDriverValue(targetNode.baseValue, targetNode.unit),
          shockedValue: shockedDriver?.shockedValue ?? targetNode.baseValue,
          shockedFormatted: formatDriverValue(
            shockedDriver?.shockedValue ?? targetNode.baseValue,
            targetNode.unit,
          ),
          ...(normalizedFromPercentagePoints
            ? {
                inputNote: `Interpreted ${rawDelta} as ${rawDelta} percentage points (${delta >= 0 ? '+' : ''}${(delta * 100).toFixed(1)} pp).`,
              }
            : {}),
        },
        before: {
          gateStatus: before.gateStatus,
          gateLabel: gateLabelFromStatus(before.gateStatus),
          pHurdleMetPct: roundPctWhole(before.pHurdleMet),
          downsideCasePct: round2(before.cvar5UpsidePct),
          cvar5UpsidePct: round2(before.cvar5UpsidePct),
          p50Price: before.p50Price,
          p50UpsidePct: before.p50UpsidePct,
        },
        after: {
          gateStatus: after.gateStatus,
          gateLabel: gateLabelFromStatus(after.gateStatus),
          pHurdleMetPct: roundPctWhole(after.pHurdleMet),
          downsideCasePct: round2(after.cvar5UpsidePct),
          cvar5UpsidePct: round2(after.cvar5UpsidePct),
          p50Price: after.p50Price,
          p50UpsidePct: after.p50UpsidePct,
          p10Price: after.p10Price,
          p90Price: after.p90Price,
        },
        deltaImpact: {
          gateTransition:
            before.gateStatus === after.gateStatus
              ? `${gateLabelFromStatus(after.gateStatus)} (unchanged)`
              : `${gateLabelFromStatus(before.gateStatus)} -> ${gateLabelFromStatus(after.gateStatus)}`,
          pHurdleMetPctChange:
            roundPctWhole(after.pHurdleMet) - roundPctWhole(before.pHurdleMet),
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
      const resolved = await resolveThesisStrict(
        orchestrator,
        payload.thesisId,
        payload,
        context,
      );
      if (!resolved.ok) return resolved.response;
      const bundle = resolved.bundle;

      const perm = await checkUserJiraPermissions(
        bundle.meta.projectKey,
        ['CREATE_ISSUES', 'EDIT_ISSUES'],
        orchestrator.userClient,
      );
      if (!perm.allowed) {
        return {
          ok: false,
          code: 'PERMISSION_DENIED',
          message: `Permission denied: you do not have permission to create diligence tickets in Jira project ${bundle.meta.projectKey}.`,
        };
      }

      const targetNode = resolveNodeFlexible(bundle.graph, payload.nodeKey);
      if (!targetNode) {
        return {
          ok: false,
          code: 'INVALID_NODE_KEY',
          message: `Assumption key "${String(payload.nodeKey ?? '')}" was not found in ${bundle.meta.code}.`,
          availableNodeKeys: bundle.graph.nodes.map((n) => n.key),
        };
      }

      const rawSummary = readString(payload.summary);
      if (!rawSummary) {
        return {
          ok: false,
          code: 'MISSING_SUMMARY',
          message: 'A concise Jira diligence task "summary" is required.',
        };
      }
      const summary = rawSummary.slice(0, 255);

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
        snapshotNumber: headAudit?.sequence ?? created.bundle.auditTrail.length ?? 1,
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
            ? `${gateLabelFromStatus(created.bundle.latest.gateStatus)} (unchanged)`
            : `${gateLabelFromStatus(prevGateStatus)} -> ${gateLabelFromStatus(created.bundle.latest.gateStatus)}`,
        metrics: {
          pHurdleMetPct: roundPctWhole(created.bundle.latest.pHurdleMet),
          downsideCasePct: round2(created.bundle.latest.cvar5UpsidePct),
          cvar5UpsidePct: round2(created.bundle.latest.cvar5UpsidePct),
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
      const resolved = await resolveThesisStrict(
        orchestrator,
        payload.thesisId,
        payload,
        context,
      );
      if (!resolved.ok) return resolved.response;
      const bundle = resolved.bundle;

      const head = bundle.auditTrail[bundle.auditTrail.length - 1];
      const latest = bundle.latest;
      const openBlockers = bundle.graph.nodes.flatMap((n) =>
        n.jiraBindings
          .filter((b) => b.diligenceState === 'flagged' || b.diligenceState === 'overdue')
          .map((b) => ({
            issueKey: b.issueKey,
            summary: b.summary,
            nodeLabel: n.label,
            jiraStatus: b.statusName,
            jiraAssignee: b.assigneeName ?? 'Unassigned',
            hurdleDiligenceState: b.diligenceState,
            state: b.diligenceState,
            isCritical: b.isCritical,
            uncertaintyRangeMultiplier: b.varianceMultiplier,
            varianceMultiplier: b.varianceMultiplier,
          })),
      );

      const breakevens = (latest.breakevens ?? []).map((b) => ({
        driver: b.label,
        key: b.nodeKey,
        today: b.currentValue,
        todayFormatted: formatDriverValue(b.currentValue, b.unit),
        threshold: b.breakevenValue,
        thresholdFormatted:
          b.breakevenValue !== null
            ? formatDriverValue(b.breakevenValue, b.unit)
            : null,
        direction: b.direction,
        headroomPct: b.headroomPct !== null ? Math.round(b.headroomPct) : null,
        varianceSharePct: Math.round(b.varianceSharePct),
        statement: b.plainSentence,
      }));

      return {
        ok: true,
        snapshotNumber: head?.sequence ?? 1,
        snapshotHashPrefix: head?.hash.slice(0, 12) ?? null,
        dealCode: bundle.meta.code,
        dealTitle: bundle.meta.title,
        gateStatus: latest.gateStatus,
        gateLabel: gateLabelFromStatus(latest.gateStatus),
        gateThresholdBand: formatThresholdBand(bundle.meta.thresholds),
        verdict: latest.verdictSentence,
        chanceOfClearingPct: roundPctWhole(latest.pHurdleMet),
        requiredChancePct: roundPctWhole(bundle.meta.thresholds.minHurdleProbability),
        targetChancePct: roundPctWhole(bundle.meta.thresholds.driftHurdleProbability),
        downsideCasePct: round2(latest.cvar5UpsidePct),
        worst5PctAverage: round2(latest.cvar5UpsidePct),
        openDiligenceIssues: openBlockers,
        whatHasToBeTrue: breakevens,
        citationNote: `All thresholds computed from saved check #${head?.sequence ?? 1} (Snapshot #${head?.sequence ?? 1}).`,
      };
    },

    async biggestRisk(payload = {}, context) {
      const resolved = await resolveThesisStrict(
        orchestrator,
        payload.thesisId,
        payload,
        context,
      );
      if (!resolved.ok) return resolved.response;
      const bundle = resolved.bundle;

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
            jiraStatus: b.statusName,
            jiraAssignee: b.assigneeName ?? 'Unassigned',
            hurdleDiligenceState: b.diligenceState,
            isCritical: b.isCritical,
            effect: `Widens ${n.label} uncertainty range by ${b.varianceMultiplier}x${b.isCritical ? ' and blocks approval' : ''}`,
          })),
      );

      return {
        ok: true,
        snapshotNumber: head?.sequence ?? 1,
        snapshotHashPrefix: head?.hash.slice(0, 12) ?? null,
        dealCode: bundle.meta.code,
        dealTitle: bundle.meta.title,
        gateStatus: latest.gateStatus,
        gateLabel: gateLabelFromStatus(latest.gateStatus),
        gateThresholdBand: formatThresholdBand(bundle.meta.thresholds),
        verdict: latest.verdictSentence,
        topRiskDrivers: topDrivers.map((d) => ({
          driver: d.label,
          riskSharePct: Math.round(d.varianceSharePct),
          breakevenStatement: d.plainSentence,
          unitSensitivity: d.deltaPerUnitText,
        })),
        tailRiskComparison: {
          downsideCasePct: round2(latest.cvar5UpsidePct),
          correlatedStudentTCvar5Pct: round2(latest.cvar5UpsidePct),
          independentNormalDownsidePct: latest.naiveNormalCvar5UpsidePct ?? null,
          naiveIndependentNormalCvar5Pct: latest.naiveNormalCvar5UpsidePct ?? null,
          extraDownsideWhenRisksCombinePp: fatTailGapPp,
          additionalTailDownsidePp: fatTailGapPp,
          explanation:
            fatTailGapPp !== null
              ? `Because bad outcomes tend to happen together, the downside case is ${fatTailGapPp.toFixed(1)} percentage points worse than if each driver moved on its own (correlated Student-t vs independent normal model).`
              : null,
        },
        flaggedDiligenceTickets: flaggedTickets,
        citationNote: `Computed from saved check #${head?.sequence ?? 1} (Snapshot #${head?.sequence ?? 1}). Final risk sign-off stays with human reviewers.`,
      };
    },

    async previewMacroShock(payload = {}, context) {
      return this.runMacroShock({ ...payload, persist: false }, context);
    },

    async commitMacroShock(payload = {}, context) {
      return this.runMacroShock({ ...payload, persist: true }, context);
    },

    async draftIcSummary(payload = {}, context) {
      const resolved = await resolveThesisStrict(
        orchestrator,
        payload.thesisId,
        payload,
        context,
      );
      if (!resolved.ok) return resolved.response;
      const bundle = resolved.bundle;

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

      const sym = bundle.graph.model.currencySymbol ?? '$';
      const fmtM = (valM: number): string => {
        const abs = Math.abs(valM);
        const sign = valM < 0 ? '-' : '';
        if (abs >= 1000) return `${sign}${sym}${(abs / 1000).toFixed(1)}B`;
        return `${sign}${sym}${abs.toFixed(0)}M`;
      };

      const valuationLine =
        bundle.graph.model.type === 'ma_acquirer' && latest.acquirerMetrics
          ? `- **Deal Value vs Price Paid (${fmtM(latest.acquirerMetrics.totalPricePaidM)}):** Median ${fmtM(latest.p50Price)} (${latest.p50UpsidePct >= 0 ? '+' : ''}${latest.p50UpsidePct.toFixed(1)}% NPV/Price), P10 to P90 range ${fmtM(latest.p10Price)} to ${fmtM(latest.p90Price)}.`
          : bundle.graph.model.type === 'credit_coverage'
            ? `- **Interest Coverage (Covenant ${bundle.graph.model.currentPrice.toFixed(2)}x):** Median ${latest.p50Price.toFixed(2)}x (${latest.p50UpsidePct >= 0 ? '+' : ''}${latest.p50UpsidePct.toFixed(1)}%), P10 to P90 range ${latest.p10Price.toFixed(2)}x to ${latest.p90Price.toFixed(2)}x.`
            : `- **Valuation Margin (Offer ${sym}${bundle.graph.model.currentPrice.toFixed(2)}):** Median ${sym}${latest.p50Price.toFixed(2)} (${latest.p50UpsidePct >= 0 ? '+' : ''}${latest.p50UpsidePct.toFixed(1)}%), P10 to P90 range ${sym}${latest.p10Price.toFixed(2)} to ${sym}${latest.p90Price.toFixed(2)}.`;

      const markdownDraft = [
        `## Investment Committee Summary: ${bundle.meta.title} (${bundle.meta.code})`,
        `- **Approval Gate Status:** ${gateWord} (Snapshot #${head?.sequence ?? 1}, verified \`${head?.hash.slice(0, 12) ?? 'pending'}\`)`,
        `- **Verdict:** ${latest.verdictSentence}`,
        valuationLine,
        `- **Downside case (average of worst 5% of scenarios):** ${latest.cvar5UpsidePct >= 0 ? '+' : ''}${latest.cvar5UpsidePct.toFixed(1)}% (committee limit: -${bundle.meta.thresholds.maxCvar5LossPct.toFixed(0)}%).`,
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
