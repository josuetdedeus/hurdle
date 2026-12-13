# Hurdle v6 Independent Self-Audit (`qa/T3_AUDIT_V6.md`)

- **Audited Build:** Hurdle `v6.1` / Forge Production `v3.4.0` (`Runs on Atlassian` eligible)
- **Live Site Audited:** `https://one-atlas-zqwo.atlassian.net` (Jira project `CD`, single clean `production` installation `f5f4ed83-0976-44cc-8f54-1546ddb101cf`, temporary `development` install removed)
- **Audit Scope:** `qa/T3_AUDIT_PROMPT.md` Parts A, B, and C, applying the strict V6-6 scoring rule: every panel score names the single strongest hostile reviewer objection, and no score exceeds `8.0 / 10` unless that objection is directly answered with verified evidence.
- **Audit Date (UTC):** `2026-12-13`

---

## 1. Verdict

Hurdle v6 fixes every credibility failure flagged in the v5 independent review: the `1 / 0 / 11` uncalibrated gate is now an evidence-grounded `2 Clears / 1 At risk / 9 Blocked` spread, announcement-day hindsight tickets are gone and replaced with chronological Timeline Replay across real public dates, impossible losses like `-137.1%` and broken reason text like `"Assess UK CMA and flagged"` are eliminated across all 12 deals, and both Rovo and Forge MCP now have real live production transcripts (12 browser Rovo questions and 9/9 OAuth 2.1 PKCE MCP tool calls). The overall honest score drops from v5's inflated `8.9 / 10` to **`7.8 / 10`** under hostile-objection discipline. The single biggest reason Hurdle is not yet `9+ / 10` is commercial and empirical proof outside the sandbox: zero paying corporate development customers or design-partner interviews exist yet, the backtest remains a small `N = 12` public sample (`8` resolved), and the final v6 demo video plus static diagram/highlight images still need a refresh in the next brief.

---

## 2. Six-Panel Scorecard (With Strongest Hostile Objections)

| Panel Member | Score | Strongest Hostile Reviewer Objection | Why This Score (Evidence Check) |
|---|---:|---|---|
| **1. Graduate thesis committee chair (quant finance)** | **7.8 / 10** | Even with zero hindsight tickets, steady-state terminal Capex, limited-liability bounds, and sourced rules (`50%/70%`, `-50%` CVaR), the backtest has only `N = 12` hand-selected deals (`8` resolved) and uses judgmental sector correlation matrices rather than estimated panel covariances. | Objection is genuine and cannot be eliminated inside a 12-deal demo, so score stays below `8.0`. All v6 numerical, economic-bound, convergence, and parity checks pass (`qa/v6-proof/V6-1/calibration.md`, `qa/v6-proof/V6-3/all-12-screen-audit.json`, `docs/METHODOLOGY.md`). |
| **2. Head of corporate development (public company)** | **7.6 / 10** | Real committees underwrite deals on confidential 3-statement accretion/dilution and debt-schedule Excel models rather than a 5-to-7-year standalone DCF overlay, and blocking `CSCO-SPLK` (`29%` chance, `-56.6%` CVaR) on GAAP loss math shows why strategic tech acquirers override pure standalone DCF gates. | Objection is partly addressed by Excel import (`Hurdle-Deal-Template.xlsx`), editable committee rules, and logged committee overrides, but Hurdle has zero live enterprise corp dev pilots yet, keeping the score below `8.0`. |
| **3. Venture partner (top seed fund)** | **6.8 / 10** | Zero paying customers, zero design-partner LOIs, and zero primary buyer interviews prove corporate development teams will pay for a Jira governance add-on instead of Midaxo, DealRoom, Datasite, or internal Excel workflows. | Objection is unanswered today. Published SEC/academic M&A impairment data proves the problem exists, while buyer willingness-to-pay on Jira remains unvalidated (`6.8 / 10`). |
| **4. Senior Atlassian Forge engineer** | **8.3 / 10** | Can Forge KVS stay safely below 240 KiB per item with full audit history and timeline replay, does `asUser()` block restricted-project users across all 29 resolvers and 9 Rovo/MCP tools, and does the production Forge MCP endpoint actually work with a real OAuth 2.1 client? | **Answered with verified proof (justifies > 8.0):** KVS partitioning and oversized-payload rejection are tested (`src/backend/__tests__/backend.test.ts`), `asUser()` access refusals are tested across resolvers and Rovo (`phase1-security-and-critical.test.ts`), `forge lint` reports 0 issues, `3.3.0` is **Runs on Atlassian** eligible, all `64` tests (`59` backend/engine + `5` UI) pass, and a real RFC 7591 DCR + OAuth 2.1 PKCE client called all `9/9` production MCP tools with HTTP 200 and 0 errors (`qa/mcp-transcript.md`). Held at `8.3` because live Forge MCP tool calls take `2.3s–8.8s` cold/warm. |
| **5. Product design lead** | **8.0 / 10** | The 60-second walkthrough card adds vertical chrome above the table until dismissed, and the final v6 demo video has not been recorded yet. | Final polish (`v3.4.0`) resolved both earlier v6 visual blemishes (`layout: blank` + `.h-table-wrap` eliminated the nested scrollbar with `outerScrollable: false`; `how-it-works.png`, `architecture.png`, `readme-hero.png`, and all 3 `1840x900` Marketplace highlights were refreshed from live production; portfolio header and `TDOC-LVGO` walkthrough copy were fixed). Score moves from `7.9` to `8.0` (capped at `8.0` until the v6 video lands). |
| **6. Codegeist judge** | **8.2 / 10** | Were Rovo and MCP actually tested live on production instead of via local handler scripts, are the backtest results free of announcement-day hindsight, and does the Devpost story avoid unverified personal claims? | **Answered with verified proof (justifies > 8.0):** Real 12-question live browser Rovo chat transcript + 4 live screenshots on `one-atlas-zqwo.atlassian.net` (`qa/rovo-transcript.md`, which caught and fixed a real stale prompt bug live between `3.1.0` and `3.2.0`), real OAuth 2.1 PKCE MCP client transcript calling all `9/9` production tools (`qa/mcp-transcript.md`), zero-hindsight tickets + interactive Timeline Replay live on production (`03-prod-msft-timeline.png`), and neutral verified Inspiration wording (`submission/DEVPOST_SUBMISSION.md`). Held at `8.2` because the v6 video is deferred to the next brief. |
| **Overall Panel Average** | **7.8 / 10** | Commercial validation (`6.8`) and small backtest sample (`N = 12`) cap the ceiling until real user pilots and final video/diagram polish land. | Honest baseline grounded in verified production evidence rather than optimistic self-grading. |

