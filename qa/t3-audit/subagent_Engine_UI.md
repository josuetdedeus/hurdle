# Part C Audit Report: Engine, Frontend UI/UX, and Tests (Hurdle)

## 1. Quantitative Finance Bugs, Modeling Shortcuts, and Display Inconsistencies

### Critical / High Severity
- **Fabricated `p50DealIrr` heuristic (`src/engine/simulate.ts:302-310`)**: `evaluateValuation` skips IRR inside the Monte Carlo loop (`simulate.ts:196`). `p50DealIrr` then adds `((p50UpsidePct - baseEval.upsidePct) / 100) / Math.max(3, forecastYears || 5)` to `baseDealIrr`. Because DCF cash flows include a perpetual Gordon Growth terminal value (Macaulay duration ~12-18y, far longer than `forecastYears = 5`), dividing an NPV shift by 5 overstates IRR shift by 2x-3x. `p50DealIrr` is also never rendered in the UI.
- **`pHurdleMet` (>= 0) vs `pNpvPositive` (> 0) and `pIrrBeatsHurdle` aliasing (`src/engine/simulate.ts:168-204, 322`; `src/engine/gate.ts:55-76`)**:
  - `hurdleHits` checks `pt.upsidePct >= 0` while `npvPositiveHits` checks `pt.upsidePct > 0`. At zero-vol exact breakeven, `pHurdleMet = 1.0` while `pNpvPositive = 0.0`, yet `gate.ts:71` labels `pHurdleMet` as `"Chance NPV is positive"`.
  - `pIrrBeatsHurdle` is blindly set equal to `pNpvPositive` (`simulate.ts:322`) without computing trial IRRs; if early cash flows go negative (e.g. high CTA or negative FCF), multiple sign changes break the `NPV > 0 <=> IRR > hurdle` equivalence.
- **`hurdleRiskPremium` applied to standalone valuation + perpetual cost-synergy growth (`src/engine/valuation.ts:110-116, 147, 184-186, 207, 222-229`)**:
  - Adding `hurdleRiskPremium` to `wacc` discounts **standalone target cash flows and TV** at `hurdleRate` instead of `wacc`, depressing `standaloneValueM` and artificially inflating `premiumPaidM` (`simulate.ts:293`) and shrinking `synergyCoverageRatio` (`simulate.ts:295`).
  - `tvSynergy = ((lastSteadySynFcf * (1 + termGrowth)) / spread) * fxFactor` (`valuation.ts:224-225`) grows fixed run-rate cost synergies in perpetuity at `termGrowth`.
  - `lastSteadySynFcf = grossSynEbitda * (1 - taxRate)` (`valuation.ts:207`) assumes 0% capex and 0% NWC reinvestment for **revenue synergies** (`runRateRevenueSynergiesM`).
- **Inverted FX quote convention and 100% FX scaling (`src/engine/valuation.ts:86-90, 185-186, 219-225`; `src/engine/cases/novo-catalent.json:35-38, 102-116`)**:
  - `novo-catalent.json` labels `fx_rate` as `"EUR/USD"` with `baseValue: 0.92`, `downsideValue: 1.02`, `upsideValue: 0.84` (which is actually **USD/EUR**, EUR per 1 USD; EUR/USD in Feb 2024 was ~1.08). `valuation.ts:90` uses `fxFactor = baseFxRate / fxRate`, which matches USD/EUR math, opposite to the EUR/USD label.
  - Catalent's `$4,280M` FY2023 Form 10-K revenue is USD-reported global revenue, yet `valuation.ts` multiplies 100% of standalone FCF, synergies, and TV by `fxFactor` while leaving `totalPricePaidM` and `netDebtAssumedM` unscaled.
  - In `ev_ebitda_fx` (`valuation.ts:308-313`) and `dcf_fx` (`valuation.ts:376-377`), `netDebtM` is subtracted after `fxFactor` with no FX conversion.
- **40% of `costToAchieveM` vanishes when `forecastYears === 1`, plus asymmetric NWC and full tax-loss refund (`src/engine/valuation.ts:168-182`)**:
  - `ctaThisYear = t === 1 ? costToAchieveM * 0.6 : t === 2 ? costToAchieveM * 0.4 : 0` (`valuation.ts:180-181`). If `forecastYears === 1`, 40% of CTA is never deducted.
  - `Math.max(0, rev - prevRev) * nwcPct` (`valuation.ts:173`) blocks working capital release when revenue contracts.
  - `ebit * (1 - taxRate)` and `(grossSynEbitda - ctaThisYear) * (1 - taxRate)` assume instant cash tax refunds on negative EBIT/synergies.
  - If an `fcf_conversion` node exists in `ma_acquirer`, `valuation.ts:168-169` silently ignores `taxRate`, `daPct`, `capexPct`, and `nwcPct` for standalone FCF while still using them for `y3Nopat` and synergies.
