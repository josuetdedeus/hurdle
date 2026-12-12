import { describe, expect, it } from 'vitest';
import {
  buildDamodaranDefaults,
  buildHonestProbabilityBand,
  computeEpsAccretionPct,
  computeNpv,
  DAMODARAN_SNAPSHOT,
  findDamodaranIndustry,
  runSimulation,
  solveIrr,
} from '../index';
import type { ThesisGraph, ThesisMeta } from '../../shared/types';

const NOW_ISO = '2026-12-12T00:00:00.000Z';
const NOW_MS = Date.parse(NOW_ISO);

function buildSampleAcquirerDeal(isPublicTarget: boolean): {
  meta: ThesisMeta;
  graph: ThesisGraph;
} {
  const damo = buildDamodaranDefaults('Software (System & Application)');
  const meta: ThesisMeta = {
    id: 'deal-sample-ma',
    code: 'SW-ACQ',
    title: 'Sample Enterprise Software Target',
    sector: damo.industry,
    template: 'ma_acquirer',
    projectKey: 'CD',
    createdAt: NOW_ISO,
    updatedAt: NOW_ISO,
    thresholds: {
      targetUpsidePct: 0,
      minHurdleProbability: 0.6,
      driftHurdleProbability: 0.75,
      maxCvar5LossPct: 22,
      blockOnCriticalJira: true,
      minRoicSpreadBps: 0,
      minSynergyCoverageRatio: 1.0,
      diligenceRules: {
        low: 1.25,
        medium: 1.5,
        high: 2.0,
        staleWideningEnabled: false,
        staleWideningFactor: 1.15,
      },
    },
  };

  const graph: ThesisGraph = {
    thesisId: meta.id,
    updatedAt: NOW_ISO,
    model: {
      type: 'ma_acquirer',
      isPublicTarget,
      currencySymbol: '$',
      industryName: damo.industry,
      currentPrice: isPublicTarget ? 50 : 0,
      sharesOutstandingM: isPublicTarget ? 100 : 0,
      equityPurchasePriceM: 5000,
      netDebtAssumedM: 500,
      netDebtM: 500,
      transactionFeesM: 100,
      baseRevenueM: 1500,
      forecastYears: 5,
      baseFxRate: 1,
      currencyPair: 'USD/USD',
      reportingCurrency: 'USD',
      localCurrency: 'USD',
      runRateCostSynergiesM: 220,
      runRateRevenueSynergiesM: 100,
      synergyPhaseIn: [0.25, 0.6, 0.9, 1.0, 1.0],
      costToAchieveM: 180,
      taxRate: 0.21,
      daPctOfRevenue: 0.04,
      capexPctOfRevenue: 0.04,
      nwcPctOfDeltaRevenue: 0.05,
      hurdleRiskPremium: 0.01,
      acquirerStandaloneEps: 6.5,
      acquirerSharesM: 500,
      newSharesIssuedM: 0,
      financingDebtM: 2500,
      financingInterestRate: 0.055,
      acquirerTaxRate: 0.21,
    },
    nodes: [
      {
        id: 'n-rev',
        key: 'rev_cagr',
        label: '5Y Revenue CAGR',
        kind: 'operating',
        unit: 'percent',
        baseValue: 0.12,
        downsideValue: 0.06,
        upsideValue: 0.18,
        stdDev: damo.revenueCagrStdDev,
        minValue: -0.1,
        maxValue: 0.35,
        tooltip: 'Target 5-year revenue growth.',
        source: { kind: 'analyst', label: 'Analyst estimate' },
        lastVerifiedAt: NOW_ISO,
        ttlDays: 30,
        jiraBindings: [],
      },
      {
        id: 'n-margin',
        key: 'ebitda_margin',
        label: 'EBITDA Margin',
        kind: 'operating',
        unit: 'percent',
        baseValue: damo.ebitdaMargin,
        downsideValue: damo.ebitdaMargin - 0.06,
        upsideValue: damo.ebitdaMargin + 0.06,
        stdDev: damo.ebitdaMarginStdDev,
        minValue: 0.05,
        maxValue: 0.6,
        tooltip: 'Industry EBITDA margin.',
        source: {
          kind: 'damodaran',
          label: 'Industry data, Damodaran Jan 2026',
          citation: damo.citationMargin,
        },
        lastVerifiedAt: NOW_ISO,
        ttlDays: 30,
        jiraBindings: [],
      },
      {
        id: 'n-wacc',
        key: 'wacc',
        label: 'Discount Rate (WACC)',
        kind: 'macro',
        unit: 'percent',
        baseValue: damo.wacc,
        downsideValue: damo.wacc + 0.015,
        upsideValue: damo.wacc - 0.01,
        stdDev: damo.waccStdDev,
        minValue: 0.05,
        maxValue: 0.18,
        tooltip: 'Cost of capital.',
        source: {
          kind: 'damodaran',
          label: 'Industry data, Damodaran Jan 2026',
          citation: damo.citationWacc,
        },
        lastVerifiedAt: NOW_ISO,
        ttlDays: 30,
        jiraBindings: [],
      },
      {
        id: 'n-syn',
        key: 'synergy_realization',
        label: 'Synergy Realization',
        kind: 'operating',
        unit: 'ratio',
        baseValue: 1.0,
        downsideValue: 0.6,
        upsideValue: 1.2,
        stdDev: 0.15,
        minValue: 0.2,
        maxValue: 1.4,
        tooltip: 'Share of planned synergies achieved.',
        source: { kind: 'assumption', label: 'Assumption' },
        lastVerifiedAt: NOW_ISO,
        ttlDays: 30,
        jiraBindings: [],
      },
      {
        id: 'n-tg',
        key: 'term_growth',
        label: 'Terminal Growth Rate',
        kind: 'valuation',
        unit: 'percent',
        baseValue: 0.03,
        downsideValue: 0.02,
        upsideValue: 0.035,
        stdDev: 0.003,
        minValue: 0.01,
        maxValue: 0.045,
        tooltip: 'Long-term perpetual growth.',
        source: { kind: 'assumption', label: 'Assumption' },
        lastVerifiedAt: NOW_ISO,
        ttlDays: 90,
        jiraBindings: [],
      },
    ],
    correlations: [
      {
        fromKey: 'rev_cagr',
        toKey: 'ebitda_margin',
        rho: 0.35,
        rationale: 'Operating leverage links faster software growth to higher margins.',
      },
      {
        fromKey: 'wacc',
        toKey: 'rev_cagr',
        rho: -0.25,
        rationale: 'Tighter macro financing conditions tend to slow enterprise IT spend.',
      },
    ],
  };

  return { meta, graph };
}

