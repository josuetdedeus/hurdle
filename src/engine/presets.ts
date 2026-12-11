import type {
  ShockDelta,
  ThesisGraph,
  ThesisMeta,
  ValuationModelType,
} from '../shared/types';

export interface MacroShockPreset {
  id: string;
  label: string;
  shortLabel: string;
  description: string;
  shocks: ShockDelta[];
}

export const DEFAULT_SIMULATION_TRIALS = 5000;
export const DEFAULT_DEGREES_OF_FREEDOM = 5;
export const DEFAULT_SIMULATION_SEED = 20261222;

export const MACRO_SHOCK_PRESETS: MacroShockPreset[] = [
  {
    id: 'fx_myr_stress',
    label: 'Ringgit weakens +6%',
    shortLabel: 'MYR -6%',
    description:
      'USD/MYR rises 6%, reducing USD-translated hospital and logistics cash flows.',
    shocks: [{ nodeKey: 'fx_rate', delta: 6, mode: 'relative_pct' }],
  },
  {
    id: 'global_rates_100bps',
    label: 'Global rates +100 bps',
    shortLabel: 'Rates +100 bps',
    description:
      'Higher regional funding and sovereign yields lift the acquisition discount rate by 100 bps.',
    shocks: [{ nodeKey: 'wacc', delta: 0.01, mode: 'absolute' }],
  },
  {
    id: 'margin_squeeze_300bps',
    label: 'Margin squeeze (-300 bps)',
    shortLabel: 'Margin -300 bps',
    description:
      'Clinical staffing and medical consumable inflation compresses operating EBITDA margin by 300 bps.',
    shocks: [{ nodeKey: 'ebitda_margin', delta: -0.03, mode: 'absolute' }],
  },
  {
    id: 'stagflation_combo',
    label: 'Macro stress combo',
    shortLabel: 'Macro combo',
    description:
      'Simultaneous ringgit depreciation (+6% USD/MYR), higher discount rate (+100 bps), and margin pressure (-250 bps).',
    shocks: [
      { nodeKey: 'fx_rate', delta: 6, mode: 'relative_pct' },
      { nodeKey: 'wacc', delta: 0.01, mode: 'absolute' },
      { nodeKey: 'ebitda_margin', delta: -0.025, mode: 'absolute' },
    ],
  },
];

export interface DemoThesisSeed {
  meta: ThesisMeta;
  graph: ThesisGraph;
}

/**
 * Flagship cross-border acquisition deal: Meridian Healthcare Malaysia (MHM-ACQ).
 * USD-based strategic acquirer evaluating a Malaysian private hospital & diagnostic
 * network whose revenues are denominated in MYR, so a weaker ringgit (higher USD/MYR)
 * reduces USD-translated value. Default flag haircut is 0% (honest 2.0x variance policy).
 */
