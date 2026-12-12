import type {
  AssumptionUnit,
  BreakevenDriver,
  GateStatus,
  JiraDiligenceState,
  SimulationResult,
  ThesisGraph,
  ThesisMeta,
  ThesisSummaryItem,
  ValuationModelType,
} from './types';

export const DOWNSIDE_CASE_TOOLTIP =
  'Average outcome across the worst 5% of scenarios.';

export function formatAssumptionValue(value: number, unit: AssumptionUnit): string {
  if (!Number.isFinite(value)) return '--';
  switch (unit) {
    case 'percent':
      return `${(value * 100).toFixed(1)}%`;
    case 'bps':
      return `${Math.round(value * 10000)} bps`;
    case 'multiple':
      return `${value.toFixed(2)}x`;
    case 'currency':
      return `$${value.toFixed(2)}`;
    case 'fx_rate':
      return value.toFixed(2);
    case 'ratio':
    default:
      return `${value.toFixed(2)}x`;
  }
}

export function formatPct(decimalRatio: number, digits: number = 0): string {
  if (!Number.isFinite(decimalRatio)) return '--';
  return `${(decimalRatio * 100).toFixed(digits)}%`;
}

export function formatSignedPct(pctValue: number, digits: number = 1): string {
  if (!Number.isFinite(pctValue)) return '--';
  const sign = pctValue > 0 ? '+' : '';
  return `${sign}${pctValue.toFixed(digits)}%`;
}

export function formatMoneyM(amountM: number, sym: string = '$'): string {
  if (!Number.isFinite(amountM)) return '--';
  const sign = amountM < 0 ? '-' : '';
  const abs = Math.abs(amountM);
  if (abs >= 1000) {
    return `${sign}${sym}${(abs / 1000).toFixed(1)}B`;
  }
  return `${sign}${sym}${abs.toFixed(0)}M`;
}

export function formatSignedMoneyM(amountM: number, sym: string = '$'): string {
  if (!Number.isFinite(amountM)) return '--';
  const sign = amountM > 0 ? '+' : amountM < 0 ? '-' : '';
  const abs = Math.abs(amountM);
  if (abs >= 1000) {
    return `${sign}${sym}${(abs / 1000).toFixed(1)}B`;
  }
  return `${sign}${sym}${abs.toFixed(0)}M`;
}

export function formatValuationMetric(
  value: number,
  modelType: ValuationModelType,
  currencySymbol: string = '$',
): string {
  if (!Number.isFinite(value)) return '--';
  if (modelType === 'credit_coverage') {
    return `${value.toFixed(2)}x`;
  }
  if (modelType === 'ma_acquirer') {
    return formatMoneyM(value, currencySymbol);
  }
  return `${currencySymbol}${value.toFixed(2)}`;
}

/**
 * Canonical single success percentage for a deal across every surface
 * (portfolio table, deal header, metric card, chart header, panels, and Rovo).
 */
export function formatSuccessChance(
  result: Pick<SimulationResult, 'pHurdleMet'>,
): string {
  if (!Number.isFinite(result.pHurdleMet)) return '--';
  return `${Math.round(result.pHurdleMet * 100)}%`;
}

/**
 * Formats the pass threshold in "What has to be true" so its inequality sign
 * ALWAYS matches the plain-English condition in the adjacent column:
 * - "must stay below 12.0%" / "must fall below 12.0%" -> "<= 12.0%"
 * - "must stay above 24.0%" / "must reach 24.0%"      -> ">= 24.0%"
 */
export function formatBreakevenThreshold(row: BreakevenDriver): string {
  if (row.breakevenValue === null || row.failureMode === 'resilient') {
    return '';
  }
  const formatted = formatAssumptionValue(row.breakevenValue, row.unit);
  if (row.failureMode === 'needs_recovery') {
    return row.direction === 'above' ? `>= ${formatted}` : `<= ${formatted}`;
  }
  // Deal currently passes: direction === 'above' means it breaks if driver rises above limit -> must stay <= limit
  return row.direction === 'above' ? `<= ${formatted}` : `>= ${formatted}`;
}

