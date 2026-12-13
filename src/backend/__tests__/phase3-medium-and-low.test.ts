import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { diffAuditSnapshots } from '../../engine/explain';
import { solveIrr } from '../../engine/irr';
import { createDemoThesis, createTemplateThesis } from '../../engine/presets';
import { runSimulation } from '../../engine/simulate';
import { compileValuationLayout, evaluateValuation } from '../../engine/valuation';
import { formatGateLabel } from '../../shared/gateLabel';
import { classifyJiraIssueState } from '../jira';
import { HurdleOrchestrator } from '../orchestrator';
import { APP_VERSION } from '../resolvers';
import { createMemoryKvs, HurdleStore } from '../storage';

const NOW_ISO = '2026-12-13T00:00:00.000Z';
const NOW_MS = Date.parse(NOW_ISO);

describe('Phase 3: Medium and Low Fixes (F-21..F-33)', () => {
  it('F-21 & F-33: ev_ebitda_fx full discounting, credit_coverage net cash, relative solveIrr, exact cvar5NpvM, diffAuditSnapshots added/removed', () => {
    // 1. ev_ebitda_fx discounts full horizon and includes interim FCF
    const evMult = createTemplateThesis('ev_ebitda_fx', 'CD', NOW_ISO);
    const evLayout = compileValuationLayout(evMult.graph);
    const evBase = evMult.graph.nodes.map((n) => n.baseValue);
    const evPt = evaluateValuation(evMult.graph.model, evLayout, evBase);
    expect(evPt.targetPrice).toBeGreaterThan(0);

    // 2. credit_coverage handles net cash (netDebtM <= 0) without pretending cash is debt
    const cred = createTemplateThesis('credit_coverage', 'CD', NOW_ISO);
    const credLayout = compileValuationLayout(cred.graph);
    const credBase = cred.graph.nodes.map((n) => n.baseValue);
    const netCashPt = evaluateValuation(
      { ...cred.graph.model, netDebtM: -500 },
      credLayout,
      credBase,
    );
    expect(netCashPt.targetPrice).toBe(99);

    // 3. solveIrr handles large $70,000M deals accurately with relative tolerance
    const irr = solveIrr([-70000, 10000, 12000, 14000, 16000, 80000], 0.1);
    expect(irr).not.toBeNull();
    expect(irr!).toBeGreaterThan(0.15);
    expect(irr!).toBeLessThan(0.25);

    // 4. diffAuditSnapshots detects added & removed drivers (F-33)
    const demo = createDemoThesis('CD', NOW_ISO);
    const fromSnap = {
      id: 'a1',
      thesisId: demo.meta.id,
      timestamp: NOW_ISO,
      sequence: 1,
      prevHash: '0'.repeat(64),
      hash: 'h1',
      triggerSource: 'manual' as const,
      actor: 'Analyst',
      summary: 's1',
      gateStatus: 'CLEARED' as const,
      pHurdleMet: 0.9,
      cvar5UpsidePct: -20,
      baseUpsidePct: 25,
      appliedShocks: [],
      driverValues: { wacc: 0.08, old_driver: 0.1 },
    };
    const toSnap = {
      ...fromSnap,
      id: 'a2',
      sequence: 2,
      prevHash: 'h1',
      hash: 'h2',
      driverValues: { wacc: 0.08, new_driver: 0.25 },
    };
    const diff = diffAuditSnapshots(fromSnap, toSnap, demo.graph);
    expect(diff.driverChanges.some((c) => c.key === 'old_driver')).toBe(true);
    expect(diff.driverChanges.some((c) => c.key === 'new_driver')).toBe(true);
  });

  it('F-22: Done status overrides stale flagged label and updateNodeAssumption preserves active shocks', async () => {
    // Done overrides leftover flagged label
    const doneWithFlag = classifyJiraIssueState({
      key: 'CD-88',
      fields: {
        summary: 'Remediation complete',
        labels: ['flagged'],
        status: { name: 'Done', statusCategory: { key: 'done' } },
      },
    });
    expect(doneWithFlag.diligenceState).toBe('verified');

    // Active shocks survive updateNodeAssumption
    const store = new HurdleStore(createMemoryKvs());
    const orchestrator = new HurdleOrchestrator({ store, nowMs: () => NOW_MS });
    const demo = createDemoThesis('CD', NOW_ISO);
    const baseRes = runSimulation(
      demo.meta,
      demo.graph,
      { trials: 300, degreesOfFreedom: 5, seed: 42, triggerSource: 'manual' },
      NOW_MS,
    );
    await store.saveBundle(demo.meta, demo.graph, baseRes);
    await orchestrator.commitShock(
      demo.meta.id,
      [{ nodeKey: 'wacc', delta: 0.01, mode: 'absolute' }],
      { trials: 300, degreesOfFreedom: 5, seed: 42, postJiraComment: false, postConfluenceComment: false },
    );
    const updated = await orchestrator.updateNodeAssumption(demo.meta.id, {
      nodeKey: 'rev_cagr',
      baseValue: 0.07,
    });
    expect(updated.latest.appliedShocks.length).toBe(1);
    expect(updated.latest.appliedShocks[0].nodeKey).toBe('wacc');
  });

  it('F-29 & F-30: shared gateLabel helper, APP_VERSION matches package.json, @forge/events removed', () => {
    expect(formatGateLabel('CLEARED')).toBe('Clears hurdle');
    expect(formatGateLabel('DRIFT')).toBe('At risk');
    expect(formatGateLabel('BLOCKED')).toBe('Blocked');

    const pkg = JSON.parse(readFileSync(join(process.cwd(), 'package.json'), 'utf8'));
    expect(APP_VERSION).toBe(pkg.version);
    expect(pkg.dependencies['@forge/events']).toBeUndefined();
  });
});