- **Year-3 ROIC silently becomes Year-1/2 ROIC when `forecastYears < 3`, and ignores synergy D&A (`src/engine/valuation.ts:156, 198-200, 276`)**: `y3Target = Math.min(3, years)` computes Year-`T` NOPAT while `gate.ts:112` and `DealDetailView.tsx:558` still label it `"Year-3 ROIC"`.
- **`ev_ebitda_fx` discounts Year-T exit EV by `T - 1` years and drops all interim FCFs (`src/engine/valuation.ts:305-313`)**: `fwdRevenue` compounds `years` times (Year `T`), `discountPow = Math.max(0, years - 1)` discounts by `T - 1`, and all cash flows from Years 1..`T` are omitted while t=0 `netDebtM` is subtracted in full.
- **`credit_coverage` turns net cash into debt (`src/engine/valuation.ts:337-345`)**: `totalDebt = Math.max(1, Math.abs(model.netDebtM))` treats negative `netDebtM` (net cash) as positive debt. `currentPrice` is also overloaded as benchmark coverage ratio (`3.0x` in `presets.ts:495`).
- **`solveIrr` uses scale-dependent absolute tolerances and first-bracket bias (`src/engine/irr.ts:64, 72, 81-102`)**:
  - `Math.abs(f) < 1e-7` (line 64) and `Math.abs(computeNpv(nextR, cfs)) < 1e-4` (line 72) are unscaled absolute checks. Tiny cash flows accept bogus roots; mega-cap ($70B) cash flows require 12+ digits.
  - Bracket fallback scans linearly from `-0.95` to `5.0` and returns the lowest root instead of the root nearest `guess` (`hurdleRate`) when multiple sign changes exist.
- **Four bugs in `computeBreakevens` (`src/engine/breakeven.ts:73, 96-102, 139-159, 188-275`)**:
  1. **Subsample vs full-run mismatch**: `quantPassesNow` uses the 5,000-trial `currentPHurdle`/`currentCvar5` (`breakeven.ts:157-159`), while bisection evaluates on `subSamples` of 1,200 trials (`breakeven.ts:140-144`). Near the gate boundary, the 1,200-trial eval at `currentVal` can flip sign vs `quantPassesNow`, breaking bisection invariants.
  2. **Double-clamping breaks CRN**: `nodeSamples[i][t]` was already clamped in `simulate.ts:191`; shifting it in `breakeven.ts:73` shifts the clamped boundary pile instead of the raw draw.
  3. **Ignores `rule_roic` and `rule_synergy_coverage`**: `evaluateCandidateMean` (`breakeven.ts:96-102`) only checks `minHurdleProbability` and `maxCvar5LossPct`. A deal `BLOCKED` by `rule_roic` or `rule_synergy_coverage` (`gate.ts:103-143`) has `quantPassesNow = true` in breakevens, causing all rows in "What has to be true" to show `"Met"`.
  4. **Premature search-span truncation**: `span = Math.max(effectiveStdDev * 6, Math.abs(currentVal) * 0.45, 0.08)` (`breakeven.ts:188`) stops searching before `node.minValue`/`node.maxValue`, falsely tagging drivers as `'resilient'` or `'needs_recovery'`.
- **"Correlations off" sensitivity is NOT independent (`src/engine/explain.ts:94-105`)**: `computeUncorrelatedSensitivity` draws ONE shared `chi2` / `tScale` per trial across all `n` drivers (`explain.ts:97-102`). An uncorrelated Multivariate Student-t still has positive tail dependence (joint crashes across all drivers simultaneously). True independent marginals require an independent `chi2` per driver. Also uses a different RNG seed (`seed ^ 0x517cc1b7`) and `Math.min(trials, 1500)` instead of CRN at full `trials` (same issue for `computeNaiveNormalCvar5` at `explain.ts:34`, `simulate.ts:371`).
- **`createTemplateThesis('dcf_fx')` returns a cloned Broadcom/VMware `ma_acquirer` deal (`src/engine/presets.ts:310-332`; `static/hurdle-ui/src/App.tsx:460-466`)**:
  - `if (template === 'ma_acquirer' || template === 'dcf_fx')` clones `createDemoThesis` (Broadcom/VMware) without changing `meta.template` or `graph.model.type` to `'dcf_fx'`.
  - Worse, `...base.meta` and `...base.graph` leak Broadcom/VMware's `$61B` purchase price, `$12,851M` revenue, `$3.4B` cost synergies, `dealDescription`, VMware Form 10-K driver citations, AND Broadcom's 3 `postCloseMilestones` (`presets.ts:171-209`) into every "Create blank deal" (`App.tsx:461`).

