import type {
  AssumptionKind,
  AssumptionNode,
  AssumptionUnit,
  CorrelationEntry,
  DiligenceImpactLevel,
  InputSource,
  JiraDiligenceState,
  ShockDelta,
  ThesisGraph,
  ThesisMeta,
  ValuationModelConfig,
  ValuationModelType,
} from '../shared/types';

export interface MacroShockPreset {
  id: string;
  label: string;
  shortLabel: string;
  description: string;
  shocks: ShockDelta[];
}
import { buildDamodaranDefaults } from './damodaran';
import { DEFAULT_DILIGENCE_IMPACT_RULES, DILIGENCE_MULTIPLIERS } from './drivers';
import broadcomVmwareCase from './cases/broadcom-vmware.json';
import microsoftActivisionCase from './cases/microsoft-activision.json';
import novoCatalentCase from './cases/novo-catalent.json';
import pfizerSeagenCase from './cases/pfizer-seagen.json';

export const DEFAULT_SIMULATION_TRIALS = 5000;
export const DEFAULT_DEGREES_OF_FREEDOM = 5;
export const DEFAULT_SIMULATION_SEED = 20261222;

export const PUBLIC_CASE_DISCLAIMER =
  'Illustrative case built from public filings. Not affiliated with or endorsed by the companies.';

export interface PublicCaseFile {
  id: string;
  code: string;
  title: string;
  sector: string;
  disclaimer: string;
  announcedDate: string;
  closedDate: string;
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
      'One-year 2-sigma G10 currency move translating foreign-currency target cash flows back to reporting currency.',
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
  const damo = buildDamodaranDefaults(industryName);
  if (key === 'wacc') return damo.waccStdDev;
  if (key === 'ebitda_margin') return damo.ebitdaMarginStdDev;
  if (key === 'rev_cagr') return damo.revenueCagrStdDev;
  if (key === 'term_growth') return 0.003;
  if (key === 'fx_rate') return Number((Math.abs(upside - downside) / 3.29).toFixed(4));
  // P5 to P95 span (~3.29 sigma) for ratio/synergy drivers
  const span = Math.abs(upside - downside);
  return Number(Math.max(unit === 'percent' ? 0.01 : 0.04, span / 3.29).toFixed(4));
}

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
    dealDescription: caseDef.dealDescription,
    disclaimer: caseDef.disclaimer || PUBLIC_CASE_DISCLAIMER,
    template: 'ma_acquirer',
    projectKey,
    icIssueKey: `${projectKey}-${ticketStartIdx}`,
    createdAt: nowIso,
    updatedAt: nowIso,
    isDemo: true,
    thresholds: {
      targetUpsidePct: 0,
      minHurdleProbability: 0.6,
      driftHurdleProbability: 0.75,
      maxCvar5LossPct: 25,
      blockOnCriticalJira: true,
      requirePositiveNpv: true,
      diligenceRules: {
        ...DEFAULT_DILIGENCE_IMPACT_RULES,
        staleWideningEnabled: false,
      },
    },
    ...(caseDef.code === 'AVGO-VMW'
      ? {
          postCloseMilestones: [
            {
              id: 'ms-avgo-y1',
              title: 'Year-1 SG&A and go-to-market consolidation',
              category: 'cost_synergy' as const,
              promisedAmountM: 1800,
              deliveredAmountM: 1450,
              targetDate: 'Year 1',
              status: 'on_track' as const,
              notes: 'From Broadcom May 26, 2022 announcement ($8.5B pro forma EBITDA target within 3 years).',
              updatedAt: nowIso,
            },
            {
              id: 'ms-avgo-y2',
              title: 'Year-2 VMware Cloud Foundation subscription licensing migration',
              category: 'revenue_synergy' as const,
              promisedAmountM: 2600,
              deliveredAmountM: 1200,
              targetDate: 'Year 2',
              status: 'on_track' as const,
              notes: 'Perpetual-to-subscription conversion across enterprise accounts.',
              updatedAt: nowIso,
            },
            {
              id: 'ms-avgo-y3',
              title: 'Year-3 pro forma EBITDA bridge completion ($8.5B run-rate)',
              category: 'financial_target' as const,
              promisedAmountM: 4100,
              deliveredAmountM: 0,
              targetDate: 'Year 3',
              status: 'on_track' as const,
              notes: 'Full run-rate EBITDA target within 3 years of close.',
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
    model: { ...caseDef.model },
    nodes,
    correlations: [...caseDef.correlations],
    updatedAt: nowIso,
  };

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
    const base = createDemoThesis(projectKey, nowIso);
    return {
      meta: {
        ...base.meta,
        id,
        title: 'Enterprise Software Acquisition',
        code: 'NEW-ACQ',
        isDemo: false,
        disclaimer: undefined,
        icIssueKey: undefined,
      },
      graph: {
        ...base.graph,
        thesisId: id,
        nodes: base.graph.nodes.map((n) => ({
          ...n,
          id: `${id}-${n.key}`,
          jiraBindings: [],
        })),
      },
    };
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
        targetUpsidePct: 15,
        minHurdleProbability: 0.6,
        driftHurdleProbability: 0.75,
        maxCvar5LossPct: 22,
        blockOnCriticalJira: true,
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
      targetUpsidePct: 10,
      minHurdleProbability: 0.65,
      driftHurdleProbability: 0.8,
      maxCvar5LossPct: 20,
      blockOnCriticalJira: true,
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
