import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { createPortfolioDemoDeals, runSimulation } from '../../../src/engine/index';
import { formatTicketBlockerSubject } from '../../../src/shared/gateLabel';

const outDir = join(process.cwd(), 'qa/v6-proof/V6-1');
mkdirSync(outDir, { recursive: true });

const deals = createPortfolioDemoDeals('CD');
const FIXED_NOW = Date.UTC(2026, 2, 1);

const counts = { CLEARED: 0, DRIFT: 0, BLOCKED: 0 };
const results = deals.map(({ meta, graph }) => {
  const res = runSimulation(
    meta,
    graph,
    { trials: 5000, degreesOfFreedom: 5, seed: 42, triggerSource: 'manual' },
    FIXED_NOW,
  );
  counts[res.gateStatus]++;

  const ticketSubjects = graph.nodes
    .flatMap((n) => n.jiraBindings)
    .map((b) => ({
      summary: b.summary,
      state: b.diligenceState,
      formattedBlocker: `${formatTicketBlockerSubject(b.summary)} flagged`,
    }));

  return {
    code: meta.code,
    title: meta.title,
    announcedDate: meta.announcedDate,
    gateStatus: res.gateStatus,
    pHurdlePct: Number((res.pHurdleMet * 100).toFixed(1)),
    cvar5Pct: Number(res.cvar5UpsidePct.toFixed(1)),
    npvM: Math.round(res.acquirerMetrics?.npvToAcquirerM ?? 0),
    standaloneM: Math.round(res.acquirerMetrics?.standaloneValueM ?? 0),
    irrPct:
      res.acquirerMetrics?.baseDealIrr !== null && res.acquirerMetrics?.baseDealIrr !== undefined
        ? Number((res.acquirerMetrics.baseDealIrr * 100).toFixed(1))
        : null,
    waccPct: res.acquirerMetrics ? Number((res.acquirerMetrics.wacc * 100).toFixed(1)) : null,
    outcomeLabel: meta.whatHappenedNext?.outcomeLabel,
    outcomeCategory: meta.whatHappenedNext?.outcomeCategory,
    backtestAlignment: meta.whatHappenedNext?.backtestAlignment,
    ticketSubjects,
    timelineReplay: (meta.timelineReplay ?? []).map((p) => ({
      date: p.date,
      title: p.title,
      gate: p.gateStatus,
      prob: `${Math.round(p.pHurdleMet * 100)}%`,
      cvar: `${p.cvar5UpsidePct.toFixed(1)}%`,
    })),
  };
});

writeFileSync(join(outDir, 'after-calibration.json'), JSON.stringify({ counts, results }, null, 2));
console.log('=== V6 SPREAD (ZERO OUTCOME TUNING) ===', counts);
for (const r of results) {
  const tl = r.timelineReplay.map((t) => `${t.date}:${t.gate}(${t.prob})`).join(' -> ');
  console.log(
    `${r.code.padEnd(11)} | ${r.gateStatus.padEnd(7)} | P=${r.pHurdlePct.toFixed(1).padStart(5)}% | CVaR=${r.cvar5Pct.toFixed(1).padStart(6)}% | NPV=${String(r.npvM).padStart(7)}M | IRR=${String(r.irrPct ?? '--').padStart(5)}% vs ${r.waccPct}% | ${tl}`,
  );
}
