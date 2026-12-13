import { route } from '@forge/api';
import type {
  AssumptionKind,
  AssumptionUnit,
  ConfluenceSpaceInfo,
  SimulationResult,
  ThesisBundle,
  ThesisMeta,
} from '../shared/types';
import {
  createDefaultProductClient,
  type ProductRequestClient,
} from './jira';

export interface ConfluencePageRecord {
  id: string;
  title: string;
  spaceId: string;
  versionNumber: number;
  storageValue: string;
}

export interface ParsedAssumptionRow {
  key: string;
  label: string;
  kind: AssumptionKind;
  unit: AssumptionUnit;
  baseValue: number;
  downsideValue: number;
  upsideValue: number;
  stdDev: number;
  ttlDays?: number;
  linkedIssueKeys: string[];
}

export interface ParsedConfluenceTableResult {
  rows: ParsedAssumptionRow[];
  unmappedRows: string[];
  warnings: string[];
}

export const SUPPORTED_MODEL_KEYS = new Set([
  'fx_rate',
  'wacc',
  'rev_cagr',
  'ebitda_margin',
  'fcf_conversion',
  'term_growth',
  'customer_retention',
  'synergy_realization',
  'exit_multiple',
  'interest_rate',
]);

export function decodeHtmlEntities(input: string): string {
  return input
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/&#(\d+);/g, (_m, code) => String.fromCharCode(Number(code)));
}

export function stripHtmlTags(input: string): string {
  return decodeHtmlEntities(input.replace(/<[^>]+>/g, ' '))
    .replace(/\s+/g, ' ')
    .trim();
}

export function escapeXml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

const CANONICAL_KEY_ALIASES: Array<{ match: RegExp; key: string; kind: AssumptionKind; unit: AssumptionUnit }> = [
  { match: /\b(fx|eur\/usd|usd\/eur|gbp\/usd|exchange\s*rate|fx_rate)\b/i, key: 'fx_rate', kind: 'macro', unit: 'fx_rate' },
  { match: /\b(wacc|discount\s*rate)\b/i, key: 'wacc', kind: 'macro', unit: 'percent' },
  { match: /\b(rev(enue)?\s*(cagr|growth)|rev_cagr)\b/i, key: 'rev_cagr', kind: 'operating', unit: 'percent' },
  { match: /\b(ebitda\s*margin|ebitda_margin)\b/i, key: 'ebitda_margin', kind: 'operating', unit: 'percent' },
  { match: /\b(fcf|free\s*cash\s*flow|fcf_conversion)\b/i, key: 'fcf_conversion', kind: 'operating', unit: 'percent' },
  { match: /\b(term(inal)?\s*growth|term_growth)\b/i, key: 'term_growth', kind: 'valuation', unit: 'percent' },
  { match: /\b(customer|retention|renewal|volume\s*factor|customer_retention)\b/i, key: 'customer_retention', kind: 'binary_catalyst', unit: 'ratio' },
  { match: /\b(synerg(y|ies)|synergy_realization)\b/i, key: 'synergy_realization', kind: 'operating', unit: 'ratio' },
  { match: /\b(exit\s*multiple|ev\/ebitda|exit_multiple)\b/i, key: 'exit_multiple', kind: 'valuation', unit: 'multiple' },
  { match: /\b(interest\s*rate|debt\s*rate|interest_rate)\b/i, key: 'interest_rate', kind: 'macro', unit: 'percent' },
];

function inferUnit(rawUnit: string | undefined, rawSample: string, fallback: AssumptionUnit): AssumptionUnit {
  const u = (rawUnit ?? '').toLowerCase().trim();
  if (u === 'percent' || u === '%' || u === 'pct') return 'percent';
  if (u === 'bps' || u === 'basis points') return 'bps';
  if (u === 'fx_rate' || u === 'fx' || u.includes('/')) return 'fx_rate';
  if (u === 'multiple' || u === 'x') return 'multiple';
  if (u === 'currency' || u === 'usd' || u === 'eur' || u === 'gbp' || u === '$') return 'currency';
  if (u === 'ratio') return 'ratio';

  if (rawSample.includes('%')) return 'percent';
  if (/\bbps\b/i.test(rawSample)) return 'bps';
  if (/\d\s*x\b/i.test(rawSample)) return 'multiple';
  return fallback;
}