### Medium Severity
- **Silent Gaussian fallback when `df <= 2` (`src/engine/simulate.ts:155, 411`; `src/engine/math.ts:105-110`)**: If `df <= 2` (or `>= 1000`), `useStudentT` is `false` (runs Gaussian), yet `result.degreesOfFreedom` still returns `df` and "Show the math" prints `df=2`.
- **Probability rounding contradiction across engine and UI**:
  - `irr.ts:191-196`, `explain.ts:194, 201`, and `explain.ts:120` round to nearest **5%** (`~75%`), while `format.ts:85-90`, `gate.ts:74`, `PortfolioView.tsx:476`, `DealDetailView.tsx:467`, and `OutcomeCurveChart.tsx:210` round to nearest **1%** (`73%`). Result: headline says `73%`, subtitle says `70% to 80% range` (centered on 75%), and Jira/Rovo verdict says `~75%`.
- **Inconsistent formatting for `unit: 'ratio'` and hardcoded `$`**:
  - `'ratio'` renders as `15.0%` in `drivers.ts:76`, `1.00x` in `breakeven.ts:29` and `format.ts:31`, `+10 pp` in `valuation.ts:427-429`, and raw `1.0` in `Modals.tsx:40`.
  - `drivers.ts:74`, `breakeven.ts:27`, `format.ts:26`, and `OutcomeCurveChart.tsx:366` (`'NPV = $0'`) hardcode `$` instead of `currencySymbol`.
- **`OutcomeCurveChart` hurdle mismatch for `ma_acquirer` (`DealDetailView.tsx:586, 1115`; `IssueSurfaces.tsx:223`)**: UI passes `meta.thresholds.targetUpsidePct` directly while `simulate.ts:169` forces `0` for `ma_acquirer`. If `targetUpsidePct !== 0`, the chart draws the green line in the wrong place.
- **`cvar5NpvM` computed from rounded percentage (`src/engine/simulate.ts:300`)**: `(cvar5UpsidePct / 100) * totalPricePaidM` uses the 2-decimal rounded `cvar5UpsidePct`, causing up to ~$3.5M drift on a $70B deal vs averaging tail `priceTrials - totalPricePaidM`.
- **Histogram boundary clamping + chart smoothing distortion (`src/engine/simulate.ts:59-79`; `OutcomeCurveChart.tsx:97-99, 180-188`)**: Draws outside `[P0.5, P99.5]` pile into bins 0 and 49, get smoothed into bins 1 and 48, then bins 0 and 49 are zeroed out. `cvarPoints` and `hurdlePoints` also over-extend by 1 bin past the cutoff.
- **Biased tornado variance attribution under correlations (`src/engine/simulate.ts:210-225`)**: `rho^2 / sum(rho_j^2)` double-counts shared variance among correlated inputs without disclosing that limitation.
- **Undocumented `damodaran.ts` WACC stdDev floor (`src/engine/damodaran.ts:81 vs 112`)**: Docstring says `0.75%` (75 bps) lower bound; code clamps at `0.006` (60 bps).
- **Hidden mean haircuts (`src/engine/drivers.ts:135-146, 164-167`)**: `downsideHaircutPct` shifts `shockedValue` without adding any note to `impactExplanation`.
- **`diffAuditSnapshots` ignores added/removed drivers (`src/engine/explain.ts:328-345`)**: Only compares keys present in both `beforeDrivers` and `afterDrivers`.

---

## 2. Frontend React, Accessibility (WCAG 2.2 AA), Dark Mode CSS, Dead Code, and Type Duplication

