import type { CorrelationEntry } from '../shared/types';

export interface PositiveDefiniteResult {
  correlationMatrix: number[][];
  choleskyLower: number[][];
  matrixRepaired: boolean;
}

/**
 * Deterministic 32-bit PRNG (Mulberry32) so identical seeds and inputs
 * produce bit-for-bit reproducible simulations for compliance audits.
 */
export function createRng(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Box-Muller standard normal sampler with spare variate caching.
 */
export function createNormalSampler(rng: () => number): () => number {
  let hasSpare = false;
  let spare = 0;

  return () => {
    if (hasSpare) {
      hasSpare = false;
      return spare;
    }

    let u1 = rng();
    while (u1 <= 1e-12) {
      u1 = rng();
    }
    const u2 = rng();

    const radius = Math.sqrt(-2.0 * Math.log(u1));
    const theta = 2.0 * Math.PI * u2;
    spare = radius * Math.sin(theta);
    hasSpare = true;
    return radius * Math.cos(theta);
  };
}

/**
 * Marsaglia-Tsang sampler for Gamma(alpha, 1) with alpha > 0.
 */
export function sampleGamma(
  alpha: number,
  rng: () => number,
  nextNormal: () => number,
): number {
  if (alpha <= 0) {
    throw new Error(`Gamma shape alpha must be > 0, received ${alpha}`);
  }

  if (alpha < 1) {
    const boost = Math.pow(Math.max(rng(), 1e-12), 1 / alpha);
    return sampleGamma(alpha + 1, rng, nextNormal) * boost;
  }

  const d = alpha - 1 / 3;
  const c = 1 / Math.sqrt(9 * d);

  while (true) {
    let x = nextNormal();
    let v = 1 + c * x;
    while (v <= 0) {
      x = nextNormal();
      v = 1 + c * x;
    }
    v = v * v * v;
    const u = Math.max(rng(), 1e-12);
    const x2 = x * x;

    if (u < 1 - 0.0331 * x2 * x2) {
      return d * v;
    }
    if (Math.log(u) < 0.5 * x2 + d * (1 - v + Math.log(v))) {
      return d * v;
    }
  }
}

/**
 * Chi-Square(df) variate via 2 * Gamma(df / 2, 1).
 */
export function sampleChiSquare(
  df: number,
  rng: () => number,
  nextNormal: () => number,
): number {
  return 2 * sampleGamma(df / 2, rng, nextNormal);
}

/**
 * Variance normalization factor for Student-t(df) so marginal variance equals 1
 * when df > 2, keeping input volatility matched while adding heavy tails.
 */
export function studentTVarianceScale(df: number): number {
  if (!Number.isFinite(df) || df <= 2 || df >= 1000) {
    return 1;
  }
  return Math.sqrt((df - 2) / df);
}

/**
 * Builds a symmetric N x N correlation matrix from sparse correlation pairs.
 */
export function buildCorrelationMatrix(
  nodeKeys: string[],
  correlations: CorrelationEntry[],
): number[][] {
  const n = nodeKeys.length;
  const keyToIndex = new Map<string, number>();
  for (let i = 0; i < n; i++) {
    keyToIndex.set(nodeKeys[i], i);
  }

  const matrix: number[][] = Array.from({ length: n }, (_, i) =>
    Array.from({ length: n }, (_, j) => (i === j ? 1 : 0)),
  );

  for (const entry of correlations) {
    const i = keyToIndex.get(entry.fromKey);
    const j = keyToIndex.get(entry.toKey);
    if (i === undefined || j === undefined || i === j) {
      continue;
    }
    const clampedRho = Math.max(-0.999, Math.min(0.999, entry.rho));
    matrix[i][j] = clampedRho;
    matrix[j][i] = clampedRho;
  }

  return matrix;
}

/**
 * Standard Cholesky-Banachiewicz factorization returning lower-triangular L
 * such that L * L^T = R, or null if R is not strictly positive definite.
 */
export function choleskyDecompose(matrix: number[][]): number[][] | null {
  const n = matrix.length;
  const lower: number[][] = Array.from({ length: n }, () =>
    new Array<number>(n).fill(0),
  );

  for (let i = 0; i < n; i++) {
    for (let j = 0; j <= i; j++) {
      let sum = 0;
      for (let k = 0; k < j; k++) {
        sum += lower[i][k] * lower[j][k];
      }

      if (i === j) {
        const diag = matrix[i][i] - sum;
        if (!Number.isFinite(diag) || diag <= 1e-12) {
          return null;
        }
        lower[i][j] = Math.sqrt(diag);
      } else {
        lower[i][j] = (matrix[i][j] - sum) / lower[j][j];
      }
    }
  }

  return lower;
}

function shrinkTowardIdentity(matrix: number[][], alpha: number): number[][] {
  const n = matrix.length;
  const keep = 1 - alpha;
  return Array.from({ length: n }, (_, i) =>
    Array.from({ length: n }, (_, j) => (i === j ? 1 : matrix[i][j] * keep)),
  );
}

/**
 * Computes Cholesky factor L for a correlation matrix. If manual edits produce
 * a non-positive-definite matrix, applies minimal shrinkage toward the identity
 * matrix via binary search until Cholesky succeeds.
 */
export function ensurePositiveDefiniteCholesky(
  rawMatrix: number[][],
): PositiveDefiniteResult {
  const direct = choleskyDecompose(rawMatrix);
  if (direct) {
    return {
      correlationMatrix: rawMatrix.map((row) => [...row]),
      choleskyLower: direct,
      matrixRepaired: false,
    };
  }

  let lo = 0;
  let hi = 1;
  let bestMatrix = shrinkTowardIdentity(rawMatrix, 1);
  let bestLower = choleskyDecompose(bestMatrix)!;

  for (let iter = 0; iter < 20; iter++) {
    const mid = (lo + hi) / 2;
    const candidate = shrinkTowardIdentity(rawMatrix, mid);
    const factor = choleskyDecompose(candidate);
    if (factor) {
      bestMatrix = candidate;
      bestLower = factor;
      hi = mid;
    } else {
      lo = mid;
    }
  }

  return {
    correlationMatrix: bestMatrix,
    choleskyLower: bestLower,
    matrixRepaired: true,
  };
}

/**
 * Computes average ranks (1-based, tie-aware) for Spearman rank correlation.
 */
export function computeAverageRanks(values: Float64Array): Float64Array {
  const n = values.length;
  const indices = new Int32Array(n);
  for (let i = 0; i < n; i++) {
    indices[i] = i;
  }
  indices.sort((a, b) => values[a] - values[b]);

  const ranks = new Float64Array(n);
  let i = 0;
  while (i < n) {
    let j = i;
    const val = values[indices[i]];
    while (j + 1 < n && values[indices[j + 1]] === val) {
      j++;
    }
    const avgRank = (i + j) / 2 + 1;
    for (let k = i; k <= j; k++) {
      ranks[indices[k]] = avgRank;
    }
    i = j + 1;
  }

  return ranks;
}

export interface RankStats {
  ranks: Float64Array;
  mean: number;
  norm: number;
}

export function prepareRankStats(values: Float64Array): RankStats {
  const ranks = computeAverageRanks(values);
  const n = ranks.length;
  let sum = 0;
  for (let i = 0; i < n; i++) {
    sum += ranks[i];
  }
  const mean = n > 0 ? sum / n : 0;

  let ss = 0;
  for (let i = 0; i < n; i++) {
    const diff = ranks[i] - mean;
    ss += diff * diff;
  }

  return { ranks, mean, norm: Math.sqrt(ss) };
}

/**
 * Computes Spearman rank correlation using precomputed target rank statistics.
 */
export function spearmanWithPrecomputedTarget(
  x: Float64Array,
  target: RankStats,
): number {
  const n = x.length;
  if (n === 0 || target.norm === 0) {
    return 0;
  }

  const xStats = prepareRankStats(x);
  if (xStats.norm === 0) {
    return 0;
  }

  let cov = 0;
  for (let i = 0; i < n; i++) {
    cov += (xStats.ranks[i] - xStats.mean) * (target.ranks[i] - target.mean);
  }

  const rho = cov / (xStats.norm * target.norm);
  return Math.max(-1, Math.min(1, rho));
}

/**
 * Exact linear-interpolated quantile on a pre-sorted Float64Array.
 */
export function sortedQuantile(sorted: Float64Array, p: number): number {
  const n = sorted.length;
  if (n === 0) {
    return 0;
  }
  if (p <= 0) {
    return sorted[0];
  }
  if (p >= 1) {
    return sorted[n - 1];
  }

  const pos = p * (n - 1);
  const lo = Math.floor(pos);
  const hi = Math.ceil(pos);
  if (lo === hi) {
    return sorted[lo];
  }
  const weight = pos - lo;
  return sorted[lo] * (1 - weight) + sorted[hi] * weight;
}