function parseNumericCell(raw: string, unit: AssumptionUnit): number | null {
  const cleaned = raw.trim();
  if (!cleaned) return null;

  const hasPercent = cleaned.includes('%');
  const hasBps = /\bbps\b/i.test(cleaned);
  const match = cleaned.replace(/,/g, '').match(/-?\d+(?:\.\d+)?/);
  if (!match) return null;

  const num = Number(match[0]);
  if (!Number.isFinite(num)) return null;

  if (hasBps) {
    return num / 10000;
  }
  if (hasPercent) {
    return num / 100;
  }
  // If unit is percent and analyst wrote "14.5" without "%", normalize > 1.5 to decimal
  if (unit === 'percent' && Math.abs(num) > 1.5) {
    return num / 100;
  }
  return num;
}

function toSnakeKey(label: string): string {
  return label
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 32);
}

function extractJiraKeys(raw: string): string[] {
  const matches = raw.toUpperCase().match(/\b[A-Z][A-Z0-9]+-\d+\b/g);
  return matches ? Array.from(new Set(matches)) : [];
}

/**
 * Parses standard Confluence Storage XHTML assumption tables into typed
 * assumption rows. Supports flexible headers and auto-calibrates stdDev
 * from the downside/upside P5-P95 span when no StdDev column is present.
 */
