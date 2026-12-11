import type {
  AssumptionNode,
  ThesisGraph,
  ValuationModelConfig,
} from '../shared/types';
import { clampNodeValue } from './drivers';

export interface ValuationLayout {
  revCagrIdx: number;
  ebitdaMarginIdx: number;
  fcfConversionIdx: number;
  waccIdx: number;
  termGrowthIdx: number;
  fxRateIdx: number;
  customerRetentionIdx: number;
  exitMultipleIdx: number;
  interestRateIdx: number;
}

export interface ValuationPoint {
  targetPrice: number;
  upsidePct: number;
}

export interface SensitivityDelta {
  downsideImpactPct: number;
  upsideImpactPct: number;
  deltaPerUnitText: string;
}

export function compileValuationLayout(graph: ThesisGraph): ValuationLayout {
  const indexOf = (key: string): number =>
    graph.nodes.findIndex((n) => n.key === key);

  return {
    revCagrIdx: indexOf('rev_cagr'),
    ebitdaMarginIdx: indexOf('ebitda_margin'),
    fcfConversionIdx: indexOf('fcf_conversion'),
    waccIdx: indexOf('wacc'),
    termGrowthIdx: indexOf('term_growth'),
    fxRateIdx: indexOf('fx_rate'),
    customerRetentionIdx: indexOf('customer_retention'),
    exitMultipleIdx: indexOf('exit_multiple'),
    interestRateIdx: indexOf('interest_rate'),
  };
}

function readVal(
  values: Float64Array | number[],
  idx: number,
  fallback: number,
): number {
  return idx >= 0 ? values[idx] : fallback;
}

/**
 * Evaluates institutional valuation equations for a single vector of drawn
 * assumption values. Zero allocations inside tight Monte Carlo loops.
 */
export function evaluateValuation(
  model: ValuationModelConfig,
  layout: ValuationLayout,
  values: Float64Array | number[],
): ValuationPoint {
  const years = Math.max(1, Math.min(15, Math.round(model.forecastYears || 5)));
  const revCagr = readVal(values, layout.revCagrIdx, 0.1);
  const ebitdaMargin = Math.max(
    0.01,
    readVal(values, layout.ebitdaMarginIdx, 0.25),
  );
  const fxRate = Math.max(0.0001, readVal(values, layout.fxRateIdx, model.baseFxRate || 1));
  const fxFactor = (model.baseFxRate || 1) / fxRate;
  const customerRetention = Math.max(
    0.2,
    readVal(values, layout.customerRetentionIdx, 1.0),
  );

  if (model.type === 'ev_ebitda_fx') {
    const exitMultiple = Math.max(
      1.0,
      readVal(values, layout.exitMultipleIdx, 10.0),
    );
    const hasWacc = layout.waccIdx >= 0;
    const wacc = Math.max(0.025, readVal(values, layout.waccIdx, 0.1));

    const fwdRevenue =
      model.baseRevenueM * customerRetention * Math.pow(1 + revCagr, years);
    const fwdEbitda = fwdRevenue * ebitdaMargin;
    const exitEv = fwdEbitda * exitMultiple * fxFactor;
    const discountPow = hasWacc ? Math.max(0, years - 1) : 0;
    const pvEv =
      discountPow > 0 ? exitEv / Math.pow(1 + wacc, discountPow) : exitEv;

    const equityVal = Math.max(0, pvEv - model.netDebtM);
    const shares = Math.max(0.0001, model.sharesOutstandingM);
    const targetPrice = equityVal / shares;
    const upsidePct =
      model.currentPrice > 0
        ? ((targetPrice - model.currentPrice) / model.currentPrice) * 100
        : 0;

    return { targetPrice, upsidePct };
  }

  if (model.type === 'credit_coverage') {
    const interestRate = Math.max(
      0.01,
      layout.interestRateIdx >= 0
        ? values[layout.interestRateIdx]
        : readVal(values, layout.waccIdx, 0.075),
    );
    const nextYearEbitda =
      model.baseRevenueM *
      customerRetention *
      (1 + revCagr) *
      ebitdaMargin *
      fxFactor;
    const totalDebt = Math.max(1, Math.abs(model.netDebtM));
    const interestExpense = Math.max(0.01, totalDebt * interestRate);
    const coverageRatio = nextYearEbitda / interestExpense;
    const upsidePct =
      model.currentPrice > 0
        ? ((coverageRatio - model.currentPrice) / model.currentPrice) * 100
        : 0;

    return { targetPrice: coverageRatio, upsidePct };
  }

  // Default flagship model: dcf_fx (5-year unlevered DCF + Gordon Growth TV + FX translation)
  const fcfConversion = Math.max(
    0.05,
    readVal(values, layout.fcfConversionIdx, 0.6),
  );
  const effectiveWacc = Math.max(0.025, readVal(values, layout.waccIdx, 0.1));
  const termGrowth = readVal(values, layout.termGrowthIdx, 0.025);
  const spread = Math.max(0.015, effectiveWacc - termGrowth);

  let rev = model.baseRevenueM * customerRetention;
  let pvFcf = 0;
  let lastFcf = 0;
  let discountFactor = 1;
  const invDiscountStep = 1 / (1 + effectiveWacc);

  for (let t = 1; t <= years; t++) {
    rev = rev * (1 + revCagr);
    const ebitda = rev * ebitdaMargin;
    const fcf = ebitda * fcfConversion;
    discountFactor *= invDiscountStep;
    pvFcf += fcf * discountFactor;
    lastFcf = fcf;
  }

  const terminalFcf = lastFcf * (1 + termGrowth);
  const terminalValue = terminalFcf / spread;
  const pvTerminal = terminalValue * discountFactor;

  const enterpriseValueReporting = (pvFcf + pvTerminal) * fxFactor;
  const equityValue = Math.max(0, enterpriseValueReporting - model.netDebtM);
  const shares = Math.max(0.0001, model.sharesOutstandingM);
  const targetPrice = equityValue / shares;
  const upsidePct =
    model.currentPrice > 0
      ? ((targetPrice - model.currentPrice) / model.currentPrice) * 100
      : 0;

  return { targetPrice, upsidePct };
}

