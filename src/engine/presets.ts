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
    label: 'FX +6% (MYR Stress)',
    shortLabel: 'FX +6%',
    description:
      'Local currency weakens 6% against USD, reducing USD-translated cash flows.',
    shocks: [{ nodeKey: 'fx_rate', delta: 6, mode: 'relative_pct' }],
  },
  {
    id: 'fed_wacc_100bps',
    label: 'Fed +100 bps WACC',
    shortLabel: 'WACC +100bps',
    description:
      'Higher global yields lift the weighted average cost of capital by 100 bps.',
    shocks: [{ nodeKey: 'wacc', delta: 0.01, mode: 'absolute' }],
  },
  {
    id: 'margin_squeeze_300bps',
    label: 'Margin Squeeze (-300 bps)',
    shortLabel: 'Margin -300bps',
    description:
      'Substrate cost inflation compresses operating EBITDA margin by 300 bps.',
    shocks: [{ nodeKey: 'ebitda_margin', delta: -0.03, mode: 'absolute' }],
  },
  {
    id: 'stagflation_combo',
    label: 'Stagflation Combo',
    shortLabel: 'Stagflation',
    description:
      'Simultaneous EM FX depreciation (+6%), rate hike (+100 bps WACC), and margin compression (-250 bps).',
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
 * Flagship ASEAN semiconductor packaging deal (Apex Photonics Malaysia).
 * Calibrated so baseline clears IC gates cleanly, single shocks push into
 * DRIFT or BLOCKED, and flagging a critical Jira diligence item locks the gate.
 */
export function createDemoThesis(
  projectKey: string = 'KAN',
  nowIso: string = new Date().toISOString(),
  thesisId: string = 'thesis-apx-my-demo',
): DemoThesisSeed {
  const meta: ThesisMeta = {
    id: thesisId,
    code: 'APX-MY',
    title: 'Apex Photonics Malaysia (OSAT Long)',
    sector: 'ASEAN Semiconductor Packaging & Test',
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
      currentPrice: 11.2,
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
          'Malaysian Ringgit per 1 USD. Higher USD/MYR weakens local earnings translated into USD.',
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
            downsideHaircutPct: 30,
            updatedAt: nowIso,
          },
        ],
      },
      {
        id: 'node-wacc',
        key: 'wacc',
        label: 'WACC (Discount Rate)',
        kind: 'macro',
        unit: 'percent',
        baseValue: 0.098,
        downsideValue: 0.115,
        upsideValue: 0.086,
        stdDev: 0.0055,
        minValue: 0.06,
        maxValue: 0.18,
        tooltip:
          'Weighted average cost of capital used to discount future free cash flows back to today.',
        lastVerifiedAt: nowIso,
        ttlDays: 30,
        jiraBindings: [],
      },
      {
        id: 'node-rev',
        key: 'rev_cagr',
        label: '5Y Revenue CAGR',
        kind: 'operating',
        unit: 'percent',
        baseValue: 0.145,
        downsideValue: 0.085,
        upsideValue: 0.195,
        stdDev: 0.022,
        minValue: -0.1,
        maxValue: 0.35,
        tooltip:
          'Compound annual revenue growth driven by AI optical transceiver packaging demand.',
        lastVerifiedAt: nowIso,
        ttlDays: 30,
        jiraBindings: [
          {
            issueKey: `${projectKey}-3`,
            summary: 'Validate Penang Fab Phase-2 Utilization Ramp',
            statusName: 'Done',
            diligenceState: 'verified',
            isCritical: false,
            varianceMultiplier: 1.0,
            downsideHaircutPct: 25,
            updatedAt: nowIso,
          },
        ],
      },
      {
        id: 'node-margin',
        key: 'ebitda_margin',
        label: 'EBITDA Margin',
        kind: 'operating',
        unit: 'percent',
        baseValue: 0.285,
        downsideValue: 0.235,
        upsideValue: 0.32,
        stdDev: 0.016,
        minValue: 0.1,
        maxValue: 0.5,
        tooltip:
          'Operating profitability before interest, tax, depreciation, and amortization.',
        lastVerifiedAt: nowIso,
        ttlDays: 30,
        jiraBindings: [
          {
            issueKey: `${projectKey}-4`,
            summary: 'Check Gold-Wire & Substrate Supplier Price Lock',
            statusName: 'Done',
            diligenceState: 'verified',
            isCritical: false,
            varianceMultiplier: 1.0,
            downsideHaircutPct: 30,
            updatedAt: nowIso,
          },
        ],
      },
      {
        id: 'node-fcf',
        key: 'fcf_conversion',
        label: 'FCF / EBITDA Conversion',
        kind: 'operating',
        unit: 'percent',
        baseValue: 0.62,
        downsideValue: 0.5,
        upsideValue: 0.7,
        stdDev: 0.032,
        minValue: 0.25,
        maxValue: 0.9,
        tooltip:
          'Share of EBITDA converted into free cash flow after maintenance capex and tax.',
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
          'Long-run perpetual cash flow growth rate beyond the 5-year forecast window.',
        lastVerifiedAt: nowIso,
        ttlDays: 90,
        jiraBindings: [],
      },
      {
        id: 'node-cust',
        key: 'customer_retention',
        label: 'Top-3 Customer Volume Factor',
        kind: 'binary_catalyst',
        unit: 'ratio',
        baseValue: 1.0,
        downsideValue: 0.84,
        upsideValue: 1.05,
        stdDev: 0.028,
        minValue: 0.65,
        maxValue: 1.15,
        tooltip:
          'Volume multiplier capturing renewal risk across the top three US hyperscaler accounts.',
        lastVerifiedAt: nowIso,
        ttlDays: 21,
        jiraBindings: [
          {
            issueKey: `${projectKey}-5`,
            summary: 'Verify Top-3 Customer Supply Renewal Contracts',
            statusName: 'Done',
            diligenceState: 'verified',
            isCritical: true,
            varianceMultiplier: 1.0,
            downsideHaircutPct: 45,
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
          'EM FX stress coincides with wider sovereign and corporate funding spreads.',
      },
      {
        fromKey: 'fx_rate',
        toKey: 'ebitda_margin',
        rho: -0.35,
        rationale:
          'Weaker MYR lifts USD-denominated substrate and specialty chemical input costs.',
      },
      {
        fromKey: 'rev_cagr',
        toKey: 'ebitda_margin',
        rho: 0.48,
        rationale:
          'Higher fab line utilization spreads fixed depreciation and labor across more units.',
      },
      {
        fromKey: 'rev_cagr',
        toKey: 'customer_retention',
        rho: 0.52,
        rationale:
          'Anchor hyperscaler renewals directly govern 5-year packaging volume growth.',
      },
      {
        fromKey: 'wacc',
        toKey: 'term_growth',
        rho: -0.25,
        rationale:
          'Persistently higher real interest rates restrain terminal economic expansion.',
      },
      {
        fromKey: 'ebitda_margin',
        toKey: 'fcf_conversion',
        rho: 0.35,
        rationale:
          'Stronger operating margins improve net cash generation relative to fixed capex.',
      },
    ],
  };

  return { meta, graph };
}

/**
 * Generates starter thesis templates for M&A / PE (ev_ebitda_fx) and
 * Credit Risk (credit_coverage) alongside the flagship Equity DCF.
 */
export function createTemplateThesis(
  template: ValuationModelType,
  projectKey: string = 'KAN',
  nowIso: string = new Date().toISOString(),
  thesisId?: string,
): DemoThesisSeed {
  if (template === 'dcf_fx') {
    return createDemoThesis(projectKey, nowIso, thesisId ?? 'thesis-dcf-new');
  }

  if (template === 'ev_ebitda_fx') {
    const id = thesisId ?? 'thesis-lbo-new';
    return {
      meta: {
        id,
        code: 'NORD-MA',
        title: 'Nordic ColdChain Logistics (PE Buyout)',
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
            rationale: 'Higher-margin assets attract stronger sponsor bids.',
          },
        ],
      },
    };
  }

  // credit_coverage template
  const id = thesisId ?? 'thesis-credit-new';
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
        currentPrice: 3.0, // Covenant minimum 3.0x interest coverage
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