export function parseConfluenceAssumptionTable(
  xhtml: string,
): ParsedConfluenceTableResult {
  const warnings: string[] = [];
  const tableMatches = xhtml.match(/<table[\s\S]*?<\/table>/gi) ?? [];

  for (const tableHtml of tableMatches) {
    const rowMatches = tableHtml.match(/<tr[\s\S]*?<\/tr>/gi) ?? [];
    if (rowMatches.length < 2) {
      continue;
    }

    const extractCells = (rowHtml: string): string[] => {
      const cells = rowHtml.match(/<(?:th|td)[\s\S]*?<\/(?:th|td)>/gi) ?? [];
      return cells.map((c) => stripHtmlTags(c));
    };

    const headerRow = rowMatches[0];
    if (!headerRow) {
      continue;
    }
    const headers = extractCells(headerRow).map((h) => h.toLowerCase());

    const findCol = (patterns: RegExp[]): number =>
      headers.findIndex((h) => patterns.some((p) => p.test(h)));

    const labelCol = findCol([/assumption/, /driver/, /variable/, /metric/, /input/]);
    const keyCol = findCol([/^key$/, /node\s*key/, /slug/, /id$/]);
    const baseCol = findCol([/\bbase\b/, /expected/, /central/]);
    const downsideCol = findCol([/downside/, /bear/, /\blow\b/, /p10/]);
    const upsideCol = findCol([/upside/, /bull/, /\bhigh\b/, /p90/]);
    const unitCol = findCol([/unit/, /type/]);
    const stdCol = findCol([/std/, /sigma/, /vol(atility)?/]);
    const jiraCol = findCol([/jira/, /ticket/, /diligence/, /issue/]);
    const ttlCol = findCol([/ttl/, /expiry/, /freshness/]);

    if (baseCol === -1 || (labelCol === -1 && keyCol === -1)) {
      continue;
    }

    const rows: ParsedAssumptionRow[] = [];
    const unmappedRows: string[] = [];

    for (let r = 1; r < rowMatches.length; r++) {
      const cells = extractCells(rowMatches[r]);
      if (cells.length === 0) continue;

      const rawLabel = labelCol >= 0 ? cells[labelCol] ?? '' : '';
      const rawKey = keyCol >= 0 ? cells[keyCol] ?? '' : '';
      const label = rawLabel || rawKey;
      if (!label) continue;

      const alias =
        CANONICAL_KEY_ALIASES.find(
          (a) => a.match.test(rawKey) || a.match.test(label),
        ) ?? null;

      const key = rawKey
        ? toSnakeKey(rawKey)
        : alias?.key ?? toSnakeKey(label);
      if (!key) continue;

      if (!SUPPORTED_MODEL_KEYS.has(key)) {
        unmappedRows.push(label);
        warnings.push(
          `Row "${label}" (${key}) is not used by the acquisition model. Map it to a supported driver or remove it.`,
        );
        continue;
      }

      const rawBase = cells[baseCol] ?? '';
      const rawDownside = downsideCol >= 0 ? cells[downsideCol] ?? '' : '';
      const rawUpside = upsideCol >= 0 ? cells[upsideCol] ?? '' : '';
      const rawUnit = unitCol >= 0 ? cells[unitCol] ?? '' : '';
      const rawStd = stdCol >= 0 ? cells[stdCol] ?? '' : '';
      const rawJira = jiraCol >= 0 ? cells[jiraCol] ?? '' : '';
      const rawTtl = ttlCol >= 0 ? cells[ttlCol] ?? '' : '';

      const unit = inferUnit(
        rawUnit,
        `${rawBase} ${rawDownside} ${rawUpside}`,
        alias?.unit ?? 'ratio',
      );
      const kind: AssumptionKind = alias?.kind ?? 'operating';

      const baseValue = parseNumericCell(rawBase, unit);
      if (baseValue === null) {
        warnings.push(`Skipped row "${label}": could not parse Base value "${rawBase}".`);
        continue;
      }

      const parsedDown = parseNumericCell(rawDownside, unit);
      const parsedUp = parseNumericCell(rawUpside, unit);
      const downsideValue = parsedDown ?? baseValue * 0.9;
      const upsideValue = parsedUp ?? baseValue * 1.1;

      const parsedStd = parseNumericCell(rawStd, unit);
      const span = Math.abs(upsideValue - downsideValue);
      // P5-P95 span equals ~3.29 standard deviations under normal approximation
      const stdDev =
        parsedStd !== null && parsedStd > 0
          ? parsedStd
          : span > 1e-6
            ? Number((span / 3.29).toFixed(5))
            : Math.max(0.005, Math.abs(baseValue) * 0.05);

      const ttlMatch = rawTtl.match(/\d+/);
      const ttlDays = ttlMatch ? Number(ttlMatch[0]) : undefined;

      rows.push({
        key,
        label,
        kind,
        unit,
        baseValue,
        downsideValue,
        upsideValue,
        stdDev,
        ttlDays,
        linkedIssueKeys: extractJiraKeys(rawJira),
      });
    }

    if (rows.length > 0 || unmappedRows.length > 0) {
      return { rows, unmappedRows, warnings };
    }
  }

  warnings.push(
    'No parseable Assumption table found. Expected headers including "Assumption" and "Base".',
  );
  return { rows: [], unmappedRows: [], warnings };
}

function formatNodeValueForMemo(value: number, unit: AssumptionUnit): string {
  if (unit === 'percent') {
    return `${(value * 100).toFixed(2)}%`;
  }
  if (unit === 'bps') {
    return `${Math.round(value * 10000)} bps`;
  }
  if (unit === 'multiple') {
    return `${value.toFixed(2)}x`;
  }
  if (unit === 'currency') {
    return `$${value.toFixed(2)}`;
  }
  return value.toFixed(3).replace(/0+$/, '').replace(/\.$/, '');
}

/**
 * Generates an executive Confluence Storage XHTML memo whose assumption
 * table can be edited in Confluence and synced straight back into Hurdle.
 */
