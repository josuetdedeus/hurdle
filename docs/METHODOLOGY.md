# Hurdle Valuation and Risk Methodology

This document explains every financial equation, industry data source, statistical default, and limitation inside Hurdle. Plain English comes first; the corporate finance or statistical term appears in parentheses right after.

---

## 1. Decision Framework: The Acquirer's View

Hurdle evaluates an acquisition from the buyer's perspective. It works identically for private targets (no share price needed) and public targets (where offer price per share is shown as an optional reference).

### Total acquisition cost (Capital deployed)

```text
Total Price Paid = Equity Purchase Price + Net Debt Assumed + Transaction Fees
```

- **Equity Purchase Price:** Cash and/or stock consideration paid to target shareholders.
- **Net Debt Assumed:** Target total debt minus unrestricted cash (negative when the target carries net cash).
- **Transaction Fees:** Advisory, legal, and financing fees paid to close the deal.

### Target standalone free cash flows

For each forecast year `t = 1..T` (default `T = 5` years):

```text
Revenue_t = Base Revenue * Customer Retention Factor * (1 + Revenue CAGR)^t
EBITDA_t  = Revenue_t * EBITDA Margin
EBIT_t    = EBITDA_t - (Revenue_t * D&A % of Revenue)
```

Unlevered free cash flow (cash generated before financing choices) is computed either directly from operating lines:

```text
Standalone FCF_t = EBIT_t * (1 - Tax Rate) + D&A_t - Capex_t - Change in Net Working Capital_t
```

or, when a simplified model provides EBITDA-to-FCF conversion directly:

```text
Standalone FCF_t = EBITDA_t * Cash Flow Conversion
```

### Synergies and cost to achieve

Acquirers rarely buy a business for standalone cash flows alone. Hurdle models cost synergies and revenue synergies separately from standalone operations so the committee can see how much of the deal depends on integration execution:

```text
Cost Synergy EBITDA_t    = Run-Rate Cost Synergies * Phase-In_t * Synergy Realization Factor
Revenue Synergy Sales_t  = Run-Rate Revenue Synergies * Phase-In_t * Synergy Realization Factor
Revenue Synergy EBITDA_t = Revenue Synergy Sales_t * EBITDA Margin
Revenue Synergy Reinv_t  = Revenue Synergy Sales_t * Capex % + max(0, Delta Revenue Synergy Sales_t) * NWC %

Net After-Tax Synergy CF_t = (Cost Synergy EBITDA_t + Revenue Synergy EBITDA_t - Cost to Achieve_t) * (1 - Tax Rate)
                             - Revenue Synergy Reinv_t
```

- **Phase-In schedule:** Default `[25%, 60%, 90%, 100%, 100%]` over Years 1 to 5 (editable per deal).
- **Cost to Achieve (CTA):** One-time integration costs split `60%` in Year 1 and `40%` in Year 2 by default (or `100%` in Year 1 for 1-year models).
- **Revenue synergy capital needs:** Incremental revenue synergies carry proportional Capex and incremental net working capital rather than flowing through at 100% cash margin.
- **Synergy Realization Factor:** Stochastic driver (base `1.00x` = 100% of management plan) so committees can stress partial realization (for example `0.60x`).

### Discount rate and committee hurdle rate

```text
Hurdle Rate = WACC + Committee Risk Premium
```

- **WACC (Weighted Average Cost of Capital):** Grounded in point-in-time announcement-year Damodaran / market rates for historical cases, and Aswath Damodaran's January 2026 NYU Stern industry tables for newly imported deals.
- **Committee Risk Premium:** Optional execution spread set by the committee (for example `0 bps` when evaluating directly at WACC, or `+100` to `+200 bps` for complex integrations). Standalone operating cash flows discount at target `WACC` (since standalone business risk does not change because an acquirer added an integration risk premium), while incremental synergy cash flows and deal IRR evaluation use the full `Hurdle Rate`.

### Terminal value and economic bounds

At the end of the forecast horizon (`year T`), Hurdle computes terminal value separately for standalone cash flows, cost synergies, and revenue synergies:

