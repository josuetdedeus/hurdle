import type {
  DealTimelineEvent,
  ShockDelta,
  ThesisGraph,
  ThesisMeta,
  TimelineReplayPoint,
} from '../shared/types';
import { runSimulation } from './simulate';

/**
 * Replays a deal across its real chronological public milestones (announcement,
 * regulator actions, remedies, price updates, close/termination, write-downs),
 * updating Jira diligence ticket states and public shocks ONLY on the date each
 * event actually occurred. Uses Hurdle's exact Monte Carlo & gate engine.
 */
export function evaluateDealTimelineReplay(
  meta: ThesisMeta,
  graph: ThesisGraph,
  nowMs: number = Date.UTC(2026, 2, 1),
  trials: number = 2500,
): TimelineReplayPoint[] {
  const events: DealTimelineEvent[] = meta.timelineEvents ?? [];
  if (events.length === 0) return [];

  // Deep-clone graph nodes so chronological transitions accumulate cleanly without mutating the live graph
  const runningNodes = graph.nodes.map((n) => ({
    ...n,
    jiraBindings: n.jiraBindings.map((b) => ({ ...b })),
  }));
  let cumulativeShocks: ShockDelta[] = [];

  const points: TimelineReplayPoint[] = [];

  for (const ev of events) {
    if (ev.ticketStateChanges && ev.ticketStateChanges.length > 0) {
      for (const ch of ev.ticketStateChanges) {
        const node = runningNodes.find((n) => n.key === ch.nodeKey);
        if (!node) continue;
        if (node.jiraBindings.length > 0) {
          for (const b of node.jiraBindings) {
            b.diligenceState = ch.state;
            if (ch.isCritical !== undefined) b.isCritical = ch.isCritical;
            if (ch.note) b.summary = ch.note;
          }
        } else {
          node.jiraBindings.push({
            issueKey: `${meta.projectKey}-TL`,
            summary: ch.note ?? ev.title,
            statusName:
              ch.state === 'verified'
                ? 'Done'
                : ch.state === 'flagged'
                  ? 'Flagged'
                  : 'In Progress',
            diligenceState: ch.state,
            isCritical: ch.isCritical ?? false,
            impactLevel: ch.state === 'flagged' ? 'high' : 'low',
            varianceMultiplier: ch.state === 'flagged' ? 1.5 : 1.0,
            downsideHaircutPct: 0,
            updatedAt: `${ev.date}T00:00:00.000Z`,
          });
        }
      }
    }

    if (ev.shocks && ev.shocks.length > 0) {
      const shockMap = new Map<string, ShockDelta>(
        cumulativeShocks.map((s) => [s.nodeKey, s]),
      );
      for (const s of ev.shocks) {
        shockMap.set(s.nodeKey, s);
      }
      cumulativeShocks = Array.from(shockMap.values());
    }

    const stepGraph: ThesisGraph = {
      ...graph,
      nodes: runningNodes.map((n) => ({
        ...n,
        jiraBindings: n.jiraBindings.map((b) => ({ ...b })),
      })),
    };

    const res = runSimulation(
      meta,
      stepGraph,
      {
        trials,
        degreesOfFreedom: 5,
        seed: 42,
        shocks: cumulativeShocks,
        triggerSource: 'manual',
        skipExtras: true,
      },
      nowMs,
    );

    points.push({
      date: ev.date,
      title: ev.title,
      summary: ev.summary,
      eventType: ev.eventType,
      sourceUrl: ev.sourceUrl,
      sourceLabel: ev.sourceLabel,
      gateStatus: res.gateStatus,
      pHurdleMet: res.pHurdleMet,
      cvar5UpsidePct: res.cvar5UpsidePct,
      verdictSentence:
        res.verdictSentence ??
        `${Math.round(res.pHurdleMet * 100)}% chance of clearing, downside ${res.cvar5UpsidePct.toFixed(1)}%.`,
    });
  }

  return points;
}