export function createDemoThesis(
  projectKey: string = 'KAN',
  nowIso: string = new Date().toISOString(),
  thesisId: string = 'deal-mhm-acq',
): DemoThesisSeed {
  const meta: ThesisMeta = {
    id: thesisId,
    code: 'MHM-ACQ',
    title: 'Meridian Healthcare Malaysia (Acquisition)',
    sector: 'ASEAN Private Healthcare & Diagnostics',
    dealDescription:
      'Proposed USD strategic acquisition of a 7-hospital Klang Valley & Penang private healthcare network earning MYR patient and insurer revenue.',
    template: 'dcf_fx',
    projectKey,
    createdAt: nowIso,
    updatedAt: nowIso,
    isDemo: true,
    thresholds: {
      targetUpsidePct: 15,
      minHurdleProbability: 0.6,
      driftHurdleProbability: 0.75,
      maxCvar5LossPct: 22,
      blockOnCriticalJira: true,
    },
  };

  const graph: ThesisGraph = {
    thesisId,
    updatedAt: nowIso,
    model: {
      type: 'dcf_fx',
      currentPrice: 11.2, // Offer price per share ($1.23B equity offer)
      sharesOutstandingM: 110,
      netDebtM: 180,
      baseRevenueM: 420,
      forecastYears: 5,
      baseFxRate: 4.42,
      currencyPair: 'USD/MYR',
      reportingCurrency: 'USD',
      localCurrency: 'MYR',
    },
    nodes: [
      {
        id: 'node-fx',
        key: 'fx_rate',
        label: 'USD/MYR Exchange Rate',
        kind: 'macro',
        unit: 'fx_rate',
        baseValue: 4.42,
        downsideValue: 4.78,
        upsideValue: 4.18,
        stdDev: 0.13,
        minValue: 3.6,
        maxValue: 5.5,
        tooltip:
          'Malaysian Ringgit per 1 USD. Target hospitals bill in MYR, so a higher USD/MYR weakens cash flows translated into the USD acquirer reporting currency.',
        lastVerifiedAt: nowIso,
        ttlDays: 14,
        jiraBindings: [
          {
            issueKey: `${projectKey}-2`,
            summary: 'Audit MYR FX Hedge Book Coverage (Next 12M)',
            statusName: 'Done',
            diligenceState: 'verified',
            isCritical: true,
            varianceMultiplier: 1.0,
            downsideHaircutPct: 0,
            updatedAt: nowIso,
          },
        ],
      },
      {
        id: 'node-wacc',
        key: 'wacc',
        label: 'Discount Rate (WACC)',
        kind: 'macro',
        unit: 'percent',
        baseValue: 0.098,
        downsideValue: 0.115,
        upsideValue: 0.086,
        stdDev: 0.0055,
        minValue: 0.06,
        maxValue: 0.18,
        tooltip:
          'Weighted average cost of capital reflecting Malaysia sovereign yields, acquisition debt cost, and healthcare equity risk premium.',
        lastVerifiedAt: nowIso,
        ttlDays: 30,
        jiraBindings: [],
      },
      {
        id: 'node-rev',
        key: 'rev_cagr',
        label: '5Y Patient Revenue CAGR',
        kind: 'operating',
        unit: 'percent',
        baseValue: 0.145,
        downsideValue: 0.085,
        upsideValue: 0.195,
        stdDev: 0.022,
        minValue: -0.1,
        maxValue: 0.35,
        tooltip:
          'Compound annual MYR revenue growth driven by Klang Valley wing expansion and oncology/cardiac case mix.',
        lastVerifiedAt: nowIso,
        ttlDays: 30,
        jiraBindings: [
          {
            issueKey: `${projectKey}-3`,
            summary: 'Validate Klang Valley Wing Bed Utilization Ramp',
            statusName: 'Done',
            diligenceState: 'verified',
            isCritical: false,
            varianceMultiplier: 1.0,
            downsideHaircutPct: 0,
            updatedAt: nowIso,
          },
        ],
      },
      {
        id: 'node-margin',
        key: 'ebitda_margin',
        label: 'Hospital EBITDA Margin',
        kind: 'operating',
        unit: 'percent',
        baseValue: 0.285,
        downsideValue: 0.235,
        upsideValue: 0.32,
        stdDev: 0.016,
        minValue: 0.1,
        maxValue: 0.5,
        tooltip:
          'Operating EBITDA margin across inpatient beds and outpatient diagnostics after specialist fee splits and medical supplies.',
        lastVerifiedAt: nowIso,
        ttlDays: 30,
        jiraBindings: [
          {
            issueKey: `${projectKey}-4`,
            summary: 'Check Specialist Staffing & Medical Supply Cost Lock',
            statusName: 'Done',
            diligenceState: 'verified',
            isCritical: false,
            varianceMultiplier: 1.0,
            downsideHaircutPct: 0,
            updatedAt: nowIso,
          },
        ],
      },
      {
        id: 'node-fcf',
        key: 'fcf_conversion',
        label: 'Cash Flow Conversion',
        kind: 'operating',
        unit: 'percent',
        baseValue: 0.62,
        downsideValue: 0.5,
        upsideValue: 0.7,
        stdDev: 0.032,
        minValue: 0.25,
        maxValue: 0.9,
        tooltip:
          'Share of EBITDA converted to unlevered free cash flow after maintenance imaging/equipment capex and corporate tax.',
        lastVerifiedAt: nowIso,
        ttlDays: 45,
        jiraBindings: [],
      },
      {
        id: 'node-tg',
        key: 'term_growth',
        label: 'Terminal Growth Rate',
        kind: 'valuation',
        unit: 'percent',
        baseValue: 0.03,
        downsideValue: 0.02,
        upsideValue: 0.035,
        stdDev: 0.003,
        minValue: 0.005,
        maxValue: 0.05,
        tooltip:
          'Long-run perpetual cash flow growth rate beyond the 5-year acquisition plan.',
        lastVerifiedAt: nowIso,
        ttlDays: 90,
        jiraBindings: [],
      },
      {
        id: 'node-cust',
        key: 'customer_retention',
        label: 'Top-3 Insurer Panel Retention',
        kind: 'binary_catalyst',
        unit: 'ratio',
        baseValue: 1.0,
        downsideValue: 0.84,
        upsideValue: 1.05,
        stdDev: 0.028,
        minValue: 0.65,
        maxValue: 1.15,
        tooltip:
          'Patient volume multiplier reflecting renewal of corporate TPA and top-3 Malaysian private insurer panels.',
        lastVerifiedAt: nowIso,
        ttlDays: 21,
        jiraBindings: [
          {
            issueKey: `${projectKey}-5`,
            summary: 'Verify Top-3 Insurer Panel Renewal Contracts',
            statusName: 'Done',
            diligenceState: 'verified',
            isCritical: true,
            varianceMultiplier: 1.0,
            downsideHaircutPct: 0,
            updatedAt: nowIso,
          },
        ],
      },
    ],
    correlations: [
      {
        fromKey: 'fx_rate',
        toKey: 'wacc',
        rho: 0.55,
        rationale:
          'When the ringgit weakens against USD, regional funding spreads and discount rates tend to rise.',
      },
      {
        fromKey: 'fx_rate',
        toKey: 'ebitda_margin',
        rho: -0.35,
        rationale:
          'A weaker ringgit raises the MYR cost of imported medical devices and consumables.',
      },
      {
        fromKey: 'rev_cagr',
        toKey: 'ebitda_margin',
        rho: 0.48,
        rationale:
          'Higher hospital bed occupancy spreads fixed clinical and facility overhead across more admissions.',
      },
      {
        fromKey: 'rev_cagr',
        toKey: 'customer_retention',
        rho: 0.52,
        rationale:
          'Major corporate insurer panels directly govern inpatient referral volumes.',
      },
      {
        fromKey: 'wacc',
        toKey: 'term_growth',
        rho: -0.25,
        rationale:
          'Persistently higher real borrowing rates restrain long-run capital expansion.',
      },
      {
        fromKey: 'ebitda_margin',
        toKey: 'fcf_conversion',
        rho: 0.35,
        rationale:
          'Stronger operating margins expand cash generation relative to fixed medical capex.',
      },
    ],
  };

  return { meta, graph };
}

