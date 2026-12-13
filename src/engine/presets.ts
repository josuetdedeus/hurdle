import type {
  AssumptionKind,
  AssumptionNode,
  AssumptionUnit,
  CorrelationEntry,
  DealRegion,
  DealTimelineEvent,
  DiligenceImpactLevel,
  GateThresholds,
  InputSource,
  JiraDiligenceState,
  ShockDelta,
  ThesisGraph,
  ThesisMeta,
  TimelineReplayPoint,
  ValuationModelConfig,
  ValuationModelType,
  WhatHappenedNextRecord,
} from '../shared/types';
import { evaluateDealTimelineReplay } from './timeline';

export interface MacroShockPreset {
  id: string;
  label: string;
  shortLabel: string;
  description: string;
  shocks: ShockDelta[];
}
import { buildDamodaranDefaults } from './damodaran';
import { DEFAULT_DILIGENCE_IMPACT_RULES, DILIGENCE_MULTIPLIERS } from './drivers';
import adnocCovestroCase from './cases/adnoc-covestro.json';
import adobeFigmaCase from './cases/adobe-figma.json';
import amazonIrobotCase from './cases/amazon-irobot.json';
import broadcomVmwareCase from './cases/broadcom-vmware.json';
import ciscoSplunkCase from './cases/cisco-splunk.json';
import marsKellanovaCase from './cases/mars-kellanova.json';
import microsoftActivisionCase from './cases/microsoft-activision.json';
import nipponUsSteelCase from './cases/nippon-ussteel.json';
import novoCatalentCase from './cases/novo-catalent.json';
import pfizerSeagenCase from './cases/pfizer-seagen.json';
import renesasAltiumCase from './cases/renesas-altium.json';
import teladocLivongoCase from './cases/teladoc-livongo.json';

export const DEFAULT_SIMULATION_TRIALS = 5000;
export const DEFAULT_DEGREES_OF_FREEDOM = 5;
export const DEFAULT_SIMULATION_SEED = 20261222;

export const PUBLIC_CASE_DISCLAIMER =
  'Illustrative case built from public filings. Not affiliated with or endorsed by the companies.';

export const DEFAULT_COMMITTEE_THRESHOLDS: GateThresholds = {
  targetUpsidePct: 0,
  minHurdleProbability: 0.5,
  driftHurdleProbability: 0.7,
  maxCvar5LossPct: 50,
  cvarWarningBufferPct: 10,
  blockOnCriticalJira: true,
  requirePositiveNpv: true,
  diligenceRules: {
    ...DEFAULT_DILIGENCE_IMPACT_RULES,
    staleWideningEnabled: false,
  },
};

export interface PublicCaseFile {
  id: string;
  code: string;
  title: string;
  sector: string;
  region?: DealRegion;
  disclaimer: string;
  announcedDate: string;
  closedDate: string;
  whatHappenedNext?: WhatHappenedNextRecord;
  timelineEvents?: DealTimelineEvent[];
  dealDescription: string;
  filings: Array<{ document: string; date: string; facts: string }>;
  model: ValuationModelConfig;
  drivers: Array<{
    key: string;
    label: string;
    kind: AssumptionKind;
    unit: AssumptionUnit;
    baseValue: number;
    downsideValue: number;
    upsideValue: number;
    minValue?: number;
    maxValue?: number;
    tooltip: string;
    source: InputSource;
  }>;
  correlations: CorrelationEntry[];
  diligenceTasks: Array<{
    nodeKey: string;
    summary: string;
    initialState: JiraDiligenceState;
    impactLevel: DiligenceImpactLevel;
    isCritical: boolean;
  }>;
}

export const PUBLIC_FILING_CASES: PublicCaseFile[] = [
  broadcomVmwareCase as PublicCaseFile,
  pfizerSeagenCase as PublicCaseFile,
  microsoftActivisionCase as PublicCaseFile,
  novoCatalentCase as PublicCaseFile,
  adobeFigmaCase as PublicCaseFile,
  teladocLivongoCase as PublicCaseFile,
  ciscoSplunkCase as PublicCaseFile,
  nipponUsSteelCase as PublicCaseFile,
  adnocCovestroCase as PublicCaseFile,
  renesasAltiumCase as PublicCaseFile,
  amazonIrobotCase as PublicCaseFile,
  marsKellanovaCase as PublicCaseFile,
];

/**
 * Historical, sourced macro and deal-execution stress scenarios for M&A committees.
 */
