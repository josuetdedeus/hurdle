# Hurdle Architecture

This document covers the technical design of Hurdle (`v6.0.0` / Forge production `v3.3.0`) inside Atlassian Forge. For the financial equations, valuation assumptions, validation appendix, and limitations, see [docs/METHODOLOGY.md](METHODOLOGY.md).

## Runtime and Zero-Egress Boundary

- **Platform:** Atlassian Forge (`nodejs24.x`, `arm64`, `512 MB` memory).
- **Network boundary:** Zero external egress (`permissions.external` is omitted in `manifest.yml`, eligible for **Runs on Atlassian**). Every valuation run, spreadsheet parse, and audit calculation executes inside the customer's Atlassian Forge runtime.
- **Security boundary (`asUser()` + permission checks):** User-initiated reads execute via `api.asUser()`, and every mutation checks the caller's Jira project permissions (`/rest/api/3/mypermissions`) before writing. Background Jira triggers (`avi:jira:updated:issue`) and the workflow validator (`jira:workflowValidator`) execute strictly as the app (`api.asApp()`).
- **Bundled reference data:** Professor Aswath Damodaran's January 2026 NYU Stern US industry tables (94 industries: WACC, cost of equity, cost of debt, tax rate, margins, equity and firm standard deviations) are bundled statically in `src/engine/data/damodaran-jan-2026.json` so industry defaults work offline with zero network calls.
- **Custom UI:** Built with React 18, TypeScript, Vite, `@atlaskit/tokens`, `@forge/bridge` (`view.theme.enable()`, `router.open()`, `rovo.open()`), self-hosted Geist Sans and Geist Mono font assets, WCAG 2.2 AA accessibility, and host-synced light/dark mode.

## Forge Modules (`manifest.yml`)

| Module | Key | Role |
| --- | --- | --- |
| `jira:projectPage` | `hurdle-project-page` | Main 12-deal portfolio, backtest view, and deal detail workspace along the top Jira space tab |
| `jira:issuePanel` | `hurdle-issue-panel` | Embedded gate verdict, outcome chart, and breakeven panel on deal tickets |
| `jira:issueContext` | `hurdle-issue-context` | Compact right-hand gate glance on Jira issues |
| `jira:workflowValidator` | `hurdle-approval-gate` | Hard transition validator supporting both `company-managed` and `team-managed` projects (decides before logging heartbeat; respects transition direction) |
| `jira:entityProperty` | `hurdle-gate-property` | Indexed JQL fields (`hurdleGate`, `hurdleChance`, `hurdleBlockers`) on deal tickets |
| `macro` | `hurdle-memo-macro` | Live Confluence memo status card (never overwrites memo prose) |
| `confluence:contentBylineItem` | `hurdle-confluence-byline` | Compact Confluence page header status trigger |
| `trigger` | `hurdle-jira-updated-trigger` | Subscribes to `avi:jira:updated:issue` for live diligence recalculation and zero-setup auto-revert guard |
| `rovo:agent` | `hurdle-analyst-agent` | `Hurdle Deal Assistant` backed by 9 engine-verified actions |
| `rovo:skill` | `hurdle-audit-skill` | Structured quantitative review skill (`skills/hurdle-red-team/SKILL.md`) |
| `rovo:mcp` | `hurdle-mcp-server` | Native Forge MCP server (`https://mcp.atlassian.com/forge/86ef8c82-251e-4857-95fa-67837e29e99b`) |
| `action` | 9 action keys | Shared handlers for Rovo and Forge MCP (`list_theses`, `get_thesis_state`, `check_ic_gate`, `path_to_clear`, `biggest_risk`, `preview_macro_shock` [`GET`], `commit_macro_shock` [`TRIGGER`], `create_diligence_task`, `draft_ic_summary`) |

## Two-Layer Approval Protection

1. **Layer 1: Zero-setup auto-revert guard (`avi:jira:updated:issue`)**
   - Works immediately after install with no Jira admin configuration.
   - When a deal ticket whose Hurdle gate is `BLOCKED` moves into a Done or Approved status without a valid committee override, Hurdle transitions the ticket back to its previous status via `/rest/api/3/issue/{key}/transitions` and posts a plain-English explanation comment.
   - Excludes negative statuses (`Disapproved`, `Not Approved`, `Rejected`, `Cancelled`) from approval matching.
   - Protected against infinite loops by verifying `fromStatus` is not already Done and writing a 20-second cooldown key (`guard:revert:{issueKey}`) before the return transition.
   - Switchable on or off in the UI (`setAutoRevertGuard`).
2. **Layer 2: Hard workflow gate (`jira:workflowValidator`)**
   - Attached by an admin to the workflow transition into Approved or Done (supported on both `company-managed` and `team-managed` Jira projects).
   - Inspects transition direction (`event.transition`) so backward/non-approval transitions pass untouched.
   - Reads the deal gate directly from app-owned Forge KVS (never from user-editable Jira entity properties), computes the pass/block decision first, and logs its heartbeat afterward inside an isolated `try/catch` so logging failures can never unblock a blocked deal.
   - Honors written committee overrides tied to the current audit snapshot hash; any driver edit, rule change, or Jira diligence update invalidates a stale override automatically.

