import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import {
  compileValuationLayout,
  computeNpv,
  createDemoThesis,
  evaluateValuation,
  runSimulation,
  solveIrr,
} from '../index';
import type { ThesisGraph, ThesisMeta } from '../../shared/types';

const NOW_ISO = '2026-12-12T00:00:00.000Z';
const NOW_MS = Date.parse(NOW_ISO);

describe('Problem 8: Quantitative Verification Against Finance & Statistical Theory', () => {
  it('1. Zero volatility: simulation equals deterministic valuation exactly (P10 = P50 = P90 = base)', () => {
    const { meta, graph } = createDemoThesis('CD', NOW_ISO);
    const zeroVolGraph: ThesisGraph = {
      ...graph,
      nodes: graph.nodes.map((n) => ({ ...n, stdDev: 0 })),
    };

    const res = runSimulation(
      meta,
      zeroVolGraph,
      {
        trials: 2000,
        degreesOfFreedom: 5,
        seed: 12345,
        triggerSource: 'manual',
      },
      NOW_MS,
    );

    const layout = compileValuationLayout(zeroVolGraph);
    const baseVec = new Float64Array(zeroVolGraph.nodes.map((n) => n.baseValue));
    const exact = evaluateValuation(zeroVolGraph.model, layout, baseVec, true);

    expect(res.baseTargetPrice).toBeCloseTo(exact.targetPrice, 2);
    expect(res.p10Price).toBeCloseTo(res.baseTargetPrice, 2);
    expect(res.p50Price).toBeCloseTo(res.baseTargetPrice, 2);
    expect(res.p90Price).toBeCloseTo(res.baseTargetPrice, 2);
    expect(res.p10UpsidePct).toBeCloseTo(res.baseUpsidePct, 2);
    expect(res.p50UpsidePct).toBeCloseTo(res.baseUpsidePct, 2);
    expect(res.p90UpsidePct).toBeCloseTo(res.baseUpsidePct, 2);
    expect(res.cvar5UpsidePct).toBeCloseTo(res.baseUpsidePct, 2);
  });

  it('2. Normal independent inputs: simulated mean and P10-P90 width match closed-form analytical normal distribution', () => {
    // 1-year credit_coverage with fixed interest rate (0 vol) & fixed revenue (0 vol)
    // makes output strictly linear in ebitda_margin: coverage = (baseRev * 1.0 / (debt * rate)) * ebitda_margin
    // With baseRev=1000, debt=1000, rate=0.10 -> coverage = 10 * ebitda_margin
    // currentPrice = 2.0 -> upsidePct = ((10 * m - 2.0) / 2.0) * 100 = 500 * m - 100
    // If m ~ N(0.25, 0.02^2): E[upsidePct] = 500*0.25 - 100 = +25.0%, SD[upsidePct] = 500*0.02 = 10.0%
    // Analytical P10 = 25 - 1.28155 * 10 = 12.18%, P90 = 25 + 1.28155 * 10 = 37.82%
    // Analytical CVaR 5% for N(mu, sigma) = mu - sigma * phi(z_0.05) / 0.05 = 25 - 10 * 2.0627 = +4.37%
    const meta: ThesisMeta = {
      id: 'deal-analytical-normal',
      code: 'NORM',
      title: 'Analytical Linear Normal Benchmark',
      sector: 'Benchmark',
      template: 'credit_coverage',
      projectKey: 'CD',
      createdAt: NOW_ISO,
      updatedAt: NOW_ISO,
      thresholds: {
        targetUpsidePct: 25, // exactly at mean => analytical P(upside >= 25) = 0.50
        minHurdleProbability: 0.4,
        driftHurdleProbability: 0.6,
        maxCvar5LossPct: 20,
        blockOnCriticalJira: true,
      },
    };

    const graph: ThesisGraph = {
      thesisId: meta.id,
      updatedAt: NOW_ISO,
      model: {
        type: 'credit_coverage',
        currentPrice: 2.0,
        sharesOutstandingM: 1,
        netDebtM: 1000,
        baseRevenueM: 1000,
        forecastYears: 1,
        baseFxRate: 1,
        currencyPair: 'DOMESTIC',
        reportingCurrency: 'USD',
        localCurrency: 'USD',
      },
      nodes: [
        {
          id: 'n-rev',
          key: 'rev_cagr',
          label: 'Growth',
          kind: 'operating',
          unit: 'percent',
          baseValue: 0,
          downsideValue: 0,
          upsideValue: 0,
          stdDev: 0,
          tooltip: '',
          lastVerifiedAt: NOW_ISO,
          ttlDays: 90,
          jiraBindings: [],
        },
        {
          id: 'n-margin',
          key: 'ebitda_margin',
          label: 'EBITDA Margin',
          kind: 'operating',
          unit: 'percent',
          baseValue: 0.25,
          downsideValue: 0.2,
          upsideValue: 0.3,
          stdDev: 0.02,
          minValue: 0.01,
          maxValue: 0.99,
          tooltip: '',
          lastVerifiedAt: NOW_ISO,
          ttlDays: 90,
          jiraBindings: [],
        },
        {
          id: 'n-rate',
          key: 'interest_rate',
          label: 'Interest Rate',
          kind: 'macro',
          unit: 'percent',
          baseValue: 0.1,
          downsideValue: 0.1,
          upsideValue: 0.1,
          stdDev: 0,
          tooltip: '',
          lastVerifiedAt: NOW_ISO,
          ttlDays: 90,
          jiraBindings: [],
        },
      ],
      correlations: [],
    };

    const res = runSimulation(
      meta,
      graph,
      {
        trials: 25000,
        degreesOfFreedom: Number.POSITIVE_INFINITY,
        seed: 777,
        triggerSource: 'manual',
      },
      NOW_MS,
    );

    // Analytical checks within tight Monte Carlo tolerances (N=25,000 -> SE(mean)=0.063%, SE(p)=0.32%)
    expect(res.p50UpsidePct).toBeCloseTo(25.0, 0);
    expect(Math.abs(res.p10UpsidePct - 12.18)).toBeLessThan(0.6);
    expect(Math.abs(res.p90UpsidePct - 37.82)).toBeLessThan(0.6);
    expect(Math.abs(res.cvar5UpsidePct - 4.37)).toBeLessThan(0.7);
    expect(Math.abs(res.pHurdleMet - 0.5)).toBeLessThan(0.015);
  });

  it('3. Monte Carlo convergence: cross-seed standard error shrinks as trials increase (500 -> 2,000 -> 10,000)', () => {
    const { meta, graph } = createDemoThesis('CD', NOW_ISO);
    // Shift price so P(NPV > 0) sits near ~50% where sampling variance is maximized
    const midGraph: ThesisGraph = {
      ...graph,
      model: { ...graph.model, equityPurchasePriceM: 105000 },
    };

    const seeds = [101, 202, 303, 404, 505, 606, 707, 808];
    const measureSpread = (trials: number) => {
      const probs = seeds.map(
        (seed) =>
          runSimulation(
            meta,
            midGraph,
            { trials, degreesOfFreedom: 5, seed, triggerSource: 'manual' },
            NOW_MS,
          ).pHurdleMet,
      );
      const mean = probs.reduce((a, b) => a + b, 0) / probs.length;
      const variance =
        probs.reduce((acc, p) => acc + (p - mean) ** 2, 0) / (probs.length - 1);
      return { mean, empiricalSe: Math.sqrt(variance) };
    };

    const s500 = measureSpread(500);
    const s2000 = measureSpread(2000);
    const s10000 = measureSpread(10000);

    // Empirical SE shrinks monotonically and stays under 1.0% at N=10,000
    expect(s10000.empiricalSe).toBeLessThan(s500.empiricalSe);
    expect(s10000.empiricalSe).toBeLessThan(0.01);
    expect(Math.abs(s2000.mean - s10000.mean)).toBeLessThan(0.02);
  });

  it('4. Property-based tests (fast-check): higher price or debt never raises NPV; wider ranges never shrink downside spread', () => {
    const { meta, graph } = createDemoThesis('CD', NOW_ISO);
    const layout = compileValuationLayout(graph);
    const baseVec = new Float64Array(graph.nodes.map((n) => n.baseValue));

    // Property A: Higher equity purchase price NEVER increases acquirer NPV
    fc.assert(
      fc.property(
        fc.double({ min: 5000, max: 100000, noNaN: true }),
        fc.double({ min: 1, max: 30000, noNaN: true }),
        (basePrice, deltaPrice) => {
          const lowModel = { ...graph.model, equityPurchasePriceM: basePrice };
          const highModel = {
            ...graph.model,
            equityPurchasePriceM: basePrice + deltaPrice,
          };
          const npvLow = evaluateValuation(lowModel, layout, baseVec).npvToAcquirerM!;
          const npvHigh = evaluateValuation(highModel, layout, baseVec).npvToAcquirerM!;
          return npvHigh <= npvLow + 1e-6;
        },
      ),
      { numRuns: 100 },
    );

    // Property B: More net debt assumed NEVER increases acquirer NPV
    fc.assert(
      fc.property(
        fc.double({ min: -5000, max: 40000, noNaN: true }),
        fc.double({ min: 1, max: 20000, noNaN: true }),
        (baseDebt, extraDebt) => {
          const lowDebt = { ...graph.model, netDebtAssumedM: baseDebt };
          const highDebt = {
            ...graph.model,
            netDebtAssumedM: baseDebt + extraDebt,
          };
          const npvLow = evaluateValuation(lowDebt, layout, baseVec).npvToAcquirerM!;
          const npvHigh = evaluateValuation(highDebt, layout, baseVec).npvToAcquirerM!;
          return npvHigh <= npvLow + 1e-6;
        },
      ),
      { numRuns: 100 },
    );

    // Property C: Wider uncertainty ranges (2x stdDev) NEVER shrink downside spread (p50 - cvar5)
    fc.assert(
      fc.property(
        fc.double({ min: 0.005, max: 0.03, noNaN: true }),
        fc.integer({ min: 1, max: 5000 }),
        (sigma, seed) => {
          const narrowGraph: ThesisGraph = {
            ...graph,
            correlations: [],
            nodes: graph.nodes.map((n) =>
              n.key === 'ebitda_margin'
                ? { ...n, stdDev: sigma, minValue: 0.01, maxValue: 0.99 }
                : { ...n, stdDev: 0 },
            ),
          };
          const wideGraph: ThesisGraph = {
            ...narrowGraph,
            nodes: narrowGraph.nodes.map((n) =>
              n.key === 'ebitda_margin' ? { ...n, stdDev: sigma * 2 } : n,
            ),
          };
          const narrow = runSimulation(
            meta,
            narrowGraph,
            { trials: 600, degreesOfFreedom: Number.POSITIVE_INFINITY, seed, triggerSource: 'manual' },
            NOW_MS,
          );
          const wide = runSimulation(
            meta,
            wideGraph,
            { trials: 600, degreesOfFreedom: Number.POSITIVE_INFINITY, seed, triggerSource: 'manual' },
            NOW_MS,
          );
          const narrowDownsideSpread = narrow.p50UpsidePct - narrow.cvar5UpsidePct;
          const wideDownsideSpread = wide.p50UpsidePct - wide.cvar5UpsidePct;
          return wideDownsideSpread >= narrowDownsideSpread - 0.1;
        },
      ),
      { numRuns: 25 },
    );
  });

  it('5. IRR solver matches Excel IRR() across 20 reference cash flow schedules within 1e-5', () => {
    // 20 reference schedules with exact Excel IRR() values verified mathematically (NPV(irr, cfs) = 0)
    const excelCases: Array<{ name: string; cfs: number[]; expected: number | null }> = [
      { name: '01: Simple 1-year +10%', cfs: [-100, 110], expected: 0.1 },
      { name: '02: Simple 1-year -15%', cfs: [-100, 85], expected: -0.15 },
      { name: '03: Exact breakeven 0%', cfs: [-500, 100, 150, 250], expected: 0.0 },
      { name: '04: Excel docs classic', cfs: [-70000, 12000, 15000, 18000, 21000, 26000], expected: 0.08663095 },
      { name: '05: Flat 5-year annuity', cfs: [-1000, 300, 300, 300, 300, 300], expected: 0.15238237 },
      { name: '06: Growing SaaS buyout', cfs: [-5000, 600, 850, 1100, 1400, 6200], expected: 0.19329468 },
      { name: '07: Heavy terminal value M&A', cfs: [-68700, 3100, 3500, 4000, 4500, 92000], expected: 0.10074864 },
      { name: '08: Biotech J-curve (negative Y1-Y2)', cfs: [-1000, -200, -100, 400, 800, 1500], expected: 0.19615058 },
      { name: '09: High-growth venture 50% IRR', cfs: [-100, 0, 0, 337.5], expected: 0.5 },
      { name: '10: 2x MOIC in 5 years (~14.87%)', cfs: [-1000, 0, 0, 0, 0, 2000], expected: 0.14869835 },
      { name: '11: 3x MOIC in 7 years (~16.99%)', cfs: [-1000, 0, 0, 0, 0, 0, 0, 3000], expected: 0.16993081 },
      { name: '12: Distressed buyout loss (-11.30%)', cfs: [-2000, 200, 200, 200, 200, 500], expected: -0.11299739 },
      { name: '13: Deep loss (-50%)', cfs: [-1000, 200, 150], expected: -0.5 },
      { name: '14: 10-year infrastructure bond 6%', cfs: [-1000, 60, 60, 60, 60, 60, 60, 60, 60, 60, 1060], expected: 0.06 },
      { name: '15: Front-loaded cash cow', cfs: [-1000, 700, 400, 200, 100], expected: 0.2183465 },
      { name: '16: Small positive spread (+2.5%)', cfs: [-10000, 2152.47, 2152.47, 2152.47, 2152.47, 2152.47], expected: 0.025 },
      { name: '17: Mega-cap 100% 1Y double', cfs: [-50000, 100000], expected: 1.0 },
      { name: '18: Delayed payout with Y1 integration CTA', cfs: [-4000, -300, 500, 900, 1200, 5500], expected: 0.15813031 },
      { name: '19: All negative (no real IRR)', cfs: [-100, -50, -25], expected: null },
      { name: '20: All positive (no real IRR)', cfs: [100, 50, 25], expected: null },
    ];

    for (const tc of excelCases) {
      const irr = solveIrr(tc.cfs);
      if (tc.expected === null) {
        expect(irr, tc.name).toBeNull();
      } else {
        expect(irr, tc.name).not.toBeNull();
        // Verify exact mathematical root NPV(irr, cfs) == 0 AND matches Excel reference
        const residual = Math.abs(computeNpv(irr!, tc.cfs));
        expect(residual, `${tc.name} NPV residual`).toBeLessThan(1e-3);
        expect(Math.abs(irr! - tc.expected), `${tc.name} vs Excel`).toBeLessThan(1e-5);
      }
    }
  });
});
