import api, { route, type APIResponse, type RequestInit, type Route } from '@forge/api';
import { DILIGENCE_MULTIPLIERS } from '../engine/drivers';
import type {
  GateStatus,
  JiraBinding,
  JiraDiligenceState,
  SimulationResult,
  SiteProject,
  ThesisMeta,
} from '../shared/types';

export interface ProductRequestClient {
  requestJira(url: Route, init?: RequestInit): Promise<APIResponse>;
  requestConfluence(url: Route, init?: RequestInit): Promise<APIResponse>;
}

export function createDefaultProductClient(): ProductRequestClient {
  return {
    requestJira: (url, init) => api.asApp().requestJira(url, init),
    requestConfluence: (url, init) => api.asApp().requestConfluence(url, init),
  };
}

/**
 * User-impersonated Forge client (`api.asUser()`). Used for all user-initiated
 * reads and imports so Jira and Confluence ACLs natively block cross-project
 * or restricted-page access.
 */
export function createUserProductClient(): ProductRequestClient {
  return {
    requestJira: (url, init) => api.asUser().requestJira(url, init),
    requestConfluence: (url, init) => api.asUser().requestConfluence(url, init),
  };
}

export type JiraPermissionKey =
  | 'BROWSE_PROJECTS'
  | 'CREATE_ISSUES'
  | 'EDIT_ISSUES'
  | 'DELETE_ISSUES'
  | 'ADMINISTER_PROJECTS';

export interface PermissionCheckResult {
  allowed: boolean;
  missing: JiraPermissionKey[];
  status?: number;
}

/**
 * Verifies the invoking user's Jira permissions on a project using `asUser()`.
 * Fail-closed: HTTP 401/403/404 or missing `havePermission: true` denies access.
 */
export async function checkUserJiraPermissions(
  projectKey: string | undefined,
  permissions: JiraPermissionKey[],
  userClient: ProductRequestClient = createUserProductClient(),
): Promise<PermissionCheckResult> {
  if (permissions.length === 0) {
    return { allowed: true, missing: [] };
  }
  const permsParam = permissions.join(',');
  const url = projectKey?.trim()
    ? route`/rest/api/3/mypermissions?projectKey=${projectKey.trim().toUpperCase()}&permissions=${permsParam}`
    : route`/rest/api/3/mypermissions?permissions=${permsParam}`;
  try {
    const res = await userClient.requestJira(url, {
      headers: { Accept: 'application/json' },
    });
    if (!res.ok) {
      return { allowed: false, missing: [...permissions], status: res.status };
    }
    const data = (await res.json()) as {
      permissions?: Record<string, { havePermission?: boolean }>;
    };
    const missing = permissions.filter(
      (p) => data.permissions?.[p]?.havePermission !== true,
    );
    return {
      allowed: missing.length === 0,
      missing,
      status: res.status,
    };
  } catch {
    return { allowed: false, missing: [...permissions] };
  }
}

export async function assertUserJiraPermissions(
  projectKey: string | undefined,
  permissions: JiraPermissionKey[],
  actionLabel: string,
  userClient: ProductRequestClient = createUserProductClient(),
): Promise<void> {
  const check = await checkUserJiraPermissions(projectKey, permissions, userClient);
  if (!check.allowed) {
    const scopeText = projectKey?.trim()
      ? `Jira project ${projectKey.trim().toUpperCase()}`
      : 'this Jira site';
    throw new Error(
      `Permission denied: you do not have permission to ${actionLabel} in ${scopeText}.`,
    );
  }
}

/**
 * Finds Jira issues carrying a reserved label (for example `hurdle-demo`)
 * across a project or site so reset/re-seed cleans up earlier and legacy demo
 * tickets without leaving JQL pollution behind.
 */