/**
 * Generates a complete 3-deal Corporate Development portfolio in all 3 gate states
 * (Clears hurdle, At risk, Blocked) on the same acquisition DCF+FX model so judges
 * see an active portfolio immediately on first load.
 */
export function createPortfolioDemoDeals(
  projectKey: string = 'KAN',
  nowIso: string = new Date().toISOString(),
): DemoThesisSeed[] {
  // 1. Flagship deal: Clears hurdle (CLEARED)
  const clearedDeal = createDemoThesis(projectKey, nowIso, 'deal-mhm-acq');

  // 2. Companion deal: At risk (DRIFT — tighter offer margin + in-progress diligence)
  const driftBase = createDemoThesis(projectKey, nowIso, 'deal-hcl-acq');
  driftBase.meta = {
    ...driftBase.meta,
    id: 'deal-hcl-acq',
    code: 'HCL-ACQ',
    title: 'Harborline Cold Logistics MY (Acquisition)',
    sector: 'ASEAN Cold-Chain & Port Logistics',
    dealDescription:
      'Proposed acquisition of a Port Klang temperature-controlled warehouse operator billing domestic MYR storage leases.',
    isDemo: true,
  };
  driftBase.graph = {
    ...driftBase.graph,
    thesisId: 'deal-hcl-acq',
    model: {
      ...driftBase.graph.model,
      currentPrice: 11.55, // Tighter offer price -> ~69% chance of clearing (+15% hurdle) & CVaR above -22% => At risk
    },
    nodes: driftBase.graph.nodes.map((node) => {
      if (node.key === 'rev_cagr') {
        return {
          ...node,
          label: '5Y Storage Revenue CAGR',
          baseValue: 0.143,
          stdDev: 0.019,
          jiraBindings: [
            {
              issueKey: `${projectKey}-102`,
              summary: 'Confirm Port Klang Phase-2 Cold Room Lease Commitments',
              statusName: 'In Progress',
              diligenceState: 'in_progress',
              isCritical: false,
              varianceMultiplier: 1.25,
              downsideHaircutPct: 0,
              updatedAt: nowIso,
            },
          ],
        };
      }
      if (node.key === 'ebitda_margin') {
        return {
          ...node,
          label: 'Cold-Chain EBITDA Margin',
          jiraBindings: [],
        };
      }
      if (node.key === 'fx_rate' || node.key === 'customer_retention') {
        return { ...node, jiraBindings: [] };
      }
      return node;
    }),
  };

  // 3. Companion deal: Blocked (BLOCKED — lower hurdle chance + flagged critical compliance check)
  const blockedBase = createDemoThesis(projectKey, nowIso, 'deal-sda-acq');
  blockedBase.meta = {
    ...blockedBase.meta,
    id: 'deal-sda-acq',
    code: 'SDA-ACQ',
    title: 'Surya Diagnostics ASEAN (Acquisition)',
    sector: 'Regional Clinical Diagnostics',
    dealDescription:
      'Proposed bolt-on acquisition of a Malaysian pathology and outpatient imaging chain facing accreditation and margin pressure.',
    isDemo: true,
  };
  blockedBase.graph = {
    ...blockedBase.graph,
    thesisId: 'deal-sda-acq',
    model: {
      ...blockedBase.graph.model,
      currentPrice: 13.0, // Rich offer price -> pushes P(Hurdle) below 60%
    },
    nodes: blockedBase.graph.nodes.map((node) => {
      if (node.key === 'ebitda_margin') {
        return {
          ...node,
          label: 'Lab EBITDA Margin',
          baseValue: 0.255,
          jiraBindings: [],
        };
      }
      if (node.key === 'customer_retention') {
        return {
          ...node,
          label: 'MOH Accreditation & Panel Volume',
          jiraBindings: [
            {
              issueKey: `${projectKey}-103`,
              summary: 'Verify MOH Clinical Lab Accreditation Renewal',
              statusName: 'Blocked',
              diligenceState: 'flagged',
              isCritical: true,
              varianceMultiplier: 2.0,
              downsideHaircutPct: 0,
              updatedAt: nowIso,
            },
          ],
        };
      }
      if (node.key === 'fx_rate' || node.key === 'rev_cagr') {
        return { ...node, jiraBindings: [] };
      }
      return node;
    }),
  };

  return [clearedDeal, driftBase, blockedBase];
}

