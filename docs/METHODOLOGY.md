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
Gross Synergy EBITDA_t = (Run-Rate Cost Synergies + Run-Rate Revenue Synergies * EBITDA Margin)
                         * Phase-In_t
                         * Synergy Realization Factor

Net After-Tax Synergy CF_t = (Gross Synergy EBITDA_t - Cost to Achieve_t) * (1 - Tax Rate)
```

- **Phase-In schedule:** Default `[25%, 60%, 90%, 100%, 100%]` over Years 1 to 5 (editable per deal).
- **Cost to Achieve (CTA):** One-time integration costs split `60%` in Year 1 and `40%` in Year 2 by default.
- **Synergy Realization Factor:** Stochastic driver (base `1.00x` = 100% of management plan) so committees can stress partial realization (for example `0.60x`).

### Discount rate and committee hurdle rate

```text
Hurdle Rate = WACC + Committee Risk Premium
```

- **WACC (Weighted Average Cost of Capital):** Grounded in Aswath Damodaran's January 2026 NYU Stern industry tables unless overridden by a filing or treasury estimate.
- **Committee Risk Premium:** Optional execution spread set by the committee (for example `0 bps` when evaluating directly at WACC, or `+100` to `+200 bps` for complex integrations).

### Terminal value

At the end of the forecast horizon (`year T`), Hurdle computes terminal value separately for standalone cash flows and steady-state synergies using either:

1. **Perpetual growth (Gordon Growth Model):**
   ```text
   Terminal Value = FCF_T * (1 + Terminal Growth) / max(0.015, Hurdle Rate - Terminal Growth)
   ```
   Terminal growth is capped below `Hurdle Rate - 1.5%` to prevent infinite or negative denominators in extreme simulation draws.
2. **Exit multiple (when `exit_multiple` is included as a driver):**
   ```text
   Terminal Value = EBITDA_T * Exit EV/EBITDA Multiple
   ```

When a cross-border deal carries foreign-currency cash flows, translated cash flows scale by `Base FX Rate / Drawn FX Rate`. Domestic deals carry no FX driver (`FX Factor = 1.0`).

---

## 2. Five Acquirer Committee Metrics

Every acquisition model outputs five standard corporate finance metrics (configurable per committee):

1. **Net Present Value to the Acquirer (NPV):**
   ```text
   Standalone Value = PV(Standalone FCF_1..T + Standalone TV) at Hurdle Rate
   Synergy Value    = PV(Net Synergy CF_1..T + Synergy TV) at Hurdle Rate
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

## 6. Committee Gate Threshold Band

By default (all thresholds editable per committee):

- **Blocked:** Chance of clearing below `60%`, OR downside case worse than `-22%` of price paid, OR any critical Jira diligence check is flagged.
- **At risk:** Chance of clearing between `60%` and `75%`, OR downside case within `3` percentage points of the loss limit, OR stale/non-critical warnings exist.
- **Clears hurdle:** Chance of clearing at or above `75%`, downside case within limit, and zero critical flagged checks.

Committees can record a written override tied to the exact snapshot hash. Any change to an input or linked Jira ticket revokes the override automatically.

---

## 7. Known Limitations

1. **Single-period growth and margin dynamics:** Annual revenue growth and EBITDA margin are drawn once per trial as 5-year averages rather than year-by-year mean-reverting stochastic paths.
2. **Linear correlation approximation:** Pairwise correlations are specified on the underlying normal copula before Student-t scaling; regime-switching correlations during financial crises are approximated via `df = 5` joint tail scaling rather than explicit regime models.
3. **Working capital and tax simplifications:** Operating models use constant effective tax rates and constant D&A/Capex ratios unless overridden by a spreadsheet import.
4. **No credit-tranche waterfall:** Acquisition financing is modeled as blended debt cost for EPS accretion and unlevered cash flows for deal NPV/IRR; detailed LBO debt sweep schedules (revolver, term loan amortization, cash sweeps) belong in the analyst's Excel workbook and can be imported as summary inputs.
5. **Model estimates are not forecasts:** Simulated probabilities reflect the committee's stated input ranges and correlations, never a guarantee of future deal performance. Final approval decisions always stay with human reviewers.