export async function searchJiraIssuesByLabel(
  label: string,
  projectKey?: string,
  client: ProductRequestClient = createDefaultProductClient(),
): Promise<string[]> {
  const cleanLabel = label.replace(/"/g, '');
  const jql = projectKey?.trim()
    ? `project = "${projectKey.trim().toUpperCase()}" AND labels = "${cleanLabel}"`
    : `labels = "${cleanLabel}"`;
  const keys: string[] = [];
  let nextPageToken: string | undefined;

  for (let page = 0; page < 5; page++) {
    const url = nextPageToken
      ? route`/rest/api/3/search/jql?jql=${jql}&fields=summary&maxResults=100&nextPageToken=${nextPageToken}`
      : route`/rest/api/3/search/jql?jql=${jql}&fields=summary&maxResults=100`;
    try {
      const res = await client.requestJira(url, {
        headers: { Accept: 'application/json' },
      });
      if (!res.ok) break;
      const data = (await res.json()) as {
        issues?: Array<{ key?: string }>;
        nextPageToken?: string;
        isLast?: boolean;
      };
      for (const issue of data.issues ?? []) {
        if (issue.key) keys.push(issue.key);
      }
      if (!data.nextPageToken || data.isLast) break;
      nextPageToken = data.nextPageToken;
    } catch {
      break;
    }
  }
  return Array.from(new Set(keys));
}

export interface JiraIssueFields {
  summary?: string;
  labels?: string[];
  duedate?: string | null;
  updated?: string;
  assignee?: {
    displayName?: string;
    accountId?: string;
  } | null;
  status?: {
    name?: string;
    statusCategory?: {
      key?: string;
      name?: string;
    };
  };
  [key: string]: unknown;
}

export interface JiraIssueResponse {
  id?: string;
  key: string;
  fields?: JiraIssueFields;
}

export interface ClassifiedJiraIssue {
  issueKey: string;
  summary: string;
  statusName: string;
  assigneeName: string;
  diligenceState: JiraDiligenceState;
  varianceMultiplier: number;
  updatedAt: string;
  flaggedReason?: string;
}

const FLAGGED_LABELS = new Set([
  'flagged',
  'blocked',
  'impediment',
  'hurdle-flagged',
  'ic-blocker',
  'risk-flag',
]);

const FLAGGED_STATUS_TOKENS = [
  'blocked',
  'flagged',
  'impediment',
  'on hold',
  'rejected',
];

function hasNativeJiraFlag(fields: JiraIssueFields): boolean {
  for (const [key, val] of Object.entries(fields)) {
    if (!key.startsWith('customfield_') && key.toLowerCase() !== 'flagged') {
      continue;
    }
    if (!Array.isArray(val)) {
      continue;
    }
    for (const item of val) {
      if (typeof item === 'string' && item.toLowerCase() === 'impediment') {
        return true;
      }
      if (item && typeof item === 'object') {
        const record = item as Record<string, unknown>;
        const text = String(record.value ?? record.name ?? '').toLowerCase();
        if (text === 'impediment' || text === 'flagged') {
          return true;
        }
      }
    }
  }
  return false;
}

function isDueDateOverdue(
  dueDate: string | null | undefined,
  nowMs: number,
): boolean {
  if (!dueDate || typeof dueDate !== 'string') {
    return false;
  }
  // Jira duedate is YYYY-MM-DD; treat end-of-day UTC as due cutoff
  const parsed = Date.parse(`${dueDate.slice(0, 10)}T23:59:59.999Z`);
  return Number.isFinite(parsed) && parsed < nowMs;
}

/**
 * Maps live Jira fields into Hurdle's quantitative diligence state and
 * variance multiplier (1.0x verified -> 2.0x flagged).
 */
export function classifyJiraIssueState(
  issue: JiraIssueResponse,
  nowMs: number = Date.now(),
): ClassifiedJiraIssue {
  const fields = issue.fields ?? {};
  const summary = fields.summary ?? issue.key;
  const statusName = fields.status?.name ?? 'To Do';
  const hasAssignee = Boolean(
    fields.assignee &&
      (fields.assignee.accountId?.trim() || fields.assignee.displayName?.trim()),
  );
  const assigneeName: 'Assigned' | 'Unassigned' = hasAssignee
    ? 'Assigned'
    : 'Unassigned';
  const statusCategoryKey = (
    fields.status?.statusCategory?.key ?? ''
  ).toLowerCase();
  const statusLower = statusName.toLowerCase();
  const labels = Array.isArray(fields.labels)
    ? fields.labels.map((l) => String(l).toLowerCase().trim())
    : [];
  const updatedAt = fields.updated ?? new Date(nowMs).toISOString();

  let diligenceState: JiraDiligenceState = 'in_progress';
  let flaggedReason: string | undefined;

  const isDoneStatus =
    statusCategoryKey === 'done' ||
    statusLower === 'done' ||
    statusLower === 'verified' ||
    statusLower === 'closed' ||
    statusLower === 'resolved';

  if (hasNativeJiraFlag(fields)) {
    diligenceState = 'flagged';
    flaggedReason = 'Jira native Impediment flag active';
  } else if (isDoneStatus) {
    // Moving a diligence ticket to Done/Verified/Resolved overrides any stale text label (e.g. leftover "flagged")
    diligenceState = 'verified';
  } else if (labels.some((l) => FLAGGED_LABELS.has(l))) {
    diligenceState = 'flagged';
    const matched = labels.find((l) => FLAGGED_LABELS.has(l));
    flaggedReason = `Issue labeled "${matched}"`;
  } else if (FLAGGED_STATUS_TOKENS.some((tok) => statusLower.includes(tok))) {
    diligenceState = 'flagged';
    flaggedReason = `Issue status is "${statusName}"`;
  } else if (isDueDateOverdue(fields.duedate, nowMs)) {
    diligenceState = 'overdue';
  } else {
    diligenceState = 'in_progress';
  }

  return {
    issueKey: issue.key.toUpperCase(),
    summary,
    statusName,
    assigneeName,
    diligenceState,
    varianceMultiplier: DILIGENCE_MULTIPLIERS[diligenceState],
    updatedAt,
    flaggedReason,
  };
}

export function mergeClassifiedIntoBinding(
  existing: JiraBinding,
  classified: ClassifiedJiraIssue,
): { binding: JiraBinding; changed: boolean } {
  const normalizedAssignee = (classified.assigneeName ?? '').trim().toLowerCase();
  const privacySafeAssignee: 'Assigned' | 'Unassigned' =
    normalizedAssignee && normalizedAssignee !== 'unassigned'
      ? 'Assigned'
      : 'Unassigned';
  const changed =
    existing.diligenceState !== classified.diligenceState ||
    existing.statusName !== classified.statusName ||
    existing.assigneeName !== privacySafeAssignee ||
    existing.summary !== classified.summary ||
    existing.varianceMultiplier !== classified.varianceMultiplier;

  const binding: JiraBinding = {
    ...existing,
    issueKey: classified.issueKey,
    summary: classified.summary,
    statusName: classified.statusName,
    assigneeName: privacySafeAssignee,
    diligenceState: classified.diligenceState,
    varianceMultiplier: classified.varianceMultiplier,
    updatedAt: classified.updatedAt,
  };

  return { binding, changed };
}

export async function discoverJiraProjects(
  client: ProductRequestClient = createDefaultProductClient(),
): Promise<SiteProject[]> {
  const projects: SiteProject[] = [];
  const seenKeys = new Set<string>();
  let startAt = 0;

  for (let page = 0; page < 5; page++) {
    const res = await client.requestJira(
      route`/rest/api/3/project/search?maxResults=50&startAt=${startAt}&orderBy=name`,
      { headers: { Accept: 'application/json' } },
    );
    if (!res.ok) {
      if (page === 0) {
        throw new Error(
          `Jira project discovery failed (${res.status} ${res.statusText})`,
        );
      }
      break;
    }
    const data = (await res.json()) as {
      values?: Array<{
        id: string;
        key: string;
        name: string;
        projectTypeKey?: string;
      }>;
      isLast?: boolean;
      total?: number;
    };
    const batch = data.values ?? [];
    for (const p of batch) {
      const key = String(p.key);
      if (seenKeys.has(key)) continue;
      seenKeys.add(key);
      projects.push({
        id: String(p.id),
        key,
        name: String(p.name),
        projectTypeKey: p.projectTypeKey,
      });
    }
    if (data.isLast || batch.length < 50) break;
    startAt += batch.length;
  }

  return projects;
}

interface JiraIssueTypeCandidate {
  id: string;
  name: string;
  subtask?: boolean;
}

function selectBestIssueType(
  types: JiraIssueTypeCandidate[],
): JiraIssueTypeCandidate | undefined {
  const nonSubtasks = types.filter((t) => !t.subtask);
  const pool = nonSubtasks.length > 0 ? nonSubtasks : types;
  return (
    pool.find((t) => t.name.toLowerCase() === 'task') ??
    pool.find((t) => t.name.toLowerCase() === 'story') ??
    pool.find((t) => t.name.toLowerCase().includes('task')) ??
    pool[0]
  );
}

export async function discoverCreateIssueTypeId(
  projectKey: string,
  client: ProductRequestClient = createDefaultProductClient(),
): Promise<string> {
  // Primary path: Jira Cloud v3 project-scoped createmeta endpoint
  const metaRes = await client.requestJira(
    route`/rest/api/3/issue/createmeta/${projectKey}/issuetypes`,
    { headers: { Accept: 'application/json' } },
  );
  if (metaRes.ok) {
    const data = (await metaRes.json()) as {
      issueTypes?: JiraIssueTypeCandidate[];
      values?: JiraIssueTypeCandidate[];
    };
    const candidates = data.issueTypes ?? data.values ?? [];
    const chosen = selectBestIssueType(candidates);
    if (chosen) {
      return chosen.id;
    }
  }

  // Fallback: inspect project object directly
  const projRes = await client.requestJira(
    route`/rest/api/3/project/${projectKey}`,
    { headers: { Accept: 'application/json' } },
  );
  if (projRes.ok) {
    const project = (await projRes.json()) as {
      issueTypes?: JiraIssueTypeCandidate[];
    };
    const chosen = selectBestIssueType(project.issueTypes ?? []);
    if (chosen) {
      return chosen.id;
    }
  }

  throw new Error(
    `Could not discover a creatable issue type for Jira project "${projectKey}".`,
  );
}

export async function getJiraIssue(
  issueKey: string,
  client: ProductRequestClient = createDefaultProductClient(),
): Promise<JiraIssueResponse> {
  const res = await client.requestJira(route`/rest/api/3/issue/${issueKey}`, {
    headers: { Accept: 'application/json' },
  });
  if (!res.ok) {
    throw new Error(
      `Failed to fetch Jira issue ${issueKey} (${res.status} ${res.statusText})`,
    );
  }
  return (await res.json()) as JiraIssueResponse;
}

export interface AdfNode {
  type: string;
  attrs?: Record<string, unknown>;
  content?: AdfNode[];
  text?: string;
  marks?: Array<{ type: string; attrs?: Record<string, unknown> }>;
}

export interface AdfDocument {
  type: 'doc';
  version: 1;
  content: AdfNode[];
}

export function adfText(
  text: string,
  marks?: Array<{ type: string; attrs?: Record<string, unknown> }>,
): AdfNode {
  return marks && marks.length > 0 ? { type: 'text', text, marks } : { type: 'text', text };
}

export function adfParagraph(...nodes: AdfNode[]): AdfNode {
  return { type: 'paragraph', content: nodes };
}

export function adfHeading(level: number, text: string): AdfNode {
  return {
    type: 'heading',
    attrs: { level },
    content: [adfText(text)],
  };
}

export function adfBulletList(items: string[]): AdfNode {
  return {
    type: 'bulletList',
    content: items.map((item) => ({
      type: 'listItem',
      content: [adfParagraph(adfText(item))],
    })),
  };
}

export function buildIcTicketDescriptionAdf(meta: ThesisMeta): AdfDocument {
  return {
    type: 'doc',
    version: 1,
    content: [
      adfHeading(3, `Acquisition Approval Gate: ${meta.title} (${meta.code})`),
      adfParagraph(
        adfText(
          meta.dealDescription ??
            'This Jira issue is the live Investment Committee approval gate managed by Hurdle. Open the Hurdle panel below to inspect the outcome distribution, what has to be true for the deal to pass, and open diligence checks.',
        ),
      ),
      adfBulletList([
        `Sector: ${meta.sector}`,
        `Target Margin Above Offer Price: >= +${meta.thresholds.targetUpsidePct}%`,
        `Minimum Chance of Clearing: >= ${(meta.thresholds.minHurdleProbability * 100).toFixed(0)}% (At risk below ${(meta.thresholds.driftHurdleProbability * 100).toFixed(0)}%)`,
        `Worst-5% Tail Limit: >= -${meta.thresholds.maxCvar5LossPct}%`,
      ]),
    ],
  };
}

export function buildDiligenceDescriptionAdf(params: {
  thesisTitle: string;
  thesisCode: string;
  nodeKey: string;
  nodeLabel: string;
  isCritical: boolean;
  downsideHaircutPct?: number;
}): AdfDocument {
  return {
    type: 'doc',
    version: 1,
    content: [
      adfHeading(3, `Hurdle Linked Due-Diligence Check (${params.thesisCode})`),
      adfParagraph(
        adfText('Linked Assumption Node: ', [{ type: 'strong' }]),
        adfText(`${params.nodeLabel} (${params.nodeKey})`),
      ),
      adfParagraph(
        adfText(
          'This Jira issue directly controls the uncertainty multiplier for its bound assumption inside Hurdle\'s 5,000-trial Cholesky Student-t simulation:',
        ),
      ),
      adfBulletList([
        'Done / Verified: 1.0x baseline market volatility',
        'In Progress: 1.25x uncertainty multiplier',
        'Overdue: 1.50x uncertainty multiplier',
        `Flagged (native Jira Flag or "flagged" label): 2.0x variance${params.downsideHaircutPct ? ` + ${params.downsideHaircutPct}% downside shift` : ''}${params.isCritical ? ' + CRITICAL IC SHIP GATE LOCK' : ''}`,
      ]),
    ],
  };
}

function gateWords(status: GateStatus): string {
  if (status === 'CLEARED') return 'Clears hurdle';
  if (status === 'DRIFT') return 'At risk';
  return 'Blocked';
}

export function buildGateTransitionAdfComment(params: {
  meta: ThesisMeta;
  result: SimulationResult;
  prevGateStatus?: GateStatus;
  triggerLabel: string;
  detailLine: string;
  auditHash: string;
  snapshotSequence?: number;
}): AdfDocument {
  const transitionText =
    params.prevGateStatus && params.prevGateStatus !== params.result.gateStatus
      ? `${gateWords(params.prevGateStatus)} -> ${gateWords(params.result.gateStatus)}`
      : gateWords(params.result.gateStatus);

  const verdictLine =
    params.result.verdictSentence ??
    `${(params.result.pHurdleMet * 100).toFixed(0)}% chance of clearing the +${params.meta.thresholds.targetUpsidePct}% hurdle; worst-5% average ${params.result.cvar5UpsidePct >= 0 ? '+' : ''}${params.result.cvar5UpsidePct.toFixed(1)}%.`;

  const topBreakevens = (params.result.breakevens ?? [])
    .filter((b) => b.breakevenValue !== null)
    .slice(0, 2)
    .map((b) => b.plainSentence);

  const bullets = [
    `Chance of clearing +${params.meta.thresholds.targetUpsidePct}% offer margin: ${(params.result.pHurdleMet * 100).toFixed(1)}% (committee minimum: ${(params.meta.thresholds.minHurdleProbability * 100).toFixed(0)}%)`,
    `Average of worst 5% of outcomes: ${params.result.cvar5UpsidePct >= 0 ? '+' : ''}${params.result.cvar5UpsidePct.toFixed(1)}% (limit: -${params.meta.thresholds.maxCvar5LossPct.toFixed(0)}%)`,
    `Open critical diligence blockers: ${params.result.openBlockerCount}`,
    ...topBreakevens,
  ];

  const snapTag = params.snapshotSequence
    ? `Snapshot #${params.snapshotSequence} · `
    : '';

  return {
    type: 'doc',
    version: 1,
    content: [
      adfHeading(3, `Hurdle Gate Note: ${transitionText}`),
      adfParagraph(adfText(verdictLine)),
      adfParagraph(
        adfText('What changed: ', [{ type: 'strong' }]),
        adfText(`${params.triggerLabel}. ${params.detailLine}`),
      ),
      adfBulletList(bullets),
      adfParagraph(
        adfText(`${snapTag}Verified fingerprint: `, [{ type: 'strong' }]),
        adfText(params.auditHash.slice(0, 12), [{ type: 'code' }]),
      ),
    ],
  };
}

export interface CreateJiraIssueInput {
  projectKey: string;
  issueTypeId: string;
  summary: string;
  description: AdfDocument;
  labels?: string[];
}

export async function createJiraIssue(
  input: CreateJiraIssueInput,
  client: ProductRequestClient = createDefaultProductClient(),
): Promise<{ id: string; key: string }> {
  const res = await client.requestJira(route`/rest/api/3/issue`, {
    method: 'POST',
    headers: {
      Accept: 'application/json',
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      fields: {
        project: { key: input.projectKey },
        issuetype: { id: input.issueTypeId },
        summary: input.summary,
        description: input.description,
        ...(input.labels && input.labels.length > 0
          ? { labels: input.labels }
          : {}),
      },
    }),
  });

  if (!res.ok) {
    const errText = await res.text().catch(() => '');
    throw new Error(
      `Failed to create Jira issue in ${input.projectKey} (${res.status}): ${errText.slice(0, 240)}`,
    );
  }

  const created = (await res.json()) as { id: string; key: string };
  return { id: String(created.id), key: String(created.key).toUpperCase() };
}

