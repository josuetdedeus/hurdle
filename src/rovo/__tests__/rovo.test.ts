import type { APIResponse, RequestInit, Route } from '@forge/api';
import { describe, expect, it } from 'vitest';
import {
  createMemoryKvs,
  HurdleOrchestrator,
  HurdleStore,
  seedDemoWorkspace,
  type ProductRequestClient,
} from '../../backend/index';
import { createRovoActionHandlers } from '../actions';

const FIXED_NOW = Date.parse('2026-12-11T09:00:00.000Z');

function mockResponse(body: unknown, status: number = 200): APIResponse {
  const textBody = typeof body === 'string' ? body : JSON.stringify(body);
  return {
    ok: status >= 200 && status < 300,
    status,
    statusText: 'OK',
    headers: {
      append: () => {},
      delete: () => {},
      get: () => 'application/json',
      has: () => true,
      set: () => {},
      forEach: () => {},
    },
    json: async () => JSON.parse(textBody),
    text: async () => textBody,
    arrayBuffer: async () => new TextEncoder().encode(textBody).buffer,
  };
}

function routeStr(url: Route): string {
  const rec = url as unknown as { value?: string };
  return typeof rec?.value === 'string' ? rec.value : String(url);
}

function createLightweightMockClient(): ProductRequestClient {
  let seq = 1;
  return {
    async requestJira(url: Route, init?: RequestInit): Promise<APIResponse> {
      const path = routeStr(url);
      const method = (init?.method ?? 'GET').toUpperCase();

      if (path.startsWith('/rest/api/3/mypermissions')) {
        return mockResponse({
          permissions: {
            BROWSE_PROJECTS: { havePermission: true },
            CREATE_ISSUES: { havePermission: true },
            EDIT_ISSUES: { havePermission: true },
            DELETE_ISSUES: { havePermission: true },
            ADMINISTER_PROJECTS: { havePermission: true },
          },
        });
      }
      if (path.startsWith('/rest/api/3/project/search')) {
        return mockResponse({
          values: [{ id: '1', key: 'KAN', name: 'Kanban' }],
        });
      }
      if (path.includes('/issuetypes')) {
        return mockResponse({
          issueTypes: [{ id: '10002', name: 'Task', subtask: false }],
        });
      }
      if (path === '/rest/api/3/issue' && method === 'POST') {
        const key = `KAN-${seq++}`;
        return mockResponse({ id: String(100 + seq), key }, 201);
      }
      if (path.endsWith('/transitions') && method === 'GET') {
        return mockResponse({
          transitions: [
            {
              id: '31',
              name: 'Done',
              to: { name: 'Done', statusCategory: { key: 'done' } },
            },
          ],
        });
      }
      if (path.endsWith('/transitions') && method === 'POST') {
        return mockResponse({}, 204);
      }
      if (path.endsWith('/comment') && method === 'POST') {
        return mockResponse({ id: 'c1' }, 201);
      }
      return mockResponse({}, 404);
    },
    async requestConfluence(): Promise<APIResponse> {
      throw new Error('Jira-only test site');
    },
  };
}