1. **Standalone Terminal Value (Gordon Growth Model with steady-state reinvestment, or Exit Multiple):**
   During explicit forecast years `t = 1..T`, Hurdle charges the deal's full filing Capex ratio (`capexPct`). In steady-state perpetuity growing at `termGrowth`, expansion Capex cannot permanently remain 2x D&A without implying an infinite asset base (Koller, Goedhart & Wessels, *Valuation*, Ch. 11; Damodaran, *Investment Valuation*, Ch. 12). When `capexPct > daPct`, terminal-year Capex converges to steady-state replacement plus terminal-growth reinvestment:
   ```text
   Steady-State Terminal Capex % = min(capexPct, daPct * (1 + 3 * Terminal Growth))
   Terminal Standalone FCF_T     = EBIT_T * (1 - Tax Rate) + D&A_T - Revenue_T * Steady-State Terminal Capex % - (Revenue_T * Terminal Growth) * NWC %
   Standalone TV                 = max(0, Terminal Standalone FCF_T * (1 + Terminal Growth) / max(0.015, WACC - Terminal Growth))
   ```
   Terminal growth is capped below `WACC - 1.5%` to prevent infinite or negative denominators. When `exit_multiple` is included as a driver, `Standalone TV = max(0, EBITDA_T * Exit EV/EBITDA Multiple)`.
2. **Cost Synergy Terminal Value (0% perpetual growth, flat real run-rate):**
   ```text
   Cost Synergy TV = max(0, Steady-State After-Tax Cost Synergy CF_T / max(0.02, Hurdle Rate))
   ```
   Cost cuts cannot compound faster than GDP forever; discounting steady-state cost savings as a flat perpetuity avoids inflating deal NPV (Koller et al., *Valuation*).
3. **Revenue Synergy Terminal Value:**
   ```text
   Revenue Synergy TV = max(0, Steady-State After-Tax Revenue Synergy FCF_T * (1 + Terminal Growth) / max(0.015, Hurdle Rate - Terminal Growth))
   ```
4. **Limited-liability and abandonment floor:**
   In extreme downside trials where simulated operating margins turn negative, a rational acquirer has an abandonment or restructuring option rather than funding an infinite negative cash-flow perpetuity (Brealey, Myers & Allen; Damodaran, *Investment Valuation*, Ch. 29). Hurdle therefore floors terminal value at `0` and total operating enterprise value at `0`:
   ```text
   Total Value = max(0, Standalone Value + Synergy Value)
   NPV % of Price Paid = (Total Value - Total Price Paid) / Total Price Paid >= -100%
   ```
   This guarantees an unlevered acquisition cannot show an economically impossible loss worse than `-100%` of capital deployed (unless explicit recourse wind-down liabilities are modeled separately).

When a cross-border deal carries foreign-currency revenue, FX movement scales only the `fxExposedRevenueShare` portion of cash flows (preserving domestic-currency cash flows) using explicit quote direction (`reporting_per_foreign` such as `EUR/USD = 1.0746`, or `foreign_per_reporting` such as `USD/JPY = 142.8`). Domestic deals carry no FX driver (`FX Factor = 1.0`).

---

## 2. Five Acquirer Committee Metrics

Every acquisition model outputs five standard corporate finance metrics (configurable per committee):

1. **Net Present Value to the Acquirer (NPV):**
   ```text
   Standalone Value = PV(Standalone FCF_1..T + Standalone TV) at WACC
   Synergy Value    = PV(Net Synergy CF_1..T + Cost Synergy TV + Revenue Synergy TV) at Hurdle Rate
   NPV to Acquirer  = Standalone Value + Synergy Value - Total Price Paid
   ```
   A deal creates value for the buyer when `NPV > 0`. Expressed as a percentage of purchase price: `NPV % of Price = NPV / Total Price Paid`.

2. **Deal Internal Rate of Return (Deal IRR) vs Hurdle Rate:**
   Hurdle solves for the discount rate `r` that sets the acquirer cash flow schedule to zero:
   ```text
   CF_0 = -Total Price Paid
   CF_t = Standalone FCF_t + Net Synergy CF_t    (for t = 1..T-1)
   CF_T = Standalone FCF_T + Net Synergy CF_T + Standalone TV + Synergy TV
   sum_{t=0..T} CF_t / (1 + IRR)^t = 0
   ```
   Solved using guarded Newton-Raphson with a 60-step bracketed bisection fallback across `[-95%, +500%]`, verified to match Excel's `IRR()` within `1e-6`. For conventional acquisition cash flows (one upfront outflow followed by positive inflows), `NPV > 0` at the hurdle rate is mathematically equivalent to `IRR > Hurdle Rate`.

