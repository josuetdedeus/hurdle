# Hurdle Architecture

This document covers the technical design of Hurdle inside Atlassian Forge. For the financial equations, valuation assumptions, and limitations, see [docs/METHODOLOGY.md](METHODOLOGY.md).

## Runtime and Zero-Egress Boundary

- **Platform:** Atlassian Forge (`nodejs24.x`, `arm64`, 256 MB memory).
- **Network boundary:** Zero external egress (`permissions.external` is omitted in `manifest.yml`). Every valuation run, spreadsheet parse, and audit calculation executes inside the customer's Atlassian Forge runtime.
- **Bundled reference data:** Professor Aswath Damodaran's January 2026 NYU Stern US industry tables (94 industries: WACC, cost of equity, cost of debt, tax rate, margins, equity and firm standard deviations) are bundled statically in `src/engine/data/damodaran-jan-2026.json` so industry defaults work offline with zero network calls.
- **Custom UI:** Built with React 18, TypeScript, Vite, `@atlaskit/tokens`, `@forge/bridge` (`view.theme.enable()`, `router.open()`, `rovo.open()`), and self-hosted Geist Sans and Geist Mono font assets.

## Forge Modules (`manifest.yml`)

| Module | Key | Role |
| --- | --- | --- |
| `jira:projectPage` | `hurdle-project-page` | Main portfolio and deal detail workspace inside Jira |
| `jira:issuePanel` | `hurdle-issue-panel` | Embedded gate verdict, outcome chart, and breakeven panel on deal tickets |
| `jira:issueContext` | `hurdle-issue-context` | Compact right-hand gate glance on Jira issues |
| `jira:workflowValidator` | `hurdle-approval-gate` | Hard transition validator supporting both `company-managed` and `team-managed` projects |
| `jira:entityProperty` | `hurdle-gate-property` | Indexed JQL fields (`hurdleGate`, `hurdleChance`, `hurdleBlockers`) on deal tickets |
| `macro` | `hurdle-memo-macro` | Live Confluence memo status card (never overwrites memo prose) |
| `confluence:contentBylineItem` | `hurdle-confluence-byline` | Compact Confluence page header status trigger |
| `trigger` | `hurdle-jira-updated-trigger` | Subscribes to `avi:jira:updated:issue` for live diligence recalculation and zero-setup auto-revert guard |
| `rovo:agent` | `hurdle-analyst-agent` | `Hurdle Deal Assistant` backed by 8 engine-verified actions |
| `rovo:skill` | `hurdle-audit-skill` | Structured quantitative review skill (`skills/hurdle-red-team/SKILL.md`) |
| `rovo:mcp` | `hurdle-mcp-server` | Native Forge MCP server (`https://mcp.atlassian.com/forge/86ef8c82-251e-4857-95fa-67837e29e99b`) |
| `action` | 8 action keys | Shared handlers for both Rovo and Forge MCP (`list_theses`, `get_thesis_state`, `check_ic_gate`, `path_to_clear`, `biggest_risk`, `run_macro_shock`, `create_diligence_task`, `draft_ic_summary`) |

## Two-Layer Approval Protection

1. **Layer 1: Zero-setup auto-revert guard (`avi:jira:updated:issue`)**
   - Works immediately after install with no Jira admin configuration.
   - When a deal ticket whose Hurdle gate is `BLOCKED` moves into a Done or Approved status without a valid committee override, Hurdle transitions the ticket back to its previous status via `/rest/api/3/issue/{key}/transitions` and posts a plain-English explanation comment.
   - Protected against infinite loops by checking `fromStatus` is not already Done and enforcing a 20-second cooldown key (`guard:revert:{issueKey}`) written before the return transition.
   - Switchable on or off in the UI (`setAutoRevertGuard`).
2. **Layer 2: Hard workflow gate (`jira:workflowValidator`)**
   - Attached by an admin to the workflow transition into Approved or Done (supported on both `company-managed` and `team-managed` Jira projects).
   - Reads the deal gate directly from app-owned Forge KVS (never from user-editable Jira entity properties).
   - Passes non-deal issues untouched, fails open on transient storage errors so non-deal work is never stuck, and honors written committee overrides tied to the current audit snapshot hash. Any driver edit or Jira diligence update invalidates a stale override automatically.