export function gateLabel(status: GateStatus): string {
  switch (status) {
    case 'CLEARED':
      return 'Clears hurdle';
    case 'DRIFT':
      return 'At risk';
    case 'BLOCKED':
      return 'Blocked';
  }
}

export function gateClass(status: GateStatus): 'cleared' | 'drift' | 'blocked' {
  if (status === 'CLEARED') return 'cleared';
  if (status === 'DRIFT') return 'drift';
  return 'blocked';
}

export function diligenceLabel(state: JiraDiligenceState): string {
  switch (state) {
    case 'verified':
      return 'Verified';
    case 'in_progress':
      return 'In progress';
    case 'overdue':
      return 'Overdue';
    case 'flagged':
      return 'Flagged';
  }
}

export function shortenDriverName(label: string): string {
  const lower = label.toLowerCase();
  if (lower.includes('revenue cagr') || lower.includes('revenue growth')) {
    return 'Revenue growth';
  }
  if (lower.includes('ebitda margin')) return 'EBITDA margin';
  if (lower.includes('wacc') || lower.includes('discount rate')) return 'Discount rate';
  if (lower.includes('eur/usd')) return 'EUR/USD';
  if (lower.includes('usd/eur')) return 'USD/EUR';
  if (lower.includes('synergy')) return 'Synergy realization';
  if (lower.includes('regulatory')) return 'Regulatory remedy';
  if (lower.includes('pipeline')) return 'Clinical pipeline';
  if (lower.includes('cash flow') || lower.includes('fcf')) return 'Cash flow conversion';
  if (lower.includes('terminal growth')) return 'Terminal growth';
  if (lower.includes('exit ev/ebitda') || lower.includes('exit multiple')) {
    return 'Exit multiple';
  }
  if (lower.includes('floating debt')) return 'Debt rate';
  return label;
}

function shortenTicketLabel(summary: string): string {
  const cleaned = summary
    .replace(/^(Verify|Audit|Confirm|Review|Check)\s+/i, '')
    .replace(/\s*\([^)]*\)\s*/g, ' ')
    .trim();
  const words = cleaned.split(/\s+/);
  return words.slice(0, 4).join(' ') || summary;
}

/**
 * One short plain-English verdict line for the deal header, issue panel, and Confluence macro.
 * Avoids repeating metrics that already appear in the number cards and table below.
 */
export function formatShortVerdict(
  meta: ThesisMeta,
  result: SimulationResult,
  graph: ThesisGraph,
): string {
  const pct = formatSuccessChance(result);
  const minPct = formatPct(meta.thresholds.minHurdleProbability, 0);
  const targetPct = formatPct(meta.thresholds.driftHurdleProbability, 0);
  const floorPct = `-${Math.abs(meta.thresholds.maxCvar5LossPct).toFixed(0)}%`;
  const acq = result.acquirerMetrics;

  if (result.gateStatus === 'CLEARED') {
    if (acq) {
      const irrPart =
        acq.baseDealIrr !== null
          ? ` (${(acq.baseDealIrr * 100).toFixed(1)}% IRR vs ${(acq.hurdleRate * 100).toFixed(1)}% hurdle)`
          : '';
      return `Clears hurdle (NPV > 0) in ${pct} of scenarios${irrPart}.`;
    }
    return `Clears the +${meta.thresholds.targetUpsidePct}% hurdle in ${pct} of scenarios.`;
  }

  if (result.gateStatus === 'BLOCKED') {
    if (result.pHurdleMet < meta.thresholds.minHurdleProbability) {
      return `Blocked: ${pct} chance of clearing, the committee needs ${minPct}.`;
    }
    if (result.cvar5UpsidePct < -Math.abs(meta.thresholds.maxCvar5LossPct)) {
      return `Blocked: downside case is ${formatSignedPct(result.cvar5UpsidePct, 1)}, worse than the ${floorPct} limit.`;
    }
    const flagged = graph.nodes
      .flatMap((n) => n.jiraBindings)
      .find((b) => b.diligenceState === 'flagged' && b.isCritical);
    if (flagged) {
      return `Blocked: ${shortenTicketLabel(flagged.summary)} is flagged.`;
    }
    return `Blocked: open committee checks must clear before approval.`;
  }

  // DRIFT (At risk)
  if (result.pHurdleMet < meta.thresholds.driftHurdleProbability) {
    return `At risk: ${pct} chance of clearing, target is ${targetPct}.`;
  }
  if (result.cvar5UpsidePct < -Math.abs(meta.thresholds.maxCvar5LossPct) + 3) {
    return `At risk: downside case is ${formatSignedPct(result.cvar5UpsidePct, 1)}, near the ${floorPct} limit.`;
  }
  return `At risk: linked assumptions need verification.`;
}