3. **Year-3 Return on Invested Capital (Year-3 ROIC) vs WACC:**
   ```text
   Year-3 Deal NOPAT = (Target Year-3 EBIT + Year-3 Realized Synergies) * (1 - Tax Rate)
   Year-3 ROIC       = Year-3 Deal NOPAT / Total Price Paid
   ```
   Compared directly against `WACC`. Measures whether the acquisition earns its cost of capital once initial integration stabilizes.

4. **Synergy Coverage of Premium Paid:**
   ```text
   Premium Paid Over Standalone = max(0, Total Price Paid - Standalone Value)
   Synergy Coverage Ratio       = Synergy Value / Premium Paid Over Standalone
   ```
   Shown in plain English: how much the buyer is paying above standalone value, and what share of that gap risk-adjusted synergies cover. Below `100%` means the buyer is paying away more than the entire modeled synergy value.

5. **EPS Accretion or Dilution (Optional, Listed Acquirers Only):**
   When the buyer provides standalone EPS, share count, new shares issued, and acquisition debt terms:
   ```text
   Incremental Net Income_t = (Target EBIT_t + Realized Synergies_t - CTA_t - Financing Interest) * (1 - Acquirer Tax Rate)
   Pro Forma EPS_t          = (Acquirer Standalone Net Income + Incremental Net Income_t) / (Acquirer Shares + New Shares Issued)
   EPS Accretion %_t        = (Pro Forma EPS_t - Acquirer Standalone EPS) / Acquirer Standalone EPS
   ```
   Reported for Year 1 and Year 2. Omitted automatically for private acquirers.

---

## 3. Probability Simulation and Downside Risk

### Running thousands of scenarios (Correlated Student-t Monte Carlo)

Hurdle runs the valuation model `5,000` times (deterministic seeded PRNG `Mulberry32`) with random draws across all active drivers.

- **Correlations (Cholesky decomposition):** Pairwise driver correlations form matrix `R`. Hurdle factors `R = L * L^T` using Cholesky decomposition so correlated drivers move together (for example, higher discount rates coinciding with slower revenue growth). If a user enters an inconsistent correlation matrix (non-positive-definite), Hurdle repairs it to the nearest valid correlation matrix via diagonal ridge shrinkage and records `matrixRepaired = true`.
- **Heavy tails (Multivariate Student-t, `df = 5`):** Real markets experience extreme shocks more often than a standard normal bell curve predicts. Each draw scales correlated normal shocks by `sqrt((df - 2) / chi2(df))`, preserving exact marginal standard deviations while capturing joint tail events.
- **Correlations-off sensitivity check:** Every run also computes the result with all pairwise correlations set to zero (`R = I`), shown alongside the correlated output so committees can see whether correlations are driving the gate decision.

### Headline outputs and honest precision

- **Chance NPV is positive / Chance IRR beats hurdle:** Share of simulated scenarios where `NPV > 0` (`IRR > Hurdle Rate`).
- **Honest rounding:** Headline probabilities are rounded to the nearest `5%` with a confidence band and the label `model estimate` (for example `~75% (70% to 80%, model estimate)`). The sampling standard error is `SE = sqrt(p * (1 - p) / N)` (about `0.7%` at `N = 5,000`), and the displayed band floors at `+/- 5%` to reflect parameter uncertainty beyond sampling noise. Exact figures remain visible inside **Show the math** and the audit log.
- **Downside case (Conditional Value at Risk, CVaR 5%):** Average outcome across the worst `5%` of simulated scenarios (`250` worst trials out of `5,000`), reported both as a percentage of purchase price and in currency millions.
- **What has to be true (Single-driver breakevens):** Solved via 14-step bisection using Common Random Numbers (the exact shock draws from the active simulation) so every threshold is smooth, monotone, and deterministic.