export async function transitionJiraIssueToDone(
  issueKey: string,
  client: ProductRequestClient = createDefaultProductClient(),
): Promise<{ transitioned: boolean; statusName: string }> {
  const listRes = await client.requestJira(
    route`/rest/api/3/issue/${issueKey}/transitions`,
    { headers: { Accept: 'application/json' } },
  );
  if (!listRes.ok) {
    return { transitioned: false, statusName: 'To Do' };
  }

  const data = (await listRes.json()) as {
    transitions?: Array<{
      id: string;
      name: string;
      to?: { name?: string; statusCategory?: { key?: string } };
    }>;
  };
  const transitions = data.transitions ?? [];
  const doneTransition =
    transitions.find(
      (t) => (t.to?.statusCategory?.key ?? '').toLowerCase() === 'done',
    ) ??
    transitions.find((t) =>
      ['done', 'complete', 'completed', 'resolved', 'closed'].includes(
        t.name.toLowerCase(),
      ),
    );

  if (!doneTransition) {
    return { transitioned: false, statusName: 'To Do' };
  }

  const postRes = await client.requestJira(
    route`/rest/api/3/issue/${issueKey}/transitions`,
    {
      method: 'POST',
      headers: {
        Accept: 'application/json',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ transition: { id: doneTransition.id } }),
    },
  );

  if (!postRes.ok) {
    return { transitioned: false, statusName: 'To Do' };
  }

  return {
    transitioned: true,
    statusName: doneTransition.to?.name ?? doneTransition.name ?? 'Done',
  };
}

