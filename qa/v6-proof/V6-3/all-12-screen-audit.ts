import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import {
  createPortfolioDemoDeals,
  evaluateDealTimelineReplay,
  evaluateValuation,
  compileValuationLayout,
  runSimulation,
} from '../../../src/engine/index';
import { formatTicketBlockerSubject } from '../../../src/shared/gateLabel';

const FIXED_NOW = Date.UTC(2026, 2, 1);

interface AuditDealRow {
  code: string;
  title: string;
  announcedDate: string;
  gateStatus: string;
  pHurdleMetPct: number;
  expectedNpvM: number;
  expectedUpsidePct: number;
  cvar5UpsidePct: number;
  standaloneValueM: number;
  totalValueM: number;
  purchasePriceM: number;
  p10Price: number;
  p50Price: number;
  p90Price: number;
  primaryReason: string;
  verdictSentence: string;
  timelineCount: number;
  timelineGates: string[];
  issues: string[];
}

const deals = createPortfolioDemoDeals('CD');
const rows: AuditDealRow[] = [];
const globalIssues: string[] = [];
const danglingPattern = /\b(and|or|of|in|on|to|for|the|phase|with)\s+flagged$/i;

for (const { meta, graph } of deals) {
  const issues: string[] = [];
  const res = runSimulation(
    meta,
    graph,
    { trials: 5000, degreesOfFreedom: 5, seed: 42, triggerSource: 'manual' },
    FIXED_NOW,
  );
  const layout = compileValuationLayout(graph);
  const baseEval = evaluateValuation(
    graph.model,
    layout,
    graph.nodes.map((n) => n.baseValue),
  );
  const standaloneValueM = baseEval.standaloneValueM ?? 0;
  const totalValueM = (baseEval.standaloneValueM ?? 0) + (baseEval.pvSynergiesM ?? 0);
  const purchasePriceM = baseEval.totalPricePaidM ?? graph.model.equityPurchasePriceM ?? 0;

  const expectedNpvM = res.acquirerMetrics?.npvToAcquirerM ?? baseEval.npvToAcquirerM ?? 0;

  // Check every finite number and economic bound
  const nums: Array<[string, number]> = [
    ['pHurdleMet', res.pHurdleMet],
    ['expectedNpvM', expectedNpvM],
    ['baseUpsidePct', res.baseUpsidePct],
    ['p10UpsidePct', res.p10UpsidePct],
    ['p50UpsidePct', res.p50UpsidePct],
    ['p90UpsidePct', res.p90UpsidePct],
    ['cvar5UpsidePct', res.cvar5UpsidePct],
    ['p10Price', res.p10Price],
    ['p50Price', res.p50Price],
    ['p90Price', res.p90Price],
    ['standaloneValueM', standaloneValueM],
    ['totalValueM', totalValueM],
  ];
  for (const [k, v] of nums) {
    if (!Number.isFinite(v)) issues.push(`${k} is not finite (${v})`);
  }
  if (res.cvar5UpsidePct < -100.01) {
    issues.push(`Impossible CVaR loss < -100%: ${res.cvar5UpsidePct.toFixed(2)}%`);
  }
  if (res.p10UpsidePct < -100.01) {
    issues.push(`Impossible P10 upside < -100%: ${res.p10UpsidePct.toFixed(2)}%`);
  }
  if (standaloneValueM < 0 || totalValueM < 0) {
    issues.push(`Negative enterprise value: standalone=${standaloneValueM}, total=${totalValueM}`);
  }
  if (res.p10Price < 0 || res.p50Price < 0 || res.p90Price < 0) {
    issues.push(`Negative valuation percentile: p10=${res.p10Price}, p50=${res.p50Price}, p90=${res.p90Price}`);
  }
  if (res.p10Price > res.p50Price + 1e-6 || res.p50Price > res.p90Price + 1e-6) {
    issues.push(`Non-monotonic percentiles: p10=${res.p10Price}, p50=${res.p50Price}, p90=${res.p90Price}`);
  }

  // Check every Jira ticket blocker subject formatting
  for (const node of graph.nodes) {
    for (const b of node.jiraBindings) {
      if (b.diligenceState === 'flagged') {
        issues.push(`Hindsight flag present on announcement day: ${b.summary}`);
      }
      const subj = formatTicketBlockerSubject(b.summary);
      const phrase = `${subj} flagged`;
      if (danglingPattern.test(phrase)) {
        issues.push(`Dangling blocker phrase: "${phrase}" from "${b.summary}"`);
      }
      if (/^(Assess|Evaluate|Review|Verify|Track)\s+/i.test(phrase)) {
        issues.push(`Leading verb not stripped in blocker phrase: "${phrase}"`);
      }
    }
  }

  // Check primary reason & verdict sentence
  const primaryReason = res.gateProofs?.find((p) => !p.passed)?.detail ?? res.gateProofs?.[0]?.detail ?? '';
  const verdictSentence = res.verdictSentence ?? '';
  if (danglingPattern.test(primaryReason) || /NaN|Infinity|undefined|\$-/i.test(primaryReason + verdictSentence)) {
    issues.push(`Broken reason/verdict text: "${primaryReason}" | "${verdictSentence}"`);
  }

  // Check timeline replay points
  const replay = evaluateDealTimelineReplay(meta, graph, FIXED_NOW, 1000);
  if (replay.length < 3) {
    issues.push(`Expected >= 3 timeline events, got ${replay.length}`);
  }
  for (const pt of replay) {
    if (!Number.isFinite(pt.cvar5UpsidePct) || pt.cvar5UpsidePct < -100.01) {
      issues.push(`Timeline ${pt.date} invalid CVaR: ${pt.cvar5UpsidePct}`);
    }
    if (danglingPattern.test(pt.verdictSentence) || /NaN|Infinity|undefined/i.test(pt.verdictSentence)) {
      issues.push(`Timeline ${pt.date} broken sentence: "${pt.verdictSentence}"`);
    }
  }

  if (issues.length > 0) {
    globalIssues.push(`${meta.code}: ${issues.join('; ')}`);
  }

  rows.push({
    code: meta.code,
    title: meta.title,
    announcedDate: meta.announcedDate ?? '',
    gateStatus: res.gateStatus,
    pHurdleMetPct: Math.round(res.pHurdleMet * 100),
    expectedNpvM: Number(expectedNpvM.toFixed(1)),
    expectedUpsidePct: Number(res.p50UpsidePct.toFixed(1)),
    cvar5UpsidePct: Number(res.cvar5UpsidePct.toFixed(1)),
    standaloneValueM: Number(standaloneValueM.toFixed(1)),
    totalValueM: Number(totalValueM.toFixed(1)),
    purchasePriceM: Number(purchasePriceM.toFixed(1)),
    p10Price: Number(res.p10Price.toFixed(1)),
    p50Price: Number(res.p50Price.toFixed(1)),
    p90Price: Number(res.p90Price.toFixed(1)),
    primaryReason,
    verdictSentence,
    timelineCount: replay.length,
    timelineGates: replay.map((r) => `${r.date}:${r.gateStatus}(${Math.round(r.pHurdleMet * 100)}%,${r.cvar5UpsidePct.toFixed(1)}%)`),
    issues,
  });
}

const outPath = join(process.cwd(), 'qa/v6-proof/V6-3/all-12-screen-audit.json');
writeFileSync(
  outPath,
  JSON.stringify(
    {
      generatedAt: new Date().toISOString(),
      dealCount: rows.length,
      spread: {
        CLEARED: rows.filter((r) => r.gateStatus === 'CLEARED').length,
        DRIFT: rows.filter((r) => r.gateStatus === 'DRIFT').length,
        BLOCKED: rows.filter((r) => r.gateStatus === 'BLOCKED').length,
      },
      totalIssues: globalIssues.length,
      globalIssues,
      rows,
    },
    null,
    2,
  ),
);

console.log(`Audited ${rows.length} deals. Total issues: ${globalIssues.length}`);
for (const r of rows) {
  console.log(
    `${r.code.padEnd(11)} | ${r.gateStatus.padEnd(7)} | P=${String(r.pHurdleMetPct).padStart(3)}% | CVaR=${String(r.cvar5UpsidePct).padStart(6)}% | Price=$${r.purchasePriceM}M | Val=$${r.totalValueM}M | ${r.primaryReason}`,
  );
}
if (globalIssues.length > 0) {
  console.error('ISSUES:', globalIssues);
  process.exit(1);
}