/**
 * Plain-English one-sentence condition for each row of the "What has to be true" table.
 */
export function formatBreakevenSentence(row: BreakevenDriver): string {
  const name = shortenDriverName(row.label);
  const today = formatAssumptionValue(row.currentValue, row.unit);

  if (row.failureMode === 'needs_recovery') {
    if (row.breakevenValue !== null) {
      const target = formatAssumptionValue(row.breakevenValue, row.unit);
      if (row.direction === 'above') {
        return `${name} must reach ${target} (today ${today}).`;
      }
      return `${name} must fall below ${target} (today ${today}).`;
    }
    return `${name} can't clear the hurdle on its own.`;
  }

  if (row.failureMode !== 'resilient' && row.breakevenValue !== null) {
    const limit = formatAssumptionValue(row.breakevenValue, row.unit);
    if (row.direction === 'above') {
      return `${name} must stay below ${limit} (today ${today}).`;
    }
    return `${name} must stay above ${limit} (today ${today}).`;
  }

  return `${name} stays within range across modeled moves (today ${today}).`;
}

/**
 * Formats the portfolio "Primary reason" cell cleanly, never showing math notation or "None".
 */
export function formatPrimaryReason(deal: ThesisSummaryItem): string {
  if (deal.gateStatus === 'CLEARED') return '';
  const raw = (deal.primaryBlocker ?? '').trim();
  if (!raw || raw.toLowerCase() === 'none') return '';
  // Guard against any cached legacy math notation like "P(Upside >= +15%): 24.3%"
  if (/^P\(/i.test(raw)) {
    if (deal.gateStatus === 'BLOCKED') {
      return `Chance of clearing below 60%`;
    }
    return `Chance of clearing below 75%`;
  }
  return raw;
}

export function formatShortTimestamp(iso: string): string {
  const ms = Date.parse(iso);
  if (!Number.isFinite(ms)) return iso;
  const d = new Date(ms);
  return d.toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function sliderBoundsForUnit(
  baseValue: number,
  unit: AssumptionUnit,
): {
  minDelta: number;
  maxDelta: number;
  step: number;
  mode: 'absolute' | 'relative_pct';
  formatDelta: (d: number) => string;
} {
  if (unit === 'fx_rate') {
    return {
      minDelta: -10,
      maxDelta: 14,
      step: 0.5,
      mode: 'relative_pct',
      formatDelta: (d) => `${d >= 0 ? '+' : ''}${d.toFixed(1)}%`,
    };
  }
  if (unit === 'percent') {
    return {
      minDelta: -0.05,
      maxDelta: 0.05,
      step: 0.0025,
      mode: 'absolute',
      formatDelta: (d) => `${d >= 0 ? '+' : ''}${Math.round(d * 10000)} bps`,
    };
  }
  if (unit === 'multiple') {
    return {
      minDelta: -3.5,
      maxDelta: 3.5,
      step: 0.25,
      mode: 'absolute',
      formatDelta: (d) => `${d >= 0 ? '+' : ''}${d.toFixed(2)}x`,
    };
  }
  const span = Math.max(0.15, Math.abs(baseValue) * 0.25);
  return {
    minDelta: Number((-span).toFixed(2)),
    maxDelta: Number(span.toFixed(2)),
    step: Number((span / 20).toFixed(3)) || 0.01,
    mode: 'absolute',
    formatDelta: (d) => `${d >= 0 ? '+' : ''}${d.toFixed(2)}`,
  };
}
