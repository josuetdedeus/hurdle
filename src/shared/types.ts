export type AssumptionKind = 'macro' | 'operating' | 'valuation' | 'binary_catalyst';

export type AssumptionUnit = 'percent' | 'currency' | 'fx_rate' | 'multiple' | 'bps' | 'ratio';

export type JiraDiligenceState = 'verified' | 'in_progress' | 'overdue' | 'flagged';

export type DiligenceImpactLevel = 'low' | 'medium' | 'high';

export type InputSourceKind = 'filing' | 'damodaran' | 'analyst' | 'assumption';

export interface InputSource {
  kind: InputSourceKind;
  label: string;
  citation?: string;
}

export interface DiligenceImpactRules {
  low: number;
  medium: number;
  high: number;
  staleWideningEnabled: boolean;
  staleWideningFactor: number;
}

export type ValuationModelType = 'ma_acquirer' | 'dcf_fx' | 'ev_ebitda_fx' | 'credit_coverage';

export type GateStatus = 'CLEARED' | 'DRIFT' | 'BLOCKED';

export type TriggerSource =
  | 'manual'
  | 'shock_lab'
  | 'jira_event'
  | 'confluence_sync'
  | 'rovo_audit'
  | 'mcp_tool'
  | 'live_fx'
  | 'demo_seed';

export interface JiraBinding {
  issueKey: string;
  summary: string;
  statusName: string;
  assigneeName?: string;
  diligenceState: JiraDiligenceState;
  impactLevel?: DiligenceImpactLevel;
  isCritical: boolean;
  varianceMultiplier: number;
  downsideHaircutPct?: number;
  updatedAt: string;
}

export interface AssumptionNode {
  id: string;
  key: string;
  label: string;
  kind: AssumptionKind;
  unit: AssumptionUnit;
  baseValue: number;
  downsideValue: number;
  upsideValue: number;
  stdDev: number;
  minValue?: number;
  maxValue?: number;
  tooltip: string;
  source?: InputSource;
  lastVerifiedAt: string;
  ttlDays: number;
  jiraBindings: JiraBinding[];
}

export interface CorrelationEntry {
  fromKey: string;
  toKey: string;
  rho: number;
  rationale: string;
}

export interface ValuationModelConfig {
  type: ValuationModelType;
  currentPrice: number;
  sharesOutstandingM: number;
  netDebtM: number;
  baseRevenueM: number;
  forecastYears: number;
  baseFxRate: number;
  currencyPair: string;
  reportingCurrency: string;
  localCurrency: string;
  /**
   * Quote convention for fx_rate:
   * - 'reporting_per_foreign': e.g. EUR/USD = 1.0746 (USD per 1 EUR; higher rate = stronger foreign currency)
   * - 'foreign_per_reporting': e.g. USD/JPY = 142.8 (JPY per 1 USD; higher rate = weaker foreign currency)
   */
  fxQuoteDirection?: 'foreign_per_reporting' | 'reporting_per_foreign';
  /** Share of target operating cash flows denominated in foreign currency (0 to 1, default 1.0). */
  fxExposedRevenueShare?: number;
  /** Acquirer M&A corporate finance parameters (used by ma_acquirer and optional on legacy models) */
  isPublicTarget?: boolean;
  currencySymbol?: string;
  industryName?: string;
  equityPurchasePriceM?: number;
  netDebtAssumedM?: number;
  transactionFeesM?: number;
  runRateCostSynergiesM?: number;
  runRateRevenueSynergiesM?: number;
  synergyPhaseIn?: number[];
  costToAchieveM?: number;
  taxRate?: number;
  daPctOfRevenue?: number;
  capexPctOfRevenue?: number;
  nwcPctOfDeltaRevenue?: number;
  hurdleRiskPremium?: number;
  /** Optional starting Year-0 EBITDA margin for pre-profit/ramping targets (ramps linearly to ebitda_margin over marginRampYears). */
  initialEbitdaMargin?: number;
  marginRampYears?: number;
  /** Optional listed acquirer EPS accretion/dilution inputs */
  acquirerStandaloneEps?: number;
  acquirerSharesM?: number;
  newSharesIssuedM?: number;
  financingDebtM?: number;
  financingInterestRate?: number;
  acquirerTaxRate?: number;
}