## Storage Architecture (`@forge/kvs`)

Every deal is partitioned across independent keys capped safely at 220 KiB (below Forge's 240 KiB per-value limit):

- `index:theses`: list of tracked deal IDs
- `thesis:{id}:meta`: deal metadata, thresholds, Jira/Confluence links, active override, and auto-revert setting
- `thesis:{id}:graph`: valuation model configuration, driver nodes, source citations, correlations, and Jira bindings
- `thesis:{id}:latest`: latest simulation output, acquirer corporate finance summary, breakevens, and gate proofs
- `thesis:{id}:audit`: tamper-evident SHA-256 hash-chained audit trail (capped at 120 rolling snapshots with preserved anchor hash)
- `thesis:{id}:importMap`: saved spreadsheet cell coordinate mapping for one-click model re-imports
- `map:issue:{issueKey}` and `map:page:{pageId}`: O(1) reverse indexes for triggers, panels, macros, and the workflow validator
- `guard:revert:{issueKey}`: 20-second loop-prevention cooldown timestamp for auto-revert
- `meta:demo:active` and `meta:validator:heartbeat`: clean demo reset registry and live hard-gate heartbeat

## Quantitative Engine (`src/engine/`)

Pure TypeScript module with zero Atlassian or network dependencies:

- **Valuation (`valuation.ts`, `irr.ts`):** Acquirer M&A corporate finance model (`ma_acquirer`) computing total price paid (equity + net debt + fees), NPV to acquirer, Deal IRR via Newton-Raphson with 60-step bisection fallback, Year-3 ROIC vs WACC, synergy coverage, and optional Year-1/Year-2 EPS accretion/dilution. Supports private targets without per-share prices.
- **Simulation (`math.ts`, `simulate.ts`):** Deterministic Mulberry32 PRNG, Cholesky decomposition with binary-search non-PSD shrinkage repair, variance-normalized Student-t sampling (`df = 5`), 5,000 trials in under 15 ms, plus an explicit `"Result with correlations off"` sensitivity comparison.
- **Breakevens (`breakeven.ts`):** Common Random Numbers (CRN) bisection solving the exact single-driver value where each input causes the deal to fail the committee hurdle.
- **Diligence coupling (`drivers.ts`):** Committee-configurable impact levels (`low`, `medium`, `high`) and optional staleness widening mapped to Jira diligence ticket states (`verified` forces `1.0x`, `flagged` widens range and triggers critical gate lock).

## Deal Intake (`src/backend/spreadsheetImport.ts`)

- **Jira attachment import (`.xlsx` / `.csv`):** Downloads attachments up to 10 MB via `/rest/api/3/attachment/content/{id}`, parses workbooks locally with `exceljs`, resolves named cells (`Hurdle_*`), saved mappings, or fuzzy label matches, and presents a confirmation screen before saving.
- **Confluence page import:** Parses XHTML assumption tables from any Confluence page into the same confirmation screen.
- **Guided form:** Pre-fills WACC, EBITDA margin, and tax rate directly from bundled Damodaran Jan 2026 industry data.

## Verification

- **Automated tests (`npm test`, `npm run test:ui`):** 41 passing tests covering deterministic simulation, analytical normal and zero-volatility equivalence, Monte Carlo convergence, `fast-check` property invariants, 20 Excel `IRR()` schedules within `1e-5`, 5 sample spreadsheets, all 23 Forge resolvers, auto-revert loop safety, Rovo/MCP actions, and React UI components across light and dark modes.
- **Coverage (`npm run test:coverage`):** `src/engine/` at `91.28%`, `src/backend/` at `86.25%`, `src/rovo/` at `88.15%`.
- **Live Forge verification:** Live 15-question Rovo transcript (`qa/rovo-transcript.md`), live 8/8 Forge MCP OAuth 2.1 transcript (`qa/mcp-transcript.md`), and repeatable Playwright E2E script (`qa/e2e-demo.mjs`).
