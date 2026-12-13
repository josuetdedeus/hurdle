# Hurdle v5 Fix Tracker

Started: 2026-12-13
Plan source: `qa/FIX_PROMPT_V5.md`, `qa/AUDIT_V4.md`, `qa/T3_AUDIT.md`.
Proof root: `qa/v5-proof/<item-id>/`.
Rule: No item is marked `Done` without reproduction/baseline, implementation, automated test (where testable), live verification on development (and production in Phase 6/7), and saved proof.

## Phase 1: Judge-Breaking and Security (All Critical Items)

| ID | Phase | Severity / Source | Summary | Status | What Changed | Test Added | Proof |
| --- | --- | --- | --- | --- | --- | --- | --- |
| F-01 | 1 | Critical | `asUser()` for user-initiated reads; Jira project permission checks on mutations; `asApp()` only for background triggers and validator | Done | Added `createUserProductClient()` (`api.asUser()`) and fail-closed `assertUserJiraPermissions()` (`/rest/api/3/mypermissions`) across `src/backend/jira.ts`, `orchestrator.ts`, `resolvers.ts`, `src/rovo/actions.ts`, and `static/hurdle-ui/src/api.ts` | `phase1-security-and-critical.test.ts` (F-01 permission refusal + read scoping) | `qa/v5-proof/phase1-tests.txt`, `qa/v5-proof/phase1-live/live-check.json` |
| F-02 | 1 | Critical | Always show `Load the demo portfolio` when demo not loaded; add `Delete deal` with confirm dialog | Done | Added `deleteThesis` resolver + KVS cleanup (`storage.ts`, `resolvers.ts`), row `Delete` button + confirmation modal and `!hasDemo` `Load the demo portfolio` button in `PortfolioView.tsx` & `App.tsx` | `phase1-security-and-critical.test.ts` (F-02 delete + orphan KVS cleanup) | `qa/v5-proof/phase1-live/02-dev-delete-confirm.png`, `qa/v5-proof/phase1-live/live-check.json` |
| F-08 | 1 | High (Phase 1) | Reset and re-seed find and remove all earlier demo tickets/pages (including legacy Malaysian tickets) via reserved label; never leave broken ticket links | Done | Added `searchJiraIssuesByLabel('hurdle-demo')` + `findConfluenceDemoPageIds`, protecting non-demo user tickets and deleting tracked + legacy demo artifacts in `src/backend/demoSeed.ts` | `phase1-security-and-critical.test.ts` (F-08 reset + legacy label cleanup + user ticket protection) | `qa/v5-proof/phase1-live/03-dev-after-reset.png`, `qa/v5-proof/phase1-live/live-check.json` (4,966 ms live reset) |
| F-03 | 1 | Critical | Unknown or ambiguous deal returns `NOT_FOUND` + active deal list across all Rovo & MCP tools; never fall back to another deal | Done | Added `resolveThesisStrict()` returning `{ ok: false, code: 'NOT_FOUND' | 'AMBIGUOUS_DEAL', activeDeals }` across all 7 single-deal handlers in `src/rovo/actions.ts` | `phase1-security-and-critical.test.ts` (F-03 unknown/ambiguous deal refusal) | `qa/v5-proof/phase1-tests.txt` |
| F-04 | 1 | Critical | Add `delete:page:confluence` scope, remove unused `read:comment:confluence`, surface delete failures in reset summary | Done | Replaced `read:comment:confluence` with `delete:page:confluence` in `manifest.yml`; added `deleteConfluencePageDetailed` returning HTTP status into `warnings` in `confluence.ts` & `demoSeed.ts` | `phase1-security-and-critical.test.ts` (F-04 manifest scopes + 403 warning propagation) | `qa/v5-proof/phase1-tests.txt`, `forge deploy -e development` v4 |
| F-05 | 1 | Critical | Fix FX quote convention (`USD/EUR` vs `EUR/USD`) and apply FX strictly to foreign-currency revenue share | Done | Added `fxQuoteDirection` and `fxExposedRevenueShare` in `src/shared/types.ts` & `src/engine/valuation.ts`; corrected `novo-catalent.json` to ECB Feb 5, 2024 `EUR/USD = 1.0746` (`reporting_per_foreign`, `fxExposedRevenueShare: 0.25`) | `phase1-security-and-critical.test.ts` (F-05 EUR/USD direction + 25% revenue share) | `qa/v5-proof/phase1-tests.txt` |
| F-06 | 1 | Critical | Delete stale Malaysian `qa/rovo-transcript.md` and `qa/mcp-transcript.md` (re-recorded in Phase 6) | Done | Removed stale `qa/rovo-transcript.md` and `qa/mcp-transcript.md` | Verified absent in repo | `git status` / commit |
| F-07 | 1 | Critical | Hardened spreadsheet import: default missing Industry, detect units ($K/$M/$B/raw $), warn uncached formulas, validate ranges, plain-English errors across all 10 regression files | Done | Fixed regex precedence bug in `src/backend/spreadsheetImport.ts`, added sheet/row/cell unit detection, formula/range warnings, CSV formula neutralization, 5-line delimiter check, plain-English corrupt `.xlsx` errors, null-safe Industry default | `phase1-security-and-critical.test.ts` (F-07 all 10 spreadsheet fixtures + corrupt/injection cases) | `qa/v5-proof/phase1-tests.txt`, `qa/v5-proof/phase1-results.json` |
| F-17 | 1 | High (Phase 1) | Fast parallel/batched seeding and reset scaling to 12 deals well within 25s Forge limit + UI progress; raise `memoryMB: 512` and cap attachment size before buffering | Done | Batched parallel seeding (4 deals) & reset (5 deletions) in `demoSeed.ts`; raised `memoryMB: 512` in `manifest.yml`; added 10 MB streaming attachment cap in `jira.ts` | `phase1-security-and-critical.test.ts` (F-17 attachment cap + memoryMB=512) | `qa/v5-proof/phase1-live/04-dev-reseeded.png`, `qa/v5-proof/phase1-live/live-check.json` (6,500 ms live seed, 4,966 ms live reset) |
| C-6 | 1 | Claude | Collapse guard setup panel to one line by default so deals sit above the fold | Done | Collapsed setup panel in `PortfolioView.tsx` (`useState(false)`) to a single-line status bar with `Hard gate setup` expand button | Live browser check (`guardCollapsedByDefault: true`) | `qa/v5-proof/phase1-live/01-dev-portfolio.png` |
| F-27a | 1 | Medium (Phase 1 doc sync) | Fix README, Devpost, and script UI mismatches (top tab along Jira space, button is `New deal`) | Done | Updated `README.md`, `submission/DEVPOST_SUBMISSION.md`, and `assets/video/SCRIPT_V4.md` to reference top **Hurdle** tab and **`New deal`** button | Verified via text search | `git diff` in Phase 1 commit |

