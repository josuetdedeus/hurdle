import { createPortfolioDemoDeals, runSimulation } from '../../../src/engine/index';
import type { GateThresholds } from '../../../src/shared/types';

const deals = createPortfolioDemoDeals('CD');
const FIXED_NOW = Date.UTC(2026, 2, 1);

// First-principles committee default rules (not tuned to outcomes):
// - <50% P(NPV>0) => Blocked (more likely to destroy value than create it)
// - 50%-70% => At risk (positive expected value, material downside dispersion)
// - >=70% => Clears hurdle (standard institutional 70%-80% capital-allocation confidence)
// - CVaR 5% < -50% => Blocked (catastrophic >50% impairment in worst 5% tail)
// - CVaR 5% between -40% and -50% => At risk
const v6Thresholds: GateThresholds = {
  targetUpsidePct: 0,
  minHurdleProbability: 0.50,
  driftHurdleProbability: 0.70,
  maxCvar5LossPct: 50,
  cvarWarningBufferPct: 10,
  blockOnCriticalFlag: true,
};

// Note: this dry-run tests pure announcement-date ticket states (all unclosed regulatory/diligence checks = in_progress)
// and uniform hurdleRiskPremium = 0, BEFORE applying the valuation.ts limited-liability floor (we'll see current valuation.ts too)
for (const { meta, graph } of deals) {
  const cleanMeta = { ...meta, thresholds: v6Thresholds };
  const cleanGraph = {
    ...graph,
    model: { ...graph.model, hurdleRiskPremium: 0 },
    nodes: graph.nodes.map((n) => ({
      ...n,
      jiraBindings: n.jiraBindings.map((b) => ({
        ...b,
        // Announcement day: pre-sign internal audit verified on AVGO-VMW only; all regulatory/post-sign reviews = in_progress
        diligenceState:
          meta.code === 'AVGO-VMW' ? ('verified' as const) : ('in_progress' as const),
      })),
    })),
  };

  const res = runSimulation(
    cleanMeta,
    cleanGraph,
    { trials: 5000, degreesOfFreedom: 5, seed: 42, triggerSource: 'manual' },
    FIXED_NOW,
  );
  console.log(
    `${meta.code.padEnd(11)} | ${res.gateStatus.padEnd(8)} | P=${(res.pHurdleMet * 100).toFixed(1).padStart(5)}% | CVaR=${res.cvar5UpsidePct.toFixed(1).padStart(6)}% | NPV=${Math.round(res.acquirerMetrics?.npvToAcquirerM ?? 0).toString().padStart(7)}M | outcome=${meta.whatHappenedNext?.outcomeLabel}`,
  );
}