export interface GateThresholds {
  targetUpsidePct: number;
  minHurdleProbability: number;
  driftHurdleProbability: number;
  maxCvar5LossPct: number;
  /** Optional warning buffer above maxCvar5LossPct for At risk band (default 10 pp). */
  cvarWarningBufferPct?: number;
  blockOnCriticalJira: boolean;
  /** Optional acquirer M&A gate checks */
  requirePositiveNpv?: boolean;
  minRoicSpreadBps?: number;
  minSynergyCoverageRatio?: number;
  diligenceRules?: DiligenceImpactRules;
}

export interface GateRuleProof {
  id: string;
  label: string;
  status: 'pass' | 'warn' | 'fail';
  actualText: string;
  thresholdText: string;
  detail: string;
  linkedIssueKeys?: string[];
}

export interface CommitteeOverride {
  snapshotSequence: number;
  snapshotHash: string;
  reason: string;
  actor: string;
  recordedAt: string;
}

export interface ValidatorHeartbeat {
  lastCheckedAt: string;
  lastIssueKey: string;
  lastResult: 'allowed' | 'blocked' | 'override_allowed' | 'passthrough';
  lastMessage: string;
  totalChecks: number;
}

export interface BreakevenDriver {
  nodeKey: string;
  label: string;
  unit: AssumptionUnit;
  currentValue: number;
  breakevenValue: number | null;
  direction: 'above' | 'below' | 'none';
  headroomPct: number | null;
  failureMode: 'hurdle_prob' | 'cvar5' | 'needs_recovery' | 'resilient';
  plainSentence: string;
  varianceSharePct: number;
  rankCorrelation: number;
  deltaPerUnitText: string;
}

export interface PostCloseMilestone {
  id: string;
  title: string;
  category: 'cost_synergy' | 'revenue_synergy' | 'integration' | 'financial_target';
  promisedAmountM: number;
  deliveredAmountM: number;
  targetDate: string;
  jiraIssueKey?: string;
  jiraStatusName?: string;
  status: 'on_track' | 'at_risk' | 'delivered' | 'behind';
  notes?: string;
  updatedAt: string;
}

export type DealRegion =
  | 'North America'
  | 'Europe'
  | 'Asia-Pacific'
  | 'Middle East & Europe';

export type DealOutcomeCategory =
  | 'closed_value_created'
  | 'closed_remedied'
  | 'closed_impaired'
  | 'closed_mixed_or_early'
  | 'blocked_or_terminated';

export interface DealTimelineEvent {
  date: string;
  title: string;
  summary: string;
  eventType: 'announcement' | 'regulator' | 'remedy' | 'earnings' | 'close' | 'termination' | 'impairment';
  sourceUrl: string;
  sourceLabel: string;
  /** Optional ticket state transitions that became publicly known on this exact date. */
  ticketStateChanges?: Array<{
    nodeKey: string;
    state: JiraDiligenceState;
    isCritical?: boolean;
    note?: string;
  }>;
  /** Optional public assumption/macro shocks observed on this date (e.g. price cut or guidance reset). */
  shocks?: ShockDelta[];
}

export interface TimelineReplayPoint {
  date: string;
  title: string;
  summary: string;
  eventType: DealTimelineEvent['eventType'];
  sourceUrl: string;
  sourceLabel: string;
  gateStatus: GateStatus;
  pHurdleMet: number;
  cvar5UpsidePct: number;
  verdictSentence: string;
}

export interface WhatHappenedNextRecord {
  outcomeCategory: DealOutcomeCategory;
  outcomeLabel: string;
  dateLabel: string;
  summary: string;
  sourceUrl: string;
  sourceLabel: string;
  /** How Hurdle's point-in-time announcement gate compares with what happened after signing. */
  backtestAlignment:
    | 'hit_cleared'
    | 'hit_blocked'
    | 'false_alarm'
    | 'missed_risk'
    | 'early_to_call';
  backtestNote: string;
}

export interface ThesisMeta {
  id: string;
  code: string;
  title: string;
  sector: string;
  region?: DealRegion;
  announcedDate?: string;
  whatHappenedNext?: WhatHappenedNextRecord;
  timelineEvents?: DealTimelineEvent[];
  timelineReplay?: TimelineReplayPoint[];
  dealDescription?: string;
  disclaimer?: string;
  template: ValuationModelType;
  projectKey: string;
  icIssueKey?: string;
  confluencePageId?: string;
  confluenceSpaceKey?: string;
  createdAt: string;
  updatedAt: string;
  thresholds: GateThresholds;
  isDemo?: boolean;
  autoRevertEnabled?: boolean;
  decisionRecordPageId?: string;
  postCloseMilestones?: PostCloseMilestone[];
  activeOverride?: CommitteeOverride;
  lastReviewSequence?: number;
}

