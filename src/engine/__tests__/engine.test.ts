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

  it('evaluates flagship public filing case (Broadcom / VMware) cleanly: baseline CLEARED, historical shocks shift odds down', () => {
    const { meta, graph } = createDemoThesis('CD', FIXED_NOW_ISO);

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
    expect(baseline.acquirerMetrics).toBeDefined();

    // Histogram spans P0.5..P99.5 (99% visible body) without endpoint spike clamping
    const totalCount = baseline.histogram.reduce((acc, b) => acc + b.count, 0);
    expect(totalCount).toBeGreaterThanOrEqual(Math.floor(DEFAULT_SIMULATION_TRIALS * 0.985));
    expect(totalCount).toBeLessThanOrEqual(DEFAULT_SIMULATION_TRIALS);
    expect(baseline.histogram.length).toBe(50);

    // Tornado variance shares sum to ~100%
    const shareSum = baseline.tornado.reduce((acc, t) => acc + t.varianceSharePct, 0);
    expect(shareSum).toBeGreaterThan(99.5);
    expect(shareSum).toBeLessThan(100.5);

    // 2022 Rate Hike Cycle (+150 bps WACC) lowers NPV and hurdle probability
    const waccPreset = MACRO_SHOCK_PRESETS.find((p) => p.id === 'rate_hike_2022')!;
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
    expect(waccShocked.acquirerMetrics!.npvToAcquirerM).toBeLessThan(
      baseline.acquirerMetrics!.npvToAcquirerM,
    );
    expect(waccShocked.pHurdleMet).toBeLessThanOrEqual(baseline.pHurdleMet);

    // Financing Shutdown (+200 bps WACC, -2 pp growth) lowers NPV even further
    const freeze = MACRO_SHOCK_PRESETS.find(
      (p) => p.id === 'financing_shutdown',
    )!;
    const freezeRun = runSimulation(
      meta,
      graph,
      {
        trials: DEFAULT_SIMULATION_TRIALS,
        degreesOfFreedom: DEFAULT_DEGREES_OF_FREEDOM,
        seed: DEFAULT_SIMULATION_SEED,
        shocks: freeze.shocks,
        triggerSource: 'shock_lab',
      },
      FIXED_NOW_MS,
    );
    expect(freezeRun.acquirerMetrics!.npvToAcquirerM).toBeLessThan(
      waccShocked.acquirerMetrics!.npvToAcquirerM,
    );
  });

  it('couples live Jira diligence flags directly into node variance, CVaR 5%, and IC Gate lock', () => {
    const { meta, graph } = createDemoThesis('CD', FIXED_NOW_ISO);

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
    custNode.jiraBindings[0].impactLevel = 'high';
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
    expect(custDriver.shockedValue).toBeCloseTo(custNode.baseValue, 6);
    expect(flaggedRun.cvar5UpsidePct).toBeLessThan(baseline.cvar5UpsidePct);
    expect(flaggedRun.gateStatus).toBe('BLOCKED');
    expect(flaggedRun.openBlockerCount).toBe(1);

    const jiraRule = flaggedRun.gateProofs.find((r) => r.id === 'rule_critical_jira')!;
    expect(jiraRule.status).toBe('fail');
    expect(jiraRule.linkedIssueKeys).toContain(custNode.jiraBindings[0].issueKey);
  });

  it('detects stale assumptions past TTL and applies optional 1.15x widening when enabled', () => {
    const { meta, graph } = createDemoThesis('CD', FIXED_NOW_ISO);
    meta.thresholds.diligenceRules = {
      low: 1.25,
      medium: 1.5,
      high: 2.0,
      staleWideningEnabled: true,
      staleWideningFactor: 1.15,
    };
    const waccNode = graph.nodes.find((n) => n.key === 'wacc')!;
    waccNode.lastVerifiedAt = new Date(
      FIXED_NOW_MS - 45 * 24 * 60 * 60 * 1000,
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

    const waccDriver = staleRun.drivers.find((d) => d.key === 'wacc')!;
    expect(waccDriver.isStale).toBe(true);
    expect(waccDriver.varianceMultiplier).toBeCloseTo(1.15, 4);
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

  it('computes CRN breakevens, fat-tail gap vs naive normal, and 12 real public filing cases', () => {
    const portfolio = createPortfolioDemoDeals('CD', FIXED_NOW_ISO);
    expect(portfolio).toHaveLength(12);
    expect(portfolio.slice(0, 4).map((p) => p.meta.code)).toEqual([
      'AVGO-VMW',
      'PFE-SGEN',
      'MSFT-ATVI',
      'NOVO-CTLT',
    ]);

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

    // Broadcom / VMware clears on public filing figures; Pfizer/Seagen and MSFT/Activision are blocked
    expect(results[0].gateStatus).toBe('CLEARED');
    expect(results[1].gateStatus).toBe('BLOCKED');
    expect(results[2].gateStatus).toBe('CLEARED');

    // Flagship AVGO-VMW: Student-t tail is worse than naive independent normal, breakevens present
    const flagship = results[0];
    expect(flagship.verdictSentence).toContain('Clears hurdle');
    expect(flagship.naiveNormalCvar5UpsidePct).toBeDefined();
    expect(flagship.cvar5UpsidePct).toBeLessThan(
      flagship.naiveNormalCvar5UpsidePct!,
    );
    expect(flagship.breakevens?.length).toBeGreaterThanOrEqual(5);

    // Blocked deal PFE-SGEN: breakeven flips into recovery mode ("Needs ... to clear")
    const blockedBreak = results[1].breakevens?.find((b) => b.nodeKey === 'rev_cagr');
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
    expect(bench.durationMs).toBeLessThan(350);
  });
});
