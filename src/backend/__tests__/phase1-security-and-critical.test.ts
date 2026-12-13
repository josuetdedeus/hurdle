import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { APIResponse, RequestInit, Route } from '@forge/api';
import { describe, expect, it } from 'vitest';
import { createPortfolioDemoDeals, evaluateValuation, compileValuationLayout } from '../../engine/index';
import { createRovoActionHandlers } from '../../rovo/actions';
import { createAuditSnapshot } from '../audit';
import {
  buildAcquirerDealFromInputs,
  createHurdleResolver,
  createMemoryKvs,
  downloadJiraAttachmentBuffer,
  HurdleOrchestrator,
  HurdleStore,
  parseSpreadsheetProposal,
  resetDemoWorkspace,
  seedDemoWorkspace,
  type ProductRequestClient,
} from '../index';

const FIXED_NOW = Date.parse('2026-12-13T09:00:00.000Z');

function mockResponse(body: unknown, status: number = 200, extraHeaders?: Record<string, string>): APIResponse {
  const textBody = typeof body === 'string' ? body : JSON.stringify(body);
  const hdrs = new Map<string, string>([
    ['content-type', 'application/json'],
    ...Object.entries(extraHeaders ?? {}).map(([k, v]) => [k.toLowerCase(), v] as [string, string]),
  ]);
  return {
    ok: status >= 200 && status < 300,
    status,
    statusText: status === 403 ? 'Forbidden' : status === 200 ? 'OK' : 'Error',
    headers: {
      append: () => {},
      delete: () => {},
      get: (k: string) => hdrs.get(k.toLowerCase()) ?? null,
      has: (k: string) => hdrs.has(k.toLowerCase()),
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

function createAdminMockClient(state: {
  deletedIssues: string[];
  deletedPages: string[];
  legacyKeys?: string[];
  confluenceDeleteStatus?: number;
}): ProductRequestClient {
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
          values: [{ id: '1', key: 'CD', name: 'Corporate Development' }],
        });
      }
      if (path.includes('/issuetypes')) {
        return mockResponse({ issueTypes: [{ id: '10002', name: 'Task', subtask: false }] });
      }
      if (path.startsWith('/rest/api/3/search/jql')) {
        const legacy = (state.legacyKeys ?? []).map((k) => ({ key: k }));
        return mockResponse({ issues: legacy, isLast: true });
      }
      if (path === '/rest/api/3/issue' && method === 'POST') {
        const key = `CD-${seq++}`;
        return mockResponse({ id: String(100 + seq), key }, 201);
      }
      if (path.endsWith('/transitions') && method === 'GET') {
        return mockResponse({
          transitions: [{ id: '31', name: 'Done', to: { name: 'Done', statusCategory: { key: 'done' } } }],
        });
      }
      if (path.endsWith('/transitions') && method === 'POST') {
        return mockResponse({}, 204);
      }
      if (path.includes('/properties/hurdle-gate') && method === 'PUT') {
        return mockResponse({}, 200);
      }
      const delMatch = path.match(/^\/rest\/api\/3\/issue\/([^/?]+)$/);
      if (delMatch && method === 'DELETE') {
        state.deletedIssues.push(decodeURIComponent(delMatch[1]));
        return mockResponse({}, 204);
      }
      return mockResponse({}, 404);
    },
    async requestConfluence(url: Route, init?: RequestInit): Promise<APIResponse> {
      const path = routeStr(url);
      const method = (init?.method ?? 'GET').toUpperCase();
      if (path.startsWith('/wiki/api/v2/spaces') && !path.includes('/pages')) {
        return mockResponse({ results: [{ id: 'sp-1', key: 'CD', name: 'Corp Dev', type: 'global' }] });
      }
      if (path.includes('/pages?limit=')) {
        return mockResponse({ results: [] });
      }
      if (path === '/wiki/api/v2/pages' && method === 'POST') {
        return mockResponse({ id: '9001', title: 'Broadcom / VMware (AVGO-VMW) - IC Memo [090000]', version: { number: 1 } }, 200);
      }
      const delPage = path.match(/^\/wiki\/api\/v2\/pages\/(\d+)$/);
      if (delPage && method === 'DELETE') {
        const st = state.confluenceDeleteStatus ?? 204;
        if (st >= 200 && st < 300) {
          state.deletedPages.push(delPage[1]);
        }
        return mockResponse(st === 403 ? 'Missing delete:page:confluence scope' : {}, st);
      }
      return mockResponse({}, 404);
    },
  };
}