export function buildConfluenceMemoXhtml(
  bundle: ThesisBundle,
  auditHeadHash?: string | null,
): string {
  const { meta, graph, latest } = bundle;
  const gateColor =
    latest.gateStatus === 'CLEARED'
      ? 'Green'
      : latest.gateStatus === 'DRIFT'
        ? 'Yellow'
        : 'Red';

  const assumptionRowsHtml = graph.nodes
    .map((node) => {
      const jiraText =
        node.jiraBindings.length > 0
          ? node.jiraBindings
              .map((b) => `${b.issueKey} (${b.diligenceState})`)
              .join(', ')
          : 'None';
      return [
        '<tr>',
        `<td><strong>${escapeXml(node.label)}</strong></td>`,
        `<td><code>${escapeXml(node.key)}</code></td>`,
        `<td>${escapeXml(formatNodeValueForMemo(node.baseValue, node.unit))}</td>`,
        `<td>${escapeXml(formatNodeValueForMemo(node.downsideValue, node.unit))}</td>`,
        `<td>${escapeXml(formatNodeValueForMemo(node.upsideValue, node.unit))}</td>`,
        `<td>${escapeXml(node.unit)}</td>`,
        `<td>${escapeXml(jiraText)}</td>`,
        '</tr>',
      ].join('');
    })
    .join('');

  const proofListHtml = latest.gateProofs
    .map(
      (p) =>
        `<li><strong>[${escapeXml(p.status.toUpperCase())}] ${escapeXml(p.label)}:</strong> ${escapeXml(p.actualText)} (Rule: ${escapeXml(p.thresholdText)})</li>`,
    )
    .join('');

  return [
    `<p><ac:structured-macro ac:name="status"><ac:parameter ac:name="colour">${gateColor}</ac:parameter><ac:parameter ac:name="title">HURDLE GATE: ${escapeXml(latest.gateStatus)}</ac:parameter></ac:structured-macro> `,
    `<strong>${escapeXml(meta.title)} (${escapeXml(meta.code)})</strong> | Sector: ${escapeXml(meta.sector)} | IC Ticket: <code>${escapeXml(meta.icIssueKey ?? 'Unlinked')}</code></p>`,
    '<h2>1. Live Quantitative Verdict</h2>',
    '<table><thead><tr><th>Metric</th><th>Value</th><th>IC Rule</th></tr></thead><tbody>',
    `<tr><td><strong>Chance of Clearing</strong></td><td>${(latest.pHurdleMet * 100).toFixed(1)}%</td><td>&gt;= ${(meta.thresholds.minHurdleProbability * 100).toFixed(0)}% (At risk &lt; ${(meta.thresholds.driftHurdleProbability * 100).toFixed(0)}%)</td></tr>`,
    `<tr><td><strong>Downside Case (Worst 5% Avg)</strong></td><td>${latest.cvar5UpsidePct >= 0 ? '+' : ''}${latest.cvar5UpsidePct.toFixed(1)}%</td><td>&gt;= -${meta.thresholds.maxCvar5LossPct.toFixed(0)}%</td></tr>`,
    (() => {
      const sym = graph.model.currencySymbol ?? '$';
      const fmtM = (valM: number): string => {
        const abs = Math.abs(valM);
        const sign = valM < 0 ? '-' : '';
        return abs >= 1000 ? `${sign}${sym}${(abs / 1000).toFixed(1)}B` : `${sign}${sym}${abs.toFixed(0)}M`;
      };
      if (graph.model.type === 'ma_acquirer' && latest.acquirerMetrics) {
        return `<tr><td><strong>P10 / P50 / P90 Deal Value</strong></td><td>${fmtM(latest.p10Price)} / ${fmtM(latest.p50Price)} / ${fmtM(latest.p90Price)}</td><td>Price Paid: ${fmtM(latest.acquirerMetrics.totalPricePaidM)} (Positive NPV hurdle)</td></tr>`;
      }
      return `<tr><td><strong>P10 / P50 / P90 Target</strong></td><td>${sym}${latest.p10Price.toFixed(2)} / ${sym}${latest.p50Price.toFixed(2)} / ${sym}${latest.p90Price.toFixed(2)}</td><td>Current: ${sym}${graph.model.currentPrice.toFixed(2)} (Hurdle +${meta.thresholds.targetUpsidePct}%)</td></tr>`;
    })(),
    `<tr><td><strong>Open Jira Blockers</strong></td><td>${latest.openBlockerCount}</td><td>Critical blockers = 0</td></tr>`,
    '</tbody></table>',
    '<h2>2. Assumption Dependency Table (Synced with Hurdle)</h2>',
    '<p>Edit any numeric assumption below and click <strong>Sync from Confluence</strong> inside Hurdle to re-run the 5,000-trial correlated Student-t simulation.</p>',
    '<table><thead><tr><th>Assumption</th><th>Key</th><th>Base</th><th>Downside</th><th>Upside</th><th>Unit</th><th>Linked Jira</th></tr></thead><tbody>',
    assumptionRowsHtml,
    '</tbody></table>',
    '<h2>3. Gate Rule Verification</h2>',
    `<ul>${proofListHtml}</ul>`,
    `<p><em>Managed by Hurdle Risk Engine. Trials: ${latest.trials} (Student-t df=${latest.degreesOfFreedom}, seed=${latest.seed}). Audit SHA-256: <code>${escapeXml((auditHeadHash ?? 'pending').slice(0, 16))}</code>.</em></p>`,
  ].join('');
}