---

## 4. Data Sources and Default Assumptions

### Published industry data (Aswath Damodaran, NYU Stern, January 2026)

Hurdle bundles a dated local JSON snapshot (`src/engine/data/damodaran-jan-2026.json`, 94 US industries) parsed directly from Professor Aswath Damodaran's January 2026 NYU Stern tables:

- Cost of Capital (WACC, beta, cost of debt, effective tax rate): `https://pages.stern.nyu.edu/~adamodar/New_Home_Page/datafile/wacc.html`
- Operating and EBITDA Margins by Industry: `https://pages.stern.nyu.edu/~adamodar/New_Home_Page/datafile/margin.html`
- Standard Deviation in Equity and Firm Value: `https://pages.stern.nyu.edu/~adamodar/New_Home_Page/datafile/optvar.html`

No external network requests are made at runtime, keeping all data inside Atlassian Forge.

When industry defaults are used for driver uncertainty ranges, Hurdle maps Damodaran's annualized firm-value standard deviation (`sigma_V`) to single-driver operating ranges using conservative bounded rules:

| Driver | Formula from industry `sigma_V` | Bounds |
|---|---|---|
| Discount rate (WACC) std dev | `0.40% + 0.01 * sigma_V` | `0.60%` to `1.25%` |
| EBITDA margin std dev | `0.055 * sigma_V` | `1.50%` to `4.50%` |
| 5-Year revenue CAGR std dev | `0.070 * sigma_V` | `2.00%` to `5.50%` |

### Empirical grounding of uncertainty ranges

Driver standard deviations are calibrated against published corporate finance dispersion studies rather than guessed:

- **5-Year Revenue CAGR `stdDev` (`1.8%` staples to `5.0%` mature tech/industrials, `8%–10%` hypergrowth):** Aligned with Chan, Karceski & Lakonishok (*Journal of Finance*, 2003, "The Level and Persistence of Growth Rates") on 5-year annualized corporate sales growth dispersion.
- **EBITDA Margin `stdDev` (`1.8%` staples to `3%–5%` cyclical/software, `6%–7%` turnaround/biotech):** Grounded in NYU Stern industry margin dispersion (`margin.html`).
- **Discount Rate (WACC) `stdDev` (`65–110 bps`):** Grounded in Damodaran `wacc.html` and FRED 10-year US Treasury (`DGS10`) historical annual variation (`~100 bps`). Default `hurdleRiskPremium` is `0 bps` (editable per committee) so risk is not double-counted in both the discount rate and the Monte Carlo simulation (Damodaran Monte Carlo valuation practice).
- **Synergy Realization `stdDev` (`15%–26%` around `1.0x`):** Grounded in Christofferson, McNish & Sias (*McKinsey Quarterly*, "Where Mergers Go Wrong"), documenting that roughly 60% of acquirers deliver planned cost synergies while ~25% overestimate cost synergies by 25%+ and ~70% miss revenue synergies.

### Input provenance labels

Every driver in Hurdle carries an explicit source badge:

- **From filing:** Taken directly from SEC filings (10-K, 10-Q, DEF 14A, 8-K) or company press releases, with document and date cited.
- **Industry data, Damodaran Jan 2026:** Sourced from the bundled NYU Stern January 2026 snapshot.
- **Analyst estimate:** Entered or imported from the deal team's spreadsheet model or Confluence memo.
- **Assumption:** Modeling judgment (for example synergy phase-in or terminal growth), visually tagged so committee reviewers spot assumptions immediately.

---

## 5. Linking Jira Diligence to Uncertainty (Configurable Impact Rules)

Instead of opaque fixed penalties, Hurdle applies committee-configurable impact levels to any Jira diligence ticket linked to a driver:

| Committee impact level | Default Jira state mapping | Default range widening | Effect on driver |
|---|---|---|---|
| **Verified** | Done / Resolved / Verified | `1.00x` (no widening) | Uses base uncertainty range |
| **Low impact** | In Progress | `1.25x` (+25% wider range) | Mildly widens uncertainty until check closes |
| **Medium impact** | Overdue past due date | `1.50x` (+50% wider range) | Widens uncertainty and flags freshness warning |
| **High impact** | Flagged / Blocked / Impediment | `2.00x` (+100% wider range) | Doubles uncertainty range; critical flags also lock the approval gate |