export const MACRO_SHOCK_PRESETS: MacroShockPreset[] = [
  {
    id: 'rate_hike_2022',
    label: '2022 Rate Hike Cycle (+150 bps WACC)',
    shortLabel: '2022 Rates +150 bps',
    description:
      'Federal Reserve lifted policy rates from 0.25% to 4.50% in 2022, pushing corporate discount rates up 125 to 200 bps.',
    shocks: [{ nodeKey: 'wacc', delta: 0.015, mode: 'absolute' }],
  },
  {
    id: 'regulatory_remedy',
    label: 'Regulatory Remedy (-10% Retention, -20% Synergies)',
    shortLabel: 'Regulatory remedy',
    description:
      'Antitrust divestitures or behavioral remedies (UK CMA, US FTC, European Commission) trim scope and delay synergies.',
    shocks: [
      { nodeKey: 'customer_retention', delta: -0.1, mode: 'absolute' },
      { nodeKey: 'synergy_realization', delta: -0.2, mode: 'absolute' },
    ],
  },
  {
    id: 'financing_shutdown',
    label: 'Financing Shutdown (+200 bps WACC, -2 pp Growth)',
    shortLabel: 'Financing freeze',
    description:
      'Credit market freeze (2022 to 2023) widened high-yield spreads over 200 bps while slowing enterprise IT and capex spend.',
    shocks: [
      { nodeKey: 'wacc', delta: 0.02, mode: 'absolute' },
      { nodeKey: 'rev_cagr', delta: -0.02, mode: 'absolute' },
    ],
  },
  {
    id: 'fx_cross_border_stress',
    label: 'Cross-Border FX Shock (+8% FX)',
    shortLabel: 'FX +8%',
    description:
      'One-year ~1-sigma G10 currency move (+8% FX) translating foreign-currency target cash flows back to reporting currency.',
    shocks: [{ nodeKey: 'fx_rate', delta: 8, mode: 'relative_pct' }],
  },
];

function stdDevFromDamodaranOrRange(
  key: string,
  unit: AssumptionUnit,
  downside: number,
  upside: number,
  industryName: string,
): number {
  // Preserve explicit case P5-to-P95 ranges (~3.29 sigma) whenever downside & upside are supplied
  const span = Math.abs(upside - downside);
  if (Number.isFinite(span) && span > 1e-6) {
    if (key === 'term_growth') {
      return Number(Math.max(0.002, Math.min(0.006, span / 3.29)).toFixed(4));
    }
    const minFloor = unit === 'percent' ? 0.004 : unit === 'fx_rate' ? 0.01 : 0.02;
    return Number(Math.max(minFloor, span / 3.29).toFixed(4));
  }
  const damo = buildDamodaranDefaults(industryName);
  if (key === 'wacc') return damo.waccStdDev;
  if (key === 'ebitda_margin') return damo.ebitdaMarginStdDev;
  if (key === 'rev_cagr') return damo.revenueCagrStdDev;
  if (key === 'term_growth') return 0.003;
  return unit === 'percent' ? 0.02 : 0.08;
}

const DEFAULT_TIMELINE_REPLAY_CACHE = new Map<string, TimelineReplayPoint[]>();

