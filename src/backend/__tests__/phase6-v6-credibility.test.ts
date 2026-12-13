import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  createPortfolioDemoDeals,
  evaluateDealTimelineReplay,
  runSimulation,
} from '../../engine/index';
import { formatTicketBlockerSubject } from '../../shared/gateLabel';

const FIXED_NOW = Date.UTC(2026, 2, 1);

describe('Phase 8 (v6): Calibration, Zero-Hindsight Timeline Replay, and Economic Bounds', () => {
  it('V6-1: first-principles thresholds (50%/70%, -50% CVaR, 0 bps risk premium) produce an explainable Clears / At risk / Blocked spread', () => {
    const deals = createPortfolioDemoDeals('CD');
    expect(deals).toHaveLength(12);

    const spread = { CLEARED: 0, DRIFT: 0, BLOCKED: 0 };
    for (const { meta, graph } of deals) {
      expect(meta.thresholds.minHurdleProbability).toBe(0.5);
      expect(meta.thresholds.driftHurdleProbability).toBe(0.7);
      expect(meta.thresholds.maxCvar5LossPct).toBe(50);
      expect(graph.model.hurdleRiskPremium ?? 0).toBe(0);

      const res = runSimulation(
        meta,
        graph,
        { trials: 5000, degreesOfFreedom: 5, seed: 42, triggerSource: 'manual' },
        FIXED_NOW,
      );
      spread[res.gateStatus]++;
    }

    // Balanced spread across all three gate states without tuning to outcomes
    expect(spread.CLEARED).toBeGreaterThanOrEqual(2);
    expect(spread.DRIFT).toBeGreaterThanOrEqual(1);
    expect(spread.BLOCKED).toBeGreaterThanOrEqual(1);
    expect(spread.CLEARED + spread.DRIFT + spread.BLOCKED).toBe(12);
  });

  it('V6-2: announcement-day tickets contain zero hindsight flags and Timeline Replay captures post-announcement regulator blocks honestly', () => {
    const deals = createPortfolioDemoDeals('CD');
    for (const { meta, graph } of deals) {
      // No post-announcement regulator block should be pre-flagged on announcement day
      for (const node of graph.nodes) {
        for (const b of node.jiraBindings) {
          expect(b.diligenceState).not.toBe('flagged');
          expect(b.summary).not.toMatch(/Ubisoft|Phase 2/i);
        }
      }
      expect(meta.timelineEvents && meta.timelineEvents.length).toBeGreaterThanOrEqual(3);
      expect(meta.timelineReplay && meta.timelineReplay.length).toBe(meta.timelineEvents!.length);
    }

    // Verify Microsoft / Activision clears at Jan 2022 announcement, flips Blocked on Dec 2022 / Apr 2023 FTC/CMA block, then clears after Aug 2023 Ubisoft remedy
    const msft = deals.find((d) => d.meta.code === 'MSFT-ATVI')!;
    const replay = evaluateDealTimelineReplay(msft.meta, msft.graph, FIXED_NOW, 2000);
    expect(replay[0].date).toBe('2022-01-18');
    expect(replay[0].gateStatus).toBe('CLEARED');
    expect(replay.some((p) => p.date === '2023-04-26' && p.gateStatus === 'BLOCKED')).toBe(true);
    expect(replay[replay.length - 1].gateStatus).toBe('CLEARED');
  });

  it('V6-3: economic limited-liability floor guarantees no deal loses more than -100% of capital deployed, and all blocker phrases are grammatical', () => {
    const deals = createPortfolioDemoDeals('CD');
    const danglingEnding = /\b(and|or|of|in|on|to|for|the|phase|with)\s+flagged$/i;

    for (const { meta, graph } of deals) {
      const res = runSimulation(
        meta,
        graph,
        { trials: 5000, degreesOfFreedom: 5, seed: 42, triggerSource: 'manual' },
        FIXED_NOW,
      );
      expect(Number.isFinite(res.cvar5UpsidePct)).toBe(true);
      expect(res.cvar5UpsidePct).toBeGreaterThanOrEqual(-100.01);
      expect(res.p10Price).toBeGreaterThanOrEqual(0);
      expect(res.p50Price).toBeGreaterThanOrEqual(0);

      for (const node of graph.nodes) {
        for (const b of node.jiraBindings) {
          const phrase = `${formatTicketBlockerSubject(b.summary)} flagged`;
          expect(phrase).not.toMatch(danglingEnding);
          expect(phrase).not.toMatch(/^(Assess|Evaluate|Review|Verify|Track)\s+/i);
        }
      }
    }

    // Specifically verify legacy broken inputs now format cleanly
    expect(
      `${formatTicketBlockerSubject('Assess UK CMA and EC Phase 2 antitrust risk on Adobe XD / Figma design overlap')} flagged`,
    ).toBe('UK CMA and EC Phase 2 antitrust flagged');
    expect(
      `${formatTicketBlockerSubject('Evaluate European Commission Phase 2 antitrust risk on Amazon marketplace self-preferencing')} flagged`,
    ).toBe('European Commission Phase 2 antitrust risk flagged');
  });

  it('V6-5 & FP: Devpost Inspiration is strictly neutral with no unconfirmed comment, and Methodology + Devpost state v6 calibration honestly', () => {
    const devpost = readFileSync(
      join(process.cwd(), 'submission/DEVPOST_SUBMISSION.md'),
      'utf8',
    );
    const methodology = readFileSync(
      join(process.cwd(), 'docs/METHODOLOGY.md'),
      'utf8',
    );
    expect(devpost).toContain('finance research analyst');
    expect(devpost).not.toContain('whenever teams evaluated a deal');
    expect(devpost).not.toContain('Optional stronger personal phrasing');
    expect(devpost).not.toContain('<!--');

    // Honest calibration disclosure in both Devpost and Methodology
    expect(devpost).toMatch(/revised once after a calibration review in v6, then frozen/i);
    expect(devpost).toMatch(/hand-picked with known outcomes/i);
    expect(methodology).toMatch(/revised once after a calibration review in v6, then frozen/i);
    expect(methodology).toMatch(/hand-picked with known outcomes/i);
    expect(methodology).not.toMatch(/before running the 12 deals/i);
  });
});
