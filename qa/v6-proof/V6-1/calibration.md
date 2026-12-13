# V6-1 Calibration Diagnosis and First-Principles Method

Audit date: 2026-12-14. Baseline: Hurdle v5 (`production v3.0.0`). Source data: `qa/v6-proof/V6-1/before-diagnosis.json`.

## 1. Baseline Diagnosis (Before Any Changes)

In v5, Hurdle's 12-deal portfolio showed **1 Clears, 0 At risk, 11 Blocked**. Running all 12 deals across four diagnostic ablations (`v5 baseline`, `Jira flags cleared`, `Gaussian df = 1e6 + clean flags`, and `Correlations off + clean flags`) isolates the exact causes:

| Code | Base NPV ($M / €M) | Base IRR vs WACC (+Prem) | v5 Baseline | Flags Cleared | Gaussian + Clean | Uncorr + Clean | Primary Cause of v5 `Blocked` |
| --- | ---: | --- | --- | --- | --- | --- | --- |
| `AVGO-VMW` | `+22,566` | `15.0%` vs `8.11%` (+0) | **CLEARED** (91.9%, -15.1%) | CLEARED (91.9%, -15.1%) | 90.7%, -14.1% | 94.0%, -11.0% | Cleared |
| `MSFT-ATVI` | `+45,008` | `19.7%` vs `7.31%` (+50) | **BLOCKED** (94.2%, -16.6%) | **CLEARED** (94.9%, -12.6%) | 95.4%, -10.6% | 96.9%, -5.2% | **Hindsight ticket** (Aug 2023 Ubisoft carve-out flagged on Jan 2022 Day 1) |
| `ADNOC-COV` | `+2,284` | `11.7%` vs `8.25%` (+50) | **BLOCKED** (64.6%, -69.8%) | BLOCKED (64.6%, -69.0%) | 61.4%, -66.0% | 68.1%, -66.3% | **Negative perpetual TV** in trough margin draws + `-25%` CVaR hard block |
| `MARS-K` | `+806` | `7.7%` vs `7.18%` (+0) | **BLOCKED** (55.2%, -37.5%) | BLOCKED (55.2%, -37.5%) | 53.7%, -36.1% | 56.5%, -34.7% | **Miscalibrated `-25%` CVaR limit** & `60%` prob floor on a fair-value staples deal |
| `CSCO-SPLK` | `-4,261` | `6.0%` vs `9.54%` (+0) | **BLOCKED** (26.8%, -54.8%) | BLOCKED (26.8%, -54.8%) | 30.8%, -53.8% | 23.6%, -50.4% | Genuine 5-year DCF gap (`$30.1B` = `8.2x` LTM rev at `9.54%` WACC) |
| `AMZN-IRBT` | `-527` | `0.5%` vs `8.42%` (+50) | **BLOCKED** (20.5%, -88.9%) | BLOCKED (21.3%, -89.2%) | 24.8%, -89.4% | 18.2%, -98.9% | Hindsight EC Phase 2 flag + thin `6%` margin / high downside |
| `NOVO-CTLT` | `-5,404` | `-0.6%` vs `7.83%` (+50) | **BLOCKED** (14.4%, -85.5%) | BLOCKED (14.4%, -85.5%) | 18.1%, -85.2% | 12.2%, -87.3% | **Perpetual expansion Capex** (`13.9%` vs `8.6%` D&A forever) + negative TV (`-103.3%` with `in_progress` widening) |
| `PFE-SGEN` | `-15,650` | `3.2%` vs `9.32%` (+50) | **BLOCKED** (12.8%, -75.5%) | BLOCKED (12.0%, -74.5%) | 16.6%, -73.7% | 8.4%, -71.4% | Genuine 5-year DCF gap (`$43.4B` for loss-making biotech; pipeline value sits in Years 6-12) |
| `NSC-USS` | `-8,962` | `-9.6%` vs `9.86%` (+50) | **BLOCKED** (8.6%, **-135.0%**) | BLOCKED (8.8%, **-135.8%**) | 11.8%, **-137.2%** | 7.1%, **-152.7%** | **Perpetual BR2 Capex** (`8.5%` vs `4.4%` D&A forever) + **no limited-liability floor** (`EV < 0` -> `-137%` loss) |
| `ADBE-FIGMA` | `-9,522` | `-0.9%` vs `9.05%` (+50) | **BLOCKED** (6.8%, -81.5%) | BLOCKED (6.9%, -80.8%) | 9.7%, -80.8% | 4.2%, -77.8% | Genuine extreme multiple (`$20B` = `50x` ARR) + hindsight Phase 2 flag |
| `RNECY-ALU` | `-2,518` | `0.1%` vs `9.28%` (+0) | **BLOCKED** (3.6%, -70.9%) | BLOCKED (3.6%, -70.9%) | 4.9%, -70.2% | 2.7%, -69.2% | Genuine extreme multiple (`$5.8B` = `22x` FY2023 revenue at `9.28%` WACC) |
| `TDOC-LVGO` | `-13,802` | `-12.2%` vs `7.12%` (+50) | **BLOCKED** (1.9%, -98.3%) | BLOCKED (1.8%, -97.6%) | 2.1%, -96.8% | 0.8%, -97.2% | Genuine extreme multiple (`$18.3B` = `107x` FY2019 revenue, negative EBIT) |