describe('Problems 4 & 5: Acquirer M&A Finance Model and Damodaran Jan 2026 Data', () => {
  it('bundles 94 real January 2026 Damodaran NYU Stern industries with WACC, margins, and volatility', () => {
    expect(DAMODARAN_SNAPSHOT.asOf).toBe('January 2026');
    expect(DAMODARAN_SNAPSHOT.industries.length).toBeGreaterThanOrEqual(90);

    const sw = findDamodaranIndustry('Software (System & Application)');
    expect(sw).toBeDefined();
    expect(sw!.wacc).toBeCloseTo(0.0934, 4);
    expect(sw!.ebitdaMargin).toBeCloseTo(0.3593, 4);
    expect(sw!.firmValueStdDev).toBeCloseTo(0.544, 4);

    const bio = findDamodaranIndustry('Drugs (Biotechnology)');
    expect(bio).toBeDefined();
    expect(bio!.wacc).toBeCloseTo(0.0849, 4);
  });

  it('computes exact acquirer NPV, Deal IRR vs hurdle, Year-3 ROIC, Synergy Coverage, and optional EPS accretion for private targets', () => {
    const { meta, graph } = buildSampleAcquirerDeal(false);
    const res = runSimulation(
      meta,
      graph,
      {
        trials: 3000,
        degreesOfFreedom: 5,
        seed: 20261222,
        triggerSource: 'manual',
      },
      NOW_MS,
    );

    const acq = res.acquirerMetrics!;
    expect(acq).toBeDefined();
    expect(acq.isPublicTarget).toBe(false);
    expect(acq.totalPricePaidM).toBeCloseTo(5600, 1);
    expect(acq.npvToAcquirerM).toBeCloseTo(
      acq.standaloneValueM + acq.pvSynergiesM - acq.totalPricePaidM,
      1,
    );
    expect(acq.baseDealIrr).not.toBeNull();
    // Conventional cash flow equivalence: NPV > 0 <=> IRR > hurdleRate
    if (acq.npvToAcquirerM > 0) {
      expect(acq.baseDealIrr!).toBeGreaterThan(acq.hurdleRate);
    } else {
      expect(acq.baseDealIrr!).toBeLessThan(acq.hurdleRate);
    }
    expect(acq.year3Roic).toBeGreaterThan(0);
    expect(acq.epsAccretionY1Pct).not.toBeNull();
    expect(acq.epsAccretionY2Pct).not.toBeNull();
    expect(acq.synergyCoverageSentence.length).toBeGreaterThan(20);

    // Honest nearest-5% probability band + model estimate label
    expect(res.probabilityEstimate).toBeDefined();
    expect(res.probabilityEstimate!.rounded5Pct % 5).toBe(0);
    expect(res.probabilityEstimate!.displayText).toContain('model estimate');

    // Correlations-off sensitivity check present
    expect(res.uncorrelatedSensitivity).toBeDefined();
    expect(res.uncorrelatedSensitivity!.summarySentence).toContain(
      'With correlations off:',
    );
  });

  it('applies committee-configurable diligence impact rules and disables stale widening when configured off', () => {
    const { meta, graph } = buildSampleAcquirerDeal(false);
    // Make revenue growth stale (45 days old vs 30-day TTL), with staleWideningEnabled = false
    graph.nodes[0].lastVerifiedAt = new Date(
      NOW_MS - 45 * 24 * 60 * 60 * 1000,
    ).toISOString();
    // Attach a medium-impact (1.5x) diligence ticket to synergy_realization
    const synNode = graph.nodes.find((n) => n.key === 'synergy_realization')!;
    synNode.jiraBindings.push({
      issueKey: 'CD-42',
      summary: 'Validate cloud infrastructure consolidation savings',
      statusName: 'In Progress',
      diligenceState: 'overdue',
      impactLevel: 'medium',
      isCritical: false,
      varianceMultiplier: 1.5,
      updatedAt: NOW_ISO,
    });

    const res = runSimulation(
      meta,
      graph,
      {
        trials: 2000,
        degreesOfFreedom: 5,
        seed: 20261222,
        triggerSource: 'manual',
      },
      NOW_MS,
    );

    const revSnap = res.drivers.find((d) => d.key === 'rev_cagr')!;
    expect(revSnap.isStale).toBe(true);
    // Because staleWideningEnabled is false, stale node does NOT get 1.15x widened
    expect(revSnap.varianceMultiplier).toBe(1.0);

    const synSnap = res.drivers.find((d) => d.key === 'synergy_realization')!;
    expect(synSnap.varianceMultiplier).toBeCloseTo(1.5, 4);
    expect(synSnap.impactExplanation).toContain('CD-42 (medium impact, 1.50x)');
  });

  it('solves IRR and EPS accretion accurately against analytical formulas', () => {
    const irr1 = solveIrr([-100, 110]);
    expect(irr1).toBeCloseTo(0.1, 6);

    const cfs = [-1000, 300, 350, 400, 450];
    const irr2 = solveIrr(cfs);
    expect(irr2).not.toBeNull();
    expect(Math.abs(computeNpv(irr2!, cfs))).toBeLessThan(1e-6);

    const band = buildHonestProbabilityBand(0.734, 5000);
    expect(band.rounded5Pct).toBe(75);
    expect(band.displayText).toBe('~75% (70% to 80%, model estimate)');

    const epsPct = computeEpsAccretionPct({
      acquirerStandaloneEps: 10,
      acquirerSharesM: 100,
      newSharesIssuedM: 0,
      financingDebtM: 1000,
      financingInterestRate: 0.05,
      acquirerTaxRate: 0.2,
      targetEbitM: 200,
      realizedSynergiesM: 50,
      costToAchieveM: 0,
    });
    // Acquirer NI = 1000; incremental pre-tax = 200 + 50 - 50 = 200; after-tax = 160; +16% accretion
    expect(epsPct).toBeCloseTo(16.0, 4);
  });
});
