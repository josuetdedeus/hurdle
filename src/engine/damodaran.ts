import rawData from './data/damodaran-jan-2026.json';

export interface DamodaranIndustryRecord {
  industry: string;
  numberOfFirms: number | null;
  beta: number | null;
  costOfEquity: number | null;
  costOfDebt: number | null;
  wacc: number | null;
  taxRate: number | null;
  debtToCapital: number | null;
  grossMargin: number | null;
  ebitdaMargin: number | null;
  operatingMargin: number | null;
  netMargin: number | null;
  equityReturnStdDev: number | null;
  firmValueStdDev: number | null;
}

export interface DamodaranSnapshot {
  source: string;
  asOf: string;
  fetchedAt: string;
  urls: {
    wacc: string;
    margin: string;
    optvar: string;
  };
  notes: string;
  industryCount: number;
  industries: DamodaranIndustryRecord[];
}

export const DAMODARAN_SNAPSHOT = rawData as DamodaranSnapshot;

export const DAMODARAN_CREDIT_LINE =
  'Industry defaults grounded in Aswath Damodaran, NYU Stern (January 2026 datasets).';

export function listDamodaranIndustries(): string[] {
  return DAMODARAN_SNAPSHOT.industries.map((i) => i.industry);
}

export function findDamodaranIndustry(
  query: string,
): DamodaranIndustryRecord | undefined {
  const q = query.trim().toLowerCase();
  if (!q) return undefined;
  const exact = DAMODARAN_SNAPSHOT.industries.find(
    (i) => i.industry.toLowerCase() === q,
  );
  if (exact) return exact;
  return DAMODARAN_SNAPSHOT.industries.find((i) =>
    i.industry.toLowerCase().includes(q),
  );
}

export interface DamodaranDriverDefaults {
  industry: string;
  wacc: number;
  waccStdDev: number;
  ebitdaMargin: number;
  ebitdaMarginStdDev: number;
  operatingMargin: number;
  taxRate: number;
  costOfDebt: number;
  firmValueStdDev: number;
  revenueCagrStdDev: number;
  citationWacc: string;
  citationMargin: string;
  citationVolatility: string;
}

/**
 * Derives transparent, documented driver defaults from Aswath Damodaran's
 * January 2026 NYU Stern industry tables.
 *
 * Volatility scaling (documented in docs/METHODOLOGY.md):
 * - Annualized firm-value volatility (sigma_V) captures multi-driver asset risk.
 * - Single-driver operating standard deviations are conservative fractions of
 *   industry dispersion bounded to realistic corporate finance ranges:
 *     - WACC std dev: 0.75% (75 bps) for lower-vol sectors up to 1.25% (125 bps) for high-vol sectors.
 *     - EBITDA margin std dev: clamped 1.5% to 4.5% proportional to firmValueStdDev.
 *     - 5Y Revenue CAGR std dev: clamped 2.0% to 5.5% proportional to firmValueStdDev.
 */
export function buildDamodaranDefaults(
  industryQuery: string,
): DamodaranDriverDefaults {
  const rec =
    findDamodaranIndustry(industryQuery) ??
    findDamodaranIndustry('Software (System & Application)') ??
    DAMODARAN_SNAPSHOT.industries[0];

  const wacc = rec.wacc ?? 0.085;
  const ebitdaMargin =
    rec.ebitdaMargin !== null && rec.ebitdaMargin > 0.02
      ? rec.ebitdaMargin
      : 0.22;
  const operatingMargin =
    rec.operatingMargin !== null && rec.operatingMargin > 0.01
      ? rec.operatingMargin
      : Math.max(0.08, ebitdaMargin * 0.78);
  const taxRate =
    rec.taxRate !== null && rec.taxRate >= 0.05 && rec.taxRate <= 0.35
      ? rec.taxRate
      : 0.21;
  const costOfDebt = rec.costOfDebt ?? 0.055;
  const firmStd = rec.firmValueStdDev ?? 0.4;

  const clamp = (v: number, lo: number, hi: number) =>
    Math.max(lo, Math.min(hi, v));

  const waccStdDev = Number(clamp(0.004 + firmStd * 0.01, 0.006, 0.0125).toFixed(4));
  const ebitdaMarginStdDev = Number(
    clamp(firmStd * 0.055, 0.015, 0.045).toFixed(4),
  );
  const revenueCagrStdDev = Number(
    clamp(firmStd * 0.07, 0.02, 0.055).toFixed(4),
  );

  const firmCountText = rec.numberOfFirms ? `${rec.numberOfFirms} firms` : 'US sample';
  return {
    industry: rec.industry,
    wacc,
    waccStdDev,
    ebitdaMargin,
    ebitdaMarginStdDev,
    operatingMargin,
    taxRate,
    costOfDebt,
    firmValueStdDev: firmStd,
    revenueCagrStdDev,
    citationWacc: `Damodaran Jan 2026 wacc.html (${rec.industry}, ${firmCountText})`,
    citationMargin: `Damodaran Jan 2026 margin.html (${rec.industry}, ${firmCountText})`,
    citationVolatility: `Damodaran Jan 2026 optvar.html (${rec.industry}, firm std dev ${(firmStd * 100).toFixed(1)}%)`,
  };
}