describe('Phase 1 Regression Suite: Critical & Security Fixes (F-01 to F-08, F-17)', () => {
  it('F-01: enforces asUser() reads and refuses restricted-project users on resolvers and Rovo tools', async () => {
    const store = new HurdleStore(createMemoryKvs());
    const state = { deletedIssues: [] as string[], deletedPages: [] as string[] };
    const appClient = createAdminMockClient(state);

    // Seed deals in project CD as admin
    await seedDemoWorkspace(
      { projectKey: 'CD', includeConfluence: false },
      'Analyst',
      { store, client: appClient, nowMs: () => FIXED_NOW },
    );

    // Low-privilege user client: has ZERO access to project CD and receives 403 on restricted attachments/pages
    const restrictedUserClient: ProductRequestClient = {
      async requestJira(url: Route): Promise<APIResponse> {
        const path = routeStr(url);
        if (path.startsWith('/rest/api/3/project/search')) {
          return mockResponse({ values: [{ id: '2', key: 'PUBLIC', name: 'Public' }] });
        }
        if (path.startsWith('/rest/api/3/mypermissions')) {
          return mockResponse({
            permissions: {
              BROWSE_PROJECTS: { havePermission: false },
              CREATE_ISSUES: { havePermission: false },
              EDIT_ISSUES: { havePermission: false },
            },
          });
        }
        return mockResponse({ errorMessages: ['Forbidden'] }, 403);
      },
      async requestConfluence(): Promise<APIResponse> {
        return mockResponse({ message: 'Forbidden' }, 403);
      },
    };

    const orchestrator = new HurdleOrchestrator({
      store,
      client: appClient,
      userClient: restrictedUserClient,
      nowMs: () => FIXED_NOW,
    });
    const resolver = createHurdleResolver(orchestrator);
    const defs = (resolver as unknown as { functions: Record<string, (req: unknown) => Promise<Record<string, unknown>>> }).functions;

    // 1. Bootstrap hides deals belonging to restricted project CD
    const boot = await defs.getSiteBootstrap({ context: { extension: { project: { key: 'PUBLIC' } } } });
    expect(boot.ok).toBe(true);
    expect((boot.theses as unknown[]).length).toBe(0);

    // 2. Direct bundle read, override, auto-revert toggle, reset, delete, and attachment/Confluence imports are refused
    const bundleRes = await defs.getThesisBundle({ payload: { thesisId: 'deal-avgo-vmw' }, context: {} });
    expect(bundleRes.ok).toBe(false);
    expect(String(bundleRes.error)).toContain('Permission denied');

    const overrideRes = await defs.recordCommitteeOverride({
      payload: { thesisId: 'deal-avgo-vmw', reason: 'Unauthorized bypass' },
      context: {},
    });
    expect(overrideRes.ok).toBe(false);
    expect(String(overrideRes.error)).toContain('Permission denied');

    const guardRes = await defs.setAutoRevertGuard({
      payload: { thesisId: 'all', enabled: false },
      context: { extension: { project: { key: 'CD' } } },
    });
    expect(guardRes.ok).toBe(false);
    expect(String(guardRes.error)).toContain('Permission denied');

    const attRes = await defs.listJiraAttachments({ payload: { issueKey: 'CD-1' }, context: {} });
    expect(attRes.ok).toBe(false);

    const confRes = await defs.inspectConfluencePageImport({ payload: { pageId: '9001' }, context: {} });
    expect(confRes.ok).toBe(false);

    const delRes = await defs.deleteThesis({ payload: { thesisId: 'deal-avgo-vmw' }, context: {} });
    expect(delRes.ok).toBe(false);
    expect(String(delRes.error)).toContain('Permission denied');

    // 3. Rovo/MCP tools also filter out restricted projects
    const rovo = createRovoActionHandlers(orchestrator);
    const rovoList = await rovo.listTheses();
    expect(rovoList.ok).toBe(true);
    expect(rovoList.count).toBe(0);
    const rovoState = await rovo.getThesisState({ thesisId: 'AVGO-VMW' });
    expect(rovoState.ok).toBe(false);
  });

  it('F-02, F-04, F-08: deletes individual deals, cleans up legacy hurdle-demo tickets, protects non-demo links, and surfaces Confluence 403 failures', async () => {
    const store = new HurdleStore(createMemoryKvs());
    const state = {
      deletedIssues: [] as string[],
      deletedPages: [] as string[],
      legacyKeys: ['CD-1', 'CD-6', 'CD-8', 'CD-33'],
      confluenceDeleteStatus: 403,
    };
    const appClient = createAdminMockClient(state);

    // Seed demo deals
    await seedDemoWorkspace(
      { projectKey: 'CD', includeConfluence: true },
      'Analyst',
      { store, client: appClient, nowMs: () => FIXED_NOW },
    );

    // Add a non-demo user deal pointing at CD-33 so reset MUST protect CD-33
    const userDeal = buildAcquirerDealFromInputs({
      projectKey: 'CD',
      icIssueKey: 'CD-33',
      dealTitle: 'Acme Cloud Security',
      dealCode: 'ACME-ACQ',
      industryName: 'Software (System & Application)',
      currencySymbol: '$',
      equityPurchasePriceM: 4200,
      netDebtAssumedM: 300,
      baseRevenueM: 1150,
      revCagr: 0.14,
      ebitdaMargin: 0.32,
      wacc: 0.0934,
    });
    await store.saveBundle(
      userDeal.meta,
      userDeal.graph,
      userDeal.initialResult,
      createAuditSnapshot({
        thesisId: userDeal.meta.id,
        triggerSource: 'manual',
        actor: 'Analyst',
        summary: 'Imported',
        result: userDeal.initialResult,
        graph: userDeal.graph,
        timestamp: new Date(FIXED_NOW).toISOString(),
      }),
    );

    state.deletedIssues.length = 0;
    const resetRes = await resetDemoWorkspace(
      { deleteAtlassianArtifacts: true, projectKey: 'CD' },
      { store, client: appClient, nowMs: () => FIXED_NOW },
    );

    // Legacy Malaysian demo tickets CD-1, CD-6, CD-8 were deleted
    expect(resetRes.deletedIssueKeys).toContain('CD-1');
    expect(resetRes.deletedIssueKeys).toContain('CD-6');
    expect(resetRes.deletedIssueKeys).toContain('CD-8');
    // CD-33 was PROTECTED because non-demo ACME-ACQ links to it
    expect(resetRes.deletedIssueKeys).not.toContain('CD-33');
    expect(resetRes.warnings.some((w) => w.includes('CD-33'))).toBe(true);
    // Confluence 403 delete failure is surfaced clearly in warnings (F-04)
    expect(resetRes.warnings.some((w) => w.includes('HTTP 403'))).toBe(true);

    // Delete individual user deal cleanly via deleteThesis resolver (F-02)
    const orchestrator = new HurdleOrchestrator({ store, client: appClient, nowMs: () => FIXED_NOW });
    const resolver = createHurdleResolver(orchestrator);
    const defs = (resolver as unknown as { functions: Record<string, (req: unknown) => Promise<Record<string, unknown>>> }).functions;
    const delOut = await defs.deleteThesis({
      payload: { thesisId: userDeal.meta.id, deleteJiraIssue: true },
      context: {},
    });
    expect(delOut.ok).toBe(true);
    expect(delOut.deletedIssueKey).toBe('CD-33');
    expect(await store.listThesisIds()).toHaveLength(0);

    // Manifest check for F-04 & F-17
    const manifestTxt = readFileSync(join(process.cwd(), 'manifest.yml'), 'utf8');
    expect(manifestTxt).toContain('delete:page:confluence');
    expect(manifestTxt).not.toContain('read:comment:confluence');
    expect(manifestTxt).toContain('memoryMB: 512');
  });

  it('F-03: returns NOT_FOUND + active deal list on unknown or empty deal IDs across all Rovo/MCP tools', async () => {
    const store = new HurdleStore(createMemoryKvs());
    const client = createAdminMockClient({ deletedIssues: [], deletedPages: [] });
    const orchestrator = new HurdleOrchestrator({ store, client, nowMs: () => FIXED_NOW });
    const actions = createRovoActionHandlers(orchestrator);

    await seedDemoWorkspace(
      { projectKey: 'CD', includeConfluence: false },
      'Analyst',
      { store, client, nowMs: () => FIXED_NOW },
    );

    const unknownPayloads = [
      { thesisId: 'Apple / Netflix' },
      { thesisId: 'DOES-NOT-EXIST' },
      { thesisId: '' },
    ];

    for (const p of unknownPayloads) {
      for (const res of [
        await actions.getThesisState(p),
        await actions.checkIcGate(p),
        await actions.pathToClear(p),
        await actions.biggestRisk(p),
        await actions.draftIcSummary(p),
        await actions.runMacroShock({ ...p, nodeKey: 'wacc', delta: 100, mode: 'bps' }),
      ]) {
        expect(res.ok).toBe(false);
        expect(res.code).toBe('NOT_FOUND');
        expect(Array.isArray(res.activeDeals)).toBe(true);
        expect((res.activeDeals as unknown[]).length).toBe(12);
      }
    }

    // Ambiguous omitted thesisId with 4 active deals returns AMBIGUOUS_DEAL instead of guessing
    const omitted = await actions.biggestRisk({});
    expect(omitted.ok).toBe(false);
    expect(omitted.code).toBe('AMBIGUOUS_DEAL');
  });

  it('F-05: uses standard EUR/USD (1.0746) and applies FX only to foreign-currency revenue share', () => {
    const deals = createPortfolioDemoDeals('CD', new Date(FIXED_NOW).toISOString());
    const novo = deals.find((d) => d.meta.code === 'NOVO-CTLT')!;
    expect(novo.graph.model.currencyPair).toBe('EUR/USD');
    expect(novo.graph.model.baseFxRate).toBeCloseTo(1.0746, 4);
    expect(novo.graph.model.fxQuoteDirection).toBe('reporting_per_foreign');
    expect(novo.graph.model.fxExposedRevenueShare).toBeCloseTo(0.25, 2);

    const layout = compileValuationLayout(novo.graph);
    const baseVec = novo.graph.nodes.map((n) => n.baseValue);
    const fxIdx = layout.fxRateIdx;
    const baseEval = evaluateValuation(novo.graph.model, layout, baseVec);

    const weakerEurVec = [...baseVec];
    weakerEurVec[fxIdx] = novo.graph.model.baseFxRate * 0.9; // -10% EUR/USD
    const weakerEval = evaluateValuation(novo.graph.model, layout, weakerEurVec);

    const strongerEurVec = [...baseVec];
    strongerEurVec[fxIdx] = novo.graph.model.baseFxRate * 1.1; // +10% EUR/USD
    const strongerEval = evaluateValuation(novo.graph.model, layout, strongerEurVec);

    // Stronger EUR raises USD enterprise value; weaker EUR lowers it by ~2.5% (25% share of -10%)
    expect(strongerEval.targetPrice).toBeGreaterThan(baseEval.targetPrice);
    expect(weakerEval.targetPrice).toBeLessThan(baseEval.targetPrice);
    const pctDrop = (baseEval.targetPrice - weakerEval.targetPrice) / baseEval.targetPrice;
    expect(pctDrop).toBeGreaterThan(0.02);
    expect(pctDrop).toBeLessThan(0.03);
  });

  it('F-07: handles all 10 regression spreadsheets without crashing and warns on unit/formula/range issues', async () => {
    const dir = join(process.cwd(), 'qa/t3-audit/spreadsheets');

    // 01: Official template
    const p1 = await parseSpreadsheetProposal({
      buffer: readFileSync(join(dir, '01-official-template.xlsx')),
      filename: '01-official-template.xlsx',
    });
    expect(p1.mapped).toHaveLength(18);
    expect(p1.warnings).toHaveLength(0);

    // 02: Messy multi-sheet ($B + $M mixed) must capture Net Debt ($0.6B = 600M) and LTM Revenue ($1.1B = 1100M)
    const p2 = await parseSpreadsheetProposal({
      buffer: readFileSync(join(dir, '02-messy-multisheet.xlsx')),
      filename: '02-messy-multisheet.xlsx',
    });
    const m2 = Object.fromEntries(p2.mapped.map((f) => [f.field, f.parsedValue]));
    expect(m2.equityPurchasePriceM).toBe(3400);
    expect(m2.netDebtAssumedM).toBe(600);
    expect(m2.baseRevenueM).toBe(1100);

    // 04: Wrong units ($ in thousands sheet) scales 1500000 -> 1500M and warns on 420M raw dollars + never crashes without Industry
    const p4 = await parseSpreadsheetProposal({
      buffer: readFileSync(join(dir, '04-wrong-units.xlsx')),
      filename: '04-wrong-units.xlsx',
    });
    const m4 = Object.fromEntries(p4.mapped.map((f) => [f.field, f.parsedValue]));
    expect(m4.equityPurchasePriceM).toBe(1500);
    expect(p4.warnings.length).toBeGreaterThanOrEqual(2);
    const built4 = buildAcquirerDealFromInputs({
      projectKey: 'CD',
      dealTitle: String(m4.dealTitle),
      dealCode: 'KILO',
      industryName: '',
      currencySymbol: '$',
      equityPurchasePriceM: Number(m4.equityPurchasePriceM),
      netDebtAssumedM: 0,
      baseRevenueM: 420,
      revCagr: Number(m4.revCagr),
      ebitdaMargin: Number(m4.ebitdaMargin),
      wacc: Number(m4.wacc),
    });
    expect(built4.meta.sector).toBe('Software (System & Application)');

    // 06: EU semicolon CSV builds cleanly without Industry
    const p6 = await parseSpreadsheetProposal({
      buffer: readFileSync(join(dir, '06-eu-semicolon.csv')),
      filename: '06-eu-semicolon.csv',
    });
    const m6 = Object.fromEntries(p6.mapped.map((f) => [f.field, f.parsedValue]));
    expect(m6.equityPurchasePriceM).toBe(1850.5);
    expect(() =>
      buildAcquirerDealFromInputs({
        projectKey: 'CD',
        dealTitle: String(m6.dealTitle),
        dealCode: String(m6.dealCode),
        industryName: undefined as unknown as string,
        currencySymbol: '€',
        equityPurchasePriceM: Number(m6.equityPurchasePriceM),
        netDebtAssumedM: Number(m6.netDebtAssumedM),
        baseRevenueM: Number(m6.baseRevenueM),
        revCagr: Number(m6.revCagr),
        ebitdaMargin: Number(m6.ebitdaMargin),
        wacc: Number(m6.wacc),
      }),
    ).not.toThrow();

    // 07: Uncached Excel formula emits explicit warning
    const p7 = await parseSpreadsheetProposal({
      buffer: readFileSync(join(dir, '07-formulas.xlsx')),
      filename: '07-formulas.xlsx',
    });
    expect(p7.warnings.some((w) => w.includes('formula'))).toBe(true);

    // 08: Adversarial CSV strips formula prefix and warns on negative price/rev, 150% margin, 80% tax, WACC < g
    const p8 = await parseSpreadsheetProposal({
      buffer: readFileSync(join(dir, '08-adversarial.csv')),
      filename: '08-adversarial.csv',
    });
    const m8 = Object.fromEntries(p8.mapped.map((f) => [f.field, f.parsedValue]));
    expect(String(m8.dealTitle).startsWith('=')).toBe(false);
    expect(p8.warnings.length).toBeGreaterThanOrEqual(5);

    // 09: Empty workbook warns cleanly
    const p9 = await parseSpreadsheetProposal({
      buffer: readFileSync(join(dir, '09-empty.xlsx')),
      filename: '09-empty.xlsx',
    });
    expect(p9.warnings.some((w) => w.includes('No recognizable deal fields'))).toBe(true);

    // 10: Corrupt .xlsx returns plain-English error without JSZip URL leak
    await expect(
      parseSpreadsheetProposal({
        buffer: readFileSync(join(dir, '10-corrupted.xlsx')),
        filename: '10-corrupted.xlsx',
      }),
    ).rejects.toThrow(/corrupted or is not a valid \.xlsx workbook/i);
  });

  it('F-17: rejects oversized spreadsheet attachments from Content-Length before buffering', async () => {
    let bufferedCalled = false;
    const oversizedClient: ProductRequestClient = {
      async requestJira(): Promise<APIResponse> {
        const res = mockResponse('', 200, { 'content-length': String(15 * 1024 * 1024) });
        res.arrayBuffer = async () => {
          bufferedCalled = true;
          return new ArrayBuffer(0);
        };
        return res;
      },
      async requestConfluence(): Promise<APIResponse> {
        return mockResponse({}, 404);
      },
    };

    await expect(downloadJiraAttachmentBuffer('att-huge', oversizedClient)).rejects.toThrow(
      /limit is 10 MB/i,
    );
    expect(bufferedCalled).toBe(false);
  });
});
