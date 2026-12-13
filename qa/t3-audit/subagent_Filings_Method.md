# Independent Audit Report: Hurdle (Parts B.2, B.3, and B.4)

Read-only audit completed on `C:\Users\josue\codegeist\hurdle`. No files were modified, created, or deleted. No git or deploy commands were run. Every external figure below is verified via web search or explicitly marked unverified.

---

## Executive Summary of Critical Findings

1. **EUR/USD vs USD/EUR inversion and currency mismatch (`novo-catalent.json`):** The case labels `0.92` as `EUR/USD`, citing "Spot EUR/USD near February 2024 announcement (~0.92)". Actual ECB spot on February 5, 2024 was `1 EUR = 1.0746 USD` (`USD/EUR = 0.9306`; Fed H.10 Feb 2, 2024 was `1.0787 USD/EUR` = `0.9270 EUR/USD`). The engine divides by `fxRate`, so `0.92` is actually **USD/EUR** (EUR per 1 USD) mislabeled as `EUR/USD`. It also translates 100% of Catalent's USD-reported revenue by FX even though Catalent reported in USD with 75% of long-lived assets in the US ($2,758M of $3,682M).
2. **Stale QA transcripts contradict README, Devpost, and Architecture docs:** `qa/rovo-transcript.md` and `qa/mcp-transcript.md` (cited as live verification in README line 30, Devpost line 54, and Architecture line 74) were recorded against the **old fictional Malaysian/ASEAN deals** (`Meridian Healthcare Malaysia`, `Harborline Cold Logistics MY`, `Surya Diagnostics ASEAN`, template `dcf_fx`) using `_development` MCP tools, and `qa/rovo-transcript.md` still contains an open "Issues to fix" list warning of a "growth shock cliff" and "old regional demo deals".
3. **Filing discrepancies across all 4 demo cases:**
   - **Broadcom / VMware:** Cites VMware FY2022 SBC as `$1.1B` (actual FY2022 10-K: `$1,533M`); uses `daPctOfRevenue = 5.9%` (actual FY2022 10-K D&A `$1,110M / $12,851M = 8.64%`); calls 30.6% FCF margin "cash EBITDA" while GAAP EBITDA was 27.2%; invents post-close milestone splits (`$1.8B / $2.6B / $4.1B` with `$1.45B / $1.2B` "delivered") in `src/engine/presets.ts:173-207` while citing Broadcom's May 26, 2022 announcement.
   - **Pfizer / Seagen:** Uses `financingInterestRate: 0.051` (actual May 2023 $31B bond weighted average effective rate in Pfizer 10-K: `4.93%`, and the field is dead because acquirer EPS fields are omitted); mixes `Drugs (Biotechnology)` WACC (`8.49%`) with `Drugs (Pharmaceutical)` EBITDA margin (`33.59%`); sets `equityPurchasePriceM = 43000` and `netDebtAssumedM = 0` when `$43B` was **enterprise value** (Seagen held `$1,735M` cash & investments at YE 2022).
   - **Microsoft / Activision Blizzard:** Internal math mismatch between `ebitda_margin = 39.2%` ("37.0% EBIT + D&A") and `daPctOfRevenue = 3.5%` (which yields 35.7% EBIT, while actual FY2021 D&A was `$116M` PP&E + `$341M` capitalized software = `$457M` = `5.2%`); mixes Oct 2023 close equity consideration (`$75.4B`, `793.7M` shares) with Jan 2022 announced EV (`$68.7B`) and FY2021 revenue (`$8,803M`), while FY2021 actual tax rate was `15%` (modeled `19%`) and Capex was `$80M` = `0.9%` of revenue (modeled `3.0%`).
   - **Novo Holdings / Catalent:** Uses `$5.0B` net debt (actual FY2023 10-K gross debt `$4.85B`, net debt `$4.57B`), `8.0%` Capex (actual FY2023 `$594M / $4,280M = 13.9%`), and mislabeled FX pair.
4. **Silent documentation vs code contradictions:**
   - Test count and coverage: Devpost says `42` tests (`91.42%` engine, `86.75%` backend); Architecture says `41` tests (`91.28%` engine, `86.25%` backend) and `23` resolvers (actual `src/backend/resolvers.ts` defines `27` resolvers; actual test count is `42`).
   - Default CVaR limit: `METHODOLOGY.md:205` states `-22%`; `presets.ts:163` sets `-25%` on all 4 demo deals.
   - Zero-PII assignee bug: `src/backend/jira.ts:124,177` sets `assigneeName = ... || 'Unassigned'`, then evaluates `classified.assigneeName ? 'Assigned' : 'Unassigned'`, which is always `'Assigned'` because `'Unassigned'` is truthy.
   - Present-tense Christina Amiry claim: README and Devpost refer to "Atlassian's M&A integration lead Christina Amiry"; she left Atlassian for Adobe (she was Head of M&A Strategic Operations, Integration at Atlassian during the Sep 13, 2021 M&A Science podcast).
5. **Major quantitative finance flaws (`docs/METHODOLOGY.md` + `src/engine/`):**
   - `computeUncorrelatedSensitivity` (`explain.ts:95-104`) claims "correlations off" (`R = I`) but still shares a single common `chi2(5)` radial shock across all drivers, preserving joint tail dependence.
   - `presets.ts:122-138` silently ignores `downsideValue` and `upsideValue` for `wacc`, `ebitda_margin`, `rev_cagr`, and `term_growth` and substitutes ad-hoc Damodaran `sigma_V` multipliers (`0.055`, `0.070`, `0.01`) and hardcoded `30 bps` for terminal growth.
   - `drivers.ts` calls a **standard deviation** multiplier (`1.25x` to `2.5x`) a `varianceMultiplier` (actual variance scales by `1.56x` to `6.25x`).
   - `valuation.ts` grows cost synergies forever at `term_growth`, gives revenue synergies zero Capex/NWC, and models binary clinical/regulatory catalysts with a continuous symmetric Student-t.
   - All 4 demo deals fail Year-3 ROIC vs WACC (`AVGO-VMW` 8.98% vs 9.34%; `PFE-SGEN` 5.18% vs 8.49%; `MSFT-ATVI` 6.08% vs 8.44%; `NOVO-CTLT` 7.31% vs 7.85%), hidden only because `minRoicSpreadBps` is left undefined in `presets.ts`.

---

## Part B.2: Verification of Every Input Across All 4 Demo Deals + Damodaran Jan 2026 + Stress Presets

### 1. Damodaran NYU Stern January 2026 Dataset (`src/engine/data/damodaran-jan-2026.json`)

Checked `industryCount: 94` (verified: `industries.length === 94`). Verified all 4 industries used by the demo deals against Damodaran's NYU Stern January 2026 US tables:
- WACC: `https://pages.stern.nyu.edu/~adamodar/New_Home_Page/datafile/wacc.html`
- Margins: `https://pages.stern.nyu.edu/~adamodar/New_Home_Page/datafile/margin.html`
- Equity & Firm Value Std Dev: `https://pages.stern.nyu.edu/~adamodar/New_Home_Page/datafile/optvar.html` (linked from `https://pages.stern.nyu.edu/~adamodar/New_Home_Page/data.html`)

