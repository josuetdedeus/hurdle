import { createPortfolioDemoDeals } from '../../../src/engine/presets';
import { evaluateValuation, compileValuationLayout, runSimulation } from '../../../src/engine/index';
import type { GateThresholds } from '../../../src/shared/types';

// Quick simulation test of steady-state terminal Capex + limited-liability floor + first-principles committee rules
// without touching ANY deal's filing inputs!
const deals = createPortfolioDemoDeals('CD');
const FIXED_NOW = Date.UTC(2026, 2, 1);

const v6Thresholds: GateThresholds = {
  targetUpsidePct: 0,
  minHurdleProbability: 0.50,
  driftHurdleProbability: 0.70,
  maxCvar5LossPct: 50,
  cvarWarningBufferPct: 10,
  blockOnCriticalFlag: true,
};

// Inspect base standalone value & steady-state terminal Capex impact per deal
for (const { meta, graph } of deals) {
  const m = graph.model;
  const da = m.daPctOfRevenue ?? 0.04;
  const capex = m.capexPctOfRevenue ?? 0.04;
  const tgNode = graph.nodes.find((n) => n.key === 'term_growth');
  const tg = tgNode?.baseValue ?? 0.025;
  const steadyCapex = capex > da ? Math.min(capex, da * (1 + tg * 3)) : capex;
  console.log(
    `${meta.code.padEnd(11)} | da=${(da * 100).toFixed(2)}% capex=${(capex * 100).toFixed(2)}% -> steadyCapex=${(steadyCapex * 100).toFixed(2)}%`,
  );
}