describe('Chapter 4: Shared Rovo Agent & Forge MCP Server Actions', () => {
  it('returns clear guidance when no thesis has been seeded yet', async () => {
    const store = new HurdleStore(createMemoryKvs());
    const client = createLightweightMockClient();
    const orchestrator = new HurdleOrchestrator({
      store,
      client,
      nowMs: () => FIXED_NOW,
    });
    const actions = createRovoActionHandlers(orchestrator);

    const listRes = await actions.listTheses();
    expect(listRes.ok).toBe(true);
    expect(listRes.count).toBe(0);

    const stateRes = await actions.getThesisState({});
    expect(stateRes.ok).toBe(false);
    expect(stateRes.code).toBe('NO_ACTIVE_THESIS');
  });

  it('powers get_thesis_state, list_theses, check_ic_gate, run_macro_shock, and create_diligence_task end to end', async () => {
    const store = new HurdleStore(createMemoryKvs());
    const client = createLightweightMockClient();
    const orchestrator = new HurdleOrchestrator({
      store,
      client,
      nowMs: () => FIXED_NOW,
    });
    const actions = createRovoActionHandlers(orchestrator);

    await seedDemoWorkspace(
      { projectKey: 'KAN', includeConfluence: false },
      'analyst',
      { store, client, nowMs: () => FIXED_NOW },
    );

    // 1. list_theses returns all 4 seeded public filing deals
    const listed = await actions.listTheses();
    expect(listed.ok).toBe(true);
    expect(listed.count).toBe(12);

    // 2. get_thesis_state resolved flexibly by deal code ("AVGO-VMW")
    const state = await actions.getThesisState({ thesisId: 'AVGO-VMW' });
    expect(state.ok).toBe(true);
    expect((state.thesis as { code: string }).code).toBe('AVGO-VMW');
    expect((state.verdict as { gateStatus: string }).gateStatus).toBe(
      'CLEARED',
    );
    expect(
      (state.auditIntegrity as { valid: boolean; snapshotCount: number }).valid,
    ).toBe(true);
    expect((state.availableShockKeys as string[]).length).toBe(6);

    // 3. check_ic_gate resolved via Jira context hint (KAN-1)
    const gate = await actions.checkIcGate(
      {},
      { context: { jira: { issueKey: 'KAN-1' } } },
    );
    expect(gate.ok).toBe(true);
    expect(gate.gateStatus).toBe('CLEARED');
    expect((gate.proofs as unknown[]).length).toBe(4);

    // 4. run_macro_shock with flexible alias ("EUR/USD") on cross-border Novo/Catalent deal
    // Standard EUR/USD = 1.0746 (USD per 1 EUR): a -8% drop weakens EUR and lowers USD value
    const fxShock = await actions.runMacroShock({
      thesisId: 'Novo Holdings',
      nodeKey: 'EUR/USD',
      delta: '-8',
      mode: 'relative_pct',
    });
    expect(fxShock.ok).toBe(true);
    expect(fxShock.persisted).toBe(false);
    expect((fxShock.appliedShock as { nodeKey: string }).nodeKey).toBe(
      'fx_rate',
    );
    expect(
      (fxShock.deltaImpact as { p50PriceChange: number }).p50PriceChange,
    ).toBeLessThan(0);

    // Verify non-destructive preview did NOT add an audit snapshot
    expect(
      (await orchestrator.verifyAuditTrail('deal-avgo-vmw')).checkedCount,
    ).toBe(1);

    // 5. run_macro_shock with mode="bps" + persist="true" (MCP automation push)
    const waccPush = await actions.runMacroShock({
      thesisId: 'AVGO-VMW',
      nodeKey: 'Discount Rate',
      delta: 150,
      mode: 'bps',
      persist: 'true',
    });
    expect(waccPush.ok).toBe(true);
    expect(waccPush.persisted).toBe(true);
    expect(waccPush.auditHashPrefix).toBeTruthy();
    expect(
      (await orchestrator.verifyAuditTrail('deal-avgo-vmw')).checkedCount,
    ).toBe(2);

    // 6. Invalid nodeKey returns self-correcting availableShockKeys list
    const badNode = await actions.runMacroShock({
      thesisId: 'AVGO-VMW',
      nodeKey: 'nonexistent_metric',
      delta: 5,
    });
    expect(badNode.ok).toBe(false);
    expect(badNode.code).toBe('INVALID_NODE_KEY');
    expect((badNode.availableShockKeys as unknown[]).length).toBe(6);

    // 7. create_diligence_task creates real Jira ticket, widens variance, updates audit chain
    const taskRes = await actions.createDiligenceTask(
      {
        thesisId: 'AVGO-VMW',
        nodeKey: 'EBITDA Margin',
        summary: 'Confirm VMware VCF subscription bundle pricing assumptions',
        isCritical: 'true',
      },
      { accountId: 'rovo-user-42' },
    );
    expect(taskRes.ok).toBe(true);
    expect(taskRes.issueKey).toBe('KAN-28');
    expect(taskRes.boundNodeKey).toBe('ebitda_margin');
    expect(taskRes.isCritical).toBe(true);
    expect(taskRes.auditHashPrefix).toBeTruthy();

    // 8. Engine-backed Rovo/MCP actions: path_to_clear, biggest_risk, draft_ic_summary
    const clearPath = await actions.pathToClear({ thesisId: 'MSFT-ATVI' });
    expect(clearPath.ok).toBe(true);
    expect(clearPath.snapshotNumber).toBe(1);
    expect((clearPath.whatHasToBeTrue as unknown[]).length).toBe(6);
    expect((clearPath.openDiligenceIssues as unknown[]).length).toBeGreaterThan(0);

    const risk = await actions.biggestRisk({ thesisId: 'AVGO-VMW' });
    expect(risk.ok).toBe(true);
    expect((risk.topRiskDrivers as unknown[]).length).toBe(3);
    expect(
      (risk.tailRiskComparison as { explanation: string }).explanation,
    ).toContain('Student-t');

    const draft = await actions.draftIcSummary({ thesisId: 'AVGO-VMW' });
    expect(draft.ok).toBe(true);
    expect(String(draft.markdownSummary)).toContain('Snapshot #3');
    expect(String(draft.markdownSummary)).toContain('What Has to Be True');

    const finalAudit = await orchestrator.verifyAuditTrail('deal-avgo-vmw');
    expect(finalAudit.valid).toBe(true);
    expect(finalAudit.checkedCount).toBe(3);
  });

  it('normalizes percentage-point shocks on percent drivers, rounds probabilities to whole numbers, and separates Jira status/assignee from Hurdle state', async () => {
    const store = new HurdleStore(createMemoryKvs());
    const client = createLightweightMockClient();
    const orchestrator = new HurdleOrchestrator({
      store,
      client,
      nowMs: () => FIXED_NOW,
    });
    const actions = createRovoActionHandlers(orchestrator);

    await seedDemoWorkspace(
      { projectKey: 'KAN', includeConfluence: false },
      'analyst',
      { store, client, nowMs: () => FIXED_NOW },
    );

    // Regression for live Rovo Q7: delta=-2, mode="absolute" on rev_cagr
    // must apply -2 percentage points (not subtract 2.0 / -200 pp).
    const shockAbs = await actions.runMacroShock({
      thesisId: 'NOVO-CTLT',
      nodeKey: 'rev_cagr',
      delta: -2,
      mode: 'absolute',
    });
    expect(shockAbs.ok).toBe(true);
    const applied = shockAbs.appliedShock as {
      baseValue: number;
      shockedValue: number;
      baseFormatted: string;
      shockedFormatted: string;
    };
    expect(applied.shockedValue).toBeCloseTo(applied.baseValue - 0.02, 5);
    expect(applied.shockedValue).toBeGreaterThan(0.05);

    const after = shockAbs.after as { pHurdleMetPct: number; gateLabel: string };
    expect(Number.isInteger(after.pHurdleMetPct)).toBe(true);
    expect(after.pHurdleMetPct).toBeGreaterThan(5);
    expect(after.pHurdleMetPct).toBeLessThan(25);

    // Whole-percent probabilities + plain-English gateLabel + threshold band
    const listRes = await actions.listTheses();
    const items = listRes.theses as Array<{
      code: string;
      gateLabel: string;
      pHurdleMetPct: number;
    }>;
    for (const item of items) {
      expect(Number.isInteger(item.pHurdleMetPct)).toBe(true);
      expect(['Clears hurdle', 'At risk', 'Blocked']).toContain(item.gateLabel);
    }

    // Separate Jira status/assignee from Hurdle diligence state (Q15 regression)
    const atvi = await actions.getThesisState({ thesisId: 'MSFT-ATVI' });
    expect(String(atvi.gateThresholdBand)).toContain('Below 60%');
    const assumptions = atvi.assumptions as Array<{
      jiraBindings: Array<{
        jiraStatus: string;
        jiraAssignee: string;
        hurdleDiligenceState: string;
      }>;
    }>;
    const allBindings = assumptions.flatMap((a) => a.jiraBindings);
    expect(allBindings.length).toBeGreaterThan(0);
    for (const b of allBindings) {
      expect(typeof b.jiraStatus).toBe('string');
      expect(typeof b.jiraAssignee).toBe('string');
      expect(typeof b.hurdleDiligenceState).toBe('string');
    }
  });
});