| Industry | Field | Hurdle JSON Value | Real Damodaran Jan 2026 Value | Status & Subtlety |
| --- | --- | --- | --- | --- |
| Software (System & Application) | Firms / WACC / CoE / D/(D+E) | 309 / 9.34% / 9.64% / 5.28% | 309 / 9.34% / 9.64% / 5.28% (`wacc.html`) | **MATCH.** Subtlety: Using Jan 2026 WACC for a May 2022 deal introduces look-ahead bias. |
| Software (System & Application) | Gross / EBITDA / Op / Net Margin | 71.72% / 35.93% / 32.98% / 25.49% | 71.72% / 35.93% / 32.98% (unadj) / 25.49% (`margin.html`) | **MATCH.** |
| Software (System & Application) | Equity StdDev / Firm Value StdDev | 56.79% / 54.40% | 56.79% / 54.40% (`optvar.html`) | **MATCH.** |
| Drugs (Biotechnology) | Firms / WACC / CoE / D/(D+E) | 496 / 8.49% / 9.01% / 11.54% | 496 / 8.49% / 9.01% / 11.54% (`wacc.html`) | **MATCH.** |
| Drugs (Biotechnology) | Gross / EBITDA / Op / Net Margin | 60.78% / 15.38% / 8.97% / -5.00% | 60.78% / 15.38% / 8.97% / -5.00% (`margin.html`) | **MATCH.** |
| Drugs (Biotechnology) | Equity StdDev / Firm Value StdDev | 75.68% / 68.76% | 75.68% / 68.76% (`optvar.html`) | **MATCH.** |
| Drugs (Pharmaceutical) | Firms / WACC / CoE / D/(D+E) | 228 / 7.85% / 8.33% / 12.69% | 228 / 7.85% / 8.33% / 12.69% (`wacc.html`) | **MATCH.** |
| Drugs (Pharmaceutical) | Gross / EBITDA / Op / Net Margin | 71.73% / 33.59% / 29.54% / 18.54% | 71.73% / 33.59% / 29.54% (unadj) / 18.54% (`margin.html`) | **MATCH.** |
| Drugs (Pharmaceutical) | Equity StdDev / Firm Value StdDev | 76.64% / 68.95% | 76.64% / 68.95% (`optvar.html`) | **MATCH.** |
| Software (Entertainment) | Firms / WACC / CoE / D/(D+E) | 77 / 8.44% / 8.54% / 2.00% | 77 / 8.44% / 8.54% / 2.00% (`wacc.html`) | **MATCH.** |
| Software (Entertainment) | Gross / EBITDA / Op / Net Margin | 66.45% / 34.90% / 33.85% / 29.93% | 66.45% / 34.90% / 33.85% / 29.93% (`margin.html`) | **MATCH.** |
| Software (Entertainment) | Equity StdDev / Firm Value StdDev | 57.06% / 56.15% | 57.06% / 56.15% (`optvar.html`) | **MATCH.** |

---

### 2. Deal 1: Broadcom / VMware (`src/engine/cases/broadcom-vmware.json`)

Canonical sources verified:
- Broadcom May 26, 2022 Press Release: `https://investors.broadcom.com/news-releases/news-release-details/broadcom-acquire-vmware-approximately-61-billion-cash-and-stock`
- Broadcom Form 8-K Exhibit 99.1 (May 26, 2022): `https://www.sec.gov/Archives/edgar/data/1730168/000119312522160371/g323890ex99_1s1g1.txt`
- VMware FY2022 Form 10-K (filed Mar 24, 2022, FY ended Jan 28, 2022; comparative FY2022 also in FY2023 10-K `https://www.sec.gov/Archives/edgar/data/1124610/000112461023000015/vmw-20230203.htm`; direct FY2022 10-K sec.gov URL verified via search grounding redirect on sec.gov).

| Deal | Input (`broadcom-vmware.json`) | Hurdle Value | Hurdle Cited Source | Real Source Value + URL | Match / Discrepancy / Subtlety |
| --- | --- | --- | --- | --- | --- |
| AVGO-VMW | Announced / Closed dates (`L7-8`) | 2022-05-26 / 2023-11-22 | Merger Announcement & 8-K | May 26, 2022 / Nov 22, 2023 (Broadcom PR & 8-K above) | **MATCH.** |
| AVGO-VMW | Offer price & stock ratio (`L9,27`) | `$142.50` cash or `0.2520` AVGO | Merger Announcement & 8-K | `$142.50` cash or `0.2520` AVGO shares (Broadcom PR above) | **MATCH.** |
| AVGO-VMW | Equity purchase price (`L29`) | `$61,000M` | Merger Announcement & 8-K | `~$61B` equity value at announcement (Broadcom PR above) | **MATCH** at announcement. Note final close value differed due to AVGO share price appreciation. |
| AVGO-VMW | Shares outstanding (`L28`) | `428.1M` | Implicit (`61000 / 142.5`) | `421.1M` basic Class A shares as of Mar 15, 2022 (VMware FY2022 10-K, sec.gov); `428.1M` reflects diluted share count implied by `$61B / $142.50` | **SUBTLETY:** Implied fully diluted shares (`$61B / $142.50`), higher than `421.1M` basic shares in 10-K. |
| AVGO-VMW | Net debt assumed (`L30-31`) | `$8,000M` | Merger Announcement & 8-K | Broadcom PR states `~$8B` VMware net debt assumed. VMware FY2022 10-K balance sheet (Jan 28, 2022): `$12,671M` LT debt minus `$4,528M` cash = `$8,143M` net debt (sec.gov) | **MATCH** (announcement headline `~$8B`; exact FY2022 YE balance sheet was `$8,143M`). |
| AVGO-VMW | Transaction fees (`L32`) | `$400M` | Uncited in JSON | Unverified in May 26, 2022 PR (assumption) | **UNCITED ASSUMPTION.** |
| AVGO-VMW | Base revenue (`L33`) | `$12,851M` | VMware FY2022 10-K | `$12,851M` FY2022 revenue (+9% YoY), FY ended Jan 28, 2022 (VMware FY2022 10-K, sec.gov) | **MATCH.** Note fiscal year ended Jan 28, 2022 (~4 months pre-announcement). |
| AVGO-VMW | Revenue CAGR (`L55`) | `6.5%` (2% to 11%) | "From filing" citing FY2022 +9% YoY | Historical FY2022 growth was `+9%`; `6.5%` 5Y CAGR is an analyst forecast, not from filing | **SUBTLETY / MISLABELED SOURCE:** Tagged `kind: "filing"`, but `6.5%` is a forecast assumption, not a filing number. |
| AVGO-VMW | Standalone EBITDA margin (`L72,77,81`) | `31.0%` (26% to 36%) | "From filing": cites FY2022 OCF `$4,317M`, FCF `$3,937M`, GAAP op margin `18.6%` after **`$1.1B` SBC** | FY2022 10-K (sec.gov): Revenue `$12,851M`, Operating Income `$2,389M` (`18.59%`), OCF `$4,317M`, Capex `$380M`, FCF `$3,937M` (`30.6%`), D&A `$1,110M`, **SBC `$1,533M`** (R&D SBC alone was `$1,048M`) | **DISCREPANCY (2 errors):** (1) Tooltip cites `$1.1B` SBC; actual FY2022 SBC was **`$1,533M`**. (2) GAAP EBITDA = `$2,389M + $1,110M = $3,499M` (`27.2%`), not `31%`. Using FCF margin (`30.6%`, inflated by `$1.53B` SBC + deferred revenue) as an "EBITDA margin" and then taxing/subtracting Capex and NWC produces an inconsistent cash flow bridge. |
| AVGO-VMW | D&A % of revenue (`L44`) | `5.9%` (`~$758M`) | Uncited in JSON | VMware FY2022 10-K cash flow statement (sec.gov): D&A = `$1,110M` = **`8.64%`** of `$12,851M` | **DISCREPANCY:** Understates GAAP D&A by `2.74 pp` (`~$352M/yr`), distorting EBIT, taxes, and Year-3 ROIC. |
| AVGO-VMW | Capex % of revenue (`L45`) | `3.0%` | Uncited in JSON | VMware FY2022 10-K: Capex `$380M / $12,851M = 2.96%` (sec.gov) | **MATCH** (`2.96%` rounded to `3.0%`). |
| AVGO-VMW | Tax rate (`L43`) | `16.0%` | Uncited in JSON | VMware FY2022 10-K (sec.gov): `$355M / $2,175M = 16.3%` GAAP ETR | **MATCH** (close; 16.3% actual). |
| AVGO-VMW | NWC % of delta rev (`L46`) | `2.0%` | Uncited in JSON | Software subscription firms like VMware typically have **negative** working capital due to upfront deferred revenue billings | **SUBTLETY:** Positive `+2%` NWC outflow contradicts VMware's negative-NWC subscription cash dynamics. |
| AVGO-VMW | Synergies & CTA (`L39-42`) | `$3,400M` cost, `$400M` rev, `[0.3, 0.65, 1, 1, 1]`, CTA `$1,300M` | Filing cites `$8.5B` Y3 pro forma EBITDA target; phase-in noted as assumption | Broadcom PR (above) gave only `$8.5B` Y3 pro forma EBITDA target (vs `~$4.7B` standalone non-GAAP EBITDA). Broadcom later estimated `~$1B` FY2024 transition/restructuring costs (post-close commentary, Motley Fool/earnings call). The `$3.4B / $400M / $1.3B` split was not in the May 26, 2022 announcement. | **DISCREPANCY / SUBTLETY:** `$3.4B` cost + `$400M` rev + `$1.3B` CTA are back-solved/illustrative estimates, not filing figures. Worse, `presets.ts:173-207` invents post-close milestones (`$1.8B` Y1 / `$1.45B` delivered, `$2.6B` Y2 / `$1.2B` delivered, `$4.1B` Y3) summing to `$8.5B` and labels them `"From Broadcom May 26, 2022 announcement"`. |
| AVGO-VMW | WACC / Hurdle / FX (`L47,89,35`) | `9.34%` / `+0 bps` / Domestic `1.0` | Damodaran Jan 2026 | Damodaran Jan 2026 `Software (System & Application)` WACC = `9.34%` (`wacc.html`) | **MATCH** to Jan 2026 table (look-ahead caveat for May 2022 deal). |