### React Bugs, Stale Closures, and Race Conditions
- **In-flight shock preview race & missing cleanup (`static/hurdle-ui/src/App.tsx:65-66, 144-195, 210-211, 282, 310-311, 409-410, 440`)**:
  - `previewTimerRef` is never cleared on unmount.
  - `handleResetSliders`, `openDeal`, `handleCommitScenario`, `handleSyncJira`, `handlePullConfluence`, `handleSaveNode`, and `handleCreateDiligence` clear `previewResult` without cancelling `previewTimerRef` or incrementing `previewSeqRef`, allowing an in-flight preview to overwrite `previewResult` after reset, commit, or deal switch.
- **Unprotected `openDeal` race & unhandled rejections (`static/hurdle-ui/src/App.tsx:86-97, 651, 744`)**:
  - Rapidly clicking two deals has no request sequence guard, so the slower bundle overwrites the newer one.
  - `openDeal` has no `try/catch`; failures produce unhandled promise rejections with no UI feedback. Same for unawaited `refreshBootstrap()` on line 744.
- **Stale closure in `handleChangeShock` (`static/hurdle-ui/src/App.tsx:175-182`)**: Spreads render-closure `shocks` instead of a functional update.
- **Race condition & clobbered edits in `NewDealModal` (`static/hurdle-ui/src/components/Modals.tsx:408-421`)**: `getGuidedFormDefaults(industryName)` has no cancellation guard, fires on modal open even when on the Spreadsheet tab, and overwrites user edits if it resolves late.
- **Silent `0` overwrite via `||` in Guided Form (`static/hurdle-ui/src/components/Modals.tsx:595-607`)**: `(Number(revCagrPct) || 10) / 100`, `(Number(capexPct) || 4) / 100`, `(Number(taxRatePct) || 21) / 100`, etc. treat `0` as falsy and silently replace 0% growth / 0% capex / 0% tax with 10% / 4% / 21%.
- **Missing Tax Rate input in Guided Form (`static/hurdle-ui/src/components/Modals.tsx:406, 416, 606, 856, 859-1007`)**: The helper text claims tax rate pre-fills and `taxRatePct` is submitted on line 606, yet no `<input>` exists for tax rate in the form.
- **Wrong fallback defaults in `handleConfirmImport` (`static/hurdle-ui/src/components/Modals.tsx:564-565`)**: Unmapped `ebitdaMargin`/`wacc` in Spreadsheet/Confluence import fall back to the Guided Form's Software defaults instead of the imported deal's `industryName`.
- **Empty/NaN submission in `EditNodeModal` (`static/hurdle-ui/src/components/Modals.tsx:50-61`)**: `Number(baseStr) / mult` has no `Number.isFinite` check; empty strings silently submit `0`.
- **Mid-flight jump in `AnimatedNumber` and `OutcomeCurveChart` (`AnimatedNumber.tsx:61-64`; `OutcomeCurveChart.tsx:154-157`)**: Effect cleanup sets `fromRef.current = value` / `prevNormRef.current = to` (the unreached target instead of current frame), causing abrupt jumps during rapid slider drags.
- **Missing `key={bundle.meta.id}` on `DealDetailView` (`App.tsx:731`; `DealDetailView.tsx:142-153`)**: Local tab and form state persists if `bundle` switches without unmounting.
- **`topScenarioNodes` empty fallback missing (`DealDetailView.tsx:181-184`)**: Derived strictly from `breakevens.slice(0, 4)`; if `breakevens` is empty/missing, zero sliders render.
- **Completely broken `previewEntry.tsx` (`static/hurdle-ui/src/preview/previewEntry.tsx:55-56, 84-93, 184-206, 214-237, 265-387`)**: Hardcodes deleted deal IDs (`deal-sda-acq`, `deal-mhm-acq`, `deal-hcl-acq`) instead of the 4 actual public-filing IDs (`deal-avgo-vmw`, etc.), defines only 3 `icKeys` for 4 deals, omits required fields (`triggerSource`, `ok`, `hasJira`, `hasConfluence`, `baseUpsidePct`, `staleNodeCount`, `baseUpsideDeltaPct`), and leaves `'ASEAN M&A Pipeline'` on line 272.