---

## 3. Findings Table (Parts A, B, and C on Production `v3.3.0`)

| ID | Area | Severity | Finding | Evidence | Panel Member | Why It Matters |
|---|---|---|---|---|---|---|
| V6-F1 | MCP & Lambda Latency | Medium | Live production Forge MCP tool calls completed cleanly (HTTP 200, 0 errors), taking `2.3s` to `8.8s` per tool call (`list_theses`: `6.7s`, `commit_macro_shock`: `8.3s`, `create_diligence_task`: `8.8s`). | `qa/v6-proof/V6-4/live-mcp-transcript.json` | Forge Engineer / Codegeist Judge | Exceeds the 2-second guideline in Part A.8 during Jira API + KVS round-trips; acceptable for committee agents, noticeable in interactive chat. |
| V6-F2 | Static Assets Sync | Resolved (`v3.4.0`) | `assets/submission/how-it-works.png`, `assets/submission/architecture.png`, `assets/readme-hero.png`, gallery screenshots, and all 3 `1840x900` Marketplace highlights refreshed from live production `v3.4.0`. | `qa/v6-proof/final-polish/*`, `assets/marketplace/highlight-*-1840x900.png` | Product Design Lead / Codegeist Judge | Closed before video recording. |
| V6-F3 | UI Scroll Chrome | Resolved (`v3.4.0`) | Added `layout: blank` on `jira:projectPage` and desktop `overflow: visible` `.h-table-wrap`, eliminating nested scrollbars (`outerScrollable: false`, `h1HurdlePresent: false` verified live). | `qa/v6-proof/final-polish/prod-polish-report.json`, `assets/readme-hero.png` | Product Design Lead | Closed; single clean page scrollbar verified live. |
| V6-F4 | Small Backtest Sample & Strategic Outliers | Low | On the 8 resolved public deals, `CSCO-SPLK` is a false alarm (blocked at `29%` on GAAP loss math despite closing cleanly and adding `$4B+` ARR), and 4 deals (`PFE-SGEN`, `NOVO-CTLT`, `ADNOC-COV`, `RNECY-ALU`) remain too early to judge final multi-year ROI. | `qa/v6-proof/V6-3/all-12-screen-audit.json`, `docs/METHODOLOGY.md` | Quant Chair / Corp Dev Head | Disclosed openly in UI and `METHODOLOGY.md`; small `N = 12` illustrates governance discipline rather than proving predictive alpha. |
| V6-F5 | Customer Validation | High (Commercial) | No primary user interviews, design-partner quotes, or paying customer pilots exist yet to validate willingness-to-pay for an Atlassian Marketplace M&A governance app. | `submission/DEVPOST_SUBMISSION.md` | Venture Partner | Largest non-technical gap between a top hackathon entry and a funded seed-stage product. |

**Severity Totals (after `v3.4.0` polish):** `0` Critical, `1` High (commercial validation), `1` Medium (MCP latency), `1` Low (small `N = 12` sample/false alarm). (`V6-F2` static assets and `V6-F3` nested scrollbar resolved in `v3.4.0`.)

---

## 4. Part A, B, and C Verification Checklist