---

### 3. Deal 2: Pfizer / Seagen (`src/engine/cases/pfizer-seagen.json`)

Canonical sources verified:
- Pfizer March 13, 2023 Press Release (`pfizer.com`, verified via search grounding; Pfizer Form 8-K Mar 13, 2023 & FY2023 Form 10-K on `sec.gov`).
- Seagen FY2022 Form 10-K (filed Feb 15, 2023, `sec.gov`).
- Pfizer Investment Enterprises Pte. Ltd. May 2023 `$31B` Senior Notes Offering (Form 424B2 & Pfizer FY2023 10-K, `sec.gov`).

| Deal | Input (`pfizer-seagen.json`) | Hurdle Value | Hurdle Cited Source | Real Source Value + URL | Match / Discrepancy / Subtlety |
| --- | --- | --- | --- | --- | --- |
| PFE-SGEN | Announced / Closed dates (`L7-8`) | 2023-03-13 / 2023-12-14 | Merger Announcement & 10-K | March 13, 2023 / December 14, 2023 (`pfizer.com`, `sec.gov`) | **MATCH.** |
| PFE-SGEN | Offer price (`L32`) | `$229.00/sh` | Merger Announcement | `$229/share` all-cash (`pfizer.com`, `sec.gov`) | **MATCH.** |
| PFE-SGEN | Equity price / Net debt (`L33-36`) | `$43,000M` equity (`187.8M` sh), `$0` net debt | Merger Announcement (`~$43B EV`) | `$43B` announced was **Total Enterprise Value** (`$43.4B` net of cash acquired at close per Pfizer FY2023 10-K, `sec.gov`). Seagen FY2022 10-K (`sec.gov`): `$1,735M` cash & investments and zero debt -> negative net debt (`-$1.74B`), so equity purchase price was `~$44.5B-$45B` (diluted shares `>188M`) minus `~$1.7B` cash = `~$43B` EV. | **SUBTLETY (EV vs Equity Value):** Total EV (`$43.0B`) matches, but splitting it as `$43B` equity + `$0` net debt ignores Seagen's `~$1.74B` net cash balance. |
| PFE-SGEN | Transaction fees (`L37`) | `$350M` | Uncited | Unverified in announcement (assumption) | **UNCITED ASSUMPTION.** |
| PFE-SGEN | Base revenue (`L38`) | `$2,200M` | Tooltip cites `~$2.2B (2023)` base; filings block cites FY2022 10-K `$1,962M` | Seagen FY2022 actual revenue was `~$1.96B` (`$1,962M`, 10-K); Seagen 2023 revenue guidance in Pfizer Mar 13, 2023 release was `~$2.2B` (`pfizer.com`) | **SUBTLETY (Trailing vs Forward):** Uses forward 2023 guidance (`$2.2B`) rather than FY2022 actual (`$1,962M`), appropriate for a 7-year horizon to 2030 (`2023 + 7 = 2030`), though `filings` block only cites FY2022 `$1,962M`. |
| PFE-SGEN | 7Y Revenue CAGR (`L62`) | `24.0%` (14% to 31%) | "From filing": `>$10B` 2030 target from `$2.2B` 2023 | Pfizer Mar 13, 2023 PR (`pfizer.com`): `>$10B` risk-adjusted 2030 revenue. Note `$2.2B * 1.24^7 = $9.92B` (`24.16%` exact for `$10B`). | **MATCH** (mathematically implied CAGR; note `$2.2B * 1.24^7 = $9.92B` is slightly below `>$10B`). |
| PFE-SGEN | EBITDA margin (`L79`) | `33.59%` (22% to 44%) | Damodaran Jan 2026 **`Drugs (Pharmaceutical)`** | Damodaran Jan 2026 `Drugs (Pharmaceutical)` EBITDA/Sales = `33.59%` (`margin.html`). **However:** Seagen FY2022 actual GAAP operating income was **`-$404.4M`** (loss-making, `-20.6%` operating margin, `sec.gov`), and Hurdle's case sector is **`Drugs (Biotechnology)`** (Damodaran EBITDA margin `15.38%`). | **MAJOR SUBTLETY / MODELING FLAW:** Applies mature 33.59% Big Pharma EBITDA margin starting in **Year 1** to a loss-making biotech (`-$404M` FY2022 operating loss) with zero margin ramp, and mixes two different Damodaran industries (`Biotech` WACC vs `Pharma` margin). |
| PFE-SGEN | WACC / Hurdle (`L52,96`) | `8.49%` / `+50 bps` (`8.99%`) | Damodaran Jan 2026 `Drugs (Biotechnology)` | Damodaran Jan 2026 `Drugs (Biotechnology)` WACC = `8.49%` (`wacc.html`). `+50 bps` hurdle premium is uncited assumption. | **MATCH** on WACC (look-ahead caveat for Mar 2023 deal). |
| PFE-SGEN | Financing debt & interest rate (`L53-54`) | `$31,000M` at **`5.10%`** | Pfizer Form 424B2 & FY2023 10-K | Pfizer May 2023 Form 424B2 & FY2023 10-K (`sec.gov`): `$31B` across 8 tranches (4.45% to 5.34%); disclosed **weighted average effective interest rate = `4.93%`**. | **DISCREPANCY + DEAD PARAMETER:** `5.10%` overstates actual `4.93%` by 17 bps, AND `financingDebtM`/`financingInterestRate` are never used in the simulation because `acquirerStandaloneEps` and `acquirerSharesM` are absent! |
| PFE-SGEN | Cost & Rev synergies / CTA (`L44-47`) | `$1,000M` cost, `$1,200M` rev, `[0.2, 0.55, 1...]`, CTA `$600M` | Filing cites `~$1B` Y3 cost efficiencies | Pfizer Mar 13, 2023 PR (`pfizer.com`): `~$1B` cost efficiencies in Year 3. `$1,200M` revenue synergies and `$600M` CTA were **not** disclosed separately (Pfizer's `>$10B` 2030 revenue target already included Pfizer's global commercial reach, creating **double-counting risk** between 24% CAGR and `$1.2B` revenue synergies!). | **MAJOR FINANCIAL SUBTLETY:** Likely double-counts commercial revenue synergies on top of Pfizer's `>$10B` combined 2030 revenue target. |
| PFE-SGEN | Tax / D&A / Capex / NWC (`L48-51`) | `15%` / `4%` / `5%` / `8%` | Uncited | Seagen was loss-making (negative pre-tax income in FY2022); Pfizer effective tax rate / pharma normalized assumptions | **UNCITED ASSUMPTIONS.** |

