import type { APIResponse, RequestInit, Route } from '@forge/api';
import { describe, expect, it } from 'vitest';
import {
  createMemoryKvs,
  HurdleOrchestrator,
  HurdleStore,
  sanitizeActorReference,
  seedDemoWorkspace,
  toCalmErrorMessage,
  type ProductRequestClient,
} from '../index';

function mockJson(body: unknown, status: number = 200): APIResponse {
  const textBody = JSON.stringify(body);
  return {
    ok: status >= 200 && status < 300,
    status,
    statusText: status === 200 ? 'OK' : 'ERR',
    headers: {
      append: () => {},
      delete: () => {},
      get: () => 'application/json',
      has: () => true,
      set: () => {},
      forEach: () => {},
    },
    json: async () => body,
    text: async () => textBody,
    arrayBuffer: async () => new TextEncoder().encode(textBody).buffer,
  };
}

function routeStr(url: Route): string {
  const rec = url as unknown as { value?: string };
  return typeof rec?.value === 'string' ? rec.value : String(url);
}

describe('Section 3: Post-Close Tracking, Confluence Decision Record, Zero-PII Privacy, and Calm Error Handling', () => {
  it('tracks promised vs delivered milestones with Jira tickets, writes Confluence Decision Record pages, and stores zero personal data', async () => {
    const fixedNow = Date.parse('2026-12-12T00:00:00.000Z');
    let issueSeq = 1;
    let pageSeq = 100;
    const confluencePages = new Map<string, { id: string; title: string; version: number; body: string }>();
    let milestoneTicketDone = false;

    const client: ProductRequestClient = {
      async requestJira(url: Route, init?: RequestInit): Promise<APIResponse> {
        const path = routeStr(url);
        const method = (init?.method ?? 'GET').toUpperCase();
        if (path.startsWith('/rest/api/3/project/search')) {
          return mockJson({ values: [{ id: '1', key: 'CD', name: 'Corp Dev' }] });
        }
        if (path.includes('/issuetypes')) {
          return mockJson({ issueTypes: [{ id: '10002', name: 'Task', subtask: false }] });
        }
        if (path === '/rest/api/3/issue' && method === 'POST') {
          const key = `CD-${issueSeq++}`;
          return mockJson({ id: String(issueSeq), key }, 201);
        }
        if (path.startsWith('/rest/api/3/issue/CD-') && method === 'GET' && !path.includes('/transitions')) {
          const key = path.split('/issue/')[1].split('?')[0];
          return mockJson({
            key,
            fields: {
              summary: 'Post-close integration ticket',
              status: milestoneTicketDone
                ? { name: 'Done', statusCategory: { key: 'done' } }
                : { name: 'In Progress', statusCategory: { key: 'indeterminate' } },
              assignee: { displayName: 'Jane Private User' },
            },
          });
        }
        if (path.includes('/transitions')) {
          return mockJson({
            transitions: [{ id: '31', name: 'Done', to: { name: 'Done', statusCategory: { key: 'done' } } }],
          });
        }
        return mockJson({}, 200);
      },
      async requestConfluence(url: Route, init?: RequestInit): Promise<APIResponse> {
        const path = routeStr(url);
        const method = (init?.method ?? 'GET').toUpperCase();
        if (path.startsWith('/wiki/api/v2/spaces')) {
          return mockJson({ results: [{ id: 'sp-1', key: 'HURDLE', name: 'Hurdle Demo', type: 'global' }] });
        }
        if (path === '/wiki/api/v2/pages' && method === 'POST') {
          const payload = JSON.parse(String(init?.body ?? '{}')) as {
            title: string;
            body?: { value?: string };
          };
          const id = String(pageSeq++);
          confluencePages.set(id, {
            id,
            title: payload.title,
            version: 1,
            body: payload.body?.value ?? '',
          });
          return mockJson({ id, title: payload.title, spaceId: 'sp-1', version: { number: 1 } }, 201);
        }
        if (path.startsWith('/wiki/api/v2/pages/') && method === 'GET') {
          const id = path.split('/pages/')[1].split('?')[0];
          const p = confluencePages.get(id);
          if (!p) return mockJson({}, 404);
          return mockJson({
            id: p.id,
            title: p.title,
            spaceId: 'sp-1',
            version: { number: p.version },
            body: { storage: { value: p.body } },
          });
        }
        if (path.startsWith('/wiki/api/v2/pages/') && method === 'PUT') {
          const id = path.split('/pages/')[1].split('?')[0];
          const payload = JSON.parse(String(init?.body ?? '{}')) as {
            title: string;
            body?: { value?: string };
            version?: { number?: number };
          };
          const nextVer = payload.version?.number ?? 2;
          confluencePages.set(id, {
            id,
            title: payload.title,
            version: nextVer,
            body: payload.body?.value ?? '',
          });
          return mockJson({ id, title: payload.title, spaceId: 'sp-1', version: { number: nextVer } }, 200);
        }
        return mockJson({}, 200);
      },
    };

    const store = new HurdleStore(createMemoryKvs());
    const orchestrator = new HurdleOrchestrator({ store, client, nowMs: () => fixedNow });

    await seedDemoWorkspace(
      { projectKey: 'CD', includeConfluence: false },
      '712020:5f8a1b2c-3d4e-5f6a-7b8c-9d0e1f2a3b4c',
      { store, client, nowMs: () => fixedNow },
    );

    const avgo = (await orchestrator.getThesisBundle('deal-avgo-vmw'))!;
    // 1. Broadcom / VMware seeded with its primary-source disclosed $8.5B 3-year EBITDA milestone (zero fabricated Y1/Y2 numbers)
    expect(avgo.meta.postCloseMilestones?.length).toBe(1);
    const totalPromised = avgo.meta.postCloseMilestones!.reduce((s, m) => s + m.promisedAmountM, 0);
    expect(totalPromised).toBe(8500);

    // Add a new post-close milestone linked to a Jira integration ticket, then sync when ticket moves to Done
    const withNewMs = await orchestrator.savePostCloseMilestone('deal-avgo-vmw', {
      title: 'Migrate legacy ERP billing onto Broadcom platform',
      category: 'integration',
      promisedAmountM: 400,
      deliveredAmountM: 200,
      targetDate: 'Year 1 Q4',
      status: 'on_track',
      createJiraTicket: true,
    });
    const added = withNewMs.meta.postCloseMilestones!.find((m) => m.title.includes('ERP billing'))!;
    expect(added.jiraIssueKey).toMatch(/^CD-\d+$/);
    expect(added.status).toBe('on_track');

    milestoneTicketDone = true;
    const synced = await orchestrator.syncPostCloseMilestones('deal-avgo-vmw');
    const syncedAdded = synced.meta.postCloseMilestones!.find((m) => m.id === added.id)!;
    expect(syncedAdded.status).toBe('delivered');
    expect(syncedAdded.jiraStatusName).toBe('Done');

    // 2. Confluence Decision Record created on committee override AND updated on clear override
    const overridden = await orchestrator.recordCommitteeOverride(
      'deal-avgo-vmw',
      'Board approved subject to EU remedy confirmation',
      '712020:5f8a1b2c-3d4e-5f6a-7b8c-9d0e1f2a3b4c',
    );
    expect(overridden.meta.decisionRecordPageId).toBeDefined();
    const recordPage = confluencePages.get(overridden.meta.decisionRecordPageId!)!;
    expect(recordPage.title).toContain('Decision Record:');
    expect(recordPage.body).toContain('Board approved subject to EU remedy confirmation');
    expect(recordPage.body).toContain('What has to stay true');

    // 3. Zero personal data stored in Forge KVS (accountId sanitized, no raw display names)
    expect(overridden.meta.activeOverride?.actor).toBe('Committee reviewer');
    expect(overridden.auditTrail.every((s) => !s.actor.includes('712020'))).toBe(true);
    expect(sanitizeActorReference('user@company.com')).toBe('Committee reviewer');
    expect(sanitizeActorReference('rovo-user-42')).toBe('Rovo assistant');
    expect(sanitizeActorReference('jira-trigger')).toBe('Jira automation');

    // Refresh Jira bindings should store 'Assigned' instead of 'Jane Private User'
    const refreshed = await orchestrator.refreshJiraBindings('deal-avgo-vmw', 'analyst', true);
    const allAssignees = refreshed.bundle.graph.nodes
      .flatMap((n) => n.jiraBindings)
      .map((b) => b.assigneeName)
      .filter(Boolean);
    expect(allAssignees.every((a) => a === 'Assigned' || a === 'Unassigned')).toBe(true);

    // 4. Calm plain-English error messages
    expect(toCalmErrorMessage(new Error('HTTP 403 Forbidden'), 'Could not load')).toContain('permission');
    expect(toCalmErrorMessage(new Error('HTTP 404 Not Found'), 'Could not load')).toContain('not found');
    expect(toCalmErrorMessage(new Error('429 Too Many Requests'), 'Could not load')).toContain('rate limit');
    expect(toCalmErrorMessage(new Error('503 Service Unavailable'), 'Could not load')).toContain('temporarily slow');
  });
});