- Total widening on a single driver is capped at `2.50x` so multiple overlapping tickets do not create runaway variance.
- **Review-window staleness widening:** Optional committee-editable setting (`staleWideningEnabled`, factor `1.15x`). Committees can switch staleness widening off while keeping the freshness warning visible.
- Every driver affected by a Jira check displays the exact before-and-after range change in plain text (for example, `CD-9 (high impact, 2.00x): widened range from +/-2.2% to +/-4.4%`).
- By default, flagging a ticket widens uncertainty rather than applying an arbitrary haircut to the mean (`downsideHaircutPct = 0`), avoiding double-counting.

---

## 6. Default Committee Rules (Editable)

All gate thresholds are displayed in the app as **Default committee rules (editable)** and can be customized per deal or committee. Default values are grounded in published capital-budgeting and corporate risk-appetite practice; they were revised once after a calibration review in v6, then frozen (deals were hand-picked with known outcomes, so the backtest shows governance discipline and does not prove predictive power):

| Rule | Default threshold | Plain-English rationale & source |
|---|---|---|
| **Chance of clearing (NPV > 0)** | `>= 70%` Clears · `50%–70%` At risk · `< 50%` Blocked | Below 50%, the median scenario destroys value (Brealey, Myers & Allen; Koller et al., *Valuation*). Between 50% and 70%, expected value is positive but downside dispersion requires committee review. At or above 70% meets institutional capital-allocation confidence standards (70%–80% corporate practice; Damodaran Monte Carlo valuation). |
| **Downside case limit (CVaR 5%)** | `-50%` of total price paid (At risk within `10 pp`, i.e. `-40%` to `-50%`) | Damodaran's median US industry firm-value volatility (`sigma_V`) is `27.9%` (`optvar.html`), so a fair-value deal naturally carries `-35%` to `-45%` 5% tail swings. Setting the hard block at `-50%` protects the acquirer's balance sheet against catastrophic write-downs exceeding half the capital deployed (such as Teladoc `-72%` or HP/Autonomy `-79%`) without rejecting every fair-value acquisition (Rockafellar & Uryasev, 2000; Damodaran on corporate distress risk). |
| **Critical diligence gate** | `0` open flagged critical checks | Prevents committee sign-off while a material regulatory, legal, or accounting issue is actively flagged (*Akorn v. Fresenius*, Del. Ch. 2018). Open `in_progress` diligence checks widen driver uncertainty (`1.25x`) without prematurely hard-locking the deal. |
| **Year-3 ROIC vs WACC** | Optional (advisory by default; editable `minRoicSpreadBps`) | Confirms operating return beats cost of capital once integration stabilizes (Koller et al., *Valuation*). |

Committees can record a written override tied to the exact snapshot hash. Any change to an input, committee rule, or linked Jira ticket revokes the override automatically.

---

## 7. Known Limitations

1. **Single-period growth and margin dynamics:** Annual revenue growth and EBITDA margin are drawn once per trial as 5-year averages rather than year-by-year mean-reverting stochastic paths.
2. **Linear correlation approximation:** Pairwise correlations are specified on the underlying normal copula before Student-t scaling; regime-switching correlations during financial crises are approximated via `df = 5` joint tail scaling rather than explicit regime models.
3. **Working capital and tax simplifications:** Operating models use constant effective tax rates and constant D&A/Capex ratios unless overridden by a spreadsheet import.
4. **No credit-tranche waterfall:** Acquisition financing is modeled as blended debt cost for EPS accretion and unlevered cash flows for deal NPV/IRR; detailed LBO debt sweep schedules (revolver, term loan amortization, cash sweeps) belong in the analyst's Excel workbook and can be imported as summary inputs.
5. **Model estimates are not forecasts:** Simulated probabilities reflect the committee's stated input ranges and correlations, never a guarantee of future deal performance. Final approval decisions always stay with human reviewers.
6. **Small-sample backtest and calibration caveat:** Committee defaults were revised once after a calibration review in v6, then frozen. The 12 public deals (8 resolved outcomes, 4 early/mixed) were hand-picked with known outcomes, so the backtest shows governance discipline and does not prove predictive power.

