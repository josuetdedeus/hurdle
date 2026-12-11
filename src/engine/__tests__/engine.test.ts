import { describe, expect, it } from 'vitest';
import {
  buildCorrelationMatrix,
  choleskyDecompose,
  createDemoThesis,
  createPortfolioDemoDeals,
  createTemplateThesis,
  DEFAULT_DEGREES_OF_FREEDOM,
  DEFAULT_SIMULATION_SEED,
  DEFAULT_SIMULATION_TRIALS,
  ensurePositiveDefiniteCholesky,
  MACRO_SHOCK_PRESETS,
  runSimulation,
} from '../index';

const FIXED_NOW_ISO = '2026-12-11T00:00:00.000Z';
const FIXED_NOW_MS = Date.parse(FIXED_NOW_ISO);

function multiplyLLT(L: number[][]): number[][] {
  const n = L.length;
  const out = Array.from({ length: n }, () => new Array<number>(n).fill(0));
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < n; j++) {
      let sum = 0;
      for (let k = 0; k < n; k++) {
        sum += L[i][k] * L[j][k];
      }
      out[i][j] = sum;
    }
  }
  return out;
}

describe('Chapter 2: Hurdle Core Quant Engine', () => {
  it('reconstructs L * L^T = R within 1e-10 and auto-repairs non-PSD matrices', () => {
    const { graph } = createDemoThesis('KAN', FIXED_NOW_ISO);
    const nodeKeys = graph.nodes.map((n) => n.key);
    const R = buildCorrelationMatrix(nodeKeys, graph.correlations);
    const res = ensurePositiveDefiniteCholesky(R);

    expect(res.matrixRepaired).toBe(false);
    const reconstructed = multiplyLLT(res.choleskyLower);
    for (let i = 0; i < R.length; i++) {
      for (let j = 0; j < R.length; j++) {
        expect(Math.abs(reconstructed[i][j] - R[i][j])).toBeLessThan(1e-10);
      }
    }

    // Impossible correlation triplet: A~B = 0.9, B~C = 0.9, A~C = -0.9 (not PSD)
    const broken = [
      [1, 0.9, -0.9],
      [0.9, 1, 0.9],
      [-0.9, 0.9, 1],
    ];
    expect(choleskyDecompose(broken)).toBeNull();

    const repaired = ensurePositiveDefiniteCholesky(broken);
    expect(repaired.matrixRepaired).toBe(true);
    const repairedReconstructed = multiplyLLT(repaired.choleskyLower);
    for (let i = 0; i < 3; i++) {
      expect(repaired.correlationMatrix[i][i]).toBeCloseTo(1, 10);
      for (let j = 0; j < 3; j++) {
        expect(
          Math.abs(repairedReconstructed[i][j] - repaired.correlationMatrix[i][j]),
        ).toBeLessThan(1e-10);
      }
    }
  });

  it('produces bit-for-bit identical results for a fixed seed and timestamp', () => {
    const { meta, graph } = createDemoThesis('KAN', FIXED_NOW_ISO);
    const params = {
      trials: DEFAULT_SIMULATION_TRIALS,
      degreesOfFreedom: DEFAULT_DEGREES_OF_FREEDOM,
      seed: DEFAULT_SIMULATION_SEED,
      triggerSource: 'manual' as const,
    };

    const runA = runSimulation(meta, graph, params, FIXED_NOW_MS);
    const runB = runSimulation(meta, graph, params, FIXED_NOW_MS);

    expect(runA.baseTargetPrice).toBe(runB.baseTargetPrice);
    expect(runA.p10Price).toBe(runB.p10Price);
    expect(runA.p50Price).toBe(runB.p50Price);
    expect(runA.p90Price).toBe(runB.p90Price);
    expect(runA.pHurdleMet).toBe(runB.pHurdleMet);
    expect(runA.cvar5UpsidePct).toBe(runB.cvar5UpsidePct);
    expect(runA.gateStatus).toBe(runB.gateStatus);
    expect(runA.histogram).toEqual(runB.histogram);
    expect(runA.tornado).toEqual(runB.tornado);
  });

  it('generates heavier downside CVaR 5% under Student-t (df=5) than Gaussian at identical volatility', () => {
    const { meta, graph } = createDemoThesis('KAN', FIXED_NOW_ISO);

    const studentRun = runSimulation(
      meta,
      graph,
      {
        trials: 12000,
        degreesOfFreedom: 5,
        seed: DEFAULT_SIMULATION_SEED,
        triggerSource: 'manual',
      },
      FIXED_NOW_MS,
    );

    const gaussianRun = runSimulation(
      meta,
      graph,
      {
        trials: 12000,
        degreesOfFreedom: Number.POSITIVE_INFINITY,
        seed: DEFAULT_SIMULATION_SEED,
        triggerSource: 'manual',
      },
      FIXED_NOW_MS,
    );

    // Same median/base anchor, heavier left tail under Student-t
    expect(studentRun.baseTargetPrice).toBe(gaussianRun.baseTargetPrice);
    expect(studentRun.cvar5UpsidePct).toBeLessThan(gaussianRun.cvar5UpsidePct);
  });

  it('calibrates flagship demo deal cleanly: baseline CLEARED, shocks shift to DRIFT/BLOCKED', () => {
    const { meta, graph } = createDemoThesis('KAN', FIXED_NOW_ISO);

    const baseline = runSimulation(
      meta,
      graph,
      {
        trials: DEFAULT_SIMULATION_TRIALS,
        degreesOfFreedom: DEFAULT_DEGREES_OF_FREEDOM,
        seed: DEFAULT_SIMULATION_SEED,
        triggerSource: 'demo_seed',
      },
      FIXED_NOW_MS,
    );

    expect(baseline.gateStatus).toBe('CLEARED');
    expect(baseline.pHurdleMet).toBeGreaterThanOrEqual(0.75);
    expect(baseline.cvar5UpsidePct).toBeGreaterThan(-22);
    expect(baseline.openBlockerCount).toBe(0);
    expect(baseline.staleNodeCount).toBe(0);

    // Histogram counts sum exactly to trials
    const totalCount = baseline.histogram.reduce((acc, b) => acc + b.count, 0);
    expect(totalCount).toBe(DEFAULT_SIMULATION_TRIALS);
    expect(baseline.histogram.length).toBe(50);

    // Tornado variance shares sum to ~100%
    const shareSum = baseline.tornado.reduce((acc, t) => acc + t.varianceSharePct, 0);
    expect(shareSum).toBeGreaterThan(99.5);
    expect(shareSum).toBeLessThan(100.5);

    // Higher WACC lowers target price and hurdle probability
    const waccPreset = MACRO_SHOCK_PRESETS.find((p) => p.id === 'global_rates_100bps')!;
    const waccShocked = runSimulation(
      meta,
      graph,
      {
        trials: DEFAULT_SIMULATION_TRIALS,
        degreesOfFreedom: DEFAULT_DEGREES_OF_FREEDOM,
        seed: DEFAULT_SIMULATION_SEED,
        shocks: waccPreset.shocks,
        triggerSource: 'shock_lab',
      },
      FIXED_NOW_MS,
    );
    expect(waccShocked.baseTargetPrice).toBeLessThan(baseline.baseTargetPrice);
    expect(waccShocked.pHurdleMet).toBeLessThan(baseline.pHurdleMet);

    // FX +6% (weaker MYR) lowers USD-translated valuation
    const fxPreset = MACRO_SHOCK_PRESETS.find((p) => p.id === 'fx_myr_stress')!;
    const fxShocked = runSimulation(
      meta,
      graph,
      {
        trials: DEFAULT_SIMULATION_TRIALS,
        degreesOfFreedom: DEFAULT_DEGREES_OF_FREEDOM,
        seed: DEFAULT_SIMULATION_SEED,
        shocks: fxPreset.shocks,
        triggerSource: 'shock_lab',
      },
      FIXED_NOW_MS,
    );
    expect(fxShocked.baseTargetPrice).toBeLessThan(baseline.baseTargetPrice);
    expect(['DRIFT', 'BLOCKED']).toContain(fxShocked.gateStatus);

    // Stagflation combo decisively blocks the deal
    const stagflation = MACRO_SHOCK_PRESETS.find(
      (p) => p.id === 'stagflation_combo',
    )!;
    const stagRun = runSimulation(
      meta,
      graph,
      {
        trials: DEFAULT_SIMULATION_TRIALS,
        degreesOfFreedom: DEFAULT_DEGREES_OF_FREEDOM,
        seed: DEFAULT_SIMULATION_SEED,
        shocks: stagflation.shocks,
        triggerSource: 'shock_lab',
      },
      FIXED_NOW_MS,
    );
    expect(stagRun.gateStatus).toBe('BLOCKED');
    expect(stagRun.pHurdleMet).toBeLessThan(0.6);
  });

  it('couples live Jira diligence flags directly into node variance, CVaR 5%, and IC Gate lock', () => {
    const { meta, graph } = createDemoThesis('KAN', FIXED_NOW_ISO);

    const baseline = runSimulation(
      meta,
      graph,
      {
        trials: DEFAULT_SIMULATION_TRIALS,
        degreesOfFreedom: DEFAULT_DEGREES_OF_FREEDOM,
        seed: DEFAULT_SIMULATION_SEED,
        triggerSource: 'manual',
      },
      FIXED_NOW_MS,
    );

    // Flag critical Jira ticket on customer_retention node
    const custNode = graph.nodes.find((n) => n.key === 'customer_retention')!;
    custNode.jiraBindings[0].diligenceState = 'flagged';
    custNode.jiraBindings[0].varianceMultiplier = 2.0;
    custNode.jiraBindings[0].statusName = 'Flagged';

    const flaggedRun = runSimulation(
      meta,
      graph,
      {
        trials: DEFAULT_SIMULATION_TRIALS,
        degreesOfFreedom: DEFAULT_DEGREES_OF_FREEDOM,
        seed: DEFAULT_SIMULATION_SEED,
        triggerSource: 'jira_event',
      },
      FIXED_NOW_MS,
    );

    const custDriver = flaggedRun.drivers.find((d) => d.key === 'customer_retention')!;
    expect(custDriver.varianceMultiplier).toBe(2.0);
    expect(custDriver.effectiveStdDev).toBeCloseTo(custNode.stdDev * 2.0, 6);
    // Default flag haircut is 0% (honest variance widening policy, no arbitrary triple-counting)
    expect(custDriver.shockedValue).toBeCloseTo(custNode.baseValue, 6);
    expect(flaggedRun.cvar5UpsidePct).toBeLessThan(baseline.cvar5UpsidePct);
    expect(flaggedRun.gateStatus).toBe('BLOCKED');
    expect(flaggedRun.openBlockerCount).toBe(1);

    const jiraRule = flaggedRun.gateProofs.find((r) => r.id === 'rule_critical_jira')!;
    expect(jiraRule.status).toBe('fail');
    expect(jiraRule.linkedIssueKeys).toContain('KAN-5');
  });

  it('detects stale assumptions past TTL and moves CLEARED to DRIFT with 1.15x variance bump', () => {
    const { meta, graph } = createDemoThesis('KAN', FIXED_NOW_ISO);
    // Make fx_rate node verified 30 days ago (ttlDays = 14)
    const fxNode = graph.nodes.find((n) => n.key === 'fx_rate')!;
    fxNode.lastVerifiedAt = new Date(
      FIXED_NOW_MS - 30 * 24 * 60 * 60 * 1000,
    ).toISOString();

    const staleRun = runSimulation(
      meta,
      graph,
      {
        trials: DEFAULT_SIMULATION_TRIALS,
        degreesOfFreedom: DEFAULT_DEGREES_OF_FREEDOM,
        seed: DEFAULT_SIMULATION_SEED,
        triggerSource: 'manual',
      },
      FIXED_NOW_MS,
    );

    const fxDriver = staleRun.drivers.find((d) => d.key === 'fx_rate')!;
    expect(fxDriver.isStale).toBe(true);
    expect(fxDriver.varianceMultiplier).toBeCloseTo(1.15, 4);
    expect(staleRun.staleNodeCount).toBe(1);
    expect(['DRIFT', 'BLOCKED']).toContain(staleRun.gateStatus);
  });

  it('evaluates ev_ebitda_fx and credit_coverage templates cleanly', () => {
    for (const template of ['ev_ebitda_fx', 'credit_coverage'] as const) {
      const { meta, graph } = createTemplateThesis(template, 'KAN', FIXED_NOW_ISO);
      const res = runSimulation(
        meta,
        graph,
        {
          trials: 2000,
          degreesOfFreedom: DEFAULT_DEGREES_OF_FREEDOM,
          seed: DEFAULT_SIMULATION_SEED,
          triggerSource: 'manual',
        },
        FIXED_NOW_MS,
      );

      expect(Number.isFinite(res.baseTargetPrice)).toBe(true);
      expect(res.baseTargetPrice).toBeGreaterThan(0);
      expect(res.p10Price).toBeLessThanOrEqual(res.p50Price);
      expect(res.p50Price).toBeLessThanOrEqual(res.p90Price);
      expect(res.histogram.length).toBe(50);
      expect(res.tornado.length).toBe(graph.nodes.length);
    }
  });

  it('computes CRN breakevens, fat-tail gap vs naive normal, and 3-state acquisition portfolio', () => {
    const portfolio = createPortfolioDemoDeals('KAN', FIXED_NOW_ISO);
    expect(portfolio).toHaveLength(3);

    const results = portfolio.map((deal) =>
      runSimulation(
        deal.meta,
        deal.graph,
        {
          trials: DEFAULT_SIMULATION_TRIALS,
          degreesOfFreedom: DEFAULT_DEGREES_OF_FREEDOM,
          seed: DEFAULT_SIMULATION_SEED,
          triggerSource: 'demo_seed',
        },
        FIXED_NOW_MS,
      ),
    );

    expect(results[0].gateStatus).toBe('CLEARED');
    expect(results[1].gateStatus).toBe('DRIFT');
    expect(results[2].gateStatus).toBe('BLOCKED');

    // Flagship MHM-ACQ: verify FX breakeven sits above 4.42 and Student-t tail is worse than naive normal
    const flagship = results[0];
    expect(flagship.verdictSentence).toContain('scenarios beat the +15%');
    expect(flagship.naiveNormalCvar5UpsidePct).toBeDefined();
    expect(flagship.cvar5UpsidePct).toBeLessThan(
      flagship.naiveNormalCvar5UpsidePct!,
    );

    const fxBreak = flagship.breakevens?.find((b) => b.nodeKey === 'fx_rate');
    expect(fxBreak).toBeDefined();
    expect(fxBreak!.direction).toBe('above');
    expect(fxBreak!.breakevenValue!).toBeGreaterThan(4.42);
    expect(fxBreak!.plainSentence).toContain('rises above');

    // Blocked deal SDA-ACQ: breakeven flips into recovery mode ("Needs ... to clear")
    const blockedBreak = results[2].breakevens?.find((b) => b.nodeKey === 'ebitda_margin');
    expect(blockedBreak).toBeDefined();
    expect(blockedBreak!.failureMode).toBe('needs_recovery');
  });

  it('completes 5,000 correlated Student-t trials plus breakevens under 250ms', () => {
    const { meta, graph } = createDemoThesis('KAN', FIXED_NOW_ISO);
    const params = {
      trials: 5000,
      degreesOfFreedom: 5,
      seed: DEFAULT_SIMULATION_SEED,
      triggerSource: 'manual' as const,
    };

    // Warm-up run for V8 JIT
    runSimulation(meta, graph, params, FIXED_NOW_MS);

    const bench = runSimulation(meta, graph, params, FIXED_NOW_MS);
    expect(bench.durationMs).toBeLessThan(250);
  });
});