### Part A: Live Production Judge Walkthrough (`one-atlas-zqwo.atlassian.net`, `v3.3.0`)
- **Clean single-environment install:** Verified via `forge install list` — temporary `development` install (`12f55947-df84-4b71-93e5-0d00291b78b4`) uninstalled; only `production` (`f5f4ed83-0976-44cc-8f54-1546ddb101cf`, Jira + Confluence, Up-to-date) remains on `one-atlas-zqwo.atlassian.net`.
- **Reset & Load Demo timing:** Reset completed in `6.0s`; fresh 12-deal v6 portfolio load completed in `14.0s` (`qa/v6-proof/prod-live/verify-prod-and-screenshots.mjs`).
- **Portfolio spread verified live:** `2 Clears hurdle` (`AVGO-VMW` 92%, `MSFT-ATVI` 96%), `1 At risk` (`MARS-K` 58%, `-37.2%`), `9 Blocked` (`01-prod-portfolio.png`, `prod-verification-report.json`).
- **Backtest & Timeline Replay verified live:** `4 / 4` blocked at announcement before bad outcome, `3 / 4` cleared or at risk among deals that worked (`1` false alarm `CSCO-SPLK`), `4` too early to call (`02-prod-backtest.png`, `02b-prod-backtest-table.png`). Clicking `2023-04-26` inside `MSFT-ATVI` flipped the live readout from `Clears hurdle` to `Blocked` on UK CMA prohibition (`03-prod-msft-timeline.png`).
- **Live Rovo session (12 questions):** Executed in Chrome against `Hurdle Deal Assistant` on production (`qa/rovo-transcript.md`, `qa/v6-proof/V6-4/live-rovo-transcript.json`, 4 screenshots). Caught stale `60% to 75%` wording in `manifest.yml` (`3.1.0`) and `src/rovo/actions.ts` (`3.2.0`), deployed `3.2.0` -> `3.3.0`, and re-verified Q1 & Q9 live (`50% to 70%` confirmed, `05-rovo-live.png`). Unknown deal `AAPL-NFLX` cleanly refused (`rovo-04-unknown-refusal.png`); off-topic stock advice refused.
- **Live OAuth 2.1 PKCE MCP session (all 9/9 tools):** Executed via real RFC 9728 discovery + RFC 7591 DCR + OAuth 2.1 PKCE consent against `https://mcp.atlassian.com/forge/86ef8c82-251e-4857-95fa-67837e29e99b` (`qa/mcp-transcript.md`, `qa/v6-proof/V6-4/live-mcp-transcript.json`, `mcp-oauth-step-3.png`). All 9 tools plus `initialize`, `tools/list`, shock revert, and unknown-deal check returned HTTP `200`, `isError: false`.

### Part B: Numbers, Economic Bounds, and Methodology Audit
- **All 12 deals audited (`qa/v6-proof/V6-3/all-12-screen-audit.ts` -> `all-12-screen-audit.json`):** `0` issues across all 12 deals. Zero `NaN`/`Infinity`, zero negative EV/percentiles, zero CVaR losses below `-100%` (worst is `TDOC-LVGO` at `-96.3%`; `NSC-USS` fixed from `-135.0%` to `-84.7%`; `NOVO-CTLT` fixed from `-103.3%` to `-76.1%`), zero hindsight flags on announcement day, and zero dangling blocker phrases (`"and flagged"` eliminated).
- **Honest calibration disclosure:** Committee defaults (`50%/70%`, `-50%` CVaR cap with `10%` warning buffer, `0 bps` risk premium, steady-state terminal Capex convergence, limited-liability floor) are grounded in published finance references and were revised once after a calibration review in v6, then frozen; the 12 deals were hand-picked with known outcomes, so the backtest shows governance discipline and does not prove predictive power (`docs/METHODOLOGY.md`, `submission/DEVPOST_SUBMISSION.md`).
- **Inspiration honesty (`V6-5` & `FP-1`):** Verified `submission/DEVPOST_SUBMISSION.md` uses neutral true student/analyst voice with zero unconfirmed claims and zero HTML comments.

### Part C: Codebase, Tests, and Manifest Audit
- **Automated tests:** `npm test` (`15` test files, `59/59` passed) + `npm run test:ui` (`1` file, `5/5` passed) = **`64/64` tests passing**.
- **Static checks:** `npm run typecheck` (`0` errors), `npm run build:ui` (`0` errors), `forge lint` (`No issues found`).
- **Manifest & Runtime:** `nodejs24.x`, `arm64`, `512 MB`, `Runs on Atlassian` eligible, `rovo:agent` + `rovo:mcp` + 10 `action` modules (`preview_macro_shock` separated from `commit_macro_shock`), minimal Jira/Confluence/KVS scopes, zero external egress domains.

---

## 5. Site State After Audit

- **`one-atlas-zqwo.atlassian.net` (`production` `v3.3.0`):** Clean single `production` install in project `CD` with the 12 freshly seeded v6 deals (`2 Clears hurdle, 1 At risk, 9 Blocked`). During the live OAuth MCP test (`run-live-mcp-session.mjs`), `commit_macro_shock` on `AVGO-VMW` (`+0.5pp` WACC) was immediately reverted to `0` (`step 8b`), and `create_diligence_task` created one low-impact non-critical verification ticket (`CD-239`) on `AVGO-VMW`, leaving `AVGO-VMW` in `Clears hurdle` (`92%`).
- **Video:** Deferred as instructed (`Don't make the video yet`).