---

## 8. Validation Appendix

All tables below are generated directly by automated verification scripts in `qa/v5-proof/P5-02/run-validation.ts`, `qa/v5-proof/deals/rebuild-12-deals.ts`, and `src/engine/__tests__/quant-verification.test.ts`.

### 8.1 IRR Solver Parity (vs Exact Zero-NPV / Excel `IRR()`)

`solveIrr` uses guarded Newton-Raphson with scale-invariant residual tolerance (`1e-10 * cfScale`) and 60-step bracketed bisection fallback across `[-95%, +500%]`.

| Cash-flow test schedule | Solved IRR | Residual NPV at solved IRR |
|---|---|---|
| Standard 5-yr acquisition (`[-1000, 250, 280, 310, 340, 400]`) | `16.017061%` | `8.53e-14` |
| Breakeven 0% (`[-1000, 200, 200, 200, 200, 200]`) | `0.000000%` | `0` |
| Negative return (`[-1000, 180, 180, 180, 180, 100]`) | `-6.689572%` | `4.89e-8` |
| Back-loaded terminal value (`[-69400, 4200, 5800, 7400, 8600, 106000]`) | `15.420030%` | `-1.46e-11` |
| High-growth synergy ramp (`[-5000, -200, 600, 1400, 2200, 9500]`) | `24.744253%` | `9.09e-13` |
| Severe impairment (`[-18258, 120, 250, 400, 520, 3800]`) | `-24.186924%` | `1.81e-4` |

### 8.2 Monte Carlo Convergence (`AVGO-VMW`, 20 Independent Seeds per Sample Size)

Standard error shrinks at the theoretical `1 / sqrt(N)` rate; at Hurdle's default `N = 5,000` trials, empirical probability standard error is `0.32%`.

| Trials (`N`) | Mean `P(NPV > 0)` | Empirical SE (`P`) | Theoretical SE (`sqrt(p(1-p)/N)`) | Mean CVaR 5% | Empirical SE (CVaR) |
|---:|---:|---:|---:|---:|---:|
| `500` | `92.89%` | `1.217%` | `1.149%` | `-14.80%` | `2.765%` |
| `2,000` | `92.77%` | `0.741%` | `0.579%` | `-15.12%` | `1.649%` |
| `5,000` (default) | `92.74%` | `0.323%` | `0.367%` | `-15.51%` | `0.750%` |
| `10,000` | `92.69%` | `0.220%` | `0.260%` | `-15.74%` | `0.741%` |

### 8.3 Closed-Form Gaussian Analytic Check

For a linear 1-year `ev_ebitda_fx` benchmark (`Revenue = 100`, `EBITDA margin ~ N(20%, 2%)`, `Exit Multiple = 50x`, `WACC = 5%`, `df -> inf`, `N = 10,000`):

- **Exact analytic mean value:** `$97.14` vs **Simulated median:** `$96.20` (`0.97%` sampling delta).
- **Exact analytic P10-to-P90 width (`2 * 1.28155 * sigma`):** `$24.90` vs **Simulated P10-to-P90 width:** `$25.02` (`0.49%` delta).
- Additional property-based checks (`fast-check` in `src/engine/__tests__/quant-verification.test.ts`) confirm monotonicity across random portfolios: higher price paid or net debt never increases NPV, and wider input ranges never shrink downside dispersion.

### 8.4 Independent 12-Deal Rebuild Parity & Point-in-Time Calibration

Every demo deal is rebuilt independently from raw filing JSON inputs (`qa/v5-proof/deals/rebuild-12-deals.ts` and `qa/v6-proof/V6-1/after-calibration.json`) using uniform `0 bps` ad-hoc hurdle premium, steady-state terminal Capex convergence, corporate limited-liability floor (`>= -100%`), and zero hindsight ticket flags.