## Storage Architecture (`@forge/kvs`)

Every deal is partitioned across independent keys capped safely below Forge's 240 KiB per-value limit, with zero personal data stored (closed 5-role actor enum):

- `index:theses`: list of tracked deal IDs
- `thesis:{id}:meta`: deal metadata, editable committee thresholds, Jira/Confluence links, `whatHappenedNext` backtest record, active override, and auto-revert setting
- `thesis:{id}:graph`: valuation model configuration, driver nodes, source citations, correlations, and Jira bindings
- `thesis:{id}:latest`: latest simulation output, acquirer corporate finance summary, breakevens, and gate proofs
- `thesis:{id}:audit:head` and `thesis:{id}:audit:{seq}`: per-snapshot SHA-256 hash-chained audit trail with versioned head index and serialized append/re-chain queue for concurrency safety
- `thesis:{id}:importMap`: saved spreadsheet cell coordinate mapping for one-click model re-imports (cleaned automatically on `deleteThesis`)
- `map:issue:{issueKey}` and `map:page:{pageId}`: O(1) reverse indexes for triggers, panels, macros, and the workflow validator
- `guard:revert:{issueKey}`: 20-second loop-prevention cooldown timestamp for auto-revert
- `meta:demo:active` and `meta:validator:heartbeat`: clean demo reset registry (paired with `hurdle-demo` label sweep for legacy cleanup) and live hard-gate heartbeat

## Quantitative Engine (`src/engine/`)

Pure TypeScript module with zero Atlassian or network dependencies:

- **Valuation (`valuation.ts`, `irr.ts`):** Acquirer M&A corporate finance model (`ma_acquirer`) computing total price paid (equity + net debt + fees), NPV to acquirer (standalone cash flows discounted at WACC, flat 0% perpetual cost synergies, Capex/NWC-adjusted revenue synergies, foreign-currency share FX scaling), Deal IRR via scale-invariant Newton-Raphson with 60-step bisection fallback, Year-3 ROIC vs WACC, synergy coverage, and optional Year-1/Year-2 EPS accretion/dilution. Supports private targets without per-share prices.
- **Simulation (`math.ts`, `simulate.ts`, `explain.ts`):** Deterministic Mulberry32 PRNG, Cholesky decomposition with binary-search non-PSD shrinkage repair, variance-normalized Student-t sampling (`df = 5`), 5,000 trials plus full-trial independent-tail `"Result with correlations off"` sensitivity check using Common Random Numbers.
- **Breakevens (`breakeven.ts`):** Common Random Numbers (CRN) bisection across full 5,000 pre-clamp trials enforcing every active gate rule (`minHurdleProbability`, `maxCvar5LossPct`, `minRoicSpreadBps`, `minSynergyCoverageRatio`) across each driver's full `[minValue, maxValue]` range.
- **Diligence coupling (`drivers.ts`):** Committee-configurable impact levels (`low`, `medium`, `high`) and optional staleness widening mapped to Jira diligence ticket states (`verified` forces `1.0x`, `flagged` widens range up to `2.50x` and triggers critical gate lock).

## Deal Intake (`src/backend/spreadsheetImport.ts`)

- **Jira attachment import (`.xlsx` / `.csv`):** Downloads attachments with a streaming 10 MB cap before buffering via `/rest/api/3/attachment/content/{id}`, detects units (`$K`, `$M`, `$B`, raw dollars), warns on uncached formulas and out-of-range inputs, neutralizes CSV formula injection, and presents a confirmation screen before saving.
- **Confluence page import:** Parses XHTML assumption tables from any Confluence page into the same confirmation screen.
- **Guided form:** Pre-fills WACC, EBITDA margin, and tax rate directly from bundled Damodaran Jan 2026 industry data, preserving explicit `0%` inputs.

## Verification

- **Automated tests (`npm test`, `npm run test:ui`):** 60 passing tests (`55` backend/engine tests across 14 files + `5` React UI component tests) covering deterministic simulation, Excel `IRR()` parity, analytical Gaussian verification, Monte Carlo convergence, `fast-check` property invariants, 10 adversarial regression spreadsheets, all 29 Forge resolvers, `asUser()` permission refusal, concurrent 10-way audit writes, auto-revert loop safety, all 9 Rovo/MCP tools, and 12 point-in-time international deals.
- **Independent rebuild verification:** `qa/v5-proof/deals/rebuild-12-deals.ts` independently rebuilds all 12 deals without calling `valuation.ts`; maximum standalone valuation difference is `0.0047M`.
- **Live Forge verification:** real live browser Rovo chat session (`qa/rovo-transcript.md`, 12 questions + screenshots), real live OAuth 2.1 PKCE MCP client session (`qa/mcp-transcript.md`, all 9/9 production tools via `https://mcp.atlassian.com/forge/86ef8c82-251e-4857-95fa-67837e29e99b`), and live Forge production (`v3.3.0`) browser verification on `one-atlas-zqwo.atlassian.net` (`64` automated tests: `59` backend/engine + `5` UI).