function buildDealFromPublicCase(
  caseDef: PublicCaseFile,
  projectKey: string,
  nowIso: string,
  ticketStartIdx: number,
): { meta: ThesisMeta; graph: ThesisGraph } {
  const meta: ThesisMeta = {
    id: caseDef.id,
    code: caseDef.code,
    title: caseDef.title,
    sector: caseDef.sector,
    region: caseDef.region,
    announcedDate: caseDef.announcedDate,
    whatHappenedNext: caseDef.whatHappenedNext,
    timelineEvents: caseDef.timelineEvents,
    dealDescription: caseDef.dealDescription,
    disclaimer: caseDef.disclaimer || PUBLIC_CASE_DISCLAIMER,
    template: 'ma_acquirer',
    projectKey,
    icIssueKey: `${projectKey}-${ticketStartIdx}`,
    createdAt: nowIso,
    updatedAt: nowIso,
    isDemo: true,
    thresholds: {
      ...DEFAULT_COMMITTEE_THRESHOLDS,
      diligenceRules: {
        ...DEFAULT_DILIGENCE_IMPACT_RULES,
        staleWideningEnabled: false,
      },
    },
    ...(caseDef.code === 'AVGO-VMW'
      ? {
          postCloseMilestones: [
            {
              id: 'ms-avgo-y3',
              title: 'Year-3 pro forma EBITDA target ($8.5B run-rate within 3 years of close)',
              category: 'financial_target' as const,
              promisedAmountM: 8500,
              deliveredAmountM: 0,
              targetDate: 'Year 3',
              status: 'on_track' as const,
              notes: 'Disclosed in Broadcom May 26, 2022 announcement (~$8.5B pro forma EBITDA target within three years of close). Delivered progress starts at $0 at announcement.',
              updatedAt: nowIso,
            },
          ],
        }
      : {}),
  };

  let nextTicket = ticketStartIdx + 1;
  const nodes: AssumptionNode[] = caseDef.drivers.map((d) => {
    const tasks = caseDef.diligenceTasks.filter((t) => t.nodeKey === d.key);
    return {
      id: `${caseDef.id}-${d.key}`,
      key: d.key,
      label: d.label,
      kind: d.kind,
      unit: d.unit,
      baseValue: d.baseValue,
      downsideValue: d.downsideValue,
      upsideValue: d.upsideValue,
      stdDev: stdDevFromDamodaranOrRange(
        d.key,
        d.unit,
        d.downsideValue,
        d.upsideValue,
        caseDef.model.industryName ?? caseDef.sector,
      ),
      minValue: d.minValue,
      maxValue: d.maxValue,
      tooltip: d.tooltip,
      source: d.source,
      lastVerifiedAt: nowIso,
      ttlDays: d.key === 'term_growth' ? 90 : 30,
      jiraBindings: tasks.map((t) => ({
        issueKey: `${projectKey}-${nextTicket++}`,
        summary: t.summary,
        statusName:
          t.initialState === 'verified'
            ? 'Done'
            : t.initialState === 'flagged'
              ? 'Flagged'
              : 'In Progress',
        diligenceState: t.initialState,
        impactLevel: t.impactLevel,
        isCritical: t.isCritical,
        varianceMultiplier:
          t.initialState === 'verified'
            ? 1.0
            : DILIGENCE_MULTIPLIERS[t.initialState],
        updatedAt: nowIso,
      })),
    };
  });

  const graph: ThesisGraph = {
    thesisId: caseDef.id,
    model: { ...caseDef.model, hurdleRiskPremium: caseDef.model.hurdleRiskPremium ?? 0 },
    nodes,
    correlations: [...caseDef.correlations],
    updatedAt: nowIso,
  };

  if (meta.timelineEvents && meta.timelineEvents.length > 0) {
    let cached = DEFAULT_TIMELINE_REPLAY_CACHE.get(caseDef.id);
    if (!cached) {
      cached = evaluateDealTimelineReplay(
        meta,
        graph,
        Date.UTC(2026, 2, 1),
        500,
      );
      DEFAULT_TIMELINE_REPLAY_CACHE.set(caseDef.id, cached);
    }
    meta.timelineReplay = cached.map((p) => ({ ...p }));
  }

  return { meta, graph };
}

/**
 * Returns the primary public filing case (Broadcom / VMware) for single-deal tests.
 */
export function createDemoThesis(
  projectKey: string = 'CD',
  nowIso: string = new Date().toISOString(),
): { meta: ThesisMeta; graph: ThesisGraph } {
  return buildDealFromPublicCase(broadcomVmwareCase as PublicCaseFile, projectKey, nowIso, 1);
}

/**
 * Returns all 4 public filing acquisition cases (Broadcom / VMware, Pfizer / Seagen,
 * Microsoft / Activision Blizzard, and Novo Holdings / Catalent cross-border FX).
 * Every input traces to public filings or Aswath Damodaran's Jan 2026 NYU Stern data,
 * with zero hand-tuned demo outcomes.
 */
export function createPortfolioDemoDeals(
  projectKey: string = 'CD',
  nowIso: string = new Date().toISOString(),
): Array<{ meta: ThesisMeta; graph: ThesisGraph }> {
  let cursor = 1;
  return PUBLIC_FILING_CASES.map((caseDef) => {
    const built = buildDealFromPublicCase(caseDef, projectKey, nowIso, cursor);
    cursor += 1 + caseDef.diligenceTasks.length;
    return built;
  });
}

/**
 * Creates a starter deal from any supported model template using Damodaran Jan 2026
 * industry defaults and generic currency symbols.
 */