export async function discoverConfluenceSpaces(
  client: ProductRequestClient = createDefaultProductClient(),
): Promise<{ available: boolean; spaces: ConfluenceSpaceInfo[] }> {
  try {
    const spaces: ConfluenceSpaceInfo[] = [];
    const seenIds = new Set<string>();
    let cursor: string | undefined;

    for (let page = 0; page < 5; page++) {
      const url = cursor
        ? route`/wiki/api/v2/spaces?limit=50&status=current&cursor=${cursor}`
        : route`/wiki/api/v2/spaces?limit=50&status=current`;
      const res = await client.requestConfluence(url, {
        headers: { Accept: 'application/json' },
      });
      if (!res.ok) {
        if (page === 0) return { available: false, spaces: [] };
        break;
      }
      const data = (await res.json()) as {
        results?: Array<{ id: string; key: string; name: string; type?: string }>;
        _links?: { next?: string };
      };
      for (const s of data.results ?? []) {
        const id = String(s.id);
        if (seenIds.has(id)) continue;
        seenIds.add(id);
        spaces.push({
          id,
          key: String(s.key),
          name: String(s.name),
          type: s.type,
        });
      }
      const nextLink = data._links?.next;
      if (!nextLink) break;
      const cursorMatch = nextLink.match(/[?&]cursor=([^&]+)/);
      if (!cursorMatch) break;
      cursor = decodeURIComponent(cursorMatch[1]);
    }
    return { available: true, spaces };
  } catch {
    // Graceful degradation on Jira-only sites where Confluence is not installed
    return { available: false, spaces: [] };
  }
}

export async function getConfluencePage(
  pageId: string,
  client: ProductRequestClient = createDefaultProductClient(),
): Promise<ConfluencePageRecord> {
  const res = await client.requestConfluence(
    route`/wiki/api/v2/pages/${pageId}?body-format=storage`,
    { headers: { Accept: 'application/json' } },
  );
  if (!res.ok) {
    throw new Error(
      `Failed to fetch Confluence page ${pageId} (${res.status} ${res.statusText})`,
    );
  }
  const page = (await res.json()) as {
    id: string;
    title: string;
    spaceId: string;
    version?: { number?: number };
    body?: { storage?: { value?: string } };
  };
  return {
    id: String(page.id),
    title: String(page.title),
    spaceId: String(page.spaceId),
    versionNumber: Number(page.version?.number ?? 1),
    storageValue: page.body?.storage?.value ?? '',
  };
}

export async function createConfluencePage(
  input: {
    spaceId: string;
    title: string;
    storageValue: string;
  },
  client: ProductRequestClient = createDefaultProductClient(),
): Promise<{ id: string; title: string; spaceId: string }> {
  const res = await client.requestConfluence(route`/wiki/api/v2/pages`, {
    method: 'POST',
    headers: {
      Accept: 'application/json',
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      spaceId: input.spaceId,
      status: 'current',
      title: input.title,
      body: {
        representation: 'storage',
        value: input.storageValue,
      },
    }),
  });
  if (!res.ok) {
    const errText = await res.text().catch(() => '');
    throw new Error(
      `Failed to create Confluence page (${res.status}): ${errText.slice(0, 240)}`,
    );
  }
  const created = (await res.json()) as {
    id: string;
    title: string;
    spaceId: string;
  };
  return {
    id: String(created.id),
    title: String(created.title),
    spaceId: String(created.spaceId),
  };
}