## 2. Four Structural Causes Identified (Before Editing Any Code)

1. **Hindsight-flagged Jira blockers (`V6-2`):** `MSFT-ATVI` cleared quantitatively (`94.9%`, CVaR `-12.6%`) on January 18, 2022, yet was hard-blocked by an August 2023 Ubisoft cloud-streaming ticket. Nine of twelve deals had retroactive ticket states (either post-announcement blocks flagged on Day 1, or post-announcement clearances marked verified on Day 1).
2. **Impossible negative Enterprise Value & negative perpetual Terminal Value (`V6-3`):** `src/engine/valuation.ts` computed `tvStandalone = lastStandaloneFcf * (1 + g) / (WACC - g)` with no abandonment floor, producing negative Enterprise Value (`totalValueM < 0`) and impossible losses exceeding `-100%` of capital deployed (`-135.0%` on `NSC-USS`, `-103.3%` on `NOVO-CTLT`) while dragging cyclical industrial downside tails (`ADNOC-COV`) deeply negative. Under corporate limited liability and the rational abandonment option (Brealey, Myers & Allen; Damodaran *Investment Valuation*, Ch. 29), an unlevered operating asset's value floors at `$0` (`loss <= 100%` of capital deployed unless explicit recourse wind-down liabilities are modeled).
3. **Perpetual buildout Capex exceeding D&A forever (`Koller et al., Ch. 11; Damodaran, Ch. 12`):** `valuation.ts` extrapolated explicit buildout Capex (`13.9%` of sales for Catalent vs `8.6%` D&A; `8.5%` for U.S. Steel vs `4.4%` D&A) into the infinite Gordon Growth perpetuity. In steady state growing at `2%` to `2.5%`, net Capex converges toward steady-state maintenance plus terminal-growth reinvestment (`steadyCapexPct = min(capexPct, daPct * (1 + 3 * termGrowth))`), while explicit forecast years `t = 1..T` continue to charge the full elevated filing `capexPct`.
4. **Miscalibrated `-25%` Student-t CVaR 5% hard-block and inconsistent `+50 bps` WACC spread:**
   - **Empirical input dispersion check:** Checking every driver's `stdDev` against empirical corporate finance studies confirms the case driver ranges are realistic:
     - **5-Year Revenue CAGR `stdDev`** (`1.8%` staples to `4.9%` software/industrials to `7.9%–10.3%` hypergrowth): aligns with Chan, Karceski & Lakonishok (*Journal of Finance*, 2003, "The Level and Persistence of Growth Rates") documenting 5-year annualized sales growth dispersion of `2%–5%` for large-cap firms and higher for young growth firms.
     - **EBITDA Margin `stdDev`** (`1.8%` staples to `3.2%–4.6%` industrials/software to `6.1%–6.7%` biotech): aligns with Damodaran NYU Stern industry margin dispersion (`margin.html`).
     - **WACC `stdDev`** (`67–106 bps`): aligns with Damodaran `wacc.html` and FRED 10-year Treasury (`DGS10`) historical volatility (`~100 bps`).
     - **Synergy Realization `stdDev`** (`15%–26%`): aligns with Christofferson, McNish & Sias (*McKinsey Quarterly*, "Where Mergers Go Wrong"), showing ~60% of acquirers achieve most cost synergies while ~25% overestimate by >=25% and ~70% miss revenue synergies.
   - **Why `-25%` 5% Student-t CVaR broke calibration:** Damodaran's Jan 2026 median US industry firm-value volatility (`sigma_V`, `optvar.html`) is **`27.9%`** (even low-volatility Food Processing is **`22%`**). For any acquisition priced near fair value (`NPV = 0% to +10%`) with `sigma_V = 20%`, even a Gaussian 5% CVaR is `-2.063 * 20% = -41.3%` (and Student-t `df = 5` is `-51%`). A `-25%` hard-block limit mathematically blocks almost every fair-value acquisition unless the buyer captures a `+30%` day-1 bargain.
   - **Committee default rules (revised once after the v6 calibration review using published benchmarks, then frozen):**
     - **Chance of clearing (`P(NPV > 0)`):** `< 50%` **Blocked** (median outcome destroys value; fails basic positive-NPV rule, Brealey, Myers & Allen / Koller et al.); `50%` to `70%` **At risk** (positive expected value with material downside dispersion requiring committee review); `>= 70%` **Clears hurdle** (institutional 70%–80% capital-allocation confidence standard).
     - **Catastrophic downside limit (`CVaR 5%`):** `< -50%` of capital deployed **Blocked** (protects acquirer balance sheet against catastrophic write-downs exceeding half the purchase price, e.g. Teladoc `-72%` and HP/Autonomy `-79%`, per Damodaran corporate distress risk and Rockafellar & Uryasev 2000); `-40%` to `-50%` **At risk** (`10 pp` warning buffer); `> -40%` **Pass**.
     - **Uniform `hurdleRiskPremium = 0 bps`:** Per Damodaran's Monte Carlo valuation framework, risk is priced in WACC and simulated explicitly through input distributions rather than double-counted with arbitrary `+50 bps` ad-hoc spreads.
     - **Critical diligence gate:** `0` open `flagged` critical checks (`*Akorn v. Fresenius*`). Open `in_progress` diligence tickets widen uncertainty (`1.25x`) without locking the gate prematurely.