### Accessibility (WCAG 2.2 AA) Gaps
- **No focus trap, no initial focus, no focus restoration in all 5 modals** (`Modals.tsx:64-155, 185-248, 275-327, 620-1020`; `PortfolioView.tsx:519-560`).
- **`NewDealModal` missing dialog ARIA semantics (`Modals.tsx:621-625`)**: Lacks `role="dialog"`, `aria-modal="true"`, and `aria-label` (present on the other modals, omitted here).
- **`NewDealModal` tabs missing ARIA (`Modals.tsx:640-675`)**: No `role="tablist"`, `role="tab"`, or `aria-selected`.
- **`DealDetailView` tabs incomplete ARIA & keyboard nav (`DealDetailView.tsx:415-456`)**: Missing `id`, `aria-controls`, `role="tabpanel"`, `aria-labelledby`, roving `tabIndex`, and ArrowLeft/ArrowRight/Home/End keyboard navigation.
- **Unlinked or missing form labels**:
  - `Modals.tsx:89-144, 211-218, 301-310, 693-765, 861-1006`, `DealDetailView.tsx:1007-1013`, `EmptyState.tsx:137-148`: `<label>` elements have no `htmlFor`, inputs have no `id`.
  - `DealDetailView.tsx:1303-1343` (Post-close form): 5 inputs/select have NO `<label>` and NO `aria-label` (placeholder-only).
  - `DealDetailView.tsx:976-994` (Scenario range sliders): NO `aria-label` and NO `aria-valuetext` (screen readers announce raw decimals like `-0.015`).
  - `Modals.tsx:808-818` (Import table inputs): NO `aria-label`.
- **Missing ARIA live regions & auto-dismissing error notices (`App.tsx:497-501, 513-526`; `Modals.tsx:677-681`)**: Status/error banners lack `role="status"` / `role="alert"`, and error notices auto-dismiss after 4s without pause control.
- **Missing `aria-expanded` on disclosure toggles**: `DealDetailView.tsx:724-734`, `PortfolioView.tsx:367-377`, `EmptyState.tsx:110-123`.
- **Pointer-only table rows and hover-only tooltips**: `PortfolioView.tsx:448-452` (`<tr onClick>` has no `tabIndex`/`onKeyDown`), `h-tip` uses native `title` only (`DealDetailView.tsx:488`, `PortfolioView.tsx:435`), and `OutcomeCurveChart.tsx:409-420` hover `<rect>`s have no keyboard access.
- **Dark mode contrast gap (`styles.css:89, 96`)**: `--text-subtlest` (`#8F9B8B`) over `--surface-hovered` (`#26301F`) is ~4.3:1, below WCAG AA 4.5:1 for 12px text.

### Dark Mode CSS Bugs & Undefined Tokens
- **Undefined CSS variable `--bg-subtle` (`DealDetailView.tsx:397`; `PortfolioView.tsx:222`)**: Never defined in `styles.css` (real token is `--surface-sunken`). Disclaimer banners render with transparent backgrounds in both themes.
- **Missing `color-scheme: dark` (`styles.css:84-124`)**: Native `<select>` menus and number spin buttons stay light-themed on Windows browsers in dark mode. Also `Modals.tsx:725, 883` apply `h-input` instead of `h-select` to `<select>` elements.
- **Glisse tokens light-mode only (`styles.css:38-40`)**: `--lg-fill` and `--lg-on` are only set in `:root`, never adapted for dark mode.

### Dead Code
- `styles.css:158` (`.h-display`), `styles.css:628-643` (`.h-headroom-track`, `.h-headroom-fill`): unused CSS.
- `Modals.tsx:335` (`NewDealModalProps.onCreate`), `Modals.tsx:253` (`OverrideModalProps.snapshotSequence`), `IssueSurfaces.tsx:47-50` (`busyAction`, `theme`, `onSyncJira` on `IssueContextGlance`), `IssueSurfaces.tsx:306-312` (`onSyncJira` on `ConfluenceMacroView`): passed props that are never used.
- `src/engine/drivers.ts:27`: `STALENESS_VARIANCE_BUMP` unused export.
- `src/engine/cases/pfizer-seagen.json:53-54`: `financingDebtM` and `financingInterestRate` are dead because `acquirerStandaloneEps` and `acquirerSharesM` are absent.
- `DealDetailView.tsx:100-111` and `IssueSurfaces.tsx:31-42`: duplicate `renderSentenceWithMonoNumbers` / `renderMonoInline`.
- `BrandAssets.tsx`: `app-icon`, `lockup-deep`, `lockup-mist` SVGs are imported and bundled but never used.