---

### 4. Deal 3: Microsoft / Activision Blizzard (`src/engine/cases/microsoft-activision.json`)

Canonical sources verified:
- Microsoft Jan 18, 2022 Press Release: `https://news.microsoft.com/2022/01/18/microsoft-to-acquire-activision-blizzard-to-bring-the-joy-and-community-of-gaming-to-everyone-across-every-device/`
- Activision Blizzard FY2021 Form 10-K (filed Feb 25, 2022, `sec.gov`) and DEF 14A (Mar 21, 2022, `sec.gov`).
- Microsoft FY2024 Form 10-K (purchase price paid at Oct 13, 2023 close: `$75.408B`, `sec.gov`).

| Deal | Input (`microsoft-activision.json`) | Hurdle Value | Hurdle Cited Source | Real Source Value + URL | Match / Discrepancy / Subtlety |
| --- | --- | --- | --- | --- | --- |
| MSFT-ATVI | Announced / Closed dates (`L7-8`) | 2022-01-18 / 2023-10-13 | Merger Announcement | Jan 18, 2022 (`news.microsoft.com`) / Oct 13, 2023 (`sec.gov`) | **MATCH.** |
| MSFT-ATVI | Offer price (`L32`) | `$95.00/sh` | Merger Announcement | `$95.00/share` all-cash (`news.microsoft.com`) | **MATCH.** |
| MSFT-ATVI | Equity price / Shares / Net debt (`L33-36`) | `$75,400M` equity (`793.7M` sh), `-$6,700M` net debt -> `$68,700M` EV | Jan 18, 2022 announcement + FY2021 10-K | Announcement EV: `$68.7B` net of cash (`news.microsoft.com`). FY2021 10-K (`sec.gov`): `784M` weighted-average diluted shares, `$10.6B` cash & ST investments, `$3.6B` LT debt (`-$7.0B` net cash). Final close purchase price (Oct 2023, Microsoft 10-K, `sec.gov`): **`$75.408B`** (when Activision held far more cash after 21 months of cash generation). | **SUBTLETY (Date Mismatch):** Mixes Oct 2023 close equity consideration (`$75.4B` / `793.7M` shares) with Jan 2022 announced EV (`$68.7B`) by plugging `-$6.7B` net debt, even though FY2021 10-K net cash was `~$7.0B` (`$10.6B - $3.6B`) and Oct 2023 net cash was larger. Net EV (`$68.7B`) matches the Jan 2022 headline. |
| MSFT-ATVI | Transaction fees (`L37`) | `$300M` | Uncited | Unverified in Jan 2022 announcement (assumption) | **UNCITED ASSUMPTION.** |
| MSFT-ATVI | Base revenue (`L38`) | `$8,803M` | ATVI FY2021 10-K | `$8,803M` net revenues (+8.9% vs `$8,086M` FY2020) (ATVI FY2021 10-K, `sec.gov`) | **MATCH.** (Note: `filings` block also accurately cites GAAP operating income `$3,259M` and net income `$2,699M`.) |
| MSFT-ATVI | Revenue CAGR (`L60`) | `9.0%` (3% to 15%) | "From filing": cites FY2021 +8.9% YoY | Historical FY2021 growth was `+8.9%`; 5Y forward CAGR is an assumption | **SUBTLETY / MISLABELED SOURCE:** Tagged `kind: "filing"`, but projecting historical 1-year growth for 5 years is an analyst assumption (note ATVI FY2022 actual revenue fell to `$7,528M`). |
| MSFT-ATVI | EBITDA margin & D&A % (`L49,77,82`) | EBITDA `39.2%`, D&A **`3.5%`** | "From filing": `37.0% EBIT + D&A implies ~39.2% EBITDA` | ATVI FY2021 10-K (`sec.gov`): Operating income `$3,259M` (`37.02%`); PP&E D&A `$116M` (`1.32%`) + software/IP amortization `$341M` (`3.87%`) = **`$457M` (`5.19%`)**. | **INTERNAL CONTRADICTION + FILING DISCREPANCY:** (1) Tooltip says `37.0% EBIT + D&A = 39.2%` (implying D&A = `2.2%`), yet `daPctOfRevenue = 3.5%`, so the engine computes `EBIT = 35.7%`, not `37.0%`. (2) Total FY2021 D&A including capitalized software amortization was `5.2%` (`$457M`), or PP&E-only D&A was `1.3%` (`$116M`). |
| MSFT-ATVI | Tax rate & Capex % (`L48,50`) | Tax `19.0%`, Capex `3.0%` | Uncited | ATVI FY2021 10-K (`sec.gov`): GAAP effective tax rate **`15%`** (16% in FY2020); Capex **`$80M`** = **`0.91%`** of `$8,803M` revenue (`$78M` in FY2020). | **DISCREPANCY:** Overstates Capex by >3x (`3.0%` vs `0.91%` actual) and tax rate by 4 pp (`19%` vs `15%` actual). |
| MSFT-ATVI | WACC / Hurdle (`L52,94`) | `8.44%` / `+50 bps` (`8.94%`) | Damodaran Jan 2026 `Software (Entertainment)` | Damodaran Jan 2026 `Software (Entertainment)` WACC = `8.44%` (`wacc.html`) | **MATCH** to Jan 2026 table (look-ahead caveat for Jan 2022 deal). |
| MSFT-ATVI | Synergies & CTA (`L44-47`) | `$600M` cost, `$1,800M` rev, CTA `$500M` | Explicitly labeled `Assumption` ("not disclosed in filing") | Microsoft did not disclose synergy figures | **HONESTLY LABELED** as assumption. |

---

### 5. Deal 4: Novo Holdings / Catalent (`src/engine/cases/novo-catalent.json`)

Canonical sources verified:
- Novo Holdings Feb 5, 2024 Press Release: `https://novoholdings.com/press-release/novo-holdings-to-acquire-catalent/`
- Catalent Form 8-K Exhibit 99.1 (Feb 5, 2024): `https://www.sec.gov/Archives/edgar/data/1596783/000119312524024840/d67954dex991.htm`
- Catalent FY2023 Form 10-K (FY ended June 30, 2023; filed Dec 29, 2023 late due to restatement, `sec.gov`).
- ECB Reference Rate Feb 5, 2024 (`europa.eu`) and Federal Reserve H.10 release Feb 5, 2024 (`federalreserve.gov`).