| Code | Deal | Region | Announced | Price Paid | Base NPV | Base IRR vs WACC | `P(NPV>0)` | CVaR 5% | Announcement Gate | Timeline Replay Highlights | What Happened Next |
|---|---|---|---|---:|---:|---|---:|---:|---|---|---|
| `AVGO-VMW` | Broadcom / VMware | North America | 2022-05-26 | `$69,400M` | `+$22,723M` | `15.0%` vs `8.1%` | `91.9%` | `-15.7%` | **CLEARED** | Blocked Dec 22 (EC P2) -> Cleared Jul 23 | Closed (value created) |
| `MSFT-ATVI` | Microsoft / Activision | North America | 2022-01-18 | `$69,000M` | `+$47,059M` | `20.0%` vs `7.3%` | `95.3%` | `-12.7%` | **CLEARED** | Blocked Dec 22 (FTC) & Apr 23 (CMA) -> Cleared Aug 23 (Ubisoft) | Closed after remedies |
| `MARS-K` | Mars / Kellanova | North America | 2024-08-14 | `$36,150M` | `+$1,189M` | `7.9%` vs `7.2%` | `57.1%` | `-38.1%` | **AT RISK** | At risk through Jun 25 EC review -> Closed Dec 25 | Closed unconditionally |
| `ADNOC-COV` | ADNOC (XRG) / Covestro | Middle East & Europe | 2024-10-01 | `€14,900M` | `+€2,630M` | `12.1%` vs `8.3%` | `66.4%` | `-66.3%` | **BLOCKED** | Blocked on cyclical chemicals tail (`-66.3%` CVaR); FSR P2 Jul 25 | Closed (EU FSR, early) |
| `NOVO-CTLT` | Novo / Catalent (FX) | Europe | 2024-02-05 | `$16,700M` | `-$432M` | `7.2%` vs `7.8%` | `46.9%` | `-76.1%` | **BLOCKED** | Near-breakeven standalone; FTC 2nd Req May 24 -> Closed Dec 24 | Closed (carve-out, early) |
| `NSC-USS` | Nippon Steel / U.S. Steel | Asia-Pacific | 2023-12-18 | `$15,050M` | `-$2,405M` | `5.9%` vs `9.9%` | `33.9%` | `-84.7%` | **BLOCKED** | CFIUS opposition Mar 24 -> Presidential block Jan 25 -> NSA Jun 25 | Blocked then closed (NSA) |
| `CSCO-SPLK` | Cisco / Splunk | North America | 2023-09-21 | `$30,118M` | `-$4,261M` | `6.0%` vs `9.5%` | `28.4%` | `-57.1%` | **BLOCKED** | Conservative 5-yr DCF false alarm; EC cleared Mar 24 | Closed on schedule (false alarm) |
| `AMZN-IRBT` | Amazon / iRobot | North America | 2022-08-05 | `$1,740M` | `-$463M` | `1.5%` vs `8.4%` | `25.5%` | `-76.2%` | **BLOCKED** | EC P2 Jul 23 -> 4% after emergency loan -> Terminated Jan 24 | Terminated (`$94M` fee) |
| `PFE-SGEN` | Pfizer / Seagen | North America | 2023-03-13 | `$43,350M` | `-$13,738M` | `4.0%` vs `9.3%` | `16.9%` | `-73.8%` | **BLOCKED** | Bond pricing May 23 -> Closed Dec 23 (pipeline sits in Yrs 6-12) | Closed (early / mixed) |
| `ADBE-FIGMA` | Adobe / Figma | North America | 2022-09-15 | `$19,950M` | `-$9,298M` | `-0.6%` vs `9.0%` | `7.2%` | `-80.4%` | **BLOCKED** | Blocked at 50x ARR -> CMA/EC P2 Jul 23 -> Terminated Dec 23 | Terminated (`$1B` fee) |
| `RNECY-ALU` | Renesas / Altium (FX) | Asia-Pacific | 2024-02-15 | `$5,815M` | `-$2,500M` | `0.2%` vs `9.3%` | `5.0%` | `-72.8%` | **BLOCKED** | Blocked at 22x sales -> FIRB/CFIUS cleared Jul 24 | Closed (early / mixed) |
| `TDOC-LVGO` | Teladoc / Livongo | North America | 2020-08-05 | `$18,258M` | `-$13,355M` | `-11.2%` vs `7.1%` | `2.4%` | `-96.3%` | **BLOCKED** | Blocked at announcement (-$13.4B NPV) -> 0% on Q1 22 write-down | Closed (`$13.4B` impairment) |

