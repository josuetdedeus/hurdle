import type {
  AssumptionUnit,
  GateStatus,
  JiraDiligenceState,
  ValuationModelType,
} from './types';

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

export function formatPct(decimalRatio: number, digits: number = 1): string {
  if (!Number.isFinite(decimalRatio)) return '--';
  return `${(decimalRatio * 100).toFixed(digits)}%`;
}

export function formatSignedPct(pctValue: number, digits: number = 1): string {
  if (!Number.isFinite(pctValue)) return '--';
  const sign = pctValue > 0 ? '+' : '';
  return `${sign}${pctValue.toFixed(digits)}%`;
}

export function formatValuationMetric(
  value: number,
  modelType: ValuationModelType,
): string {
  if (!Number.isFinite(value)) return '--';
  if (modelType === 'credit_coverage') {
    return `${value.toFixed(2)}x`;
  }
  return `$${value.toFixed(2)}`;
}

export function gateLabel(status: GateStatus): string {
  switch (status) {
    case 'CLEARED':
      return 'IC CLEARED';
    case 'DRIFT':
      return 'THESIS DRIFT';
    case 'BLOCKED':
      return 'SHIP BLOCKED';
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
      return 'In Progress';
    case 'overdue':
      return 'Overdue';
    case 'flagged':
      return 'Flagged';
  }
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
): { minDelta: number; maxDelta: number; step: number; mode: 'absolute' | 'relative_pct'; formatDelta: (d: number) => string } {
  if (unit === 'fx_rate') {
    return {
      minDelta: -12,
      maxDelta: 15,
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
  // ratio or currency
  const span = Math.max(0.15, Math.abs(baseValue) * 0.25);
  return {
    minDelta: Number((-span).toFixed(2)),
    maxDelta: Number(span.toFixed(2)),
    step: Number((span / 20).toFixed(3)) || 0.01,
    mode: 'absolute',
    formatDelta: (d) => `${d >= 0 ? '+' : ''}${d.toFixed(2)}`,
  };
}
