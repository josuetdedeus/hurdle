import type { APIResponse, RequestInit, Route } from '@forge/api';
import { describe, expect, it } from 'vitest';
import {
  createMemoryKvs,
  HurdleOrchestrator,
  HurdleStore,
  seedDemoWorkspace,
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

describe('Problem 9: Zero-Setup Auto-Revert Guard & Loop Safety', () => {
  it('reverts Blocked deals moved to Done, prevents loops, allows Cleared/Override, respects toggle, and handles missing permissions cleanly', async () => {
    let clockMs = Date.parse('2026-12-12T00:00:00.000Z');
    let issueSeq = 1;
    let allowReturnTransition = true;
    const postedTransitions: Array<{ issueKey: string; transitionId: string }> = [];
    const postedComments: Array<{ issueKey: string; text: string }> = [];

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
        if (path.includes('/transitions') && method === 'GET') {
          if (!allowReturnTransition) {
            return mockJson({ errorMessages: ['Forbidden'] }, 403);
          }
          return mockJson({
            transitions: [
              { id: '11', name: 'To Do', to: { name: 'To Do', statusCategory: { key: 'new' } } },
              {
                id: '21',
                name: 'In Review',
                to: { name: 'In Review', statusCategory: { key: 'indeterminate' } },
              },
              { id: '31', name: 'Done', to: { name: 'Done', statusCategory: { key: 'done' } } },
            ],
          });
        }
        if (path.includes('/transitions') && method === 'POST') {
          const key = path.split('/issue/')[1].split('/transitions')[0];
          const body = JSON.parse(String(init?.body ?? '{}')) as {
            transition?: { id?: string };
          };
          postedTransitions.push({ issueKey: key, transitionId: String(body.transition?.id ?? '') });
          return mockJson({}, 204);
        }
        if (path.includes('/comment') && method === 'POST') {
          const key = path.split('/issue/')[1].split('/comment')[0];
          postedComments.push({ issueKey: key, text: String(init?.body ?? '') });
          return mockJson({ id: 'c-1' }, 201);
        }
        if (path.includes('/properties/hurdle-gate') && method === 'PUT') {
          return mockJson({}, 200);
        }
        return mockJson({}, 200);
      },
      async requestConfluence(): Promise<APIResponse> {
        return mockJson({ results: [] }, 404);
      },
    };

    const store = new HurdleStore(createMemoryKvs());
    const orchestrator = new HurdleOrchestrator({
      store,
      client,
      nowMs: () => clockMs,
    });

    await seedDemoWorkspace(
      { projectKey: 'CD', includeConfluence: false },
      'analyst',
      { store, client, nowMs: () => clockMs },
    );

    const summaries = await orchestrator.listThesisSummaries();
    const blockedDeal = summaries.find((s) => s.gateStatus === 'BLOCKED')!;
    const clearedDeal = summaries.find((s) => s.gateStatus === 'CLEARED')!;
    expect(blockedDeal).toBeDefined();
    expect(clearedDeal).toBeDefined();
    expect(blockedDeal.autoRevertEnabled).toBe(true);

    // Clear seed transitions
    postedTransitions.length = 0;
    postedComments.length = 0;

    // 1. Blocked deal moved from In Review -> Done: auto-reverts back to In Review + posts exact comment
    const res1 = await orchestrator.handleJiraIssueUpdatedEvent({
      issue: {
        key: blockedDeal.icIssueKey!,
        fields: {
          summary: blockedDeal.title,
          status: { name: 'Done', statusCategory: { key: 'done' } },
        },
      },
      changelog: {
        items: [{ field: 'status', fromString: 'In Review', toString: 'Done' }],
      },
    });
    expect(res1.autoReverted).toBe(true);
    expect(res1.revertedToStatus).toBe('In Review');
    expect(res1.autoRevertCommentPosted).toBe(true);
    expect(res1.reason).toBe('auto_reverted_blocked_deal');
    expect(postedTransitions).toEqual([{ issueKey: blockedDeal.icIssueKey!, transitionId: '21' }]);
    expect(postedComments[0].text).toContain('Moved back to In Review. This deal is blocked:');
    expect(postedComments[0].text).toContain('Attach the Hurdle approval gate to stop this before it happens.');

    // 2. Loop safety: immediate echo into In Review AND duplicate Done event within 20s are suppressed
    const echoInReview = await orchestrator.handleJiraIssueUpdatedEvent({
      issue: {
        key: blockedDeal.icIssueKey!,
        fields: {
          summary: blockedDeal.title,
          status: { name: 'In Review', statusCategory: { key: 'indeterminate' } },
        },
      },
      changelog: {
        items: [{ field: 'status', fromString: 'Done', toString: 'In Review' }],
      },
    });
    expect(echoInReview.reason).toBe('ignored_post_revert_event');

    const dupDone = await orchestrator.handleJiraIssueUpdatedEvent({
      issue: {
        key: blockedDeal.icIssueKey!,
        fields: {
          summary: blockedDeal.title,
          status: { name: 'Done', statusCategory: { key: 'done' } },
        },
      },
      changelog: {
        items: [{ field: 'status', fromString: 'In Review', toString: 'Done' }],
      },
    });
    expect(dupDone.autoReverted).toBe(false);
    expect(dupDone.reason).toBe('auto_revert_cooldown');
    expect(postedTransitions).toHaveLength(1);

    // 3. Cleared deal moved to Done passes untouched
    const clearedRes = await orchestrator.handleJiraIssueUpdatedEvent({
      issue: {
        key: clearedDeal.icIssueKey!,
        fields: {
          summary: clearedDeal.title,
          status: { name: 'Done', statusCategory: { key: 'done' } },
        },
      },
      changelog: {
        items: [{ field: 'status', fromString: 'In Review', toString: 'Done' }],
      },
    });
    expect(clearedRes.autoReverted).toBe(false);
    expect(clearedRes.reason).toBe('deal_not_blocked');
    expect(postedTransitions).toHaveLength(1);

    // Advance clock past 20s cooldown
    clockMs += 30_000;

    // 4. Toggle auto-revert OFF -> blocked deal is NOT auto-reverted
    await orchestrator.setAutoRevertGuard(blockedDeal.id, false);
    const disabledRes = await orchestrator.handleJiraIssueUpdatedEvent({
      issue: {
        key: blockedDeal.icIssueKey!,
        fields: {
          summary: blockedDeal.title,
          status: { name: 'Done', statusCategory: { key: 'done' } },
        },
      },
      changelog: {
        items: [{ field: 'status', fromString: 'In Review', toString: 'Done' }],
      },
    });
    expect(disabledRes.autoReverted).toBe(false);
    expect(disabledRes.reason).toBe('auto_revert_disabled');

    // Re-enable auto-revert
    await orchestrator.setAutoRevertGuard(blockedDeal.id, true);

    // 5. Blocked deal with valid active committee override is allowed untouched
    await orchestrator.recordCommitteeOverride(
      blockedDeal.id,
      'Board approved contingency package for regulatory remedy',
      'ic-chair',
    );
    const overrideRes = await orchestrator.handleJiraIssueUpdatedEvent({
      issue: {
        key: blockedDeal.icIssueKey!,
        fields: {
          summary: blockedDeal.title,
          status: { name: 'Approved', statusCategory: { key: 'done' } },
        },
      },
      changelog: {
        items: [{ field: 'status', fromString: 'In Review', toString: 'Approved' }],
      },
    });
    expect(overrideRes.autoReverted).toBe(false);
    expect(overrideRes.reason).toBe('approved_with_override');

    // 6. Clear override & simulate 403 permission denied on transition: gracefully posts warning comment without throwing
    await orchestrator.clearCommitteeOverride(blockedDeal.id, 'ic-chair');
    allowReturnTransition = false;
    clockMs += 30_000;
    const fallbackRes = await orchestrator.handleJiraIssueUpdatedEvent({
      issue: {
        key: blockedDeal.icIssueKey!,
        fields: {
          summary: blockedDeal.title,
          status: { name: 'Done', statusCategory: { key: 'done' } },
        },
      },
      changelog: {
        items: [{ field: 'status', fromString: 'In Review', toString: 'Done' }],
      },
    });
    expect(fallbackRes.autoReverted).toBe(false);
    expect(fallbackRes.autoRevertCommentPosted).toBe(true);
    expect(fallbackRes.reason).toBe('auto_revert_transition_unavailable');
  });
});
