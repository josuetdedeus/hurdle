import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  createAuditSnapshot,
  sanitizeActorReference,
  verifyAuditChain,
} from '../audit';
import { buildConfluenceMemoXhtml } from '../confluence';
import { classifyJiraIssueState, mergeClassifiedIntoBinding } from '../jira';
import { HurdleOrchestrator } from '../orchestrator';
import { createMemoryKvs, HurdleStore } from '../storage';
import {
  isApprovalTransitionTarget,
  validateDealApprovalTransition,
} from '../validator';
import {
  createDemoThesis,
  createPortfolioDemoDeals,
  createTemplateThesis,
  DEFAULT_DEGREES_OF_FREEDOM,
  DEFAULT_SIMULATION_SEED,
  DEFAULT_SIMULATION_TRIALS,
} from '../../engine/presets';
import { runSimulation } from '../../engine/simulate';
import { compileValuationLayout, evaluateValuation } from '../../engine/valuation';
import { createRovoActionHandlers } from '../../rovo/actions';

const NOW_ISO = '2026-12-13T00:00:00.000Z';
const NOW_MS = Date.parse(NOW_ISO);

import type { ProductRequestClient } from '../jira';

function createMockClient(): ProductRequestClient {
  const mkRes = (data: unknown): Response =>
    ({
      ok: true,
      status: 200,
      statusText: 'OK',
      headers: new Headers(),
      async json() {
        return data;
      },
      async text() {
        return JSON.stringify(data);
      },
      async arrayBuffer() {
        return new ArrayBuffer(0);
      },
    }) as unknown as Response;

  return {
    async requestJira(url: unknown) {
      const path =
        typeof url === 'object' && url !== null
          ? String(
              (url as { value?: string; value_?: string }).value ??
                (url as { value_?: string }).value_ ??
                JSON.stringify(url),
            )
          : String(url);
      if (path.includes('mypermissions')) {
        return mkRes({
          permissions: {
            BROWSE_PROJECTS: { havePermission: true },
            EDIT_ISSUES: { havePermission: true },
            CREATE_ISSUES: { havePermission: true },
          },
        });
      }
      if (path.includes('/rest/api/3/project/search')) {
        return mkRes({
          values: [{ id: '100', key: 'CD', name: 'Corporate Development' }],
          isLast: true,
        });
      }
      return mkRes({ key: 'CD-99', id: '99' });
    },
    async requestConfluence() {
      return mkRes({ id: 'p-1' });
    },
  };
}