## Phase 2: Integrity, Reliability, and Finance Method (All High Items)

| ID | Phase | Severity / Source | Summary | Status | What Changed | Test Added | Proof |
| --- | --- | --- | --- | --- | --- | --- | --- |
| F-09 | 2 | High | Fixed actor role enum only; fix unassigned Jira tickets saved as `Assigned`; align `PRIVACY_POLICY.md` with exact stored fields | Pending | | | |
| F-10 | 2 | High | Workflow validator decides first and logs heartbeat after in isolated try/catch; inspect `event.transition` direction | Pending | | | |
| F-11 | 2 | High | Concurrency-safe and size-safe SHA-256 audit chain (per-snapshot KVS keys or versioned serialization + byte cap) | Pending | | | |
| F-12 | 2 | High | "Correlations off" draws independent Student-t tails using full 5,000 trials and CRN | Pending | | | |
| F-13 | 2 | High | Flat/fading cost synergies (no perpetual growth), revenue synergies carry Capex/NWC, standalone discounted at WACC; document sensitivity per deal | Pending | | | |
| F-14 | 2 | High | Breakevens use full 5,000 pre-clamp trials, enforce all gate rules (ROIC, synergy coverage, CVaR, prob), search full `[minValue, maxValue]` | Pending | | | |
| F-15 | 2 | High | Reconcile all 4 existing deals to primary filings, remove/relabel fabricated Broadcom milestones, use point-in-time inputs per Decision 3 | Pending | | | |
| F-16 | 2 | High | Fix Christina Amiry wording (former Atlassian M&A integration lead, 2021 PMI) and add strong published evidence (Decision 1: no interviews) | Pending | | | |
| F-18 | 2 | High | "Create blank deal" starts clean with zero Broadcom data or milestones | Pending | | | |
| F-19 | 2 | High | Single-snapshot UI consistency at all times (never 91% vs 89% mid-animation); add request sequencing, cancellation, and error handling to all async flows | Pending | | | |
| F-20 | 2 | High | Split Rovo `preview_macro_shock` (`GET`, no confirm) from `commit_macro_shock` (`TRIGGER`, confirm); fix private/imported deal `Offer $0.00` in IC summaries | Pending | | | |