### 8.5 Sensitivity to Method Choices (F-13 Textbook Finance Upgrade)

Comparing Hurdle v4 (perpetual growth on cost synergies, zero capital needs on revenue synergies, standalone discounted at `WACC + hurdleRiskPremium`) against Hurdle v5 (flat 0% cost-synergy perpetuity, Capex/NWC on revenue synergies, standalone discounted at `WACC`) on identical case inputs:

| Deal | Standalone Value ($M) v4 -> v5 | PV Synergies ($M) v4 -> v5 | Acquirer NPV ($M) v4 -> v5 | Base IRR v4 -> v5 | `P(NPV > 0)` v4 -> v5 | CVaR 5% v4 -> v5 |
|---|---:|---:|---:|---:|---:|---:|
| `AVGO-VMW` | `54,465` -> `54,465` | `36,072` -> `28,141` | `+21,137` -> `+13,206` | `15.96%` -> `13.67%` | `90.8%` -> `81.8%` | `-19.3%` -> `-26.0%` |
| `PFE-SGEN` | `25,407` -> `27,837` | `14,535` -> `11,599` | `-3,408` -> `-3,914` | `7.60%` -> `7.04%` | `39.0%` -> `38.2%` | `-56.0%` -> `-58.8%` |
| `MSFT-ATVI` | `57,671` -> `63,103` | `14,367` -> `11,791` | `+3,038` -> `+5,894` | `9.97%` -> `10.47%` | `56.0%` -> `61.5%` | `-44.8%` -> `-43.8%` |
| `NOVO-CTLT` | `12,727` -> `13,957` | `6,315` -> `4,321` | `+2,343` -> `+1,578` | `11.44%` -> `10.08%` | `67.8%` -> `61.7%` | `-47.8%` -> `-54.6%` |

### 8.6 Point-in-Time Backtest & Timeline Replay Summary (N = 12 Public Deals, Zero Hindsight)

- **Announcement-day spread:** **`2` Clears (`AVGO-VMW`, `MSFT-ATVI`), `1` At risk (`MARS-K`), `9` Blocked**.
- **Resolved outcomes (`8` deals):**
  - **Blocked at announcement -> Later failed, impaired, or blocked (`4`):** `TDOC-LVGO` (`$13.4B` goodwill impairment), `ADBE-FIGMA` (`$1B` termination fee), `AMZN-IRBT` (`$94M` termination fee), `NSC-USS` (blocked by CFIUS Presidential Order before restructuring under a National Security Agreement).
  - **Cleared at announcement -> Blocked during Timeline Replay when regulator intervened (`1`):** `MSFT-ATVI` Cleared on Jan 18, 2022 (`95%` chance, `-12.7%` CVaR), flipped to **Blocked** on Dec 8, 2022 (FTC lawsuit) and Apr 26, 2023 (UK CMA prohibition), and flipped back to **Clears** on Aug 22, 2023 after the Ubisoft cloud-streaming remedy.
  - **Cleared or At risk at announcement -> Closed smoothly (`2`):** `AVGO-VMW` (Cleared at `92%`, closed & expanded ahead of plan; temporarily Blocked Dec 2022 during EC Phase 2 until Jul 2023 remedy) and `MARS-K` (At risk at `57%`, `+$1.2B` NPV, closed unconditionally Dec 2025).
  - **Blocked at announcement -> Closed smoothly / False alarm (`1`):** `CSCO-SPLK` (`28%` on 5-year standalone DCF at `9.54%` WACC; closed unconditionally ahead of schedule in Mar 2024).
- **Too early / strategic carve-out (`4` deals):** `PFE-SGEN` (10-year oncology pipeline beyond 5-year DCF horizon), `NOVO-CTLT` (back-to-back `$11B` 3-site carve-out), `ADNOC-COV` (`66%` chance blocked by `-66.3%` cyclical chemicals tail), and `RNECY-ALU` (22x sales strategic acquisition) all closed in 2023–2025 with long-term value creation still early to judge.