export interface ThesisGraph {
  thesisId: string;
  model: ValuationModelConfig;
  nodes: AssumptionNode[];
  correlations: CorrelationEntry[];
  updatedAt: string;
}

export interface ShockDelta {
  nodeKey: string;
  delta: number;
  mode: 'absolute' | 'relative_pct';
}

export interface SimulationParams {
  trials: number;
  degreesOfFreedom: number;
  seed: number;
  shocks?: ShockDelta[];
  triggerSource: TriggerSource;
  actor?: string;
  note?: string;
  /** Skip breakevens/naive-normal/uncorrelated extras (used for fast timeline replay). */
  skipExtras?: boolean;
}

export interface HistogramBin {
  minUpsidePct: number;
  maxUpsidePct: number;
  midUpsidePct: number;
  count: number;
  density: number;
  inCvarTail: boolean;
  meetsHurdle: boolean;
}

export interface TornadoSensitivity {
  nodeKey: string;
  label: string;
  varianceSharePct: number;
  rankCorrelation: number;
  downsideImpactPct: number;
  upsideImpactPct: number;
  deltaPerUnitText: string;
}

export interface DriverSnapshot {
  key: string;
  label: string;
  baseValue: number;
  shockedValue: number;
  baseStdDev?: number;
  effectiveStdDev: number;
  varianceMultiplier: number;
  isStale: boolean;
  flaggedIssueKeys: string[];
  impactExplanation?: string;
}

export interface ProbabilityEstimate {
  exactPct: number;
  rounded5Pct: number;
  bandLowPct: number;
  bandHighPct: number;
  standardErrorPct: number;
  displayText: string;
}

export interface AcquirerMetrics {
  totalPricePaidM: number;
  equityPurchasePriceM: number;
  netDebtAssumedM: number;
  transactionFeesM: number;
  standaloneValueM: number;
  pvSynergiesM: number;
  npvToAcquirerM: number;
  npvPctOfPrice: number;
  pNpvPositive: number;
  pIrrBeatsHurdle: number;
  baseDealIrr: number | null;
  p50DealIrr: number | null;
  wacc: number;
  hurdleRate: number;
  year3Roic: number;
  year3RoicSpreadVsWacc: number;
  premiumPaidM: number;
  synergiesNeededM: number;
  synergyCoverageRatio: number | null;
  synergyCoverageSentence: string;
  cvar5NpvM: number;
  epsAccretionY1Pct: number | null;
  epsAccretionY2Pct: number | null;
  isPublicTarget: boolean;
  currencySymbol: string;
}

export interface UncorrelatedSensitivity {
  pHurdleMet: number;
  pNpvPositive: number;
  cvar5UpsidePct: number;
  rounded5Pct: number;
  summarySentence: string;
}

export interface SimulationResult {
  thesisId: string;
  computedAt: string;
  durationMs: number;
  trials: number;
  degreesOfFreedom: number;
  seed: number;
  matrixRepaired: boolean;
  choleskyLower: number[][];
  correlationMatrix: number[][];
  nodeKeys: string[];
  baseTargetPrice: number;
  baseUpsidePct: number;
  p10Price: number;
  p50Price: number;
  p90Price: number;
  p10UpsidePct: number;
  p50UpsidePct: number;
  p90UpsidePct: number;
  pHurdleMet: number;
  probabilityEstimate?: ProbabilityEstimate;
  acquirerMetrics?: AcquirerMetrics;
  uncorrelatedSensitivity?: UncorrelatedSensitivity;
  cvar5UpsidePct: number;
  naiveNormalCvar5UpsidePct?: number;
  gateStatus: GateStatus;
  verdictSentence?: string;
  gateProofs: GateRuleProof[];
  histogram: HistogramBin[];
  tornado: TornadoSensitivity[];
  breakevens?: BreakevenDriver[];
  drivers: DriverSnapshot[];
  openBlockerCount: number;
  staleNodeCount: number;
  appliedShocks: ShockDelta[];
}

export interface AuditSnapshot {
  id: string;
  thesisId: string;
  timestamp: string;
  sequence: number;
  prevHash: string;
  hash: string;
  triggerSource: TriggerSource;
  actor: string;
  summary: string;
  gateStatus: GateStatus;
  prevGateStatus?: GateStatus;
  pHurdleMet: number;
  cvar5UpsidePct: number;
  baseUpsidePct: number;
  appliedShocks: ShockDelta[];
  isCommitteeReview?: boolean;
  reviewLabel?: string;
  driverValues?: Record<string, number>;
  jiraStates?: Record<string, JiraDiligenceState>;
  openBlockerKeys?: string[];
}