/**
 * Transitions a Jira issue back to a target status (used by the zero-setup
 * auto-revert guard when a Blocked deal ticket is moved to Done or Approved).
 */
export async function transitionJiraIssueToStatus(
  issueKey: string,
  preferredStatusName: string | undefined,
  client: ProductRequestClient = createDefaultProductClient(),
): Promise<{ transitioned: boolean; statusName: string; reason?: string }> {
  try {
    const listRes = await client.requestJira(
      route`/rest/api/3/issue/${issueKey}/transitions`,
      { headers: { Accept: 'application/json' } },
    );
    if (!listRes.ok) {
      return {
        transitioned: false,
        statusName: preferredStatusName ?? 'In Review',
        reason: `Jira returned ${listRes.status} while reading transitions`,
      };
    }

    const data = (await listRes.json()) as {
      transitions?: Array<{
        id: string;
        name: string;
        to?: { name?: string; statusCategory?: { key?: string } };
      }>;
    };
    const transitions = data.transitions ?? [];
    const nonDone = transitions.filter(
      (t) => (t.to?.statusCategory?.key ?? '').toLowerCase() !== 'done',
    );
    const wanted = (preferredStatusName ?? '').trim().toLowerCase();

    const chosen =
      (wanted
        ? nonDone.find(
            (t) =>
              (t.to?.name ?? '').toLowerCase() === wanted ||
              t.name.toLowerCase() === wanted,
          )
        : undefined) ??
      nonDone.find((t) =>
        ['in review', 'review', 'in progress'].includes(
          (t.to?.name ?? t.name).toLowerCase(),
        ),
      ) ??
      nonDone.find(
        (t) => (t.to?.statusCategory?.key ?? '').toLowerCase() === 'indeterminate',
      ) ??
      nonDone[0];

    if (!chosen) {
      return {
        transitioned: false,
        statusName: preferredStatusName ?? 'In Review',
        reason: 'No non-Done return transition is available on this workflow',
      };
    }

    const postRes = await client.requestJira(
      route`/rest/api/3/issue/${issueKey}/transitions`,
      {
        method: 'POST',
        headers: {
          Accept: 'application/json',
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ transition: { id: chosen.id } }),
      },
    );

    if (!postRes.ok) {
      return {
        transitioned: false,
        statusName: chosen.to?.name ?? chosen.name,
        reason: `Jira returned ${postRes.status} while transitioning back`,
      };
    }

    return {
      transitioned: true,
      statusName: chosen.to?.name ?? chosen.name,
    };
  } catch (err) {
    return {
      transitioned: false,
      statusName: preferredStatusName ?? 'In Review',
      reason: err instanceof Error ? err.message : 'Transition request failed',
    };
  }
}

