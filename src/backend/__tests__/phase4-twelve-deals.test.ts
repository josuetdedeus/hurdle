import { describe, expect, it } from 'vitest';
import {
  createPortfolioDemoDeals,
  DEFAULT_DEGREES_OF_FREEDOM,
  DEFAULT_SIMULATION_SEED,
  DEFAULT_SIMULATION_TRIALS,
  PUBLIC_FILING_CASES,
} from '../../engine/presets';
import { runSimulation } from '../../engine/simulate';

const NOW_ISO = '2026-12-13T00:00:00.000Z';
const NOW_MS = Date.parse(NOW_ISO);

describe('Phase 4: Twelve International Point-in-Time Deals', () => {
  it('ships exactly 12 primary-sourced international deals with point-in-time inputs and What Happened Next records', () => {
    expect(PUBLIC_FILING_CASES).toHaveLength(12);
    const deals = createPortfolioDemoDeals('CD', NOW_ISO);
    expect(deals).toHaveLength(12);

    const expectedCodes = [
      'AVGO-VMW',
      'PFE-SGEN',
      'MSFT-ATVI',
      'NOVO-CTLT',
      'ADBE-FIGMA',
      'TDOC-LVGO',
      'CSCO-SPLK',
      'NSC-USS',
      'ADNOC-COV',
      'RNECY-ALU',
      'AMZN-IRBT',
      'MARS-K',
    ];
    expect(deals.map((d) => d.meta.code)).toEqual(expectedCodes);

    const regions = new Set(deals.map((d) => d.meta.region));
    expect(regions.size).toBeGreaterThanOrEqual(4);

    for (const { meta, graph } of deals) {
      expect(meta.announcedDate).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      expect(meta.whatHappenedNext).toBeDefined();
      expect(meta.whatHappenedNext!.sourceUrl).toMatch(/^https:\/\//);

      const res = runSimulation(
        meta,
        graph,
        {
          trials: 1000,
          degreesOfFreedom: DEFAULT_DEGREES_OF_FREEDOM,
          seed: DEFAULT_SIMULATION_SEED,
          triggerSource: 'manual',
        },
        NOW_MS,
      );
      expect(res.acquirerMetrics).toBeDefined();
      expect(Number.isFinite(res.pHurdleMet)).toBe(true);
      expect(Number.isFinite(res.cvar5UpsidePct)).toBe(true);
    }
  });
});
