/**
 * Single shared domain type re-exports from `src/shared/types.ts` (F-29).
 * Prevents any schema drift between the Forge backend, quant engine, and Custom UI.
 */
export type {
  AcquirerMetrics,
  AssumptionKind,
  AssumptionNode,
  AssumptionUnit,
  AuditSnapshot,
  AuditVerificationResult,
  BreakevenDriver,
  CommitteeOverride,
  ConfluenceSpaceInfo,
  CorrelationEntry,
  DealOutcomeCategory,
  DealRegion,
  DiligenceImpactLevel,
  DiligenceImpactRules,
  GateRuleProof,
  GateStatus,
  GateThresholds,
  HistogramBin,
  InputSource,
  InputSourceKind,
  JiraBinding,
  JiraDiligenceState,
  PostCloseMilestone,
  ProbabilityEstimate,
  ShockDelta,
  SimulationParams,
  SimulationResult,
  SiteCapabilities,
  SiteProject,
  SnapshotDiffResult,
  ThesisBundle,
  ThesisGraph,
  ThesisMeta,
  ThesisSummaryItem,
  TornadoSensitivity,
  TriggerSource,
  UncorrelatedSensitivity,
  ValuationModelConfig,
  ValuationModelType,
  ValidatorHeartbeat,
  WhatHappenedNextRecord,
} from '../../../src/shared/types';

import type {
  ConfluenceSpaceInfo,
  ShockDelta,
  SiteCapabilities,
  SiteProject,
  ThesisBundle,
  ThesisSummaryItem,
  ValidatorHeartbeat,
} from '../../../src/shared/types';

export interface MacroShockPreset {
  id: string;
  label: string;
  shortLabel: string;
  description: string;
  shocks: ShockDelta[];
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
  macroPresets: MacroShockPreset[];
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
