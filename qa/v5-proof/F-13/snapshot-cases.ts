import { mkdirSync, writeFileSync } from 'node:fs';
import {
  createPortfolioDemoDeals,
  DEFAULT_DEGREES_OF_FREEDOM,
  DEFAULT_SIMULATION_SEED,
  DEFAULT_SIMULATION_TRIALS,
} from '../../../src/engine/presets';
import { runSimulation } from '../../../src/engine/simulate';

const label = process.argv[2] || 'before';
mkdirSync('qa/v5-proof/F-13', { recursive: true });
const rows = createPortfolioDemoDeals('CD', '2026-12-13T00:00:00.000Z').map(
  ({ meta, graph }) => {
    const res = runSimulation(
      meta,
      graph,
      {
        trials: DEFAULT_SIMULATION_TRIALS,
        degreesOfFreedom: DEFAULT_DEGREES_OF_FREEDOM,
        seed: DEFAULT_SIMULATION_SEED,
        triggerSource: 'manual',
      },
      Date.parse('2026-12-13T00:00:00.000Z'),
    );
    return {
      code: meta.code,
      gateStatus: res.gateStatus,
      pHurdleMet: res.pHurdleMet,
      cvar5UpsidePct: res.cvar5UpsidePct,
      standaloneValueM: res.acquirerMetrics?.standaloneValueM,
      pvSynergiesM: res.acquirerMetrics?.pvSynergiesM,
      npvToAcquirerM: res.acquirerMetrics?.npvToAcquirerM,
      baseDealIrr: res.acquirerMetrics?.baseDealIrr,
      uncorrPHurdle: res.uncorrelatedSensitivity?.pHurdleMet,
      uncorrCvar5: res.uncorrelatedSensitivity?.cvar5UpsidePct,
    };
  },
);
writeFileSync(`qa/v5-proof/F-13/${label}.json`, JSON.stringify(rows, null, 2));
console.log(JSON.stringify(rows, null, 2));