### Duplicated Types & Drift (`src/shared/types.ts` vs `static/hurdle-ui/src/types.ts`)
- ~450 lines of core types are copy-pasted across both files with real drift:
  1. `SiteBootstrapResponse` has `macroPresets: MacroShockPreset[]` in `static/hurdle-ui/src/types.ts:441` but is **missing** from `src/shared/types.ts:460-469`.
  2. `MacroShockPreset` is duplicated in `src/engine/presets.ts:16-22` and `static/hurdle-ui/src/types.ts:201-207`, absent from `src/shared/types.ts`.
  3. `AuditSnapshot.triggerSource` is `TriggerSource` in `src/shared/types.ts:351` vs `string` in `static/hurdle-ui/src/types.ts:331`.

---

## 3. Test Audit (Engine and UI Tests)

### Critical Financial Edge Cases with ZERO Tests
- Legacy `dcf_fx` valuation branch (`src/engine/valuation.ts:348-386`).
- `ma_acquirer` with exit multiple TV (`valuation.ts:214-220`) and with `fcf_conversion` (`valuation.ts:168-169`).
- Cross-border FX math: zero tests check `fx_rate` shock direction/magnitude or `NOVO-CTLT` gate/FX outputs (`engine.test.ts:325-328` skips `results[3]`).
- `forecastYears < 3` (CTA truncation at `years = 1`, Year-3 ROIC fallback).
- Stock-deal EPS dilution (`newSharesIssuedM > 0`), CTA/amortization in EPS, and private acquirer `null` return.
- Gate rules: `rule_roic`, `rule_synergy_coverage`, `blockOnCriticalJira = false`, non-critical flagged -> `DRIFT`, CVaR warning band / CVaR-only `BLOCKED`, `downsideHaircutPct`, and `MAX_VARIANCE_MULTIPLIER = 2.5` cap.
- `diffAuditSnapshots` (`src/engine/explain.ts:300-401`): completely untested.
- `computeBreakevens` numerical accuracy (re-running simulation at `breakevenValue`), `resilient` mode, `cvar5` failure mode, and subsample boundary consistency.
- `solveIrr` on multi-sign-change cash flows and extreme scales (`1e-5`, `1e9`).
- Empirical sample correlation matrix check on simulated `nodeSamples` and numerical check on `computeUncorrelatedSensitivity`.

### Tautological / Weak Tests & Broken UI Test Fixtures
- **`acquirer-finance.test.ts:238-249`**: Checks `npvToAcquirerM == standaloneValueM + pvSynergiesM - totalPricePaidM` (algebraic tautology on the same formula), checks `year3Roic > 0` (passes for any positive number), and checks `if (npv > 0) irr > hurdle else irr < hurdle` without asserting expected NPV/IRR values against a hand-calculated DCF.
- **`acquirer-finance.test.ts:260-263`**: Only checks that `uncorrelatedSensitivity.summarySentence` contains `'With correlations off:'`, never verifies the math.
- **`engine.test.ts:277-299`**: Only checks `isFinite`, `> 0`, `p10 <= p50 <= p90` for `ev_ebitda_fx` and `credit_coverage`, missing the `years - 1` discount bug and `Math.abs(netDebtM)` bug.
- **`quant-verification.test.ts:204-239`**: Fast-check properties A & B only test linear subtraction (`-(price + delta) <= -price`) instead of testing monotonicity in `wacc`, `rev_cagr`, `ebitda_margin`, `synergy_realization`, or `fx_rate`.
- **`quant-verification.test.ts:50-161`**: Analytical normal check only exercises 1-variable linear `credit_coverage`, never DCF/NPV, Cholesky correlation, or Student-t quantiles.
- **`components.test.tsx` (entire UI suite)**:
  - SSR-only (`renderToStaticMarkup`): zero DOM events, zero `App.tsx` tests, zero `format.ts` tests. Never renders `Scenarios`, `Post-close`, `Changes`, `History`, `Show the math`, `EditNodeModal`, `AddDiligenceModal`, `OverrideModal`, `ResetDemo`, or `NewDealModal` tabs 2-3.
  - **Type-invalid fixtures** (masked because Vitest skips `tsc`): line 35 omits required `degreesOfFreedom` (runs Gaussian silently); lines 43-55 omit `sequence`/`actor`/`baseUpsidePct`/`appliedShocks`; lines 81 & 97 pass `primaryReason` instead of `primaryBlocker` and read non-existent `plainVerdict` instead of `verdictSentence`; line 118 passes `<SurfaceSkeleton kind="full" />` (`kind` does not exist; real prop is `surface`).