function getUnitStep(node: AssumptionNode): { step: number; label: string } {
  switch (node.unit) {
    case 'percent':
      return { step: 0.01, label: '+100 bps' };
    case 'bps':
      return { step: 25, label: '+25 bps' };
    case 'fx_rate':
      return node.baseValue >= 1
        ? { step: 0.1, label: '+0.10 FX' }
        : { step: 0.01, label: '+0.01 FX' };
    case 'multiple':
      return { step: 1.0, label: '+1.0x' };
    case 'ratio':
      return { step: 0.05, label: '+5% vol' };
    case 'currency':
      return { step: 1.0, label: '+$1.00' };
  }
}

/**
 * Computes 1-sigma tornado impact and human-readable finite-difference
 * unit sensitivity (e.g., "+100 bps -> -$1.42/sh (-9.6%)").
 */
export function computeDriverSensitivity(
  model: ValuationModelConfig,
  layout: ValuationLayout,
  baseValues: Float64Array,
  baseResult: ValuationPoint,
  node: AssumptionNode,
  nodeIndex: number,
  effectiveStdDev: number,
): SensitivityDelta {
  const scratch = new Float64Array(baseValues);
  const center = baseValues[nodeIndex];

  // 1-sigma downside and upside impact
  scratch[nodeIndex] = clampNodeValue(node, center - effectiveStdDev);
  const minusSigma = evaluateValuation(model, layout, scratch);

  scratch[nodeIndex] = clampNodeValue(node, center + effectiveStdDev);
  const plusSigma = evaluateValuation(model, layout, scratch);

  const deltaMinus = minusSigma.upsidePct - baseResult.upsidePct;
  const deltaPlus = plusSigma.upsidePct - baseResult.upsidePct;
  const downsideImpactPct = Math.min(deltaMinus, deltaPlus);
  const upsideImpactPct = Math.max(deltaMinus, deltaPlus);

  // Finite-difference unit delta
  const { step, label } = getUnitStep(node);
  const lowVal = clampNodeValue(node, center - step / 2);
  const highVal = clampNodeValue(node, center + step / 2);
  const actualSpan = highVal - lowVal;

  let priceDelta = 0;
  let upsideDelta = 0;
  if (actualSpan > 1e-9) {
    scratch[nodeIndex] = lowVal;
    const loPt = evaluateValuation(model, layout, scratch);
    scratch[nodeIndex] = highVal;
    const hiPt = evaluateValuation(model, layout, scratch);
    const scale = step / actualSpan;
    priceDelta = (hiPt.targetPrice - loPt.targetPrice) * scale;
    upsideDelta = (hiPt.upsidePct - loPt.upsidePct) * scale;
  }

  const priceSign = priceDelta >= 0 ? '+' : '-';
  const upsideSign = upsideDelta >= 0 ? '+' : '-';
  const absPrice = Math.abs(priceDelta).toFixed(2);
  const absUpside = Math.abs(upsideDelta).toFixed(1);

  const priceStr =
    model.type === 'credit_coverage'
      ? `${priceSign}${absPrice}x`
      : `${priceSign}$${absPrice}/sh`;

  const deltaPerUnitText = `${label} -> ${priceStr} (${upsideSign}${absUpside}%)`;

  return {
    downsideImpactPct: Number(downsideImpactPct.toFixed(2)),
    upsideImpactPct: Number(upsideImpactPct.toFixed(2)),
    deltaPerUnitText,
  };
}