## Phase 3: Everything Medium and Low

| ID | Phase | Severity / Source | Summary | Status | What Changed | Test Added | Proof |
| --- | --- | --- | --- | --- | --- | --- | --- |
| F-21 | 3 | Medium | Model mechanics: preserve case spreads unless Damodaran default requested, rename/clarify stdDev multiplier, remove fabricated `p50DealIrr` hack, fix `pIrrBeatsHurdle`, binary catalyst jump support, fix `ev_ebitda_fx`, `credit_coverage`, `forecastYears<3`, `solveIrr` scaling, FX stress preset | Pending | | | |
| F-22 | 3 | Medium | Backend workflow edge cases: preserve shocks on node edit/Confluence sync, fix `Disapproved`/`Not Approved` matcher, `Done` overrides `flagged` label, fix `snapshotNumber` rollover, strip banned `Drift` in Confluence, cap summary/shock bounds | Pending | | | |
| F-23 | 3 | Medium | Guided form: add Tax Rate input, replace `||` with explicit numeric parsing so `0%` stays `0%`, industry-matched import fallbacks | Pending | | | |
| F-24 | 3 | Medium | Accessibility WCAG 2.2 AA: modal focus traps & restore, `NewDealModal` ARIA dialog/tabs, `DealDetailView` tabpanel/arrow keys, linked labels, Post-close & slider labels, ARIA live regions, dark mode contrast >=4.5:1 | Pending | | | |
| F-25 | 3 | Medium | Theme & CSS polish: define `--bg-subtle`, sync Atlassian host theme (`view.theme.enable()`), add `color-scheme: dark`, fix double scrollbars, fix `"1 active deal"` pluralization | Pending | | | |
| F-26 | 3 | Medium | Performance: parallel KVS bootstrap reads (project page <2.5s warm), fast client/server scenario preview (<1s), lean Rovo payloads | Pending | | | |
| F-27 | 3 | Medium | Full doc consistency across README, Devpost, ARCHITECTURE, METHODOLOGY, PRIVACY_POLICY (exact test/resolver counts, unified CVaR/ROIC thresholds, consistent rounding) | Pending | | | |
| F-28 | 3 | Medium | Fix `previewEntry.tsx`, fix `components.test.tsx` fixtures + include `src/preview` & `src/__tests__` in UI `tsconfig.json`, add resolver/error/DOM/math tests | Pending | | | |
| F-29 | 3 | Medium | Single shared types source, shared gate label helper, remove hardcoded `AVGO-VMW` sort pin, paginate Jira/Confluence discovery, log/surface sync errors | Pending | | | |
| F-30 | 3 | Low | Remove unused `@forge/events` (unless used in F-11/F-17), sync `APP_VERSION` with `package.json`, clean scopes | Pending | | | |
| F-31 | 3 | Low | Clean orphan KVS keys on `deleteThesis`, unify JQL `chanceOfClearing` precision, fix `architecture.png` MCP label | Pending | | | |
| F-32 | 3 | Low | Fix modal tab icon spacing, round `EditNodeModal` inputs cleanly, scope `Shock preview` badge clearly, fix `<select>` classes, remove dead CSS/SVGs/props | Pending | | | |
| F-33 | 3 | Low | Sync `damodaran.ts` docstring floor, exact `cvar5NpvM`, clean histogram edge bins, honest `df <= 2` label, `diffAuditSnapshots` added/removed drivers | Pending | | | |

## Phase 4: Twelve International Point-in-Time Deals