| Deal | Input (`novo-catalent.json`) | Hurdle Value | Hurdle Cited Source | Real Source Value + URL | Match / Discrepancy / Subtlety |
| --- | --- | --- | --- | --- | --- |
| NOVO-CTLT | Announced / Closed dates (`L7-8`) | 2024-02-05 / 2024-12-18 | Merger Announcement | Feb 5, 2024 / Dec 18, 2024 (`novoholdings.com`, `sec.gov`) | **MATCH.** |
| NOVO-CTLT | Offer price / EV / 3-site sale (`L9,14,27`) | `$63.50/sh`, `$16.5B` EV, `$11.0B` onward sale (Anagni, Bloomington, Brussels) | Merger Announcement & 8-K | `$63.50/share`, `$16.5B` EV, `$11.0B` to Novo Nordisk for Anagni, Bloomington, Brussels (`novoholdings.com`, `sec.gov`) | **MATCH.** (Subtlety: Hurdle models buying 100% of Catalent for `$16.5B` and keeping it, ignoring the `$11B` immediate back-to-back divestiture to Novo Nordisk!) |
| NOVO-CTLT | Equity price / Shares / Net debt (`L28-31`) | `$11,500M` (`181.1M` sh), `$5,000M` net debt | Announcement (`$16.5B` EV) & FY2023 10-K ("total debt ~$5.0B") | Catalent FY2023 10-K (`sec.gov`): `180.64M` shares (Nov 30, 2023); total gross debt **`$4.85B`**; **net debt `$4.57B`** (after `~$280M` cash). At Feb 2024 announcement, `$16.5B` EV minus `~$11.5B` equity (`181M * $63.50`) implied `~$5.0B` net debt by Q2 FY2024. | **SUBTLETY (Gross vs Net Debt & Fiscal Date):** FY2023 10-K (June 30, 2023) had `$4.85B` gross / `$4.57B` net debt, not `$5.0B`. By Feb 2024 announcement (`$16.5B` EV), `$11.5B` equity + `$5.0B` net debt reconciles the headline EV. |
| NOVO-CTLT | Base revenue (`L33`) | `$4,280M` | Catalent FY2023 10-K | `$4,280M` (`$4.28B`) FY2023 net revenue (FY ended June 30, 2023, `sec.gov`) | **MATCH.** (Note fiscal year ended June 30, 2023, 7 months before announcement.) |
| NOVO-CTLT | EBITDA margin (`L72-73,81`) | Base `24.0%`, Downside `16.7%` | "From filing": FY2023 Adjusted EBITDA `$714M` (`16.7%`), recovery is analyst estimate | Catalent FY2023 10-K (`sec.gov`): Adjusted EBITDA = `$714M` (`16.68%` of `$4,280M`). | **SUBTLETY / MISLABELED BADGE:** `16.7%` is verified (non-GAAP Adjusted EBITDA, not GAAP EBITDA), but `baseValue` is **`24.0%`** (an analyst estimate), yet the source badge is `kind: "filing"` ("From filing") instead of `"analyst"`. |
| NOVO-CTLT | Capex % of revenue (`L45`) | `8.0%` | Uncited | Catalent FY2023 10-K (`sec.gov`): Capex = **`$594M`** = **`13.88%`** of `$4,280M` (`$666M` in FY22, `$686M` in FY21) | **DISCREPANCY:** Understates Catalent's actual Capex intensity (`13.9%`) by nearly 6 percentage points! |
| NOVO-CTLT | FX Rate & Pair (`L35-38,102-116`) | `baseFxRate: 0.92`, pair `EUR/USD`, `reportingCurrency: USD`, `localCurrency: EUR`, downside `1.02`, upside `0.84` | "Spot EUR/USD near February 2024 announcement (~0.92)" | ECB Feb 5, 2024: **`1 EUR = 1.0746 USD`** (`USD/EUR = 0.9306`). Fed H.10 Feb 2, 2024: `1.0787 USD/EUR` (`0.9270 EUR/USD`). | **CRITICAL BUG (Inverted FX Convention + Geographic Error):** `0.92` is **USD/EUR** (EUR per 1 USD), NOT `EUR/USD` (~1.08). Additionally, Catalent was a US company reporting in **USD** with `$2,758M` (75%) of long-lived assets in the US vs `$765M` (21%) in Europe (`sec.gov`), while the buyer Novo Holdings reports in **DKK** (EUR-pegged). Translating 100% of Catalent's USD revenue via `0.92 / drawnFx` is economically backward for both buyer and target. |
| NOVO-CTLT | WACC / Hurdle (`L47,89`) | `7.85%` / `+50 bps` (`8.35%`) | Damodaran Jan 2026 `Drugs (Pharmaceutical)` | Damodaran Jan 2026 `Drugs (Pharmaceutical)` WACC = `7.85%` (`wacc.html`) | **MATCH** to Jan 2026 table (note Catalent is a CDMO/contract manufacturer with higher leverage `~30% D/EV` than Big Pharma `12.7% D/(D+E)`). |
| NOVO-CTLT | Revenue CAGR / Synergies / CTA (`L39-42,55`) | `11%` CAGR; `$350M` cost, `$950M` rev syn; CTA `$400M` | CAGR tagged `"filing"` (only base rev is from filing); synergies honestly tagged `"assumption"` | Not disclosed in filing | **SUBTLETY:** CAGR `11%` is tagged `kind: "filing"` despite being a forecast assumption. |

---

### 6. Historical Macro Stress Presets (`src/engine/presets.ts:81-120`)

| Preset | Hurdle Claim & Shock | Real Historical Source + Verification | Status |
| --- | --- | --- | --- |
| `rate_hike_2022` (`L83-89`) | "Federal Reserve lifted policy rates from `0.25%` to `4.50%` in 2022, pushing corporate discount rates up 125 to 200 bps." Shock: `+150 bps WACC`. | FOMC target range moved from `0.00%-0.25%` (Jan 2022) to `4.25%-4.50%` (Dec 2022) (Federal Reserve / BBVA Research). Corporate WACC rise of 125-200 bps is plausible given 10Y Treasury rose ~230 bps in 2022, offset partially by lower ERP/tax shield. | **MATCH** (precise phrasing should note `0.00%-0.25%` to `4.25%-4.50%` target range). |
| `financing_shutdown` (`L102-111`) | "Credit market freeze (2022 to 2023) widened high-yield spreads over 200 bps while slowing enterprise IT and capex spend." Shock: `+200 bps WACC, -2 pp Growth`. | FRED `BAMLH0A0HYM2` (ICE BofA US High Yield OAS): started Jan 2022 ~310 bps and peaked at `~580-590 bps` in July 2022 (`+270-280 bps` widening) and `~540-550 bps` in Mar 2023. Subtlety: HY spread widening of `+200 bps` only increases **WACC** by `+200 bps` if the firm is 100% debt-financed and untaxed; for a low-debt software firm (5% debt weight), `+200 bps` credit spread raises WACC by ~10 bps unless equity risk premium also jumps ~200 bps! | **SUBTLETY:** Conflates high-yield debt spread widening (+200 bps) with total WACC widening (+200 bps). |
| `regulatory_remedy` (`L91-100`) | "Antitrust divestitures or behavioral remedies (UK CMA, US FTC, European Commission) trim scope and delay synergies." Shock: `-10% Retention, -20% Synergies`. | Illustrative scenario; no empirical study cited for `-10% / -20%`. | **ILLUSTRATIVE / UNCITED** (called "Historical, sourced" in JSDoc `L79`, which overstates its empirical sourcing). |
| `fx_cross_border_stress` (`L113-119`) | "One-year 2-sigma G10 currency move..." Shock: `+8% FX` (`relative_pct`). | Plausible order of magnitude? Actually, EUR/USD annualized implied/realized volatility is typically `~7%-10%`, so a **2-sigma** 1-year move is `~14%-20%`, while `+8%` is closer to a **1-sigma** G10 currency move! (Unverified exact 2024 G10 vol series, flagged as statistical understatement.) | **DISCREPANCY:** `+8%` is roughly a 1-sigma annual G10 FX move, not 2-sigma (which is ~15%-20%). |

