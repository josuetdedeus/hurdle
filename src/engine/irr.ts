/**
 * Corporate finance primitives for acquirer M&A evaluation:
 * - Net Present Value (NPV)
 * - Internal Rate of Return (IRR) matching Excel's IRR() on conventional cash flows
 * - Year-3 Return on Invested Capital (ROIC)
 * - Synergy coverage (premium paid over standalone value vs risk-adjusted synergies)
 * - Optional Year-1 / Year-2 EPS accretion or dilution for listed acquirers
 */

export function computeNpv(rate: number, cashFlows: readonly number[]): number {
  if (!Number.isFinite(rate) || rate <= -0.9999 || cashFlows.length === 0) {
    return Number.NaN;
  }
  let npv = 0;
  let denom = 1;
  const step = 1 + rate;
  for (let t = 0; t < cashFlows.length; t++) {
    npv += cashFlows[t] / denom;
    denom *= step;
  }
  return npv;
}

function computeNpvDerivative(rate: number, cashFlows: readonly number[]): number {
  let d = 0;
  const step = 1 + rate;
  let denom = step;
  for (let t = 1; t < cashFlows.length; t++) {
    d -= (t * cashFlows[t]) / (denom * step);
    denom *= step;
  }
  return d;
}

/**
 * Solves IRR for a periodic cash flow series [CF_0, CF_1, ..., CF_T],
 * matching Excel's IRR() function to 1e-7 accuracy.
 *
 * Uses guarded Newton-Raphson first, then falls back to bracketed bisection
 * across [-0.95, 5.0] so extreme downside or upside trials never diverge.
 * Returns null if all cash flows have the same sign (no real IRR exists).
 */
export function solveIrr(
  cashFlows: readonly number[],
  guess: number = 0.12,
): number | null {
  if (cashFlows.length < 2) return null;

  let hasPositive = false;
  let hasNegative = false;
  for (let i = 0; i < cashFlows.length; i++) {
    const cf = cashFlows[i];
    if (!Number.isFinite(cf)) return null;
    if (cf > 0) hasPositive = true;
    if (cf < 0) hasNegative = true;
  }
  if (!hasPositive || !hasNegative) return null;

  const cfScale = Math.max(1, ...cashFlows.map((c) => Math.abs(c)));
  const npvTol = 1e-10 * cfScale;

  // 1. Fast guarded Newton-Raphson around initial guess
  let r = Number.isFinite(guess) && guess > -0.9 ? guess : 0.1;
  for (let iter = 0; iter < 30; iter++) {
    const f = computeNpv(r, cashFlows);
    if (!Number.isFinite(f)) break;
    if (Math.abs(f) < npvTol) {
      return r;
    }
    const df = computeNpvDerivative(r, cashFlows);
    if (!Number.isFinite(df) || Math.abs(df) < 1e-12) break;
    const nextR = r - f / df;
    if (!Number.isFinite(nextR) || nextR <= -0.99 || nextR > 10.0) break;
    if (Math.abs(nextR - r) < 1e-9) {
      if (Math.abs(computeNpv(nextR, cashFlows)) < 1e-4 * cfScale) {
        return nextR;
      }
      break;
    }
    r = nextR;
  }

  // 2. Reliable bracket search + 60-step bisection across [-0.95, 5.0]
  const grid = [
    -0.95, -0.75, -0.5, -0.3, -0.15, -0.05, 0.0, 0.05, 0.1, 0.15, 0.25, 0.4,
    0.6, 1.0, 1.5, 2.5, 5.0,
  ];
  let lo: number | null = null;
  let hi: number | null = null;
  let fLo = 0;

  for (let i = 0; i < grid.length - 1; i++) {
    const a = grid[i];
    const b = grid[i + 1];
    const fa = computeNpv(a, cashFlows);
    const fb = computeNpv(b, cashFlows);
    if (Math.abs(fa) < npvTol) return a;
    if (Math.abs(fb) < npvTol) return b;
    if (fa * fb < 0) {
      lo = a;
      hi = b;
      fLo = fa;
      break;
    }
  }

  if (lo === null || hi === null) return null;

  let low: number = lo;
  let high: number = hi;
  for (let iter = 0; iter < 60; iter++) {
    const mid: number = 0.5 * (low + high);
    const fMid = computeNpv(mid, cashFlows);
    if (Math.abs(fMid) < 1e-8 * cfScale || high - low < 1e-9) {
      return mid;
    }
    if (fLo * fMid <= 0) {
      high = mid;
    } else {
      low = mid;
      fLo = fMid;
    }
  }

  return 0.5 * (low + high);
}