export function buildAutoRevertAdfComment(params: {
  reverted: boolean;
  targetStatus: string;
  dealCode: string;
  reason: string;
}): AdfDocument {
  const headline = params.reverted
    ? `Moved back to ${params.targetStatus}. This deal is blocked: ${params.reason} Attach the Hurdle approval gate to stop this before it happens.`
    : `This deal (${params.dealCode}) is blocked: ${params.reason} Hurdle could not move the ticket back automatically on this workflow. Attach the Hurdle approval gate to stop this transition before it happens.`;

  return {
    type: 'doc',
    version: 1,
    content: [
      adfParagraph(
        adfText('Hurdle Auto-Revert Guard: ', [{ type: 'strong' }]),
        adfText(headline),
      ),
    ],
  };
}

export async function postJiraComment(
  issueKey: string,
  body: AdfDocument,
  client: ProductRequestClient = createDefaultProductClient(),
): Promise<boolean> {
  const res = await client.requestJira(
    route`/rest/api/3/issue/${issueKey}/comment`,
    {
      method: 'POST',
      headers: {
        Accept: 'application/json',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ body }),
    },
  );
  return res.ok;
}

export async function deleteJiraIssue(
  issueKey: string,
  client: ProductRequestClient = createDefaultProductClient(),
): Promise<boolean> {
  const res = await client.requestJira(route`/rest/api/3/issue/${issueKey}`, {
    method: 'DELETE',
  });
  return res.ok || res.status === 404;
}