| ID | Phase | Source | Summary | Status | What Changed | Test Added | Proof |
| --- | --- | --- | --- | --- | --- | --- | --- |
| P4-01 | 4 | Decision 2 & 3 | Point-in-time historical Damodaran / market rate reference snapshots (2020-2024) + 4 corrected deals (`AVGO-VMW`, `PFE-SGEN`, `MSFT-ATVI`, `NOVO-CTLT`) | Pending | | | |
| P4-02 | 4 | Decision 2 & 3 | Add 8 new primary-sourced deals: Adobe/Figma, Teladoc/Livongo, Cisco/Splunk, Nippon Steel/U.S. Steel, ADNOC/Covestro, Renesas/Altium, Amazon/iRobot, Mars/Kellanova (with filings, URLs, realistic diligence tickets, "What happened next") | Pending | | | |
| P4-03 | 4 | Phase 4 | Independent rebuild verification script run on all 12 deals -> `qa/v5-proof/deals/` | Pending | | | |
| P4-04 | 4 | Phase 4 | Portfolio view scales cleanly to 12 deals: sorting, filtering by status, region, and outcome; fast 12-deal seeding/reset | Pending | | | |

## Phase 5: Graduate-Level Rigour

| ID | Phase | Source | Summary | Status | What Changed | Test Added | Proof |
| --- | --- | --- | --- | --- | --- | --- | --- |
| P5-01 | 5 | Phase 5 | "What happened next" Backtest view in app and docs across deals with known outcomes (hit rate, false alarms, honest small-sample limits) | Pending | | | |
| P5-02 | 5 | Phase 5 | Validation appendix in `docs/METHODOLOGY.md` (Excel IRR, MC convergence, analytic checks, 12-deal rebuild, sensitivity to method choices, limitations) | Pending | | | |
| P5-03 | 5 | Phase 5 | Show committee rules in app as "Default committee rules (editable)" with 1-line rationale + source; unified numbers across code, UI, docs | Pending | | | |
| P5-04 | 5 | Phase 5 | Meaningful motion (smooth curve reshape, gate pill flip animation + reason reveal, breaking breakeven highlight, "Running 5,000 scenarios" state) with zero split-snapshot numbers and `prefers-reduced-motion` support | Pending | | | |

## Phase 6: Submission Materials and Production Deploy

| ID | Phase | Source | Summary | Status | What Changed | Test Added | Proof |
| --- | --- | --- | --- | --- | --- | --- | --- |
| C-5 / P6-01 | 6 | Claude + Phase 6 | Rewrite README and `submission/DEVPOST_SUBMISSION.md` with standard Devpost sections, Josué's personal student/analyst Inspiration note (no orgs/companies), published "Why it matters", click-order-safe judge path | Pending | | | |
| C-2, C-3, C-4 / P6-02 | 6 | Claude + Phase 6 | Recapture gallery, README hero, Marketplace highlights at 1440px full-screen Jira (no spinners, matching filenames); update `how-it-works.png` and `architecture.png` | Pending | | | |
| P6-03 | 6 | Phase 6 | Re-record `qa/rovo-transcript.md` (25 questions) and `qa/mcp-transcript.md` (all production tools) against production with 12 deals | Pending | | | |
| P6-04 | 6 | Phase 6 | Deploy v5 to production, confirm production install link works cleanly | Pending | | | |

## Phase 7: Final Self-Audit and Clean Site

| ID | Phase | Source | Summary | Status | What Changed | Test Added | Proof |
| --- | --- | --- | --- | --- | --- | --- | --- |
| P7-01 | 7 | Phase 7 | Fresh self-audit of production build (Parts A-C) -> `qa/T3_AUDIT_V5.md`; fix any new critical/high findings | Pending | | | |
| P7-02 | 7 | Phase 7 | Leave `one-atlas-zqwo.atlassian.net` clean: legacy Malaysian tickets & Acme deal removed, 12-deal demo loaded, MCP enabled | Pending | | | |
| C-1 | Deferred | Claude / Decision 7 | Video recording (`Don't make the video yet. That comes next, in a separate brief.`) | Deferred by brief | Deferred per Decision 7 and user instruction | N/A | N/A |