describe('Phase 2: Integrity, Reliability, and Finance Method (F-09..F-20)', () => {
  it('F-09: enforces closed actor role enum and saves unassigned Jira tickets as Unassigned', () => {
    const allowedRoles = new Set([
      'Analyst',
      'Committee reviewer',
      'Jira automation',
      'Rovo assistant',
      'System',
    ]);
    for (const raw of [
      '',
      undefined,
      'Jane Doe',
      'jsmith',
      'alice@corp.com',
      '712020:11111111-2222-3333-4444-555555555555',
      'rovo-agent',
      'jira-trigger',
      'committee-chair',
      'system',
    ]) {
      const safe = sanitizeActorReference(raw);
      expect(allowedRoles.has(safe)).toBe(true);
      expect(safe).not.toContain('Jane');
      expect(safe).not.toContain('jsmith');
      expect(safe).not.toContain('@');
    }

    const unassigned = classifyJiraIssueState({
      key: 'CD-50',
      fields: {
        summary: 'Check regulatory filing',
        status: { name: 'In Progress', statusCategory: { key: 'indeterminate' } },
        assignee: null,
      },
    });
    expect(unassigned.assigneeName).toBe('Unassigned');
    const mergedUnassigned = mergeClassifiedIntoBinding(
      {
        issueKey: 'CD-50',
        summary: 'Check regulatory filing',
        statusName: 'To Do',
        diligenceState: 'in_progress',
        isCritical: false,
        varianceMultiplier: 1.25,
        updatedAt: NOW_ISO,
      },
      unassigned,
    );
    expect(mergedUnassigned.binding.assigneeName).toBe('Unassigned');

    const assigned = classifyJiraIssueState({
      key: 'CD-51',
      fields: {
        summary: 'Check tax',
        status: { name: 'Done', statusCategory: { key: 'done' } },
        assignee: { accountId: 'acc-1', displayName: 'Jane Analyst' },
      },
    });
    expect(assigned.assigneeName).toBe('Assigned');
    const mergedAssigned = mergeClassifiedIntoBinding(
      mergedUnassigned.binding,
      assigned,
    );
    expect(mergedAssigned.binding.assigneeName).toBe('Assigned');
  });

  it('F-10: validator decides BEFORE heartbeat write (write error cannot unblock) and allows backward transitions', async () => {
    const baseKvs = createMemoryKvs();
    const failHeartbeatKvs = {
      ...baseKvs,
      async set<T>(key: string, value: T): Promise<void> {
        if (key === 'meta:validator:heartbeat') {
          throw new Error('Simulated KVS heartbeat write outage');
        }
        return baseKvs.set(key, value);
      },
    };
    const store = new HurdleStore(failHeartbeatKvs);
    const orchestrator = new HurdleOrchestrator({
      store,
      client: createMockClient(),
      nowMs: () => NOW_MS,
    });

    // Seed a BLOCKED deal (TDOC-LVGO is blocked at 2% chance of clearing)
    const msft = createPortfolioDemoDeals('CD', NOW_ISO).find(
      (d) => d.meta.code === 'TDOC-LVGO',
    )!;
    const res = runSimulation(
      msft.meta,
      msft.graph,
      {
        trials: 500,
        degreesOfFreedom: 5,
        seed: DEFAULT_SIMULATION_SEED,
        triggerSource: 'manual',
      },
      NOW_MS,
    );
    expect(res.gateStatus).toBe('BLOCKED');
    const snap = createAuditSnapshot({
      thesisId: msft.meta.id,
      result: res,
      graph: msft.graph,
      triggerSource: 'manual',
      actor: 'system',
      summary: 'init',
      timestamp: NOW_ISO,
    });
    await store.saveBundle(msft.meta, msft.graph, res, snap);

    // 1. Moving to Done MUST remain BLOCKED even though heartbeat KVS write throws!
    const blocked = await validateDealApprovalTransition(
      {
        issue: { key: msft.meta.icIssueKey },
        transition: { from_status: 'In Review', to_status: 'Done', name: 'Approve' },
      },
      orchestrator,
    );
    expect(blocked.result).toBe(false);
    expect(blocked.errorMessage).toContain('Hurdle blocked this approval');

    // 2. Backward / non-approval transitions MUST pass untouched!
    expect(isApprovalTransitionTarget({ to_status: 'In Progress' })).toBe(false);
    expect(isApprovalTransitionTarget({ to_status: 'Disapproved' })).toBe(false);
    expect(isApprovalTransitionTarget({ to_status: 'Not Approved' })).toBe(false);
    expect(isApprovalTransitionTarget({ to_status: 'Rejected' })).toBe(false);
    expect(isApprovalTransitionTarget({ to_status: 'Approved' })).toBe(true);
    expect(isApprovalTransitionTarget({ to_status: 'Done' })).toBe(true);

    const backMove = await validateDealApprovalTransition(
      {
        issue: { key: msft.meta.icIssueKey },
        transition: { from_status: 'In Review', to_status: 'In Progress', name: 'Rework' },
      },
      orchestrator,
    );
    expect(backMove.result).toBe(true);
  });

  it('F-11: concurrent audit writes preserve unbroken SHA-256 chain using per-snapshot KVS keys', async () => {
    const mem = createMemoryKvs();
    const store = new HurdleStore(mem);
    const demo = createDemoThesis('CD', NOW_ISO);
    const res = runSimulation(
      demo.meta,
      demo.graph,
      {
        trials: 300,
        degreesOfFreedom: 5,
        seed: DEFAULT_SIMULATION_SEED,
        triggerSource: 'manual',
      },
      NOW_MS,
    );

    const genesis = createAuditSnapshot({
      thesisId: demo.meta.id,
      result: res,
      graph: demo.graph,
      triggerSource: 'manual',
      actor: 'system',
      summary: 'genesis',
      timestamp: NOW_ISO,
    });
    await store.saveBundle(demo.meta, demo.graph, res, genesis);

    // Fire 10 concurrent appends all starting from stale previousSnapshot = genesis
    await Promise.all(
      Array.from({ length: 10 }, (_, idx) => {
        const concurrentSnap = createAuditSnapshot({
          thesisId: demo.meta.id,
          result: res,
          graph: demo.graph,
          previousSnapshot: genesis,
          triggerSource: 'jira_event',
          actor: 'jira-trigger',
          summary: `concurrent event #${idx}`,
          timestamp: NOW_ISO,
        });
        return store.appendAuditSnapshot(demo.meta.id, concurrentSnap);
      }),
    );

    const log = await store.getAuditLog(demo.meta.id);
    expect(log.snapshots.length).toBe(11);
    const check = verifyAuditChain(log.snapshots, log.anchorPrevHash);
    expect(check.valid).toBe(true);
    expect(check.checkedCount).toBe(11);

    // Per-snapshot keys exist in KVS (no monolithic audit blob)
    const keys = mem.dumpKeys();
    expect(keys.some((k) => k.endsWith(':audit:head'))).toBe(true);
    expect(keys.some((k) => k.endsWith(':audit:11'))).toBe(true);
  });

  it('F-12 & F-13 & F-14: textbook finance valuation, independent Student-t sensitivity, full-range breakevens', () => {
    const demo = createDemoThesis('CD', NOW_ISO);
    const layout = compileValuationLayout(demo.graph);
    const baseVec = demo.graph.nodes.map((n) => n.baseValue);

    // F-13a: Standalone FCF discounts at WACC (independent of hurdleRiskPremium)
    const withZeroPremium = evaluateValuation(
      { ...demo.graph.model, hurdleRiskPremium: 0 },
      layout,
      baseVec,
      false,
    );
    const withPremium = evaluateValuation(
      { ...demo.graph.model, hurdleRiskPremium: 0.02 },
      layout,
      baseVec,
      false,
    );
    expect(withPremium.standaloneValueM).toBeCloseTo(
      withZeroPremium.standaloneValueM!,
      4,
    );
    // Synergies discount at hurdleRate = WACC + premium -> lower PV with higher premium
    expect(withPremium.pvSynergiesM!).toBeLessThan(withZeroPremium.pvSynergiesM!);

    // F-13b: Cost synergies do NOT grow with terminal growth (0% perpetual growth)
    const costOnlyModel = {
      ...demo.graph.model,
      runRateCostSynergiesM: 1000,
      runRateRevenueSynergiesM: 0,
    };
    const tgIdx = demo.graph.nodes.findIndex((n) => n.key === 'term_growth');
    const vecLowG = [...baseVec];
    const vecHighG = [...baseVec];
    vecLowG[tgIdx] = 0.01;
    vecHighG[tgIdx] = 0.035;
    const evLowG = evaluateValuation(costOnlyModel, layout, vecLowG, false);
    const evHighG = evaluateValuation(costOnlyModel, layout, vecHighG, false);
    expect(evHighG.pvSynergiesM!).toBeCloseTo(evLowG.pvSynergiesM!, 4);

    // F-13c: Revenue synergies deduct proportional Capex & NWC
    const revOnlyLowCapex = evaluateValuation(
      {
        ...demo.graph.model,
        runRateCostSynergiesM: 0,
        runRateRevenueSynergiesM: 1000,
        capexPctOfRevenue: 0.02,
        nwcPctOfDeltaRevenue: 0.01,
      },
      layout,
      baseVec,
      false,
    );
    const revOnlyHighCapex = evaluateValuation(
      {
        ...demo.graph.model,
        runRateCostSynergiesM: 0,
        runRateRevenueSynergiesM: 1000,
        capexPctOfRevenue: 0.12,
        nwcPctOfDeltaRevenue: 0.1,
      },
      layout,
      baseVec,
      false,
    );
    expect(revOnlyHighCapex.pvSynergiesM!).toBeLessThan(
      revOnlyLowCapex.pvSynergiesM!,
    );

    // F-12 & F-14: Uncorrelated independent Student-t runs full trials & breakevens run cleanly
    const sim = runSimulation(
      demo.meta,
      demo.graph,
      {
        trials: DEFAULT_SIMULATION_TRIALS,
        degreesOfFreedom: DEFAULT_DEGREES_OF_FREEDOM,
        seed: DEFAULT_SIMULATION_SEED,
        triggerSource: 'manual',
      },
      NOW_MS,
    );
    expect(sim.uncorrelatedSensitivity).toBeDefined();
    // Removing both correlation AND shared tail dependence reduces extreme downside severity
    expect(sim.uncorrelatedSensitivity!.cvar5UpsidePct).toBeGreaterThan(
      sim.cvar5UpsidePct,
    );
    expect(sim.breakevens?.length).toBe(demo.graph.nodes.length);
  });

  it('F-15 & F-18: reconciled primary-filing cases have zero fabricated Broadcom milestones and clean blank template', () => {
    const deals = createPortfolioDemoDeals('CD', NOW_ISO);
    const avgo = deals.find((d) => d.meta.code === 'AVGO-VMW')!;
    expect(avgo.graph.model.daPctOfRevenue).toBeCloseTo(0.0864, 4);
    expect(avgo.meta.postCloseMilestones?.length).toBe(1);
    expect(avgo.meta.postCloseMilestones?.[0].deliveredAmountM).toBe(0);

    const pfe = deals.find((d) => d.meta.code === 'PFE-SGEN')!;
    expect(pfe.graph.model.runRateRevenueSynergiesM).toBe(0);
    expect(pfe.graph.model.financingInterestRate).toBeCloseTo(0.0493, 4);
    expect(pfe.graph.model.initialEbitdaMargin).toBeLessThan(0);

    const msft = deals.find((d) => d.meta.code === 'MSFT-ATVI')!;
    expect(msft.graph.model.daPctOfRevenue).toBeCloseTo(0.0519, 4);
    expect(msft.graph.model.capexPctOfRevenue).toBeCloseTo(0.0091, 4);
    expect(msft.graph.model.taxRate).toBeCloseTo(0.15, 4);

    const novo = deals.find((d) => d.meta.code === 'NOVO-CTLT')!;
    expect(novo.graph.model.capexPctOfRevenue).toBeCloseTo(0.1388, 4);
    const marginNode = novo.graph.nodes.find((n) => n.key === 'ebitda_margin')!;
    expect(marginNode.source?.kind).toBe('analyst');

    // F-18: Blank deal has ZERO Broadcom data or milestones
    const blank = createTemplateThesis('dcf_fx', 'CD', NOW_ISO);
    expect(blank.meta.postCloseMilestones).toBeUndefined();
    expect(JSON.stringify(blank)).not.toMatch(/Broadcom|VMware|61000|12851/i);
  });

  it('F-20: manifest splits preview_macro_shock (GET) from commit_macro_shock (TRIGGER) and IC summary avoids Offer $0.00', async () => {
    const manifest = readFileSync(join(process.cwd(), 'manifest.yml'), 'utf8');
    expect(manifest).toContain('key: preview_macro_shock');
    expect(manifest).toContain('key: commit_macro_shock');
    expect(manifest).toMatch(/key: preview_macro_shock[\s\S]*?actionVerb: GET/);
    expect(manifest).toMatch(/key: commit_macro_shock[\s\S]*?actionVerb: TRIGGER/);

    const store = new HurdleStore(createMemoryKvs());
    const orchestrator = new HurdleOrchestrator({
      store,
      client: createMockClient(),
      nowMs: () => NOW_MS,
    });
    const demo = createDemoThesis('CD', NOW_ISO);
    // Simulate a private/imported deal with currentPrice = 0
    demo.graph.model.currentPrice = 0;
    const res = runSimulation(
      demo.meta,
      demo.graph,
      {
        trials: 400,
        degreesOfFreedom: 5,
        seed: DEFAULT_SIMULATION_SEED,
        triggerSource: 'manual',
      },
      NOW_MS,
    );
    const snap = createAuditSnapshot({
      thesisId: demo.meta.id,
      result: res,
      graph: demo.graph,
      triggerSource: 'manual',
      actor: 'system',
      summary: 'init',
      timestamp: NOW_ISO,
    });
    await store.saveBundle(demo.meta, demo.graph, res, snap);

    const rovo = createRovoActionHandlers(orchestrator);

    // previewMacroShock NEVER persists even if persist: true is passed
    const prevRes = await rovo.previewMacroShock({
      thesisId: 'AVGO-VMW',
      nodeKey: 'wacc',
      delta: 100,
      mode: 'bps',
      persist: true,
    });
    expect(prevRes.ok).toBe(true);
    expect(prevRes.persisted).toBe(false);
    expect((await store.getAuditTrail(demo.meta.id)).length).toBe(1);

    // commitMacroShock DOES persist
    const commitRes = await rovo.commitMacroShock({
      thesisId: 'AVGO-VMW',
      nodeKey: 'wacc',
      delta: 100,
      mode: 'bps',
    });
    expect(commitRes.ok).toBe(true);
    expect(commitRes.persisted).toBe(true);
    expect((await store.getAuditTrail(demo.meta.id)).length).toBe(2);

    // draftIcSummary and Confluence XHTML never print Offer $0.00
    const summaryRes = await rovo.draftIcSummary({ thesisId: 'AVGO-VMW' });
    expect(summaryRes.ok).toBe(true);
    expect(String(summaryRes.markdownSummary)).not.toContain('$0.00');
    expect(String(summaryRes.markdownSummary)).toContain('Price Paid');

    const bundle = (await store.getBundle(demo.meta.id))!;
    const xhtml = buildConfluenceMemoXhtml(bundle, snap.hash);
    expect(xhtml).not.toContain('$0.00');
    expect(xhtml).not.toContain('Drift');
  });
});