---

## 4. Complete Coverage Confirmation (38 Files Read Completely)
1. `C:\Users\josue\codegeist\hurdle\src\engine\index.ts`
2. `C:\Users\josue\codegeist\hurdle\src\engine\math.ts`
3. `C:\Users\josue\codegeist\hurdle\src\engine\drivers.ts`
4. `C:\Users\josue\codegeist\hurdle\src\engine\damodaran.ts`
5. `C:\Users\josue\codegeist\hurdle\src\engine\irr.ts`
6. `C:\Users\josue\codegeist\hurdle\src\engine\valuation.ts`
7. `C:\Users\josue\codegeist\hurdle\src\engine\simulate.ts`
8. `C:\Users\josue\codegeist\hurdle\src\engine\gate.ts`
9. `C:\Users\josue\codegeist\hurdle\src\engine\breakeven.ts`
10. `C:\Users\josue\codegeist\hurdle\src\engine\explain.ts`
11. `C:\Users\josue\codegeist\hurdle\src\engine\presets.ts`
12. `C:\Users\josue\codegeist\hurdle\src\engine\cases\broadcom-vmware.json`
13. `C:\Users\josue\codegeist\hurdle\src\engine\cases\microsoft-activision.json`
14. `C:\Users\josue\codegeist\hurdle\src\engine\cases\novo-catalent.json`
15. `C:\Users\josue\codegeist\hurdle\src\engine\cases\pfizer-seagen.json`
16. `C:\Users\josue\codegeist\hurdle\src\engine\__tests__\acquirer-finance.test.ts`
17. `C:\Users\josue\codegeist\hurdle\src\engine\__tests__\engine.test.ts`
18. `C:\Users\josue\codegeist\hurdle\src\engine\__tests__\quant-verification.test.ts`
19. `C:\Users\josue\codegeist\hurdle\static\hurdle-ui\src\main.tsx`
20. `C:\Users\josue\codegeist\hurdle\static\hurdle-ui\src\api.ts`
21. `C:\Users\josue\codegeist\hurdle\static\hurdle-ui\src\types.ts`
22. `C:\Users\josue\codegeist\hurdle\static\hurdle-ui\src\format.ts`
23. `C:\Users\josue\codegeist\hurdle\static\hurdle-ui\src\App.tsx`
24. `C:\Users\josue\codegeist\hurdle\static\hurdle-ui\src\styles.css`
25. `C:\Users\josue\codegeist\hurdle\static\hurdle-ui\src\components\AnimatedNumber.tsx`
26. `C:\Users\josue\codegeist\hurdle\static\hurdle-ui\src\components\BrandAssets.tsx`
27. `C:\Users\josue\codegeist\hurdle\static\hurdle-ui\src\components\CornerCrosshairs.tsx`
28. `C:\Users\josue\codegeist\hurdle\static\hurdle-ui\src\components\DealDetailView.tsx`
29. `C:\Users\josue\codegeist\hurdle\static\hurdle-ui\src\components\EmptyState.tsx`
30. `C:\Users\josue\codegeist\hurdle\static\hurdle-ui\src\components\ErrorState.tsx`
31. `C:\Users\josue\codegeist\hurdle\static\hurdle-ui\src\components\GlassSurface.tsx`
32. `C:\Users\josue\codegeist\hurdle\static\hurdle-ui\src\components\IssueSurfaces.tsx`
33. `C:\Users\josue\codegeist\hurdle\static\hurdle-ui\src\components\Modals.tsx`
34. `C:\Users\josue\codegeist\hurdle\static\hurdle-ui\src\components\OutcomeCurveChart.tsx`
35. `C:\Users\josue\codegeist\hurdle\static\hurdle-ui\src\components\PortfolioView.tsx`
36. `C:\Users\josue\codegeist\hurdle\static\hurdle-ui\src\components\Skeleton.tsx`
37. `C:\Users\josue\codegeist\hurdle\static\hurdle-ui\src\preview\forgeBridgeShim.ts`
38. `C:\Users\josue\codegeist\hurdle\static\hurdle-ui\src\preview\previewEntry.tsx`
39. `C:\Users\josue\codegeist\hurdle\static\hurdle-ui\src\__tests__\components.test.tsx`
40. `C:\Users\josue\codegeist\hurdle\src\shared\types.ts` (extra read for type-duplication audit)