export interface EpsAccretionInput {
  acquirerStandaloneEps: number;
  acquirerSharesM: number;
  newSharesIssuedM: number;
  financingDebtM: number;
  financingInterestRate: number;
  acquirerTaxRate: number;
  targetEbitM: number;
  realizedSynergiesM: number;
  costToAchieveM: number;
  incrementalAmortizationM?: number;
}

/**
 * Computes acquirer EPS accretion/dilution (%) in a given forecast year.
 * Returns null if acquirer baseline EPS or shares are not provided (private acquirer).
 */
export function computeEpsAccretionPct(input: EpsAccretionInput): number | null {
  if (
    !Number.isFinite(input.acquirerStandaloneEps) ||
    input.acquirerStandaloneEps <= 0 ||
    !Number.isFinite(input.acquirerSharesM) ||
    input.acquirerSharesM <= 0
  ) {
    return null;
  }

  const taxRate = Math.max(0, Math.min(0.45, input.acquirerTaxRate));
  const acquirerNetIncomeM = input.acquirerStandaloneEps * input.acquirerSharesM;
  const incrementalPreTaxM =
    input.targetEbitM +
    input.realizedSynergiesM -
    input.costToAchieveM -
    (input.incrementalAmortizationM ?? 0) -
    input.financingDebtM * input.financingInterestRate;
  const incrementalNetIncomeM = incrementalPreTaxM * (1 - taxRate);

  const proFormaSharesM = Math.max(
    0.0001,
    input.acquirerSharesM + Math.max(0, input.newSharesIssuedM),
  );
  const proFormaEps =
    (acquirerNetIncomeM + incrementalNetIncomeM) / proFormaSharesM;

  return ((proFormaEps - input.acquirerStandaloneEps) / input.acquirerStandaloneEps) * 100;
}

/**
 * Rounds a probability ratio (0..1) to the nearest 5% for honest headline display,
 * along with its 95% Monte Carlo standard-error band rounded to nearest 5% bounds.
 */
export function buildHonestProbabilityBand(
  probability: number,
  trials: number,
): {
  exactPct: number;
  rounded5Pct: number;
  bandLowPct: number;
  bandHighPct: number;
  standardErrorPct: number;
  displayText: string;
} {
  const p = Math.max(0, Math.min(1, Number.isFinite(probability) ? probability : 0));
  const n = Math.max(1, trials);
  const se = Math.sqrt((p * (1 - p)) / n);
  const exactPct = Math.round(p * 1000) / 10;
  const rounded5Pct = Math.round((p * 100) / 5) * 5;
  // Minimum +/- 5% display band acknowledges parameter/model uncertainty beyond pure sampling error
  const halfWidth = Math.max(5, Math.ceil((1.96 * se * 100) / 5) * 5);
  const bandLowPct = Math.max(0, rounded5Pct - halfWidth);
  const bandHighPct = Math.min(100, rounded5Pct + halfWidth);
  const displayText = `~${rounded5Pct}% (${bandLowPct}% to ${bandHighPct}%, model estimate)`;

  return {
    exactPct,
    rounded5Pct,
    bandLowPct,
    bandHighPct,
    standardErrorPct: Math.round(se * 10000) / 100,
    displayText,
  };
}