export interface SnapshotDiffResult {
  fromSnapshot: AuditSnapshot;
  toSnapshot: AuditSnapshot;
  pHurdleDeltaPp: number;
  cvar5DeltaPp: number;
  baseUpsideDeltaPct: number;
  gateTransition: string;
  driverChanges: Array<{
    key: string;
    label: string;
    unit: AssumptionUnit;
    before: number;
    after: number;
  }>;
  jiraChanges: Array<{
    issueKey: string;
    before?: JiraDiligenceState;
    after?: JiraDiligenceState;
  }>;
  plainSummary: string;
}

export interface SiteCapabilities {
  hasJira: boolean;
  hasConfluence: boolean;
  moduleKey: string;
  projectKey?: string;
  issueKey?: string;
  contentId?: string;
  spaceKey?: string;
}

export interface ThesisBundle {
  meta: ThesisMeta;
  graph: ThesisGraph;
  latest: SimulationResult;
  auditTrail: AuditSnapshot[];
}

export interface ResolverHealthResponse {
  ok: boolean;
  app: string;
  version: string;
  timestamp: string;
  capabilities: SiteCapabilities;
}

export interface SiteProject {
  id: string;
  key: string;
  name: string;
  projectTypeKey?: string;
}

export interface ConfluenceSpaceInfo {
  id: string;
  key: string;
  name: string;
  type?: string;
}

export interface ThesisSummaryItem {
  id: string;
  code: string;
  title: string;
  sector: string;
  region?: DealRegion;
  announcedDate?: string;
  outcomeCategory?: DealOutcomeCategory;
  outcomeLabel?: string;
  whatHappenedNext?: WhatHappenedNextRecord;
  timelineReplay?: TimelineReplayPoint[];
  template: ValuationModelType;
  projectKey: string;
  icIssueKey?: string;
  confluencePageId?: string;
  confluenceSpaceKey?: string;
  gateStatus: GateStatus;
  verdictSentence?: string;
  primaryBlocker?: string;
  pHurdleMet: number;
  cvar5UpsidePct: number;
  baseUpsidePct: number;
  openBlockerCount: number;
  staleNodeCount: number;
  updatedAt: string;
  isDemo?: boolean;
  autoRevertEnabled?: boolean;
  hasActiveOverride?: boolean;
}

export interface AuditVerificationResult {
  valid: boolean;
  checkedCount: number;
  headHash: string | null;
  brokenAtSequence?: number;
  reason?: string;
}

export interface SiteBootstrapResponse {
  ok: boolean;
  capabilities: SiteCapabilities;
  projects: SiteProject[];
  confluenceAvailable: boolean;
  confluenceSpaces: ConfluenceSpaceInfo[];
  theses: ThesisSummaryItem[];
  activeThesisId: string | null;
  validatorHeartbeat?: ValidatorHeartbeat | null;
}

export interface UpdateNodeInput {
  nodeKey: string;
  baseValue?: number;
  downsideValue?: number;
  upsideValue?: number;
  stdDev?: number;
  ttlDays?: number;
  markVerified?: boolean;
}

export interface CreateDiligenceTaskInput {
  thesisId?: string;
  nodeKey: string;
  summary: string;
  isCritical?: boolean;
  downsideHaircutPct?: number;
}

export interface DemoSeedInput {
  projectKey?: string;
  spaceId?: string;
  spaceKey?: string;
  includeConfluence?: boolean;
}

export interface DemoSeedResult {
  ok: boolean;
  bundle: ThesisBundle;
  createdIssueKeys: string[];
  icIssueKey?: string;
  confluencePageId?: string;
  confluencePageTitle?: string;
  warnings: string[];
}

export interface DemoResetResult {
  ok: boolean;
  removedThesisIds: string[];
  deletedIssueKeys: string[];
  deletedPageIds: string[];
  warnings: string[];
}

export interface ConfluenceSyncResult {
  ok: boolean;
  pageId: string;
  pageTitle: string;
  updatedNodeKeys: string[];
  addedNodeKeys: string[];
  linkedIssueKeys: string[];
  bundle: ThesisBundle;
  warnings: string[];
}
