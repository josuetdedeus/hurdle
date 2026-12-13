import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { APIResponse, Route } from '@forge/api';
import { describe, expect, it } from 'vitest';
import { createPortfolioDemoDeals } from '../../engine/presets';
import {
  createHurdleResolver,
  createMemoryKvs,
  HurdleOrchestrator,
  HurdleStore,
  type ProductRequestClient,
} from '../index';

function mockResponse(body: unknown, status: number = 200): APIResponse {
  const textBody = typeof body === 'string' ? body : JSON.stringify(body);
  return {
    ok: status >= 200 && status < 300,
    status,
    statusText: status >= 200 && status < 300 ? 'OK' : 'Error',
    headers: {
      get: (k: string) =>
        k.toLowerCase() === 'content-type' ? 'application/json' : null,
    } as unknown as APIResponse['headers'],
    text: async () => textBody,
    json: async () => body,
    arrayBuffer: async () => new TextEncoder().encode(textBody).buffer,
  };
}

function makeTestClient(canEdit: boolean = true): ProductRequestClient {
  let seq = 1;
  return {
    requestJira: async (route: Route, init?: { method?: string }) => {
      const path =
        typeof route === 'string'
          ? route
          : String((route as unknown as { value?: string }).value ?? route);
      const method = (init?.method ?? 'GET').toUpperCase();
      if (path.includes('/rest/api/3/mypermissions')) {
        return mockResponse({
          permissions: {
            BROWSE_PROJECTS: { havePermission: true },
            EDIT_ISSUES: { havePermission: canEdit },
            CREATE_ISSUES: { havePermission: canEdit },
          },
        });
      }
      if (path.includes('/rest/api/3/project/search')) {
        return mockResponse({ values: [{ id: '1', key: 'CD', name: 'Corporate Dev' }] });
      }
      if (path.includes('/rest/api/3/issue/createmeta')) {
        return mockResponse({ issueTypes: [{ id: '10001', name: 'Task' }], values: [{ id: '10001', name: 'Task' }] });
      }
      if (path.includes('/rest/api/3/search')) {
        return mockResponse({ issues: [] });
      }
      if (path.includes('/rest/api/3/issue') && method === 'POST') {
        return mockResponse({ id: String(seq), key: `CD-${seq++}` }, 201);
      }
      if (path.includes('/rest/api/3/issue/') && method === 'GET') {
        return mockResponse({
          id: '1',
          key: 'CD-1',
          fields: {
            summary: 'Mock issue',
            labels: [],
            status: { name: 'To Do', statusCategory: { key: 'new', name: 'To Do' } },
            updated: '2026-03-01T00:00:00.000Z',
          },
        });
      }
      if (path.includes('/properties/hurdle-gate') && method === 'PUT') {
        return mockResponse({}, 200);
      }
      return mockResponse({}, 200);
    },
    requestConfluence: async () => mockResponse({ results: [] }, 404),
  };
}

describe('Phase 5: Graduate-Level Rigour (Backtest, Editable Committee Rules, Validation)', () => {
  it('P5-01 & P5-03: all 12 deals carry point-in-time backtest records and unified -25% CVaR default', () => {
    const deals = createPortfolioDemoDeals('CD');
    expect(deals).toHaveLength(12);

    const verdicts: Record<string, number> = {};
    for (const d of deals) {
      expect(d.meta.thresholds.maxCvar5LossPct).toBe(25);
      expect(d.meta.whatHappenedNext).toBeDefined();
      expect(d.meta.whatHappenedNext!.sourceUrl).toMatch(/^https:\/\//);
      expect(d.meta.whatHappenedNext!.summary.length).toBeGreaterThan(20);
      expect(d.meta.whatHappenedNext!.backtestNote.length).toBeGreaterThan(20);
      const v = d.meta.whatHappenedNext!.backtestAlignment;
      verdicts[v] = (verdicts[v] ?? 0) + 1;
    }

    expect(verdicts.hit_blocked).toBe(5);
    expect(verdicts.hit_cleared).toBe(1);
    expect(verdicts.false_alarm).toBe(2);
    expect(verdicts.early_to_call).toBe(4);
    expect(verdicts.missed_risk ?? 0).toBe(0);

    const methodology = readFileSync(
      join(process.cwd(), 'docs/METHODOLOGY.md'),
      'utf8',
    );
    expect(methodology).toContain('## 8. Validation Appendix');
    expect(methodology).toContain('Default committee rules (editable)');
    expect(methodology).toContain('-25%');
  });

  it('P5-03: updateGateThresholds enforces permissions, updates gate + audit chain, and revokes override', async () => {
    const store = new HurdleStore(createMemoryKvs());
    const client = makeTestClient(true);
    const orchestrator = new HurdleOrchestrator({
      store,
      client,
      userClient: client,
    });
    const resolver = createHurdleResolver(orchestrator);

    const call = async (name: string, payload: Record<string, unknown> = {}) => {
      const def = (
        resolver as unknown as {
          functions: Record<string, (req: unknown) => Promise<unknown>>;
        }
      ).functions[name];
      return def({
        payload,
        context: {
          accountId: 'committee-chair',
          moduleKey: 'hurdle-project-page',
          extension: { project: { key: 'CD' } },
        },
      });
    };

    const seeded = (await call('seedDemoWorkspace', {
      projectKey: 'CD',
      includeConfluence: false,
    })) as { ok: boolean };
    expect(seeded.ok).toBe(true);

    // Record override on Mars / Kellanova (55% chance, -36.6% CVaR -> BLOCKED by default)
    await orchestrator.recordCommitteeOverride(
      'deal-mars-k',
      'Strategic snacking platform expansion',
      'committee-chair',
    );

    // Relax thresholds via resolver so Mars / Kellanova clears (minProb=40%, clearProb=50%, maxCvar=45%)
    const res = (await call('updateGateThresholds', {
      thesisId: 'deal-mars-k',
      minHurdleProbability: 0.4,
      driftHurdleProbability: 0.5,
      maxCvar5LossPct: 45,
      minRoicSpreadBps: null,
    })) as {
      ok: boolean;
      bundle: {
        meta: { thresholds: { maxCvar5LossPct: number }; activeOverride?: unknown };
        latest: { gateStatus: string };
        auditTrail: unknown[];
      };
    };

    expect(res.ok).toBe(true);
    expect(res.bundle.meta.thresholds.maxCvar5LossPct).toBe(45);
    expect(res.bundle.meta.activeOverride).toBeUndefined();
    expect(res.bundle.latest.gateStatus).toBe('CLEARED');
    expect(res.bundle.auditTrail.length).toBeGreaterThanOrEqual(3);

    // Verify F-01 permission refusal when user lacks EDIT_ISSUES
    const deniedOrch = new HurdleOrchestrator({
      store,
      client,
      userClient: makeTestClient(false),
    });
    const deniedRes = createHurdleResolver(deniedOrch);
    const deniedFn = (
      deniedRes as unknown as {
        functions: Record<string, (req: unknown) => Promise<unknown>>;
      }
    ).functions['updateGateThresholds'];
    const deniedOut = (await deniedFn({
      payload: { thesisId: 'deal-mars-k', maxCvar5LossPct: 30 },
      context: { accountId: 'readonly-user', extension: { project: { key: 'CD' } } },
    })) as { ok: boolean; error?: string };
    expect(deniedOut.ok).toBe(false);
    expect(deniedOut.error).toMatch(/Permission denied/i);
  });
});