export function createTemplateThesis(
  template: ValuationModelType,
  projectKey: string = 'CD',
  nowIso: string = new Date().toISOString(),
  idOverride?: string,
): { meta: ThesisMeta; graph: ThesisGraph } {
  const id = idOverride || `deal-${template}-${Date.now().toString(36)}`;
  const damo = buildDamodaranDefaults('Software (System & Application)');

  if (template === 'ma_acquirer' || template === 'dcf_fx') {
    const meta: ThesisMeta = {
      id,
      code: 'NEW-ACQ',
      title: 'New Acquisition Case',
      sector: damo.industry,
      dealDescription:
        'Clean blank acquirer deal template initialized with NYU Stern (Damodaran) sector defaults. Replace with target figures from filings or your deal model.',
      template: 'ma_acquirer',
      projectKey,
      createdAt: nowIso,
      updatedAt: nowIso,
      isDemo: false,
      thresholds: {
        ...DEFAULT_COMMITTEE_THRESHOLDS,
        diligenceRules: {
          ...DEFAULT_DILIGENCE_IMPACT_RULES,
          staleWideningEnabled: false,
        },
      },
    };

    const graph: ThesisGraph = {
      thesisId: id,
      updatedAt: nowIso,
      model: {
        type: 'ma_acquirer',
        isPublicTarget: false,
        currencySymbol: '$',
        industryName: damo.industry,
        currentPrice: 25.0,
        sharesOutstandingM: 100,
        equityPurchasePriceM: 2500,
        netDebtAssumedM: 250,
        netDebtM: 250,
        transactionFeesM: 25,
        baseRevenueM: 1000,
        forecastYears: 5,
        baseFxRate: 1.0,
        currencyPair: 'DOMESTIC',
        reportingCurrency: 'USD',
        localCurrency: 'USD',
        runRateCostSynergiesM: 60,
        runRateRevenueSynergiesM: 0,
        synergyPhaseIn: [0.25, 0.6, 0.9, 1.0, 1.0],
        costToAchieveM: 45,
        taxRate: 0.21,
        daPctOfRevenue: 0.04,
        capexPctOfRevenue: 0.04,
        nwcPctOfDeltaRevenue: 0.03,
        hurdleRiskPremium: 0.0,
      },
      nodes: [
        {
          id: `${id}-rev_cagr`,
          key: 'rev_cagr',
          label: '5Y Revenue Growth (CAGR)',
          kind: 'operating',
          unit: 'percent',
          baseValue: 0.08,
          downsideValue: 0.03,
          upsideValue: 0.13,
          stdDev: damo.revenueCagrStdDev,
          minValue: -0.1,
          maxValue: 0.35,
          tooltip: 'Expected 5-year annual revenue growth rate.',
          source: { kind: 'assumption', label: 'Assumption' },
          lastVerifiedAt: nowIso,
          ttlDays: 30,
          jiraBindings: [],
        },
        {
          id: `${id}-ebitda_margin`,
          key: 'ebitda_margin',
          label: 'Standalone EBITDA Margin',
          kind: 'operating',
          unit: 'percent',
          baseValue: damo.ebitdaMargin,
          downsideValue: Math.max(0.05, Number((damo.ebitdaMargin - 0.05).toFixed(4))),
          upsideValue: Number((damo.ebitdaMargin + 0.05).toFixed(4)),
          stdDev: damo.ebitdaMarginStdDev,
          minValue: 0.05,
          maxValue: 0.6,
          tooltip: 'Standalone target EBITDA margin.',
          source: {
            kind: 'damodaran',
            label: 'Industry data, Damodaran Jan 2026',
            citation: damo.citationMargin,
          },
          lastVerifiedAt: nowIso,
          ttlDays: 30,
          jiraBindings: [],
        },
        {
          id: `${id}-wacc`,
          key: 'wacc',
          label: 'Discount Rate (WACC)',
          kind: 'macro',
          unit: 'percent',
          baseValue: damo.wacc,
          downsideValue: Number((damo.wacc + 0.015).toFixed(4)),
          upsideValue: Math.max(0.04, Number((damo.wacc - 0.01).toFixed(4))),
          stdDev: damo.waccStdDev,
          minValue: 0.05,
          maxValue: 0.16,
          tooltip: 'Target weighted average cost of capital.',
          source: {
            kind: 'damodaran',
            label: 'Industry data, Damodaran Jan 2026',
            citation: damo.citationWacc,
          },
          lastVerifiedAt: nowIso,
          ttlDays: 30,
          jiraBindings: [],
        },
        {
          id: `${id}-synergy_realization`,
          key: 'synergy_realization',
          label: 'Synergy Realization Factor',
          kind: 'operating',
          unit: 'ratio',
          baseValue: 1.0,
          downsideValue: 0.6,
          upsideValue: 1.15,
          stdDev: 0.15,
          minValue: 0.0,
          maxValue: 1.4,
          tooltip: 'Share of planned run-rate synergies actually realized.',
          source: { kind: 'assumption', label: 'Assumption' },
          lastVerifiedAt: nowIso,
          ttlDays: 30,
          jiraBindings: [],
        },
        {
          id: `${id}-term_growth`,
          key: 'term_growth',
          label: 'Terminal Growth Rate',
          kind: 'valuation',
          unit: 'percent',
          baseValue: 0.025,
          downsideValue: 0.015,
          upsideValue: 0.032,
          stdDev: 0.003,
          minValue: 0.005,
          maxValue: 0.04,
          tooltip: 'Long-term perpetual cash flow growth rate.',
          source: { kind: 'assumption', label: 'Assumption' },
          lastVerifiedAt: nowIso,
          ttlDays: 90,
          jiraBindings: [],
        },
      ],
      correlations: [
        {
          fromKey: 'rev_cagr',
          toKey: 'ebitda_margin',
          rho: 0.35,
          rationale: 'Operating leverage raises margins as revenue scales.',
        },
        {
          fromKey: 'wacc',
          toKey: 'rev_cagr',
          rho: -0.25,
          rationale: 'Higher financing costs weigh on enterprise demand.',
        },
      ],
    };

    return { meta, graph };
  }

  if (template === 'ev_ebitda_fx') {
    const meta: ThesisMeta = {
      id,
      code: 'MULT-ACQ',
      title: 'EV / EBITDA Acquisition Case',
      sector: damo.industry,
      template: 'ev_ebitda_fx',
      projectKey,
      createdAt: nowIso,
      updatedAt: nowIso,
      thresholds: {
        ...DEFAULT_COMMITTEE_THRESHOLDS,
        targetUpsidePct: 15,
      },
    };

    const graph: ThesisGraph = {
      thesisId: id,
      updatedAt: nowIso,
      model: {
        type: 'ev_ebitda_fx',
        currencySymbol: '$',
        currentPrice: 28.0,
        sharesOutstandingM: 120,
        netDebtM: 350,
        baseRevenueM: 1200,
        forecastYears: 3,
        baseFxRate: 1.0,
        currencyPair: 'DOMESTIC',
        reportingCurrency: 'USD',
        localCurrency: 'USD',
      },
      nodes: [
        {
          id: `${id}-rev_cagr`,
          key: 'rev_cagr',
          label: '3Y Revenue Growth (CAGR)',
          kind: 'operating',
          unit: 'percent',
          baseValue: 0.11,
          downsideValue: 0.05,
          upsideValue: 0.17,
          stdDev: damo.revenueCagrStdDev,
          minValue: -0.1,
          maxValue: 0.35,
          tooltip: '3-year revenue CAGR.',
          source: { kind: 'analyst', label: 'Analyst estimate' },
          lastVerifiedAt: nowIso,
          ttlDays: 30,
          jiraBindings: [],
        },
        {
          id: `${id}-ebitda_margin`,
          key: 'ebitda_margin',
          label: 'EBITDA Margin',
          kind: 'operating',
          unit: 'percent',
          baseValue: damo.ebitdaMargin,
          downsideValue: damo.ebitdaMargin - 0.05,
          upsideValue: damo.ebitdaMargin + 0.05,
          stdDev: damo.ebitdaMarginStdDev,
          minValue: 0.08,
          maxValue: 0.6,
          tooltip: 'Steady-state EBITDA margin.',
          source: {
            kind: 'damodaran',
            label: 'Industry data, Damodaran Jan 2026',
            citation: damo.citationMargin,
          },
          lastVerifiedAt: nowIso,
          ttlDays: 30,
          jiraBindings: [],
        },
        {
          id: `${id}-exit_multiple`,
          key: 'exit_multiple',
          label: 'Exit EV/EBITDA Multiple',
          kind: 'valuation',
          unit: 'multiple',
          baseValue: 11.5,
          downsideValue: 8.5,
          upsideValue: 14.5,
          stdDev: 1.4,
          minValue: 5.0,
          maxValue: 22.0,
          tooltip: 'Terminal exit multiple.',
          source: { kind: 'assumption', label: 'Assumption' },
          lastVerifiedAt: nowIso,
          ttlDays: 30,
          jiraBindings: [],
        },
        {
          id: `${id}-wacc`,
          key: 'wacc',
          label: 'Discount Rate (WACC)',
          kind: 'macro',
          unit: 'percent',
          baseValue: damo.wacc,
          downsideValue: damo.wacc + 0.015,
          upsideValue: damo.wacc - 0.01,
          stdDev: damo.waccStdDev,
          minValue: 0.05,
          maxValue: 0.16,
          tooltip: 'Cost of capital.',
          source: {
            kind: 'damodaran',
            label: 'Industry data, Damodaran Jan 2026',
            citation: damo.citationWacc,
          },
          lastVerifiedAt: nowIso,
          ttlDays: 30,
          jiraBindings: [],
        },
      ],
      correlations: [
        {
          fromKey: 'rev_cagr',
          toKey: 'exit_multiple',
          rho: 0.45,
          rationale: 'Faster growth supports higher exit valuation multiples.',
        },
        {
          fromKey: 'wacc',
          toKey: 'exit_multiple',
          rho: -0.45,
          rationale: 'Higher discount rates compress exit multiples.',
        },
      ],
    };

    return { meta, graph };
  }

  // credit_coverage template
  const meta: ThesisMeta = {
    id,
    code: 'CRED-DEAL',
    title: 'Leveraged Financing Coverage Case',
    sector: damo.industry,
    template: 'credit_coverage',
    projectKey,
    createdAt: nowIso,
    updatedAt: nowIso,
    thresholds: {
      ...DEFAULT_COMMITTEE_THRESHOLDS,
      targetUpsidePct: 10,
    },
  };

  const graph: ThesisGraph = {
    thesisId: id,
    updatedAt: nowIso,
    model: {
      type: 'credit_coverage',
      currencySymbol: '$',
      currentPrice: 3.0,
      sharesOutstandingM: 1,
      netDebtM: 1200,
      baseRevenueM: 1100,
      forecastYears: 1,
      baseFxRate: 1.0,
      currencyPair: 'DOMESTIC',
      reportingCurrency: 'USD',
      localCurrency: 'USD',
    },
    nodes: [
      {
        id: `${id}-rev_cagr`,
        key: 'rev_cagr',
        label: '1Y Revenue Growth',
        kind: 'operating',
        unit: 'percent',
        baseValue: 0.07,
        downsideValue: -0.02,
        upsideValue: 0.14,
        stdDev: 0.04,
        minValue: -0.25,
        maxValue: 0.3,
        tooltip: 'Next-12-month revenue growth.',
        source: { kind: 'analyst', label: 'Analyst estimate' },
        lastVerifiedAt: nowIso,
        ttlDays: 30,
        jiraBindings: [],
      },
      {
        id: `${id}-ebitda_margin`,
        key: 'ebitda_margin',
        label: 'EBITDA Margin',
        kind: 'operating',
        unit: 'percent',
        baseValue: 0.28,
        downsideValue: 0.21,
        upsideValue: 0.34,
        stdDev: 0.03,
        minValue: 0.08,
        maxValue: 0.55,
        tooltip: 'Operating EBITDA margin.',
        source: { kind: 'analyst', label: 'Analyst estimate' },
        lastVerifiedAt: nowIso,
        ttlDays: 30,
        jiraBindings: [],
      },
      {
        id: `${id}-interest_rate`,
        key: 'interest_rate',
        label: 'Debt Interest Rate',
        kind: 'macro',
        unit: 'percent',
        baseValue: damo.costOfDebt,
        downsideValue: damo.costOfDebt + 0.02,
        upsideValue: Math.max(0.03, damo.costOfDebt - 0.01),
        stdDev: 0.008,
        minValue: 0.025,
        maxValue: 0.14,
        tooltip: 'Blended acquisition debt interest rate.',
        source: {
          kind: 'damodaran',
          label: 'Industry data, Damodaran Jan 2026',
          citation: damo.citationWacc,
        },
        lastVerifiedAt: nowIso,
        ttlDays: 30,
        jiraBindings: [],
      },
    ],
    correlations: [
      {
        fromKey: 'interest_rate',
        toKey: 'rev_cagr',
        rho: -0.3,
        rationale: 'Tighter credit conditions weigh on demand.',
      },
    ],
  };

  return { meta, graph };
}
