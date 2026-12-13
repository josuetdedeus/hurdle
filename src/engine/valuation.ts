import type {
  AssumptionNode,
  ThesisGraph,
  ValuationModelConfig,
} from '../shared/types';
import { clampNodeValue } from './drivers';
import { computeEpsAccretionPct, solveIrr } from './irr';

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
  synergyRealizationIdx: number;
}

export interface ValuationPoint {
  targetPrice: number;
  upsidePct: number;
  /** Acquirer corporate finance outputs (populated for ma_acquirer and dcf_fx) */
  totalPricePaidM?: number;
  standaloneValueM?: number;
  pvSynergiesM?: number;
  npvToAcquirerM?: number;
  dealIrr?: number | null;
  year3Roic?: number;
  wacc?: number;
  hurdleRate?: number;
  epsAccretionY1Pct?: number | null;
  epsAccretionY2Pct?: number | null;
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
    synergyRealizationIdx: indexOf('synergy_realization'),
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
 * Evaluates corporate finance valuation equations for a single vector of drawn
 * assumption values. Zero heavy allocations inside tight Monte Carlo loops.
 */
export function evaluateValuation(
  model: ValuationModelConfig,
  layout: ValuationLayout,
  values: Float64Array | number[],
  computeIrrAndEps: boolean = false,
): ValuationPoint {
  const years = Math.max(1, Math.min(15, Math.round(model.forecastYears || 5)));
  const revCagr = readVal(values, layout.revCagrIdx, 0.08);
  const ebitdaMargin = Math.max(
    0.01,
    readVal(values, layout.ebitdaMarginIdx, 0.25),
  );
  const baseFx = model.baseFxRate || 1;
  const fxRate = Math.max(
    0.0001,
    readVal(values, layout.fxRateIdx, baseFx),
  );
  const rawFxFactor =
    model.fxQuoteDirection === 'reporting_per_foreign'
      ? fxRate / baseFx
      : baseFx / fxRate;
  const fxShare =
    model.fxExposedRevenueShare !== undefined
      ? Math.max(0, Math.min(1, model.fxExposedRevenueShare))
      : 1;
  const fxFactor = 1 - fxShare + fxShare * rawFxFactor;
  const customerRetention = Math.max(
    0.2,
    readVal(values, layout.customerRetentionIdx, 1.0),
  );

  // Flagship corporate M&A acquirer valuation model:
  // NPV to acquirer = PV(standalone cash flows) + PV(net after-tax synergies - CTA) - total price paid
  if (model.type === 'ma_acquirer') {
    const equityPurchasePriceM =
      model.equityPurchasePriceM ??
      Math.max(1, model.currentPrice * Math.max(1, model.sharesOutstandingM));
    const netDebtAssumedM = model.netDebtAssumedM ?? model.netDebtM ?? 0;
    const transactionFeesM = model.transactionFeesM ?? 0;
    const totalPricePaidM = Math.max(
      1,
      equityPurchasePriceM + netDebtAssumedM + transactionFeesM,
    );

    const wacc = Math.max(0.025, readVal(values, layout.waccIdx, 0.085));
    const hurdleRiskPremium = model.hurdleRiskPremium ?? 0;
    const hurdleRate = Math.max(0.03, wacc + hurdleRiskPremium);
    // Textbook corporate finance (Koller/McKinsey, Damodaran):
    // - Standalone operating FCF and standalone terminal value discount at target WACC.
    // - Incremental synergies discount at hurdleRate (wacc + hurdleRiskPremium).
    // - Cost synergies do NOT grow forever in perpetuity (0% perpetual growth: FCF_cost / hurdleRate).
    // - Revenue synergies deduct proportional Capex and NWC reinvestment and grow at termGrowth.
    const termGrowth = Math.min(
      wacc - 0.015,
      readVal(values, layout.termGrowthIdx, 0.025),
    );
    const standaloneSpread = Math.max(0.015, wacc - termGrowth);
    const synergyRevSpread = Math.max(0.015, hurdleRate - termGrowth);

    const taxRate = Math.max(0, Math.min(0.45, model.taxRate ?? 0.21));
    const daPct = Math.max(0, model.daPctOfRevenue ?? 0.04);
    const capexPct = Math.max(0, model.capexPctOfRevenue ?? 0.04);
    const nwcPct = model.nwcPctOfDeltaRevenue ?? 0.0;
    const hasFcfConv = layout.fcfConversionIdx >= 0;
    const fcfConversion = hasFcfConv
      ? Math.max(0.05, readVal(values, layout.fcfConversionIdx, 0.65))
      : 0;

    const runRateCostSynM = model.runRateCostSynergiesM ?? 0;
    const runRateRevSynM = model.runRateRevenueSynergiesM ?? 0;
    const synergyRealization = Math.max(
      0,
      readVal(values, layout.synergyRealizationIdx, 1.0),
    );
    const phaseIn =
      model.synergyPhaseIn && model.synergyPhaseIn.length > 0
        ? model.synergyPhaseIn
        : [0.25, 0.6, 0.9, 1.0, 1.0];
    const costToAchieveM = Math.max(0, model.costToAchieveM ?? 0);
    const hasMarginRamp =
      model.initialEbitdaMargin !== undefined &&
      Number.isFinite(model.initialEbitdaMargin);
    const initialMargin = model.initialEbitdaMargin ?? ebitdaMargin;
    const rampYears = Math.max(1, Math.min(years, model.marginRampYears ?? Math.min(4, years)));

    let rev = model.baseRevenueM * customerRetention;
    let prevRevSyn = 0;
    let pvStandaloneFcf = 0;
    let pvSynergyFcf = 0;
    let lastStandaloneFcf = 0;
    let lastSteadyCostSynFcf = 0;
    let lastSteadyRevSynFcf = 0;
    let lastEbitda = 0;
    let lastGrossSynEbitda = 0;
    let standaloneDf = 1;
    let synergyDf = 1;
    const invStandaloneStep = 1 / (1 + wacc);
    const invSynergyStep = 1 / (1 + hurdleRate);

    let y1Ebit = 0;
    let y1Syn = 0;
    let y1Cta = 0;
    let y2Ebit = 0;
    let y2Syn = 0;
    let y2Cta = 0;
    let y3Nopat = 0;
    const y3Target = Math.min(3, years);

    const cfSchedule = computeIrrAndEps ? new Array<number>(years + 1) : null;
    if (cfSchedule) cfSchedule[0] = -totalPricePaidM;

    for (let t = 1; t <= years; t++) {
      const prevRev = rev;
      rev = rev * (1 + revCagr);
      const yearMargin = hasMarginRamp
        ? initialMargin +
          (ebitdaMargin - initialMargin) * Math.min(1, t / rampYears)
        : ebitdaMargin;
      const ebitda = rev * yearMargin;
      const da = rev * daPct;
      const ebit = ebitda - da;

      const standaloneFcf = hasFcfConv
        ? ebitda * fcfConversion
        : ebit * (1 - taxRate) +
          da -
          rev * capexPct -
          Math.max(0, rev - prevRev) * nwcPct;

      const p = phaseIn[Math.min(t - 1, phaseIn.length - 1)] ?? 1.0;
      const costSynThisYear = runRateCostSynM * p * synergyRealization;
      const revSynThisYear = runRateRevSynM * p * synergyRealization;
      const deltaRevSyn = Math.max(0, revSynThisYear - prevRevSyn);
      prevRevSyn = revSynThisYear;

      const revSynEbitda = revSynThisYear * yearMargin;
      const revSynDa = revSynThisYear * daPct;
      const revSynEbit = revSynEbitda - revSynDa;
      // Revenue synergies carry proportional Capex and incremental NWC reinvestment
      const revSynFcf =
        revSynEbit * (1 - taxRate) +
        revSynDa -
        revSynThisYear * capexPct -
        deltaRevSyn * nwcPct;

      const grossSynEbitda = costSynThisYear + revSynEbitda;
      const ctaThisYear =
        years === 1
          ? costToAchieveM
          : t === 1
            ? costToAchieveM * 0.6
            : t === 2
              ? costToAchieveM * 0.4
              : 0;
      const costSynFcf = (costSynThisYear - ctaThisYear) * (1 - taxRate);
      const netSynFcf = costSynFcf + revSynFcf;

      standaloneDf *= invStandaloneStep;
      synergyDf *= invSynergyStep;
      pvStandaloneFcf += standaloneFcf * fxFactor * standaloneDf;
      pvSynergyFcf += netSynFcf * fxFactor * synergyDf;

      if (t === 1) {
        y1Ebit = ebit * fxFactor;
        y1Syn = grossSynEbitda * fxFactor;
        y1Cta = ctaThisYear * fxFactor;
      }
      if (t === 2) {
        y2Ebit = ebit * fxFactor;
        y2Syn = grossSynEbitda * fxFactor;
        y2Cta = ctaThisYear * fxFactor;
      }
      if (t === y3Target) {
        y3Nopat = (ebit + costSynThisYear + revSynEbit) * (1 - taxRate) * fxFactor;
      }

      if (cfSchedule) {
        cfSchedule[t] = (standaloneFcf + netSynFcf) * fxFactor;
      }

      lastStandaloneFcf = standaloneFcf;
      // Steady-state terminal FCF: in perpetuity growing at termGrowth, buildout Capex > D&A
      // converges to steady-state replacement + terminal-growth reinvestment (Koller et al. Ch. 11; Damodaran Ch. 12).
      if (t === years && !hasFcfConv) {
        const steadyCapexPct =
          capexPct > daPct
            ? Math.min(capexPct, daPct * (1 + Math.max(0, termGrowth) * 3))
            : capexPct;
        lastStandaloneFcf =
          ebit * (1 - taxRate) +
          da -
          rev * steadyCapexPct -
          Math.max(0, rev * Math.max(0, termGrowth)) * nwcPct;
      }
      lastSteadyCostSynFcf = costSynThisYear * (1 - taxRate);
      lastSteadyRevSynFcf =
        revSynEbit * (1 - taxRate) +
        revSynDa -
        revSynThisYear * capexPct -
        Math.max(0, revSynThisYear * termGrowth) * nwcPct;
      lastEbitda = ebitda;
      lastGrossSynEbitda = grossSynEbitda;
    }

    let tvStandalone = 0;
    let tvSynergy = 0;
    if (layout.exitMultipleIdx >= 0) {
      const exitMultiple = Math.max(
        1.0,
        readVal(values, layout.exitMultipleIdx, 10.0),
      );
      tvStandalone = Math.max(0, lastEbitda * exitMultiple * fxFactor);
      tvSynergy = Math.max(0, lastGrossSynEbitda * exitMultiple * fxFactor);
    } else {
      // Limited liability / rational abandonment floor: a buyer does not fund an infinite negative perpetuity
      tvStandalone = Math.max(
        0,
        ((lastStandaloneFcf * (1 + termGrowth)) / standaloneSpread) * fxFactor,
      );
      // Cost synergies are a flat 0%-growth perpetuity; revenue synergies grow at termGrowth
      const tvCostSyn = Math.max(
        0,
        (lastSteadyCostSynFcf / hurdleRate) * fxFactor,
      );
      const tvRevSyn = Math.max(
        0,
        ((lastSteadyRevSynFcf * (1 + termGrowth)) / synergyRevSpread) * fxFactor,
      );
      tvSynergy = tvCostSyn + tvRevSyn;
    }

    const standaloneValueM = Math.max(
      0,
      pvStandaloneFcf + tvStandalone * standaloneDf,
    );
    const pvSynergiesM = pvSynergyFcf + tvSynergy * synergyDf;
    // Corporate limited-liability floor: operating enterprise value >= 0, so unlevered loss <= 100% of price paid
    const totalValueM = Math.max(0, standaloneValueM + pvSynergiesM);
    const npvToAcquirerM = totalValueM - totalPricePaidM;
    const npvPctOfPrice = (npvToAcquirerM / totalPricePaidM) * 100;

    let dealIrr: number | null = null;
    let epsAccretionY1Pct: number | null = null;
    let epsAccretionY2Pct: number | null = null;

    if (cfSchedule) {
      cfSchedule[years] += tvStandalone + tvSynergy;
      dealIrr = solveIrr(cfSchedule, hurdleRate);
    }

    if (
      computeIrrAndEps &&
      model.acquirerStandaloneEps &&
      model.acquirerSharesM
    ) {
      const acqTax = model.acquirerTaxRate ?? taxRate;
      const finDebt = model.financingDebtM ?? 0;
      const finRate = model.financingInterestRate ?? 0.055;
      const newShares = model.newSharesIssuedM ?? 0;
      epsAccretionY1Pct = computeEpsAccretionPct({
        acquirerStandaloneEps: model.acquirerStandaloneEps,
        acquirerSharesM: model.acquirerSharesM,
        newSharesIssuedM: newShares,
        financingDebtM: finDebt,
        financingInterestRate: finRate,
        acquirerTaxRate: acqTax,
        targetEbitM: y1Ebit,
        realizedSynergiesM: y1Syn,
        costToAchieveM: y1Cta,
      });
      epsAccretionY2Pct = computeEpsAccretionPct({
        acquirerStandaloneEps: model.acquirerStandaloneEps,
        acquirerSharesM: model.acquirerSharesM,
        newSharesIssuedM: newShares,
        financingDebtM: finDebt,
        financingInterestRate: finRate,
        acquirerTaxRate: acqTax,
        targetEbitM: y2Ebit,
        realizedSynergiesM: y2Syn,
        costToAchieveM: y2Cta,
      });
    }

    const year3Roic = y3Nopat / totalPricePaidM;
    // Always express ma_acquirer deal values in total enterprise value ($M)
    // so chart ranges, Price Paid, and NPV to acquirer share identical units.
    const targetPrice = totalValueM;

    return {
      targetPrice,
      upsidePct: npvPctOfPrice,
      totalPricePaidM,
      standaloneValueM,
      pvSynergiesM,
      npvToAcquirerM,
      dealIrr,
      year3Roic,
      wacc,
      hurdleRate,
      epsAccretionY1Pct,
      epsAccretionY2Pct,
    };
  }

  if (model.type === 'ev_ebitda_fx') {
    const exitMultiple = Math.max(
      1.0,
      readVal(values, layout.exitMultipleIdx, 10.0),
    );
    const hasWacc = layout.waccIdx >= 0;
    const wacc = Math.max(0.025, readVal(values, layout.waccIdx, 0.1));
    const fcfConv =
      layout.fcfConversionIdx >= 0
        ? Math.max(0.05, readVal(values, layout.fcfConversionIdx, 0.55))
        : 0.55;

    let rev = model.baseRevenueM * customerRetention;
    let pvInterimFcf = 0;
    let df = 1;
    const invStep = hasWacc ? 1 / (1 + wacc) : 1;
    for (let t = 1; t <= years; t++) {
      rev = rev * (1 + revCagr);
      const ebitda = rev * ebitdaMargin;
      df *= invStep;
      pvInterimFcf += ebitda * fcfConv * fxFactor * df;
    }

    const fwdEbitda = rev * ebitdaMargin;
    const exitEv = fwdEbitda * exitMultiple * fxFactor;
    // Discount exit EV by the full forecast horizon `years` plus interim FCFs
    const pvEv = pvInterimFcf + exitEv * df;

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
    // Net cash position (netDebtM <= 0) means zero net interest burden, never treat cash as debt
    const coverageRatio =
      model.netDebtM <= 0
        ? 99
        : nextYearEbitda / Math.max(0.01, model.netDebtM * interestRate);
    const upsidePct =
      model.currentPrice > 0
        ? ((coverageRatio - model.currentPrice) / model.currentPrice) * 100
        : 0;

    return { targetPrice: coverageRatio, upsidePct };
  }

  // Legacy dcf_fx model (5-year unlevered DCF + Gordon Growth TV + FX translation)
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

/**
 * Computes one-at-a-time +/- 1 sigma sensitivity and human-readable unit impact
 * for each assumption node around the active baseline vector.
 */
export function computeDriverSensitivity(
  model: ValuationModelConfig,
  layout: ValuationLayout,
  baseValues: Float64Array,
  baseEval: ValuationPoint,
  node: AssumptionNode,
  nodeIndex: number,
  effectiveStdDev: number,
): SensitivityDelta {
  const step = Math.max(effectiveStdDev, 1e-6);

  const downVec = new Float64Array(baseValues);
  downVec[nodeIndex] = clampNodeValue(node, baseValues[nodeIndex] - step);
  const downEval = evaluateValuation(model, layout, downVec);

  const upVec = new Float64Array(baseValues);
  upVec[nodeIndex] = clampNodeValue(node, baseValues[nodeIndex] + step);
  const upEval = evaluateValuation(model, layout, upVec);

  const downsideImpactPct = Number(
    (downEval.upsidePct - baseEval.upsidePct).toFixed(2),
  );
  const upsideImpactPct = Number(
    (upEval.upsidePct - baseEval.upsidePct).toFixed(2),
  );

  // Unit bump for crisp institutional tooltips (+100 bps, +0.10 FX, +1.0x, +10 pp)
  let unitStep = 0.01;
  let unitLabel = '+100 bps';
  if (node.unit === 'fx_rate') {
    unitStep = 0.1;
    unitLabel = '+0.10 FX';
  } else if (node.unit === 'multiple') {
    unitStep = 1.0;
    unitLabel = '+1.0x';
  } else if (node.unit === 'ratio') {
    unitStep = 0.1;
    unitLabel = '+10 pp';
  } else if (node.unit === 'currency') {
    unitStep = 1.0;
    unitLabel = '+$1.00';
  }

  const bumpVec = new Float64Array(baseValues);
  bumpVec[nodeIndex] = clampNodeValue(node, baseValues[nodeIndex] + unitStep);
  const bumpEval = evaluateValuation(model, layout, bumpVec);

  const deltaUpside = bumpEval.upsidePct - baseEval.upsidePct;
  const signUpside = deltaUpside >= 0 ? '+' : '';
  const sym = model.currencySymbol ?? '$';

  let deltaPerUnitText: string;
  if (model.type === 'ma_acquirer') {
    const deltaNpv =
      (bumpEval.npvToAcquirerM ?? 0) - (baseEval.npvToAcquirerM ?? 0);
    const signNpv = deltaNpv >= 0 ? '+' : '-';
    const absM = Math.abs(deltaNpv);
    const npvFmt =
      absM >= 1000
        ? `${signNpv}${sym}${(absM / 1000).toFixed(2)}B`
        : `${signNpv}${sym}${absM.toFixed(0)}M`;
    deltaPerUnitText = `${unitLabel} -> ${npvFmt} NPV (${signUpside}${deltaUpside.toFixed(1)}%)`;
  } else if (model.type === 'credit_coverage') {
    const deltaPrice = bumpEval.targetPrice - baseEval.targetPrice;
    const signPrice = deltaPrice >= 0 ? '+' : '';
    deltaPerUnitText = `${unitLabel} -> ${signPrice}${deltaPrice.toFixed(2)}x (${signUpside}${deltaUpside.toFixed(1)}%)`;
  } else {
    const deltaPrice = bumpEval.targetPrice - baseEval.targetPrice;
    const signPrice = deltaPrice >= 0 ? '+' : '';
    deltaPerUnitText = `${unitLabel} -> ${signPrice}${sym}${deltaPrice.toFixed(2)}/sh (${signUpside}${deltaUpside.toFixed(1)}%)`;
  }

  return {
    downsideImpactPct,
    upsideImpactPct,
    deltaPerUnitText,
  };
}
