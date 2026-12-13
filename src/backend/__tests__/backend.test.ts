import type { APIResponse, RequestInit, Route } from '@forge/api';
import { describe, expect, it } from 'vitest';
import {
  createDemoThesis,
  DEFAULT_DEGREES_OF_FREEDOM,
  DEFAULT_SIMULATION_SEED,
  DEFAULT_SIMULATION_TRIALS,
  runSimulation,
} from '../../engine/index';
import {
  buildConfluenceMemoXhtml,
  canonicalizeJson,
  classifyJiraIssueState,
  createAuditSnapshot,
  createMemoryKvs,
  discoverConfluenceSpaces,
  discoverCreateIssueTypeId,
  HurdleOrchestrator,
  HurdleStore,
  parseConfluenceAssumptionTable,
  resetDemoWorkspace,
  seedDemoWorkspace,
  STORAGE_KEYS,
  validateDealApprovalTransition,
  verifyAuditChain,
  type ProductRequestClient,
} from '../index';

const FIXED_NOW = Date.parse('2026-12-11T08:00:00.000Z');

function mockResponse(body: unknown, status: number = 200): APIResponse {
  const textBody = typeof body === 'string' ? body : JSON.stringify(body);
  return {
    ok: status >= 200 && status < 300,
    status,
    statusText: status === 200 || status === 201 ? 'OK' : 'Error',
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

function routeToString(url: Route): string {
  const rec = url as unknown as { value?: string };
  return typeof rec?.value === 'string' ? rec.value : String(url);
}

interface MockSiteState {
  projects: Array<{ id: string; key: string; name: string }>;
  issues: Map<string, Record<string, unknown>>;
  comments: Array<{ issueKey: string; body: unknown }>;
  properties: Map<string, unknown>;
  pages: Map<
    string,
    { id: string; title: string; spaceId: string; version: number; value: string }
  >;
  footerComments: Array<{ pageId: string; value: string }>;
  confluenceEnabled: boolean;
  createmetaBroken?: boolean;
  nextIssueSeq: number;
  nextPageSeq: number;
}

function createMockSiteClient(opts: {
  projectKey?: string;
  confluenceEnabled?: boolean;
  createmetaBroken?: boolean;
} = {}): { client: ProductRequestClient; state: MockSiteState } {
  const projectKey = opts.projectKey ?? 'FIN';
  const state: MockSiteState = {
    projects: [{ id: '10001', key: projectKey, name: 'Institutional Finance' }],
    issues: new Map(),
    comments: [],
    properties: new Map(),
    pages: new Map(),
    footerComments: [],
    confluenceEnabled: opts.confluenceEnabled ?? true,
    createmetaBroken: opts.createmetaBroken ?? false,
    nextIssueSeq: 1,
    nextPageSeq: 500,
  };

  const client: ProductRequestClient = {
    async requestJira(url: Route, init?: RequestInit): Promise<APIResponse> {
      const path = routeToString(url);
      const method = (init?.method ?? 'GET').toUpperCase();

      if (path.startsWith('/rest/api/3/project/search')) {
        return mockResponse({ values: state.projects });
      }

      if (path.includes('/rest/api/3/issue/createmeta/')) {
        if (state.createmetaBroken) {
          return mockResponse({ error: 'Not found' }, 404);
        }
        return mockResponse({
          issueTypes: [
            { id: '10003', name: 'Subtask', subtask: true },
            { id: '10002', name: 'Task', subtask: false },
          ],
        });
      }

      if (path.startsWith('/rest/api/3/project/')) {
        return mockResponse({
          id: '10001',
          key: projectKey,
          issueTypes: [{ id: '10009', name: 'Story', subtask: false }],
        });
      }

      if (path === '/rest/api/3/issue' && method === 'POST') {
        const parsed = JSON.parse(String(init?.body ?? '{}')) as {
          fields: {
            project: { key: string };
            summary: string;
            labels?: string[];
          };
        };
        const key = `${parsed.fields.project.key}-${state.nextIssueSeq++}`;
        state.issues.set(key, {
          id: String(1000 + state.nextIssueSeq),
          key,
          fields: {
            summary: parsed.fields.summary,
            labels: parsed.fields.labels ?? [],
            status: {
              name: 'To Do',
              statusCategory: { key: 'new', name: 'To Do' },
            },
            updated: new Date(FIXED_NOW).toISOString(),
          },
        });
        return mockResponse({ id: String(1000 + state.nextIssueSeq), key }, 201);
      }

      const transitionsMatch = path.match(
        /^\/rest\/api\/3\/issue\/([^/]+)\/transitions$/,
      );
      if (transitionsMatch) {
        const issueKey = decodeURIComponent(transitionsMatch[1]);
        if (method === 'GET') {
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
        if (method === 'POST') {
          const issue = state.issues.get(issueKey);
          if (issue) {
            const fields = issue.fields as Record<string, unknown>;
            fields.status = {
              name: 'Done',
              statusCategory: { key: 'done', name: 'Done' },
            };
          }
          return mockResponse({}, 204);
        }
      }

      const propMatch = path.match(
        /^\/rest\/api\/3\/issue\/([^/]+)\/properties\/([^/]+)$/,
      );
      if (propMatch && method === 'PUT') {
        const issueKey = decodeURIComponent(propMatch[1]);
        const propKey = decodeURIComponent(propMatch[2]);
        state.properties.set(`${issueKey}:${propKey}`, JSON.parse(String(init?.body ?? '{}')));
        return mockResponse({}, 200);
      }

      const commentMatch = path.match(
        /^\/rest\/api\/3\/issue\/([^/]+)\/comment$/,
      );
      if (commentMatch && method === 'POST') {
        const issueKey = decodeURIComponent(commentMatch[1]);
        const parsed = JSON.parse(String(init?.body ?? '{}')) as {
          body: unknown;
        };
        state.comments.push({ issueKey, body: parsed.body });
        return mockResponse({ id: `c-${state.comments.length}` }, 201);
      }

      const issueMatch = path.match(/^\/rest\/api\/3\/issue\/([^/]+)$/);
      if (issueMatch) {
        const issueKey = decodeURIComponent(issueMatch[1]);
        if (method === 'GET') {
          const found = state.issues.get(issueKey);
          return found ? mockResponse(found) : mockResponse({}, 404);
        }
        if (method === 'DELETE') {
          const existed = state.issues.delete(issueKey);
          return mockResponse({}, existed ? 204 : 404);
        }
      }

      return mockResponse({ error: `Unhandled Jira route: ${method} ${path}` }, 404);
    },

    async requestConfluence(
      url: Route,
      init?: RequestInit,
    ): Promise<APIResponse> {
      if (!state.confluenceEnabled) {
        throw new Error('ProductEndpointNotAllowedError: Confluence not installed');
      }

      const path = routeToString(url);
      const method = (init?.method ?? 'GET').toUpperCase();

      if (path.startsWith('/wiki/api/v2/spaces')) {
        return mockResponse({
          results: [
            { id: 'sp-1', key: 'IC', name: 'Investment Committee', type: 'global' },
          ],
        });
      }

      if (path === '/wiki/api/v2/footer-comments' && method === 'POST') {
        const parsed = JSON.parse(String(init?.body ?? '{}')) as {
          pageId: string;
          body: { value: string };
        };
        state.footerComments.push({ pageId: parsed.pageId, value: parsed.body.value });
        return mockResponse({ id: `fc-${state.footerComments.length}` }, 201);
      }

      if (path === '/wiki/api/v2/pages' && method === 'POST') {
        const parsed = JSON.parse(String(init?.body ?? '{}')) as {
          spaceId: string;
          title: string;
          body: { value: string };
        };
        const id = String(state.nextPageSeq++);
        state.pages.set(id, {
          id,
          title: parsed.title,
          spaceId: parsed.spaceId,
          version: 1,
          value: parsed.body.value,
        });
        return mockResponse({ id, title: parsed.title, spaceId: parsed.spaceId }, 200);
      }

      const pageMatch = path.match(/^\/wiki\/api\/v2\/pages\/([^?]+)/);
      if (pageMatch) {
        const pageId = decodeURIComponent(pageMatch[1]);
        const existing = state.pages.get(pageId);
        if (method === 'GET') {
          if (!existing) return mockResponse({}, 404);
          return mockResponse({
            id: existing.id,
            title: existing.title,
            spaceId: existing.spaceId,
            version: { number: existing.version },
            body: { storage: { value: existing.value } },
          });
        }
        if (method === 'PUT') {
          if (!existing) return mockResponse({}, 404);
          const parsed = JSON.parse(String(init?.body ?? '{}')) as {
            title: string;
            body: { value: string };
            version: { number: number };
          };
          existing.title = parsed.title;
          existing.value = parsed.body.value;
          existing.version = parsed.version.number;
          return mockResponse({ id: pageId, version: { number: existing.version } });
        }
        if (method === 'DELETE') {
          const deleted = state.pages.delete(pageId);
          return mockResponse({}, deleted ? 204 : 404);
        }
      }

      return mockResponse({ error: `Unhandled Confluence route: ${method} ${path}` }, 404);
    },
  };

  return { client, state };
}

describe('Chapter 3: Atlassian Backbone Verification Suite', () => {
  it('enforces deterministic canonical JSON and detects tampering in SHA-256 audit chains', () => {
    expect(canonicalizeJson({ b: 2, a: { y: 1, x: 0 } })).toBe(
      canonicalizeJson({ a: { x: 0, y: 1 }, b: 2 }),
    );

    const { meta, graph } = createDemoThesis(
      'FIN',
      new Date(FIXED_NOW).toISOString(),
    );
    const res1 = runSimulation(
      meta,
      graph,
      {
        trials: DEFAULT_SIMULATION_TRIALS,
        degreesOfFreedom: DEFAULT_DEGREES_OF_FREEDOM,
        seed: DEFAULT_SIMULATION_SEED,
        shocks: [],
        triggerSource: 'demo_seed',
      },
      FIXED_NOW,
    );
    const res2 = runSimulation(
      meta,
      graph,
      {
        trials: DEFAULT_SIMULATION_TRIALS,
        degreesOfFreedom: DEFAULT_DEGREES_OF_FREEDOM,
        seed: DEFAULT_SIMULATION_SEED,
        shocks: [{ nodeKey: 'fx_rate', delta: 6, mode: 'relative_pct' }],
        triggerSource: 'shock_lab',
      },
      FIXED_NOW + 60_000,
    );

    const s1 = createAuditSnapshot({
      thesisId: meta.id,
      result: res1,
      triggerSource: 'demo_seed',
      actor: 'analyst-1',
      summary: 'Genesis baseline',
    });
    const s2 = createAuditSnapshot({
      thesisId: meta.id,
      result: res2,
      previousSnapshot: s1,
      triggerSource: 'shock_lab',
      actor: 'analyst-1',
      summary: 'Applied FX +6%',
    });

    const verified = verifyAuditChain([s1, s2]);
    expect(verified.valid).toBe(true);
    expect(verified.checkedCount).toBe(2);
    expect(verified.headHash).toBe(s2.hash);

    // Tamper with a single metric in snapshot #1 and confirm chain catches it
    const tampered = [{ ...s1, cvar5UpsidePct: 99.9 }, s2];
    const checkTampered = verifyAuditChain(tampered);
    expect(checkTampered.valid).toBe(false);
    expect(checkTampered.brokenAtSequence).toBe(1);
    expect(checkTampered.reason).toContain('Tampering detected');
  });

  it('partitions Forge KVS well below 240 KiB and rejects oversized payloads', async () => {
    const mem = createMemoryKvs();
    const store = new HurdleStore(mem);
    const { meta, graph } = createDemoThesis(
      'FIN',
      new Date(FIXED_NOW).toISOString(),
    );
    const result = runSimulation(
      meta,
      graph,
      {
        trials: DEFAULT_SIMULATION_TRIALS,
        degreesOfFreedom: DEFAULT_DEGREES_OF_FREEDOM,
        seed: DEFAULT_SIMULATION_SEED,
        triggerSource: 'demo_seed',
      },
      FIXED_NOW,
    );
    const audit = createAuditSnapshot({
      thesisId: meta.id,
      result,
      triggerSource: 'demo_seed',
      actor: 'tester',
      summary: 'Seed',
    });

    await store.saveBundle(meta, graph, result, audit);
    expect(await store.findThesisIdByIssue('FIN-2')).toBe(meta.id);

    const keys = mem.dumpKeys();
    expect(keys).toContain(STORAGE_KEYS.thesisMeta(meta.id));
    expect(keys).toContain(STORAGE_KEYS.thesisGraph(meta.id));
    expect(keys).toContain(STORAGE_KEYS.thesisLatest(meta.id));
    expect(keys).toContain(STORAGE_KEYS.thesisAuditHead(meta.id));
    expect(keys).toContain(STORAGE_KEYS.thesisAuditEntry(meta.id, 1));

    // Confirm latest simulation partition stays tiny (< 30 KiB)
    const latestBytes = Buffer.byteLength(JSON.stringify(result), 'utf8');
    expect(latestBytes).toBeLessThan(30 * 1024);

    // Oversized value (> 240 KiB) throws cleanly
    await expect(
      mem.set('test:oversized', { blob: 'x'.repeat(250 * 1024) }),
    ).rejects.toThrow(/240 KiB/);
  });

  it('classifies native Jira Flagged custom fields, labels, overdue dates, and done states accurately', () => {
    const nativeFlagged = classifyJiraIssueState(
      {
        key: 'FIN-5',
        fields: {
          summary: 'Verify Customer Contracts',
          status: { name: 'In Progress', statusCategory: { key: 'indeterminate' } },
          customfield_10021: [{ id: '10019', value: 'Impediment' }],
        },
      },
      FIXED_NOW,
    );
    expect(nativeFlagged.diligenceState).toBe('flagged');
    expect(nativeFlagged.varianceMultiplier).toBe(2.0);
    expect(nativeFlagged.flaggedReason).toContain('Impediment');

    const labelFlagged = classifyJiraIssueState(
      {
        key: 'FIN-6',
        fields: {
          summary: 'Check FX Hedge',
          labels: ['hurdle-diligence', 'Flagged'],
          status: { name: 'In Progress', statusCategory: { key: 'indeterminate' } },
        },
      },
      FIXED_NOW,
    );
    expect(labelFlagged.diligenceState).toBe('flagged');

    const overdue = classifyJiraIssueState(
      {
        key: 'FIN-7',
        fields: {
          summary: 'Supplier Audit',
          duedate: '2026-12-01',
          status: { name: 'In Progress', statusCategory: { key: 'indeterminate' } },
        },
      },
      FIXED_NOW,
    );
    expect(overdue.diligenceState).toBe('overdue');
    expect(overdue.varianceMultiplier).toBe(1.5);

    const verified = classifyJiraIssueState(
      {
        key: 'FIN-8',
        fields: {
          summary: 'Fab Utilization Check',
          status: { name: 'Done', statusCategory: { key: 'done' } },
        },
      },
      FIXED_NOW,
    );
    expect(verified.diligenceState).toBe('verified');
    expect(verified.varianceMultiplier).toBe(1.0);
  });

  it('falls back to project issueTypes when Jira createmeta returns 404', async () => {
    const { client } = createMockSiteClient({
      projectKey: 'FIN',
      createmetaBroken: true,
    });
    const issueTypeId = await discoverCreateIssueTypeId('FIN', client);
    expect(issueTypeId).toBe('10009');
  });

  it('round-trips Confluence XHTML assumption tables and parses freeform analyst tables', () => {
    const { meta, graph } = createDemoThesis(
      'FIN',
      new Date(FIXED_NOW).toISOString(),
    );
    const result = runSimulation(
      meta,
      graph,
      {
        trials: DEFAULT_SIMULATION_TRIALS,
        degreesOfFreedom: DEFAULT_DEGREES_OF_FREEDOM,
        seed: DEFAULT_SIMULATION_SEED,
        triggerSource: 'demo_seed',
      },
      FIXED_NOW,
    );
    const xhtml = buildConfluenceMemoXhtml(
      { meta, graph, latest: result, auditTrail: [] },
      'abcdef1234567890',
    );

    const parsed = parseConfluenceAssumptionTable(xhtml);
    expect(parsed.rows.length).toBe(graph.nodes.length);

    const waccRow = parsed.rows.find((r) => r.key === 'wacc');
    expect(waccRow?.baseValue).toBeCloseTo(0.0811, 4);
    const synRow = parsed.rows.find((r) => r.key === 'synergy_realization');
    expect(synRow?.linkedIssueKeys).toContain('FIN-2');

    // Freeform analyst table with messy tags, bps, and no Key/StdDev columns
    const freeformXhtml = `
      <table>
        <thead><tr><th>Driver</th><th>Base Case</th><th>Bear</th><th>Bull</th><th>Jira Tickets</th></tr></thead>
        <tbody>
          <tr><td><p><strong>EUR/USD Exchange Rate</strong></p></td><td>0.92&nbsp;</td><td>1.02</td><td>0.84</td><td>FIN-12</td></tr>
          <tr><td><p>Discount Rate (WACC)</p></td><td>10.5%</td><td>12.0%</td><td>9.0%</td><td></td></tr>
          <tr><td><p>EBITDA Margin</p></td><td>26.0%</td><td>21.0%</td><td>30.0%</td><td>FIN-14, FIN-15</td></tr>
          <tr><td><p>Tariff Impact</p></td><td>3.0%</td><td>6.0%</td><td>0.0%</td><td></td></tr>
        </tbody>
      </table>
    `;
    const freeParsed = parseConfluenceAssumptionTable(freeformXhtml);
    expect(freeParsed.rows).toHaveLength(3);
    expect(freeParsed.unmappedRows).toEqual(['Tariff Impact']);
    expect(freeParsed.warnings.some((w) => w.includes('Tariff Impact'))).toBe(true);
    expect(freeParsed.rows[0].key).toBe('fx_rate');
    expect(freeParsed.rows[0].baseValue).toBeCloseTo(0.92, 4);
    expect(freeParsed.rows[0].stdDev).toBeGreaterThan(0.04);
    expect(freeParsed.rows[1].key).toBe('wacc');
    expect(freeParsed.rows[1].baseValue).toBeCloseTo(0.105, 5);
    expect(freeParsed.rows[2].linkedIssueKeys).toEqual(['FIN-14', 'FIN-15']);
  });

  it('seeds institutional demo cleanly, flips Gate on Jira flag trigger, syncs Confluence, and resets cleanly', async () => {
    const mem = createMemoryKvs();
    const store = new HurdleStore(mem);
    const { client, state } = createMockSiteClient({
      projectKey: 'FIN',
      confluenceEnabled: true,
    });
    const orchestrator = new HurdleOrchestrator({
      store,
      client,
      nowMs: () => FIXED_NOW,
    });

    // 1. Dynamic 1-click 4-deal Public Filing Portfolio Demo Seed
    const seeded = await seedDemoWorkspace(
      {},
      'judge-user',
      { store, client, nowMs: () => FIXED_NOW },
    );
    expect(seeded.ok).toBe(true);
    expect(seeded.createdIssueKeys).toHaveLength(11); // AVGO (1+2) + PFE (1+2) + MSFT (1+2) + NOVO (1+1)
    expect(seeded.icIssueKey).toBe('FIN-1');
    expect(seeded.confluencePageId).toBeDefined();
    expect(seeded.bundle.latest.gateStatus).toBe('CLEARED');

    // Verify all 4 public filing deals and indexed Jira entity properties for JQL
    const portfolio = await orchestrator.listThesisSummaries();
    expect(portfolio).toHaveLength(4);
    expect(portfolio.some((p) => p.gateStatus === 'CLEARED')).toBe(true);
    expect(portfolio.some((p) => p.gateStatus === 'BLOCKED')).toBe(true);
    expect(state.properties.get('FIN-1:hurdle-gate')).toMatchObject({
      gate: 'Clears hurdle',
    });

    // Workflow validator allows CLEARED deal, allows non-deal ticket, and blocks BLOCKED deal
    const allowCleared = await validateDealApprovalTransition(
      { issue: { key: 'FIN-1' } },
      orchestrator,
    );
    expect(allowCleared.result).toBe(true);
    const allowOther = await validateDealApprovalTransition(
      { issue: { key: 'UNRELATED-99' } },
      orchestrator,
    );
    expect(allowOther.result).toBe(true);

    // Confirm audit trail starts valid at sequence #1
    const audit1 = await orchestrator.verifyAuditTrail(seeded.bundle.meta.id);
    expect(audit1.valid).toBe(true);
    expect(audit1.checkedCount).toBe(1);

    // 2. Preview shock does NOT mutate KVS or audit chain
    const preview = await orchestrator.previewShock(seeded.bundle.meta.id, [
      { nodeKey: 'wacc', delta: 0.02, mode: 'absolute' },
    ]);
    expect(preview.acquirerMetrics!.npvToAcquirerM).toBeLessThan(
      seeded.bundle.latest.acquirerMetrics!.npvToAcquirerM,
    );
    expect((await store.getAuditTrail(seeded.bundle.meta.id)).length).toBe(1);

    // 3. Judge flags critical Enterprise Renewal ticket on flagship deal with native Jira Flag
    const pageVersionBefore = state.pages.get(seeded.confluencePageId!)!.version;
    const criticalKey = seeded.bundle.graph.nodes
      .flatMap((n) => n.jiraBindings)
      .find((b) => b.isCritical)!.issueKey;
    const custIssue = state.issues.get(criticalKey)!;
    (custIssue.fields as Record<string, unknown>).customfield_10021 = [
      { value: 'Impediment' },
    ];

    const triggerOutcome = await orchestrator.handleJiraIssueUpdatedEvent({
      issue: { key: criticalKey },
      atlassianId: 'judge-user',
    });

    expect(triggerOutcome.handled).toBe(true);
    expect(triggerOutcome.changed).toBe(true);
    expect(triggerOutcome.prevGateStatus).toBe('CLEARED');
    expect(triggerOutcome.nextGateStatus).toBe('BLOCKED');
    expect(triggerOutcome.commentPosted).toBe(true);
    expect(triggerOutcome.confluenceCommentPosted).toBe(true);
    // Confluence memo body was NOT overwritten; gate note posted as footer comment instead
    expect(state.pages.get(seeded.confluencePageId!)!.version).toBe(pageVersionBefore);
    expect(state.footerComments).toHaveLength(1);

    // Workflow validator now physically blocks moving FIN-1 to Approved/Done
    const blockedTransition = await validateDealApprovalTransition(
      { issue: { key: 'FIN-1' } },
      orchestrator,
    );
    expect(blockedTransition.result).toBe(false);
    expect(blockedTransition.errorMessage).toContain('Hurdle blocked this approval');

    // Committee override allows exact snapshot, then auto-invalidates on next change
    await orchestrator.recordCommitteeOverride(
      seeded.bundle.meta.id,
      'IC voted to proceed pending enterprise renewal addendum',
      'md-chair',
    );
    const overrideAllowed = await validateDealApprovalTransition(
      { issue: { key: 'FIN-1' } },
      orchestrator,
    );
    expect(overrideAllowed.result).toBe(true);
    const hb = await store.getValidatorHeartbeat();
    expect(hb?.lastResult).toBe('override_allowed');

    // Review diff shows exact changes since baseline review snapshot #1
    const diff = await orchestrator.getChangesSinceLastReview(seeded.bundle.meta.id);
    expect(diff).not.toBeNull();
    expect(diff!.jiraChanges.some((j) => j.issueKey === criticalKey && j.after === 'flagged')).toBe(
      true,
    );

    // Verify executive ADF comment posted on IC ticket FIN-1 (trigger + override)
    expect(state.comments.length).toBe(2);
    expect(state.comments[0].issueKey).toBe('FIN-1');

    // Verify SHA-256 chain now has 3 verified linked snapshots
    const audit2 = await orchestrator.verifyAuditTrail(seeded.bundle.meta.id);
    expect(audit2.valid).toBe(true);
    expect(audit2.checkedCount).toBe(3);

    // 4. Loop prevention: duplicate unchanged event, IC ticket self-update, and unrelated issue
    const dupOutcome = await orchestrator.handleJiraIssueUpdatedEvent({
      issue: { key: 'FIN-3' },
    });
    expect(dupOutcome.changed).toBe(false);
    expect(state.comments.length).toBe(2);

    const selfOutcome = await orchestrator.handleJiraIssueUpdatedEvent({
      issue: { key: 'FIN-1' },
    });
    expect(selfOutcome.handled).toBe(false);
    expect(selfOutcome.reason).toBe('ic_ticket_self_update');

    const unrelated = await orchestrator.handleJiraIssueUpdatedEvent({
      issue: { key: 'OTHER-99' },
    });
    expect(unrelated.handled).toBe(false);
    expect(unrelated.reason).toBe('untracked_issue');

    // 5. Analyst edits Confluence memo table -> Sync from Confluence updates graph
    const page = state.pages.get(seeded.confluencePageId!)!;
    page.value = page.value.replace('8.11%', '11.20%');
    const syncRes = await orchestrator.syncFromConfluenceMemo(
      seeded.bundle.meta.id,
      undefined,
      'judge-user',
    );
    expect(syncRes.ok).toBe(true);
    const updatedWacc = syncRes.bundle.graph.nodes.find((n) => n.key === 'wacc');
    expect(updatedWacc?.baseValue).toBeCloseTo(0.112, 3);
    expect(
      (await orchestrator.verifyAuditTrail(seeded.bundle.meta.id)).checkedCount,
    ).toBe(4);

    // 6. Clean Reset Demo deletes KVS partitions + all 11 seeded Jira issues + Confluence page
    const reset = await resetDemoWorkspace(
      { deleteAtlassianArtifacts: true },
      { store, client },
    );
    expect(reset.ok).toBe(true);
    expect(reset.removedThesisIds).toHaveLength(4);
    expect(reset.deletedIssueKeys).toHaveLength(11);
    // Deletes both the seeded IC Memo page and the auto-created Confluence Decision Record page
    expect(reset.deletedPageIds).toHaveLength(2);
    expect(state.issues.size).toBe(0);
    expect(state.pages.size).toBe(0);
    expect(await store.listThesisIds()).toHaveLength(0);
  });

  it('degrades gracefully on Jira-only judge sites where Confluence is absent', async () => {
    const mem = createMemoryKvs();
    const store = new HurdleStore(mem);
    const { client } = createMockSiteClient({
      projectKey: 'DEAL',
      confluenceEnabled: false,
    });

    const conf = await discoverConfluenceSpaces(client);
    expect(conf.available).toBe(false);
    expect(conf.spaces).toEqual([]);

    const seeded = await seedDemoWorkspace(
      {},
      'jira-only-judge',
      { store, client, nowMs: () => FIXED_NOW },
    );
    expect(seeded.ok).toBe(true);
    expect(seeded.icIssueKey).toBe('DEAL-1');
    expect(seeded.confluencePageId).toBeUndefined();
    expect(seeded.bundle.latest.gateStatus).toBe('CLEARED');
    expect(seeded.warnings.some((w) => w.includes('Jira-only'))).toBe(true);
  });
});
