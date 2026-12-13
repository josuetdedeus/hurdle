import type { APIResponse, RequestInit, Route } from '@forge/api';
import { describe, expect, it } from 'vitest';
import {
  buildHurdleTemplateWorkbookBuffer,
  createHurdleResolver,
  createMemoryKvs,
  HurdleOrchestrator,
  HurdleStore,
  type ProductRequestClient,
} from '../index';

const FIXED_NOW = Date.parse('2026-12-12T00:00:00.000Z');

function mockRes(body: unknown, status: number = 200): APIResponse {
  const isBuf = Buffer.isBuffer(body);
  const textBody = isBuf ? '' : typeof body === 'string' ? body : JSON.stringify(body);
  return {
    ok: status >= 200 && status < 300,
    status,
    statusText: 'OK',
    headers: {
      append: () => {},
      delete: () => {},
      get: () => (isBuf ? 'application/octet-stream' : 'application/json'),
      has: () => true,
      set: () => {},
      forEach: () => {},
    },
    json: async () => JSON.parse(textBody),
    text: async () => textBody,
    arrayBuffer: async () =>
      isBuf
        ? Uint8Array.from(body).buffer
        : new TextEncoder().encode(textBody).buffer,
  };
}

function routeStr(url: Route): string {
  const rec = url as unknown as { value?: string };
  return typeof rec?.value === 'string' ? rec.value : String(url);
}