/**
 * Generates starter thesis templates for M&A / PE (ev_ebitda_fx) and
 * Credit Risk (credit_coverage) alongside the flagship Acquisition DCF.
 */
export function createTemplateThesis(
  template: ValuationModelType,
  projectKey: string = 'KAN',
  nowIso: string = new Date().toISOString(),
  thesisId?: string,
): DemoThesisSeed {
  if (template === 'dcf_fx') {
    return createDemoThesis(projectKey, nowIso, thesisId ?? 'deal-dcf-new');
  }

  if (template === 'ev_ebitda_fx') {
    const id = thesisId ?? 'deal-lbo-new';
    return {
      meta: {
        id,
        code: 'NORD-MA',
        title: 'Nordic ColdChain Logistics (Acquisition)',
        sector: 'Industrial Infrastructure & M&A',
        template: 'ev_ebitda_fx',
        projectKey,
        createdAt: nowIso,
        updatedAt: nowIso,
        thresholds: {
          targetUpsidePct: 18,
          minHurdleProbability: 0.6,
          driftHurdleProbability: 0.75,
          maxCvar5LossPct: 20,
          blockOnCriticalJira: true,
        },
      },
      graph: {
        thesisId: id,
        updatedAt: nowIso,
        model: {
          type: 'ev_ebitda_fx',
          currentPrice: 24.0,
          sharesOutstandingM: 50,
          netDebtM: 320,
          baseRevenueM: 520,
          forecastYears: 3,
          baseFxRate: 0.92,
          currencyPair: 'USD/EUR',
          reportingCurrency: 'USD',
          localCurrency: 'EUR',
        },
        nodes: [
          {
            id: 'lbo-fx',
            key: 'fx_rate',
            label: 'USD/EUR Exchange Rate',
            kind: 'macro',
            unit: 'fx_rate',
            baseValue: 0.92,
            downsideValue: 1.0,
            upsideValue: 0.86,
            stdDev: 0.035,
            minValue: 0.7,
            maxValue: 1.25,
            tooltip: 'EUR per 1 USD exchange rate on exit cash flow translation.',
            lastVerifiedAt: nowIso,
            ttlDays: 14,
            jiraBindings: [],
          },
          {
            id: 'lbo-rev',
            key: 'rev_cagr',
            label: '3Y Revenue CAGR',
            kind: 'operating',
            unit: 'percent',
            baseValue: 0.095,
            downsideValue: 0.04,
            upsideValue: 0.14,
            stdDev: 0.02,
            minValue: -0.05,
            maxValue: 0.25,
            tooltip: 'Annualized cold-storage revenue expansion across Northern Europe.',
            lastVerifiedAt: nowIso,
            ttlDays: 30,
            jiraBindings: [],
          },
          {
            id: 'lbo-margin',
            key: 'ebitda_margin',
            label: 'Exit EBITDA Margin',
            kind: 'operating',
            unit: 'percent',
            baseValue: 0.26,
            downsideValue: 0.21,
            upsideValue: 0.3,
            stdDev: 0.015,
            minValue: 0.12,
            maxValue: 0.42,
            tooltip: 'EBITDA margin at Year-3 exit after warehouse automation.',
            lastVerifiedAt: nowIso,
            ttlDays: 30,
            jiraBindings: [],
          },
          {
            id: 'lbo-mult',
            key: 'exit_multiple',
            label: 'Exit EV/EBITDA Multiple',
            kind: 'valuation',
            unit: 'multiple',
            baseValue: 11.5,
            downsideValue: 9.0,
            upsideValue: 13.5,
            stdDev: 0.85,
            minValue: 5.0,
            maxValue: 18.0,
            tooltip: 'Enterprise Value to forward EBITDA multiple at exit.',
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
            rationale: 'Faster growth businesses command higher exit multiples.',
          },
          {
            fromKey: 'ebitda_margin',
            toKey: 'exit_multiple',
            rho: 0.35,
            rationale: 'Higher-margin assets attract stronger strategic bids.',
          },
        ],
      },
    };
  }

  // credit_coverage template (kept in engine for completeness & unit tests)
  const id = thesisId ?? 'deal-credit-new';
  return {
    meta: {
      id,
      code: 'SUN-CR',
      title: 'Surya Grid Senior Secured Facility',
      sector: 'Infrastructure Credit & Risk',
      template: 'credit_coverage',
      projectKey,
      createdAt: nowIso,
      updatedAt: nowIso,
      thresholds: {
        targetUpsidePct: 25,
        minHurdleProbability: 0.7,
        driftHurdleProbability: 0.85,
        maxCvar5LossPct: 10,
        blockOnCriticalJira: true,
      },
    },
    graph: {
      thesisId: id,
      updatedAt: nowIso,
      model: {
        type: 'credit_coverage',
        currentPrice: 3.0,
        sharesOutstandingM: 1,
        netDebtM: 250,
        baseRevenueM: 310,
        forecastYears: 1,
        baseFxRate: 4.42,
        currencyPair: 'USD/MYR',
        reportingCurrency: 'USD',
        localCurrency: 'MYR',
      },
      nodes: [
        {
          id: 'cr-rate',
          key: 'interest_rate',
          label: 'All-In Floating Debt Rate',
          kind: 'macro',
          unit: 'percent',
          baseValue: 0.068,
          downsideValue: 0.088,
          upsideValue: 0.058,
          stdDev: 0.006,
          minValue: 0.03,
          maxValue: 0.15,
          tooltip: 'Effective floating interest cost on senior secured debt.',
          lastVerifiedAt: nowIso,
          ttlDays: 14,
          jiraBindings: [],
        },
        {
          id: 'cr-rev',
          key: 'rev_cagr',
          label: 'Next-12M Revenue Growth',
          kind: 'operating',
          unit: 'percent',
          baseValue: 0.06,
          downsideValue: -0.02,
          upsideValue: 0.11,
          stdDev: 0.025,
          minValue: -0.2,
          maxValue: 0.25,
          tooltip: 'Projected next-12-month regulated power grid tariff revenue growth.',
          lastVerifiedAt: nowIso,
          ttlDays: 30,
          jiraBindings: [],
        },
        {
          id: 'cr-margin',
          key: 'ebitda_margin',
          label: 'EBITDA Margin',
          kind: 'operating',
          unit: 'percent',
          baseValue: 0.25,
          downsideValue: 0.2,
          upsideValue: 0.28,
          stdDev: 0.015,
          minValue: 0.1,
          maxValue: 0.45,
          tooltip: 'Operating EBITDA margin supporting annual cash interest service.',
          lastVerifiedAt: nowIso,
          ttlDays: 30,
          jiraBindings: [],
        },
        {
          id: 'cr-fx',
          key: 'fx_rate',
          label: 'USD/MYR Exchange Rate',
          kind: 'macro',
          unit: 'fx_rate',
          baseValue: 4.42,
          downsideValue: 4.8,
          upsideValue: 4.2,
          stdDev: 0.12,
          minValue: 3.6,
          maxValue: 5.5,
          tooltip: 'FX translation risk between local tariff revenue and USD debt service.',
          lastVerifiedAt: nowIso,
          ttlDays: 14,
          jiraBindings: [],
        },
      ],
      correlations: [
        {
          fromKey: 'fx_rate',
          toKey: 'interest_rate',
          rho: 0.5,
          rationale: 'EM FX weakness aligns with tighter USD credit funding costs.',
        },
      ],
    },
  };
}