---

## Part B.3: Factual Claims Audit & Cross-Document Discrepancy Matrix

### 1. People, Companies, and Market Claims

| Claim & Location | Fact-Check Result & Source | Verdict |
| --- | --- | --- |
| "Atlassian's M&A integration lead Christina Amiry describes managing their diligence and integration work plan in Jira with Confluence pages linked to each workstream" on *M&A Science* podcast (*"Evolving Your M&A Integration Function"*) (`README.md:21`, `DEVPOST_SUBMISSION.md:32`) | Episode title *"Evolving Your M&A Integration Function"* (Episode #121, aired **September 13, 2021**, `https://www.mascience.com`) is **REAL**. Her exact Atlassian title was **Head of M&A Strategic Operations, Integration**. She did describe using **Confluence** for business cases/diligence documentation and **Jira** for granular diligence/integration workflows with links to Confluence. **HOWEVER**, Christina Amiry **left Atlassian** and moved to strategic operations / chief of staff roles at **Adobe**. Calling her "Atlassian's M&A integration lead" in present tense (in 2026, 5 years after the 2021 episode) is outdated. | **PARTIALLY TRUE / OUTDATED ROLE.** Should say "former Atlassian Head of M&A Strategic Operations, Integration Christina Amiry (on the 2021 M&A Science podcast...)". |
| "Overpaying on one mid-market acquisition or missing a synergy gap costs tens of millions of dollars" (`DEVPOST_SUBMISSION.md:28`) | Uncited qualitative framing. Arithmetically plausible for mid-market deals ($100M-$500M EV, where a 10% overpayment is $10M-$50M), though unbacked by a specific empirical study. | **PLAUSIBLE / UNCITED.** |
| "94 US industries bundled locally" from Damodaran Jan 2026 (`README.md:27`, `DEVPOST_SUBMISSION.md:52`, `ARCHITECTURE.md:9`, `METHODOLOGY.md:156`) | Verified: `damodaran-jan-2026.json` has `94` industries (`industries.length === 94`), matching NYU Stern's US industry count. | **VERIFIED.** |
| `SCRIPT_V4.md:25`: Broadcom / VMware shows `NPV to acquirer (+$21.1B)`, `Deal IRR (16.0%) vs hurdle (9.3%)`, `Price paid ($69.4B)` | Independently recomputed from `broadcom-vmware.json` + `valuation.ts`: Price paid = `$69,400M` (`$69.4B`), Standalone value = `$54,465M`, PV Synergies = `$36,072M`, NPV = `+$21,137M` (`+$21.1B`), Deal IRR = `15.96%` (`16.0%`), Hurdle = `9.34%` (`9.3%`). | **VERIFIED** (matches code output). |
| "Every input traces to public filings or Aswath Damodaran's Jan 2026 NYU Stern data, with zero hand-tuned demo outcomes" (`presets.ts:282-283`, `DEVPOST_SUBMISSION.md:43`) | **OVERSTATED.** Dozens of inputs (transaction fees, NWC %, synergy splits, CTA, terminal growth, correlation matrices, customer retention bounds, and Broadcom's `$1.8B / $2.6B / $4.1B` post-close milestones with `$1.45B / $1.2B` "delivered") are uncited modeling assumptions, not filing data. | **OVERSTATED / INACCURATE.** |

### 2. Atlassian Platform Claims

| Claim & Location | Fact-Check Result & Source | Verdict |
| --- | --- | --- |
| Forge KVS limit is `240 KiB` per value; Hurdle caps at `220 KiB` (`ARCHITECTURE.md:43`) | Confirmed: Atlassian Forge Key-Value Store (KVS) max single value size is `240 KiB` (`https://developer.atlassian.com/platform/forge/platform-quotas-and-limits`). | **VERIFIED.** |
| "Zero external egress (`permissions.external` omitted in `manifest.yml`), eligible for Runs on Atlassian" (`README.md:11`, `DEVPOST_SUBMISSION.md:62`, `ARCHITECTURE.md:8`, `PRIVACY_POLICY.md:9`, `MARKETPLACE_LISTING.md:3,11`) | Confirmed: `manifest.yml` has zero `permissions.external` entries and only 8 Atlassian scopes. Runs on Atlassian eligibility requires Atlassian-hosted compute/storage and zero unauthorized external user-data egress (`https://developer.atlassian.com/platform/marketplace/runs-on-atlassian`). | **VERIFIED.** |
| `jira:workflowValidator` supports both `company-managed` and `team-managed` projects (`README.md:26`, `DEVPOST_SUBMISSION.md:59`, `ARCHITECTURE.md:19,37`) | Confirmed: Forge `jira:workflowValidator` supports `projectTypes: [company-managed, team-managed]` (`https://developer.atlassian.com/platform/forge/manifest-reference/modules/jira-workflow-validator`), and `manifest.yml:33-35` declares both. | **VERIFIED.** |
| Native Forge MCP server (`rovo:mcp`) URL `https://mcp.atlassian.com/forge/86ef8c82-251e-4857-95fa-67837e29e99b` with 8 tools (`README.md:56-59`, `DEVPOST_SUBMISSION.md:20,61`, `ARCHITECTURE.md:26-27`) | Confirmed: `manifest.yml:129-141` declares `rovo:mcp` exposing all 8 actions, and `qa/mcp-transcript.md:4` shows HTTP 200 live responses from that exact endpoint (though `rovo:mcp` is Preview on Forge, and the checked-in transcript hit `_development` tools on old deals). | **VERIFIED** (with stale transcript caveat). |
| Jira-only support / Confluence optional (`README.md:44`, `DEVPOST_SUBMISSION.md:41`, `MARKETPLACE_LISTING.md:12`) | Confirmed in `manifest.yml:321-325` (`jira: required: true`, `confluence: required: false`). | **VERIFIED.** |
| "Zero personal data stored: Hurdle does not persist Atlassian `accountId` strings, email addresses, or user display names... ticket bindings store assignment status (`Assigned` or `Unassigned`) without user names" (`README.md:72`, `PRIVACY_POLICY.md:22`, `MARKETPLACE_LISTING.md:34`) | Confirmed that `audit.ts` strips `accountId`/email/UUIDs and `jira.ts` never persists `displayName` or `accountId` to KVS. **HOWEVER, BUG IN `src/backend/jira.ts:124,177`:** Line 124 sets `assigneeName = fields.assignee?.displayName?.trim() || 'Unassigned'`, and line 177 computes `privacySafeAssignee = classified.assigneeName ? 'Assigned' : 'Unassigned'`. Because `'Unassigned'` is a non-empty truthy string, unassigned tickets are saved as **`'Assigned'`**! | **MOSTLY TRUE (ZERO PII VERIFIED, LOGIC BUG ON UNASSIGNED).** |

### 3. Cross-Document Contradictions Matrix (README vs Devpost vs Architecture vs Privacy Policy vs Script vs Code)

| Topic | Source A | Source B | Code / Reality |
| --- | --- | --- | --- |
| **Automated test count** | `DEVPOST_SUBMISSION.md:54`: **`42` automated tests** | `docs/ARCHITECTURE.md:72`: **`41` passing tests** | Actual count across 10 test files is **`42` tests** (`ARCHITECTURE.md` is stale). |
| **Code coverage percentages** | `DEVPOST_SUBMISSION.md:54`: Engine **`91.42%`**, Backend **`86.75%`**, Rovo `88.15%` | `docs/ARCHITECTURE.md:73`: Engine **`91.28%`**, Backend **`86.25%`**, Rovo `88.15%` | Disagreement between Devpost and Architecture doc (`ARCHITECTURE.md` appears stale). |
| **Forge resolver count** | `docs/ARCHITECTURE.md:72`: "all **`23`** Forge resolvers" | `src/backend/resolvers.ts` | Actually defines **`27`** `resolver.define(...)` handlers (`ARCHITECTURE.md` is stale). |
| **Live Rovo & MCP transcripts** | `README.md:30`, `DEVPOST_SUBMISSION.md:54`, `ARCHITECTURE.md:74` present `qa/rovo-transcript.md` and `qa/mcp-transcript.md` as live proof for current Hurdle | `qa/rovo-transcript.md:9,63-75` and `qa/mcp-transcript.md:8,41` | Both transcripts tested the **old 3 fictional deals** (`Meridian`, `Harborline`, `Surya`) on `dcf_fx` (and `_development` MCP tools), NOT the 4 public filing deals! `rovo-transcript.md` still has an unresolved "Issues to fix" list. |
| **Default CVaR 5% loss limit** | `docs/METHODOLOGY.md:205`: default Blocked if downside worse than **`-22%`** | `src/engine/presets.ts:163`: all 4 public cases use **`maxCvar5LossPct: 25`** (`-25%`) | Code overrides documented default `-22%` with `-25%` on every demo deal (`ev_ebitda_fx` uses `22`, `credit_coverage` uses `20`). |
| **Staleness widening default** | `src/engine/drivers.ts:15`: `staleWideningEnabled: true`; `METHODOLOGY.md:195`: "Optional committee-editable setting" | `src/engine/presets.ts:168`: `staleWideningEnabled: false` for all 4 demo deals | Default in `drivers.ts` is `true`, silently turned off in all demo deals. |
| **IRR solver tolerance claim** | `docs/METHODOLOGY.md:106`: "verified to match Excel's `IRR()` within **`1e-6`**" | `DEVPOST_SUBMISSION.md:54`, `ARCHITECTURE.md:72`, `quant-verification.test.ts:317`: verified within **`1e-5`** (`irr.ts:37` JSDoc says `1e-7`) | Three different tolerances claimed (`1e-7` in JSDoc, `1e-6` in Methodology, `1e-5` in test assertion/Devpost/Architecture). |
| **Probability rounding in Rovo vs UI** | `docs/METHODOLOGY.md:146`: rounds headline probabilities to nearest **`5%`** (`~75%`) | `manifest.yml:86-87` (Rovo agent prompt): "Round probabilities to **whole percentages** (for example `78%` or `24%`)" | Inconsistent rounding standard between UI (`nearest 5%`) and Rovo agent (`nearest 1%`). |
| **Confluence scopes label** | `README.md:68`, `PRIVACY_POLICY.md:18`: lists 5 Confluence scopes as "(optional)" | `manifest.yml:299-307`: all 8 scopes are declared statically in `permissions.scopes` | Note: In Forge, all declared scopes are requested at install time even when `confluence: required: false` lets Jira-only sites install. |

---

## Part B.4: Graduate Finance Committee Chair Critique of `docs/METHODOLOGY.md`

### 1. Where a Graduate Quantitative Finance Committee Chair Would Push Back Hard

1. **"Correlations off" check does NOT remove dependence (`METHODOLOGY.md:141` vs `src/engine/explain.ts:95-104`):**
   - `METHODOLOGY.md` claims the sensitivity check sets `R = I` so committees can see "whether correlations are driving the gate decision".
   - In `explain.ts`, setting `R = I` still multiplies all `n` drivers by the **same** $\sqrt{(\nu - 2)/\chi^2_\nu}$ radial factor! Under a multivariate Student-t with $\nu = 5$ and $R = I$, variables remain **uncorrelated but NOT independent**, with positive symmetric upper and lower tail dependence $\lambda = 2 t_{\nu+1}(-\sqrt{\nu+1}) \approx 0.064$. The check therefore conflates Gaussian-copula linear correlation with elliptical common-shock tail dependence. To isolate linear correlation vs tail dependence, you need separate independent Student-t marginals (using distinct $\chi^2_\nu$ draws per driver) AND a Gaussian copula benchmark. It also uses only `1,500` trials on a different seed instead of Common Random Numbers across `5,000` trials.

2. **Ad-hoc, uncalibrated Damodaran $\sigma_V \to$ operating driver volatility mapping (`METHODOLOGY.md:164-170`, `damodaran.ts:112-118`, `presets.ts:122-138`):**
   - Mapping annualized equity/firm-value return standard deviation $\sigma_V$ to 5-year revenue CAGR std dev (`0.070 * sigma_V`), EBITDA margin std dev (`0.055 * sigma_V`), and WACC std dev (`0.40% + 0.01 * sigma_V`) has **zero theoretical or empirical justification**.
   - Market firm-value volatility $\sigma_V$ is dominated by discount-rate shocks, multiple expansion/contraction, and short-horizon market noise (Shiller 1981; Campbell 1991), not long-run fundamental forecast error.
   - Worse, `presets.ts:122-138` **silently overrides** case-specific `downsideValue`/`upsideValue` spreads for `wacc`, `ebitda_margin`, `rev_cagr`, and `term_growth` (hardcoding `0.30%` for `term_growth` regardless of the case's stated range!). And symmetric sampling around `baseValue` discards asymmetric downside/upside ranges (e.g., Seagen revenue CAGR `14% / 24% / 31%` or Catalent margin `16.7% / 24% / 30%`).

3. **Unjustified universal Multivariate Student-t (`df = 5`) and symmetric elliptical tails (`METHODOLOGY.md:140`):**
   - No empirical or academic citation supports `df = 5`. Applying identical tail heaviness (`df = 5`) to both traded macro prices (FX, WACC) and 5-year averaged accounting fundamentals (revenue CAGR, terminal growth) is methodologically unsound.
   - An elliptical Student-t forces **identical upper and lower tail dependence** ($\lambda_U = \lambda_L$). In M&A, extreme outcomes are strongly **left-skewed** with asymmetric downside crash clustering (e.g., Clayton or skewed-t copula, Demarta & McNeil 2005), where revenue shortfalls, margin compression, synergy failure, and financing stress co-occur in downturns far more strongly than simultaneous upside tail blowouts.
   - Hard-clamping draws to `[minValue, maxValue]` (`simulate.ts:191`) creates point masses at bounds, violating the claim in `METHODOLOGY.md:140` of "preserving exact marginal standard deviations", shifting the mean whenever bounds are asymmetric, and distorting the target correlation matrix.

4. **Statistical nomenclature & modeling errors in Diligence Impact Rules (`METHODOLOGY.md:183-198`, `drivers.ts:11-27,122-126`):**
   - The codebase repeatedly calls `1.25x / 1.50x / 2.00x / 2.50x` a `varianceMultiplier`, yet multiplies **standard deviation** (`node.stdDev * varianceMultiplier`). Doubling standard deviation quadruples variance (`4.0x`), and the `2.50x` cap represents **`6.25x` variance**!
   - Multiplying multiple tickets on the same driver (`varianceMultiplier *= bindingMult`) lacks Bayesian or variance-components justification (independent uncertainty sources combine in quadrature, not multiplicatively).
   - No empirical justification exists for the `1.25x / 1.50x / 2.00x / 1.15x` numbers or the `60% / 75% / -22%` committee gate thresholds.
   - Moreover, flagging a critical diligence issue (e.g., regulatory remedy or Phase 3 trial concern) is almost always an **adverse shift in expected value (mean)**, not purely symmetric mean-preserving dispersion! Claiming that zero mean haircut (`downsideHaircutPct = 0`) "avoids double-counting" (`METHODOLOGY.md:197`) is backwards: symmetric variance widening actually **increases upside tail probability** on out-of-the-money deals (positive vega!) and fails to penalize expected NPV when bad diligence news arrives!

5. **Corporate finance modeling flaws in valuation, synergies, terminal value, and ROIC (`METHODOLOGY.md:21-130`, `valuation.ts`):**
   - **Perpetual growth on cost synergies (`valuation.ts:224-225`):** Growing steady-state cost synergies perpetually at `term_growth` (2.5%-3.0%) in Gordon Growth TV inflates synergy PV heavily (e.g., `$36.1B` of PV synergies on Broadcom/VMware, >52% of purchase price!). Standard practice (Koller, Goedhart & Wessels, *McKinsey Valuation*) warns that cost synergies erode or stay flat in real terms and carry higher execution risk than standalone cash flows.
   - **Free-lunch revenue synergies (`valuation.ts:177`):** Revenue synergies earn full `ebitdaMargin` with **zero incremental Capex, zero D&A, and zero working capital**!
   - **Undisclosed asymmetric NWC floor (`valuation.ts:173`):** `Math.max(0, rev - prevRev) * nwcPct` never releases working capital when revenue shrinks, undocumented in `METHODOLOGY.md:34`.
   - **Binary catalysts modeled as continuous symmetric Student-t (`pfizer-seagen.json:128`, `microsoft-activision.json:126`):** Clinical trial readouts (Phase 3 EV-302) and antitrust remedies (UK CMA) are tagged `kind: "binary_catalyst"`, yet `simulate.ts` ignores `kind` completely and samples them as continuous symmetric Student-t variables rather than Bernoulli/mixture jump processes!
   - **Constant WACC / ignoring capital structure & tax shields:** For leveraged acquisitions (Pfizer's `$31B` debt), standard corporate finance uses APV (Myers 1974) or time-varying WACC / Miles-Ezzell tax shields, and applies different risk adjustments to financing vs operating cash flows. Hurdle also discounts standalone cash flows and synergies at the exact same `WACC + hurdleRiskPremium`.
   - **Cross-border FX violation (`METHODOLOGY.md:82`, `valuation.ts:90`):** Scaling 100% of cash flows by `baseFxRate / drawnFxRate` without linking FX to interest-rate differentials (IRP/UIP) or inflation differentials (PPP) violates cross-border valuation equivalence (Damodaran; Koller et al.) and produces spurious arbitrage between local-currency and reporting-currency valuations.
   - **Year-3 ROIC denominator error (`METHODOLOGY.md:111`, `valuation.ts:276`):** Divides Year-3 NOPAT by static Day-0 `Total Price Paid`, ignoring cumulative Years 1-3 net reinvestment (`Capex - D&A + Delta NWC`) and capitalized integration CTA.
   - **Undisclosed linear hack for `p50DealIrr` (`simulate.ts:303-310`):** Approximating median IRR by adding `(p50UpsidePct - baseUpsidePct)/max(3, T)` to `baseDealIrr` is mathematically ungrounded and undocumented in `METHODOLOGY.md`.
   - **Multiple-IRR edge case (`simulate.ts:322`, `METHODOLOGY.md:106`):** Setting `pIrrBeatsHurdle = pNpvPositive` fails whenever Year 1-2 cash flows turn negative (e.g., high CTA or early-stage biotech losses), which creates multiple sign changes.

6. **Sensitivity, Breakeven, and Variance Attribution shortcomings (`simulate.ts:207-246`, `breakeven.ts`):**
   - **Invalid variance decomposition under correlation (`simulate.ts:223-224`):** Normalizing squared marginal Spearman correlations (`rho_i^2 / sum(rho_j^2)`) does **not** partition output variance when inputs are correlated (`R != I`). Standard practice requires Sobol total/first-order indices (Saltelli 2002) or Shapley-Owen variance decomposition (Owen 2014).
   - **Undisclosed 1,200-trial truncation and clamp bias in breakevens (`breakeven.ts:73,140`):** `METHODOLOGY.md:148` implies breakevens use the full 5,000-trial CRN matrix, whereas code silently truncates to `1,200` trials and shifts post-clamp samples (`nodeSamples[i][t] + shift`), biasing results near bounds.
   - **Ceteris paribus vs conditional breakevens:** Shifting driver $i$'s mean without conditioning correlated drivers mixes marginal and joint interpretations; the methodology must specify that breakevens are structural mean interventions (`do(mu_i = x)`).

---

### 2. What a Graduate-Level Methodology Section MUST Add

To survive a graduate quantitative finance committee review, `docs/METHODOLOGY.md` needs:
1. **Formal Mathematical Specification:** Complete probability space $(\Omega, \mathcal{F}, P)$, exact stochastic vector definition (marginal distributions, copula family $C_\nu(u; R)$, truncation/clamping handling), explicit time-indexed cash flow equations with tax/D&A/Capex/NWC treatment for both standalone and synergy lines, and clear distinction between `ma_acquirer`, `ev_ebitda_fx`, `credit_coverage`, and `dcf_fx` (currently only `ma_acquirer` is documented).
2. **Empirical Parameter Estimation & Calibration:** Explicit methodology for estimating driver means, volatilities, skewness, tail degrees of freedom $\nu$ (e.g., MLE on historical industry forecast errors / Compustat margins / IBES revision errors rather than ad-hoc $\sigma_V$ scaling), and pairwise correlations $R$ (rolling shrinkage estimators, e.g., Ledoit-Wolf, rather than hand-picked constants).
3. **Global Sensitivity Analysis Validation:** Replace or benchmark normalized squared Spearman $\rho^2$ against **Sobol indices** (first-order $S_i$ and total-effect $S_{Ti}$) or **Shapley-Owen** values under correlated inputs, and quantify Monte Carlo error of CVaR 5% (bootstrap confidence interval on CVaR, not just binomial SE on $P(\text{NPV} > 0)$).
4. **Out-of-Sample & Historical Backtesting:** Evaluate the model ex-ante (using **point-in-time** WACC and filings available at deal announcement, NOT Jan 2026 Damodaran tables!) against realized post-close outcomes for historical M&A cohorts (e.g., actual Broadcom/VMware FY2024-2025 results, Activision FY2022-2023 results, Pfizer/Seagen post-close oncology revenue) to test calibration of predicted probabilities and CVaR tail exceedance rates (e.g., Kupiec POF / Acerbi-Szekely expected shortfall backtests).
5. **Explicit Positioning Against Standard M&A Practice:** Structured comparison table contrasting Hurdle's stochastic unlevered acquirer DCF against:
   - Standard deterministic M&A DCF & football-field valuation (McKinsey *Valuation* / Rosenbaum & Pearl)
   - LBO / debt-waterfall / credit-tranche modeling (where leverage, cash sweeps, and covenants drive equity IRR)
   - Real-options / decision-tree valuation for binary R&D/regulatory catalysts (e.g., rNPV in biotech M&A like Pfizer/Seagen, Myers & Majd, Schwartz & Moon)
   - Empirical M&A synergy realization literature (e.g., McKinsey, KPMG, BCG, Deloitte post-merger integration synergy studies) to benchmark `synergy_realization` priors and left-skewness.
6. **Complete Limitations & Failure Modes Disclosure:** Explicitly document: look-ahead bias when applying Jan 2026 Damodaran data to historical deals; symmetric vs asymmetric tail dependence; clamping bias; inability to model binary jump risk; missing capital-structure/APV/tax-shield dynamics; missing PPP/IRP link in cross-border FX; static Day-0 ROIC denominator; and the linear `p50DealIrr` approximation.