describe('Problem 8: Full Forge Resolver Contract & Integration Tests', () => {
  it('exercises all 23 Forge Custom UI resolvers end to end including spreadsheet and Confluence import', async () => {
    const templateBuf = await buildHurdleTemplateWorkbookBuffer();
    let issueSeq = 1;
    const issues = new Map<string, Record<string, unknown>>();

    const client: ProductRequestClient = {
      async requestJira(url: Route, init?: RequestInit): Promise<APIResponse> {
        const path = routeStr(url);
        const method = (init?.method ?? 'GET').toUpperCase();

        if (path.startsWith('/rest/api/3/project/search')) {
          return mockRes({ values: [{ id: '1', key: 'CD', name: 'Corp Dev' }] });
        }
        if (path.includes('/issuetypes')) {
          return mockRes({ issueTypes: [{ id: '10002', name: 'Task', subtask: false }] });
        }
        if (path === '/rest/api/3/issue' && method === 'POST') {
          const parsed = JSON.parse(String(init?.body ?? '{}')) as {
            fields?: Record<string, unknown>;
          };
          const key = `CD-${issueSeq++}`;
          issues.set(key, {
            id: String(100 + issueSeq),
            key,
            fields: {
              summary: parsed.fields?.summary ?? key,
              labels: parsed.fields?.labels ?? [],
              status: { name: 'To Do', statusCategory: { key: 'new', name: 'To Do' } },
              updated: new Date(FIXED_NOW).toISOString(),
            },
          });
          return mockRes({ id: String(100 + issueSeq), key }, 201);
        }
        if (path.includes('?fields=attachment')) {
          return mockRes({
            fields: {
              attachment: [
                {
                  id: 'att-101',
                  filename: 'Hurdle-Deal-Template.xlsx',
                  mimeType:
                    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
                  size: templateBuf.length,
                  created: new Date(FIXED_NOW).toISOString(),
                },
              ],
            },
          });
        }
        if (path === '/rest/api/3/attachment/content/att-101') {
          return mockRes(templateBuf, 200);
        }
        if (path.endsWith('/transitions') && method === 'GET') {
          return mockRes({
            transitions: [
              { id: '31', name: 'Done', to: { name: 'Done', statusCategory: { key: 'done' } } },
            ],
          });
        }
        if (path.endsWith('/transitions') && method === 'POST') {
          return mockRes({}, 204);
        }
        if (path.endsWith('/comment') && method === 'POST') {
          return mockRes({ id: 'c-1' }, 201);
        }
        if (path.includes('/properties/hurdle-gate') && method === 'PUT') {
          return mockRes({}, 200);
        }
        if (path.startsWith('/rest/api/3/mypermissions')) {
          return mockRes({
            permissions: {
              BROWSE_PROJECTS: { havePermission: true },
              CREATE_ISSUES: { havePermission: true },
              EDIT_ISSUES: { havePermission: true },
              DELETE_ISSUES: { havePermission: true },
              ADMINISTER_PROJECTS: { havePermission: true },
            },
          });
        }
        const m = path.match(/^\/rest\/api\/3\/issue\/([^/?]+)$/);
        if (m) {
          const key = decodeURIComponent(m[1]);
          if (method === 'GET') {
            return issues.has(key) ? mockRes(issues.get(key)) : mockRes({}, 404);
          }
          if (method === 'DELETE') {
            issues.delete(key);
            return mockRes({}, 204);
          }
        }
        return mockRes({}, 404);
      },
      async requestConfluence(url: Route, init?: RequestInit): Promise<APIResponse> {
        const path = routeStr(url);
        const method = (init?.method ?? 'GET').toUpperCase();
        if (path.startsWith('/wiki/api/v2/spaces')) {
          return mockRes({ results: [{ id: 'sp-1', key: 'CD', name: 'Corp Dev' }] });
        }
        if (path === '/wiki/api/v2/pages' && method === 'POST') {
          return mockRes({ id: '5001', title: 'IC Memo', version: { number: 1 } }, 200);
        }
        if (path.startsWith('/wiki/api/v2/pages/5001') && method === 'GET') {
          return mockRes({
            id: '5001',
            title: 'IC Memo: Target Corp',
            spaceId: 'sp-1',
            version: { number: 1 },
            body: {
              storage: {
                value:
                  '<table><tr><th>Line</th><th>Base</th></tr><tr><td>Deal Name</td><td>Target Corp</td></tr><tr><td>Equity Purchase Price</td><td>$2,500M</td></tr><tr><td>Base Revenue</td><td>$650M</td></tr><tr><td>EBITDA Margin</td><td>31%</td></tr><tr><td>WACC</td><td>9.0%</td></tr></table>',
              },
            },
          });
        }
        if (path.startsWith('/wiki/api/v2/pages/5001') && method === 'DELETE') {
          return mockRes({}, 204);
        }
        if (path === '/wiki/api/v2/footer-comments' && method === 'POST') {
          return mockRes({ id: 'fc-1' }, 201);
        }
        return mockRes({}, 404);
      },
    };

    const store = new HurdleStore(createMemoryKvs());
    const orchestrator = new HurdleOrchestrator({ store, client, nowMs: () => FIXED_NOW });
    const resolver = createHurdleResolver(orchestrator);

    // Invoke registered resolver definitions directly through Resolver's internal map
    const defs = (
      resolver as unknown as {
        functions: Record<
          string,
          (req: { payload?: unknown; context: Record<string, unknown> }) => Promise<unknown>
        >;
      }
    ).functions;

    const ctx = {
      accountId: 'analyst-1',
      moduleKey: 'hurdle-project-page',
      extension: { project: { key: 'CD' } },
    };

    const call = (name: string, payload?: Record<string, unknown>) =>
      defs[name]({ payload, context: ctx });

    // 1. Health & empty bootstrap
    const health = (await call('getHealth')) as { ok: boolean; app: string };
    expect(health.ok).toBe(true);
    expect(health.app).toBe('Hurdle');

    const emptyBoot = (await call('getSiteBootstrap')) as { ok: boolean; theses: unknown[] };
    expect(emptyBoot.ok).toBe(true);
    expect(emptyBoot.theses).toHaveLength(0);

    // 2. Seed demo portfolio
    const seeded = (await call('seedDemoWorkspace', { projectKey: 'CD', includeConfluence: true })) as {
      ok: boolean;
      bundle: { meta: { id: string } };
    };
    expect(seeded.ok).toBe(true);
    const dealId = seeded.bundle.meta.id;

    // 3. listTheses & getThesisBundle
    const listed = (await call('listTheses')) as unknown[];
    expect(listed.length).toBe(12);
    const fetched = (await call('getThesisBundle', { thesisId: dealId })) as {
      ok: boolean;
      bundle: { meta: { id: string } };
    };
    expect(fetched.bundle.meta.id).toBe(dealId);

    // 4. Preview shock, commit shock, update node, refresh Jira, create diligence
    const prev = (await call('runShockPreview', {
      thesisId: dealId,
      shocks: [{ nodeKey: 'wacc', delta: 0.01, mode: 'absolute' }],
    })) as { ok: boolean };
    expect(prev.ok).toBe(true);

    const committed = (await call('commitShock', {
      thesisId: dealId,
      shocks: [{ nodeKey: 'wacc', delta: 0.01, mode: 'absolute' }],
      note: 'Rate sensitivity test',
    })) as { ok: boolean };
    expect(committed.ok).toBe(true);

    const updatedNode = (await call('updateNodeAssumption', {
      thesisId: dealId,
      nodeKey: 'wacc',
      baseValue: 0.095,
      markVerified: true,
    })) as { ok: boolean };
    expect(updatedNode.ok).toBe(true);

    const refreshed = (await call('refreshJiraBindings', {
      thesisId: dealId,
      force: true,
    })) as { ok: boolean };
    expect(refreshed.ok).toBe(true);

    const createdTask = (await call('createAndBindDiligenceTask', {
      thesisId: dealId,
      nodeKey: 'ebitda_margin',
      summary: 'Confirm cloud margin bridge',
      isCritical: false,
    })) as { ok: boolean; issueKey: string };
    expect(createdTask.ok).toBe(true);
    expect(createdTask.issueKey).toMatch(/^CD-/);

    // 5. Audit verify, review diff, mark review, override & clear override
    const audit = (await call('verifyAuditTrail', { thesisId: dealId })) as { valid: boolean };
    expect(audit.valid).toBe(true);
    const diff = (await call('getChangesSinceLastReview', { thesisId: dealId })) as { ok: boolean };
    expect(diff.ok).toBe(true);
    const marked = (await call('markCommitteeReview', { thesisId: dealId })) as { ok: boolean };
    expect(marked.ok).toBe(true);
    const ov = (await call('recordCommitteeOverride', {
      thesisId: dealId,
      reason: 'Committee approved with escrow holdback',
    })) as { ok: boolean };
    expect(ov.ok).toBe(true);
    const cleared = (await call('clearCommitteeOverride', { thesisId: dealId })) as { ok: boolean };
    expect(cleared.ok).toBe(true);

    // 6. Problem 6 intake resolvers: template download, Jira attachments, spreadsheet & Confluence inspect, guided defaults, commit import
    const tpl = (await call('downloadDealTemplate')) as { ok: boolean; filename: string; base64: string };
    expect(tpl.ok).toBe(true);
    expect(tpl.filename).toBe('Hurdle-Deal-Template.xlsx');
    expect(tpl.base64.length).toBeGreaterThan(1000);

    const atts = (await call('listJiraAttachments', { issueKey: 'CD-1' })) as {
      ok: boolean;
      attachments: Array<{ id: string; filename: string }>;
    };
    expect(atts.attachments).toHaveLength(1);

    const inspected = (await call('inspectSpreadsheetAttachment', {
      attachmentId: 'att-101',
      filename: 'Hurdle-Deal-Template.xlsx',
    })) as { ok: boolean; proposal: { mapped: unknown[] } };
    expect(inspected.proposal.mapped.length).toBeGreaterThanOrEqual(15);

    const confInsp = (await call('inspectConfluencePageImport', {
      pageId: 'https://demo.atlassian.net/wiki/spaces/CD/pages/5001',
    })) as { ok: boolean; pageId: string; proposal: { mapped: unknown[] } };
    expect(confInsp.pageId).toBe('5001');
    expect(confInsp.proposal.mapped.length).toBeGreaterThanOrEqual(4);

    const guided = (await call('getGuidedFormDefaults', {
      industryName: 'Drugs (Biotechnology)',
    })) as { ok: boolean; industries: string[]; defaults: { wacc: number } };
    expect(guided.industries.length).toBeGreaterThanOrEqual(90);
    expect(guided.defaults.wacc).toBeCloseTo(0.0849, 4);

    const imported = (await call('commitImportedDeal', {
      projectKey: 'CD',
      sourceFilename: 'Hurdle-Deal-Template.xlsx',
      dealTitle: 'Acme Cloud Security',
      dealCode: 'ACME',
      industryName: 'Software (System & Application)',
      currencySymbol: '$',
      equityPurchasePriceM: 4200,
      netDebtAssumedM: 300,
      baseRevenueM: 1150,
      revCagr: 0.14,
      ebitdaMargin: 0.32,
      wacc: 0.0934,
      savedCells: { equityPurchasePriceM: { sheetName: 'Deal Inputs', cellRef: 'B6' } },
    })) as { ok: boolean; bundle: { meta: { code: string } } };
    expect(imported.ok).toBe(true);
    expect(imported.bundle.meta.code).toBe('ACME');

    // 7. Create from template + reset demo
    const createdTpl = (await call('createThesisFromTemplate', {
      template: 'ev_ebitda_fx',
      projectKey: 'CD',
      title: 'Multiple Target',
      code: 'MULT',
    })) as { ok: boolean };
    expect(createdTpl.ok).toBe(true);

    const reset = (await call('resetDemoWorkspace', { deleteAtlassianArtifacts: true })) as {
      ok: boolean;
      removedThesisIds: string[];
    };
    expect(reset.ok).toBe(true);
    expect(reset.removedThesisIds).toHaveLength(12);
  });
});