export async function updateConfluencePage(
  input: {
    pageId: string;
    title?: string;
    storageValue: string;
    versionMessage?: string;
  },
  client: ProductRequestClient = createDefaultProductClient(),
): Promise<{ id: string; versionNumber: number }> {
  const current = await getConfluencePage(input.pageId, client);
  const nextVersion = current.versionNumber + 1;

  const res = await client.requestConfluence(
    route`/wiki/api/v2/pages/${input.pageId}`,
    {
      method: 'PUT',
      headers: {
        Accept: 'application/json',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        id: input.pageId,
        status: 'current',
        title: input.title ?? current.title,
        spaceId: current.spaceId,
        body: {
          representation: 'storage',
          value: input.storageValue,
        },
        version: {
          number: nextVersion,
          message: input.versionMessage ?? 'Synced by Hurdle IC Ship Gate',
        },
      }),
    },
  );
  if (!res.ok) {
    const errText = await res.text().catch(() => '');
    throw new Error(
      `Failed to update Confluence page ${input.pageId} (${res.status}): ${errText.slice(0, 240)}`,
    );
  }
  return { id: input.pageId, versionNumber: nextVersion };
}

export interface ConfluenceDeleteResult {
  ok: boolean;
  status?: number;
  error?: string;
}

export async function deleteConfluencePageDetailed(
  pageId: string,
  client: ProductRequestClient = createDefaultProductClient(),
): Promise<ConfluenceDeleteResult> {
  try {
    const res = await client.requestConfluence(
      route`/wiki/api/v2/pages/${pageId}`,
      { method: 'DELETE' },
    );
    if (res.ok || res.status === 404) {
      return { ok: true, status: res.status };
    }
    const detail = await res.text().catch(() => '');
    return {
      ok: false,
      status: res.status,
      error: detail.slice(0, 180) || res.statusText || `HTTP ${res.status}`,
    };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'Confluence delete request failed',
    };
  }
}

export async function deleteConfluencePage(
  pageId: string,
  client: ProductRequestClient = createDefaultProductClient(),
): Promise<boolean> {
  const res = await deleteConfluencePageDetailed(pageId, client);
  return res.ok;
}

/**
 * Finds Hurdle demo IC Memo pages in a Confluence space so reset/re-seed can
 * clean up orphaned demo pages from earlier runs.
 */
export async function findConfluenceDemoPageIds(
  spaceId: string,
  client: ProductRequestClient = createDefaultProductClient(),
): Promise<string[]> {
  try {
    const res = await client.requestConfluence(
      route`/wiki/api/v2/spaces/${spaceId}/pages?limit=100&status=current`,
      { headers: { Accept: 'application/json' } },
    );
    if (!res.ok) return [];
    const data = (await res.json()) as {
      results?: Array<{ id?: string; title?: string }>;
    };
    return (data.results ?? [])
      .filter((p) => {
        const title = String(p.title ?? '');
        return /\bIC Memo \[\d{4,6}\]/i.test(title) || /Hurdle Demo/i.test(title);
      })
      .map((p) => String(p.id))
      .filter(Boolean);
  } catch {
    return [];
  }
}

export function buildGateFooterCommentHtml(params: {
  dealTitle: string;
  dealCode: string;
  gateLabel: string;
  prevGateLabel?: string;
  verdictSentence: string;
  detailLine: string;
  snapshotSequence?: number;
  auditHash: string;
}): string {
  const transition =
    params.prevGateLabel && params.prevGateLabel !== params.gateLabel
      ? `${params.prevGateLabel} -> ${params.gateLabel}`
      : params.gateLabel;
  const snapTag = params.snapshotSequence
    ? `Snapshot #${params.snapshotSequence} · `
    : '';

  return [
    `<p><strong>Hurdle Gate Note (${escapeXml(params.dealCode)}): ${escapeXml(transition)}</strong></p>`,
    `<p>${escapeXml(params.verdictSentence)}</p>`,
    `<p><em>What changed:</em> ${escapeXml(params.detailLine)}</p>`,
    `<p><small>${escapeXml(snapTag)}Verified fingerprint: <code>${escapeXml(params.auditHash.slice(0, 12))}</code></small></p>`,
  ].join('');
}