## 3. After-Fix Results (Revised Once in v6, Then Frozen; Hand-Picked Deals Show Governance Discipline)

Source data: `qa/v6-proof/V6-1/after-calibration.json`.

- **Portfolio spread at announcement date:** **`2` Clears (`AVGO-VMW`, `MSFT-ATVI`), `1` At risk (`MARS-K`), `9` Blocked**.
- **Zero impossible numbers:** Worst CVaR across all 12 deals is `-96.3%` (`TDOC-LVGO`), bounded cleanly by corporate limited liability (`>= -100%`). `NSC-USS` moved from an impossible `-135.0%` (`$3.97B` standalone value) to `-84.7%` (`$10.4B` standalone value, closely matching U.S. Steel's ~$11B pre-announcement market EV).
- **Zero hindsight:** `MSFT-ATVI` now **Clears** (`95.3%`, CVaR `-12.7%`) on January 18, 2022 announcement, flips to **Blocked** during Timeline Replay on December 8, 2022 (FTC lawsuit) and April 26, 2023 (UK CMA prohibition), and flips back to **Clears** on August 22, 2023 (Ubisoft streaming remedy).

| Code | Deal | Announcement Gate (v5 -> v6) | `P(NPV > 0)` | CVaR 5% | Base NPV | Base IRR vs WACC | Timeline Replay Summary |
| --- | --- | --- | ---: | ---: | ---: | --- | --- |
| `AVGO-VMW` | Broadcom / VMware | CLEARED -> **CLEARED** | `91.9%` | `-15.7%` | `+$22,723M` | `15.0%` vs `8.1%` | Clears (May 22) -> Blocked (Dec 22 EC P2) -> Clears (Jul 23 remedy) -> Closed |
| `MSFT-ATVI` | Microsoft / Activision | BLOCKED -> **CLEARED** | `95.3%` | `-12.7%` | `+$47,059M` | `20.0%` vs `7.3%` | Clears (Jan 22) -> Blocked (Dec 22 FTC / Apr 23 CMA) -> Clears (Aug 23 Ubisoft) |
| `MARS-K` | Mars / Kellanova | BLOCKED -> **AT RISK** | `57.1%` | `-38.1%` | `+$1,189M` | `7.9%` vs `7.2%` | At risk (Aug 24) -> At risk (Jun 25 EC) -> Closed unconditionally (Dec 25) |
| `ADNOC-COV` | ADNOC / Covestro | BLOCKED -> **BLOCKED** | `66.4%` | `-66.3%` | `+€2,630M` | `12.1%` vs `8.3%` | Blocked on cyclical chemicals tail risk (`-66.3%` CVaR despite positive base NPV) |
| `NOVO-CTLT` | Novo / Catalent | BLOCKED -> **BLOCKED** | `46.9%` | `-76.1%` | `-$432M` | `7.2%` vs `7.8%` | Near-breakeven standalone; blocked by `<50%` prob & `-76.1%` tail (early / carve-out) |
| `NSC-USS` | Nippon Steel / U.S. Steel | BLOCKED -> **BLOCKED** | `33.9%` | `-84.7%` | `-$2,405M` | `5.9%` vs `9.9%` | Blocked at announcement -> CFIUS flagged (Mar 24 / Jan 25) -> Closed via NSA |
| `CSCO-SPLK` | Cisco / Splunk | BLOCKED -> **BLOCKED** | `28.4%` | `-57.1%` | `-$4,261M` | `6.0%` vs `9.5%` | Conservative 5-yr DCF false alarm; closed unconditionally Mar 2024 |
| `AMZN-IRBT` | Amazon / iRobot | BLOCKED -> **BLOCKED** | `25.5%` | `-76.2%` | `-$463M` | `1.5%` vs `8.4%` | Blocked at announcement -> EC P2 flagged (Jul 23) -> 4% after loan -> Terminated |
| `PFE-SGEN` | Pfizer / Seagen | BLOCKED -> **BLOCKED** | `16.9%` | `-73.8%` | `-$13,738M` | `4.0%` vs `9.3%` | Blocked (oncology pipeline value sits beyond 5-yr explicit DCF; early to call) |
| `ADBE-FIGMA` | Adobe / Figma | BLOCKED -> **BLOCKED** | `7.2%` | `-80.4%` | `-$9,298M` | `-0.6%` vs `9.0%` | Blocked at announcement (50x ARR) -> CMA/EC P2 flagged (Jul 23) -> Terminated ($1B) |
| `RNECY-ALU` | Renesas / Altium | BLOCKED -> **BLOCKED** | `5.0%` | `-72.8%` | `-$2,500M` | `0.2%` vs `9.3%` | Blocked (22x FY2023 sales strategic multiple; closed fast, early to call) |
| `TDOC-LVGO` | Teladoc / Livongo | BLOCKED -> **BLOCKED** | `2.4%` | `-96.3%` | `-$13,355M` | `-11.2%` vs `7.1%` | Blocked at announcement (-$13.4B NPV) -> Closed -> $13.4B FY2022 impairment |