export interface JiraGateEntityProperty {
  gate: 'Clears hurdle' | 'At risk' | 'Blocked';
  rawStatus: GateStatus;
  chanceOfClearing: number;
  cvar5: number;
  openBlockers: number;
  updatedAt: string;
}

/**
 * Writes the deal's live gate status to the indexed `hurdle-gate` Jira issue
 * entity property so native JQL queries (`hurdleGate = "Blocked"`,
 * `hurdleChance < 60`, `hurdleBlockers > 0`) work across Jira filters and boards.
 * Display & search only; enforcement strictly reads app-owned Forge KVS.
 */
export async function setJiraIssueGateProperty(
  issueKey: string,
  payload: JiraGateEntityProperty,
  client: ProductRequestClient = createDefaultProductClient(),
): Promise<boolean> {
  try {
    const res = await client.requestJira(
      route`/rest/api/3/issue/${issueKey}/properties/hurdle-gate`,
      {
        method: 'PUT',
        headers: {
          Accept: 'application/json',
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(payload),
      },
    );
    return res.ok;
  } catch {
    return false;
  }
}

export interface JiraAttachmentSummary {
  id: string;
  filename: string;
  mimeType: string;
  size: number;
  created: string;
  isSpreadsheet: boolean;
}

const MAX_SPREADSHEET_BYTES = 10 * 1024 * 1024;

export async function listJiraIssueAttachments(
  issueKey: string,
  client: ProductRequestClient = createDefaultProductClient(),
): Promise<JiraAttachmentSummary[]> {
  const res = await client.requestJira(
    route`/rest/api/3/issue/${issueKey}?fields=attachment`,
    { headers: { Accept: 'application/json' } },
  );
  if (!res.ok) {
    throw new Error(
      `Could not read attachments on ${issueKey} (${res.status} ${res.statusText})`,
    );
  }
  const data = (await res.json()) as {
    fields?: {
      attachment?: Array<{
        id: string;
        filename: string;
        mimeType?: string;
        size?: number;
        created?: string;
      }>;
    };
  };
  const items = data.fields?.attachment ?? [];
  return items.map((a) => {
    const lower = (a.filename ?? '').toLowerCase();
    return {
      id: String(a.id),
      filename: a.filename,
      mimeType: a.mimeType ?? 'application/octet-stream',
      size: Number(a.size ?? 0),
      created: a.created ?? '',
      isSpreadsheet: lower.endsWith('.xlsx') || lower.endsWith('.csv'),
    };
  });
}

export async function downloadJiraAttachmentBuffer(
  attachmentId: string,
  client: ProductRequestClient = createUserProductClient(),
): Promise<Buffer> {
  const res = await client.requestJira(
    route`/rest/api/3/attachment/content/${attachmentId}`,
    { headers: { Accept: '*/*' } },
  );
  if (!res.ok) {
    throw new Error(
      `Failed to download Jira attachment ${attachmentId} (${res.status} ${res.statusText})`,
    );
  }
  const contentLenHeader = res.headers?.get?.('content-length');
  if (contentLenHeader) {
    const declaredBytes = Number(contentLenHeader);
    if (Number.isFinite(declaredBytes) && declaredBytes > MAX_SPREADSHEET_BYTES) {
      throw new Error(
        `Spreadsheet attachment is ${(declaredBytes / (1024 * 1024)).toFixed(1)} MB (limit is 10 MB).`,
      );
    }
  }
  // Stream-cap reads when a ReadableStream body is exposed so oversized files
  // cannot OOM the Forge runtime before size validation.
  const maybeBody = (res as unknown as {
    body?: { getReader?: () => { read: () => Promise<{ done: boolean; value?: Uint8Array }>; cancel: () => Promise<void> } };
  }).body;
  if (maybeBody && typeof maybeBody.getReader === 'function') {
    const reader = maybeBody.getReader();
    const chunks: Buffer[] = [];
    let totalBytes = 0;
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      if (value) {
        totalBytes += value.byteLength;
        if (totalBytes > MAX_SPREADSHEET_BYTES) {
          await reader.cancel().catch(() => {});
          throw new Error(
            `Spreadsheet attachment exceeds the 10 MB limit (stopped at ${(totalBytes / (1024 * 1024)).toFixed(1)} MB).`,
          );
        }
        chunks.push(Buffer.from(value));
      }
    }
    return Buffer.concat(chunks, totalBytes);
  }

  const arrBuf = await res.arrayBuffer();
  if (arrBuf.byteLength > MAX_SPREADSHEET_BYTES) {
    throw new Error(
      `Spreadsheet attachment is ${(arrBuf.byteLength / (1024 * 1024)).toFixed(1)} MB (limit is 10 MB).`,
    );
  }
  return Buffer.from(arrBuf);
}