/**
 * Posts a plain-English gate transition note as a Confluence footer comment
 * without overwriting or creating unwanted versions of the analyst's memo body.
 */
export async function postConfluenceFooterComment(
  pageId: string,
  storageHtml: string,
  client: ProductRequestClient = createDefaultProductClient(),
): Promise<boolean> {
  try {
    const res = await client.requestConfluence(
      route`/wiki/api/v2/footer-comments`,
      {
        method: 'POST',
        headers: {
          Accept: 'application/json',
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          pageId,
          body: {
            representation: 'storage',
            value: storageHtml,
          },
        }),
      },
    );
    return res.ok;
  } catch {
    return false;
  }
}

/**
 * Generates a clean, readable Confluence Decision Record page recording what
 * the committee decided, on which snapshot numbers, and what has to stay true.
 */
export function buildDecisionRecordXhtml(params: {
  meta: ThesisMeta;
  result: SimulationResult;
  decisionTitle: string;
  decisionSummary: string;
  actorLabel: string;
  snapshotSequence: number;
  auditHash: string;
  overrideReason?: string;
}): string {
  const acq = params.result.acquirerMetrics;
  const probPct = Math.round(params.result.pHurdleMet * 100);
  const cvarPct = params.result.cvar5UpsidePct.toFixed(1);
  const topTruths = (params.result.breakevens ?? []).slice(0, 5);

  const metricRows = [
    `<tr><th>Decision</th><td><strong>${escapeXml(params.decisionTitle)}</strong></td></tr>`,
    `<tr><th>Recorded by</th><td>${escapeXml(params.actorLabel)} (Snapshot #${params.snapshotSequence})</td></tr>`,
    `<tr><th>Chance of clearing</th><td>${probPct}% (model estimate)</td></tr>`,
    `<tr><th>Downside case (worst 5% average)</th><td>${cvarPct}%</td></tr>`,
    ...(acq
      ? [
          `<tr><th>NPV to acquirer</th><td>${escapeXml(acq.currencySymbol)}${Math.round(acq.npvToAcquirerM).toLocaleString('en-US')}M</td></tr>`,
          `<tr><th>Deal IRR vs hurdle</th><td>${acq.baseDealIrr !== null ? (acq.baseDealIrr * 100).toFixed(1) + '%' : 'N/A'} vs ${(acq.hurdleRate * 100).toFixed(1)}% hurdle</td></tr>`,
          `<tr><th>Year-3 ROIC vs WACC</th><td>${(acq.year3Roic * 100).toFixed(1)}% vs ${(acq.wacc * 100).toFixed(1)}% WACC</td></tr>`,
        ]
      : []),
    ...(params.overrideReason
      ? [
          `<tr><th>Written override rationale</th><td>${escapeXml(params.overrideReason)}</td></tr>`,
        ]
      : []),
  ].join('');

  const truthItems =
    topTruths.length > 0
      ? `<ul>${topTruths
          .map((t) => `<li>${escapeXml(t.plainSentence)}</li>`)
          .join('')}</ul>`
      : '<p>All core drivers meet committee thresholds.</p>';

  return [
    `<h1>Decision Record: ${escapeXml(params.meta.title)} (${escapeXml(params.meta.code)})</h1>`,
    `<p>${escapeXml(params.decisionSummary)}</p>`,
    `<table><tbody>${metricRows}</tbody></table>`,
    `<h2>What has to stay true</h2>`,
    truthItems,
    `<p><small>Generated by Hurdle inside Atlassian Forge. Audit fingerprint: <code>${escapeXml(params.auditHash.slice(0, 16))}</code></small></p>`,
  ].join('');
}
