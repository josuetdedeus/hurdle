# Hurdle Devpost Submission Copy (Codegeist 2026)

Ready-to-paste copy for `codegeist2026.devpost.com`.

## Project Title

Hurdle

## Tagline

Hurdle stops an acquisition deal from being approved in Jira while the numbers or due diligence say no, and shows the committee what has to be true for it to pass.

## Category

Apps for Specialized Industries

## Targeted Bonus Prizes

- **Best Agents (Rovo):** `Hurdle Deal Assistant` answers portfolio, risk, breakeven, and scenario questions inside Jira and Confluence using engine-verified numbers, never guesses.
- **Best Atlassian MCP:** `Hurdle Risk Engine` exposes all 8 deal-check, breakeven, scenario-shock, and diligence tools over Atlassian's native Forge MCP endpoint.

## Production Installation Link

https://developer.atlassian.com/console/install/86ef8c82-251e-4857-95fa-67837e29e99b?signature=AYABeN25nvSx1o7q53K9%2BbsdmzcAAAADAAdhd3Mta21zAEthcm46YXdzOmttczp1cy13ZXN0LTI6NzA5NTg3ODM1MjQzOmtleS83MDVlZDY3MC1mNTdjLTQxYjUtOWY5Yi1lM2YyZGNjMTQ2ZTcAuAECAQB4CxqLTo9l4lqXuFjNim1xJM%2Bp%2F3TVP9xHS2BrU5DRRucBCo55seSUadGVNFlBPIKWyQAAAH4wfAYJKoZIhvcNAQcGoG8wbQIBADBoBgkqhkiG9w0BBwEwHgYJYIZIAWUDBAEuMBEEDD74yQwuYcDiZ8bZGAIBEIA7Y2O5W3MazOhvVD%2BaKvD87vSUe%2BFwdHnyVWiJ50raVhGVkZYdP7ikngKKXPPZCLd9JPN0LUjAQJe7500AB2F3cy1rbXMAS2Fybjphd3M6a21zOmV1LXdlc3QtMTo3MDk1ODc4MzUyNDM6a2V5LzQ2MzBjZTZiLTAwYzMtNGRlMi04NzdiLTYyN2UyMDYwZTVjYwC4AQICAHi9bVMAkme4qVQX1fQHo6ePw3H40A7cGfz7yrmSfBWMXgEb7mRDP9ZxE%2FBLoXxfqfyPAAAAfjB8BgkqhkiG9w0BBwagbzBtAgEAMGgGCSqGSIb3DQEHATAeBglghkgBZQMEAS4wEQQMsNbtS9OvddCp4Ko5AgEQgDv7zzeNZ%2F7C5PGu5QYqi8xMSF2bzOeArMAWknErH6kHO6SIKcLRslgYB6jd824UuHUjfE%2Bos3kpfO2XrQAHYXdzLWttcwBLYXJuOmF3czprbXM6dXMtZWFzdC0xOjcwOTU4NzgzNTI0MzprZXkvNmMxMjBiYTAtNGNkNS00OTg1LWI4MmUtNDBhMDQ5NTJjYzU3ALgBAgIAeDYASx0XCjkny4iLV6vz%2BKtEGSGT6kdt0QRpkn6D%2FlVEAe00cNrsqABdwWzTe4oOGzMAAAB%2BMHwGCSqGSIb3DQEHBqBvMG0CAQAwaAYJKoZIhvcNAQcBMB4GCWCGSAFlAwQBLjARBAxhiWVCJfriBa5gd3ICARCAO%2FOG9kUgwCARrfvcr%2BdihYLewfGnSJxydW3rOTa%2BG0ZPNa51a3GBlnbdYlf3SLu9bl1aum5PY0N81Q6lAgAAAAAMAAAQAAAAAAAAAAAAAAAAAIPzC7C01R%2F%2Bfb62iFzo6uf%2F%2F%2F%2F%2FAAAAAQAAAAAAAAAAAAAAAQAAADJJ2DF%2F2t3UdUceBHTUXYZ0VEhgoeTJcjvvNX42PVpyoe7%2BG0qv75ZJxQ%2BLSBnePIrS4SFkXutd8Y%2B%2FyHUyscg%2Frl4%3D&product=jira&product=confluence

## The Problem

In corporate development, due diligence tasks live in Jira, the committee memo lives in Confluence, and the valuation model lives in a spreadsheet. Nothing connects the three. When legal or commercial diligence flags a problem days before an investment committee vote, or when financing rates jump, the memo still reads green and the Jira approval ticket can still be moved to Done. Overpaying on one mid-market acquisition or missing a synergy gap costs tens of millions of dollars, yet teams still rely on manual copy-paste between spreadsheets and slides to catch it.

## Who It's For

- **Primary users:** Corporate development and M&A integration teams at software and technology companies already running diligence in Jira and Confluence. On the 2021 *M&A Science* podcast (*"Evolving Your M&A Integration Function"*), former Atlassian Head of M&A Integration Christina Amiry described managing diligence and integration work plans in Jira with Confluence pages linked to each workstream. Published evidence underscores the stakes: SEC filings record multi-billion write-downs when diligence findings or synergy models miss (Teladoc/Livongo $13.4B goodwill impairment in 2022, HP/Autonomy $8.8B, Microsoft/Nokia $7.6B), Delaware Chancery's *Akorn v. Fresenius* (2018) turned on diligence-discovered regulatory failures, and Bain, McKinsey, PwC, and Deloitte M&A studies repeatedly highlight integration and diligence disconnects as primary causes of value loss.
- **Secondary users:** Private equity value-creation teams and integration management offices whose deal execution and post-close tracking already live in Jira.

## What Hurdle Does

Hurdle imports your deal model from a Jira spreadsheet attachment, Confluence table, or guided form, runs thousands of correlated downside scenarios around real acquirer metrics (NPV to acquirer, Deal IRR vs hurdle rate, Year-3 ROIC vs WACC, and synergy coverage), and ties every driver to live Jira diligence tickets. When a diligence ticket gets flagged or a market shift breaks the committee's return or downside rules, Hurdle flips the deal to Blocked and states in plain English what has to be true for it to pass. Out of the box, moving a blocked deal ticket to Done or Approved automatically returns it to its previous status with the exact reason, and attaching Hurdle's workflow gate stops the transition before it can happen.

## 3-Minute Judge Path

Everything below works on any Jira Cloud site with zero manual setup (Confluence is optional; Jira-only sites are fully supported):

1. **Install and load the demo (30 seconds):** Install Hurdle using the production link above, open any Jira space, click the **Hurdle** tab along the top of the space, pick your target project, and click **Load the demo portfolio**. Hurdle loads real public acquisitions built from filings (Broadcom / VMware, Pfizer / Seagen, Microsoft / Activision Blizzard, and Novo Holdings / Catalent) with zero hand-tuned demo outcomes.
2. **See the approval guard stop a blocked deal with zero setup (45 seconds):** Open **Microsoft / Activision Blizzard** (`MSFT-ATVI`), which is Blocked by a flagged UK CMA regulatory diligence ticket. Click its Jira ticket link, move the ticket to **Done**, and refresh: Hurdle's zero-setup guard moves the ticket straight back to its previous status and posts the exact blocking reason in a comment. (You can also attach the optional hard workflow gate from the **Hard gate setup** card to stop the click before it happens.)
3. **Inspect the numbers and stress-test (45 seconds):** Open **Broadcom / VMware** (`AVGO-VMW`) to see acquirer NPV, Deal IRR vs hurdle, Year-3 ROIC, input source badges (`From filing` vs `Industry data, Damodaran Jan 2026`), and plain-English breakeven thresholds. Switch to **Scenarios** and click a historical stress case such as **2022 Rate Hike Cycle** or **Regulatory Remedy** to see the curve and gate update live.
4. **Ask Rovo and import a spreadsheet (60 seconds):** Click **Ask Hurdle in Rovo** to ask *"What would it take to clear Microsoft / Activision Blizzard?"* and get exact engine-verified numbers with a saved check reference. Click **New deal** to see all three real ways in: Jira `.xlsx`/`.csv` attachment import with a downloadable template and cell-mapping confirmation screen, Confluence table import, and a guided form pre-filled with Damodaran Jan 2026 industry defaults.
5. **Clean reset:** Click **Reset demo** to delete every seeded Jira ticket, Confluence page, and storage record cleanly without touching anything else on your site.

## Why It's Credible

- **Real public filing cases:** Every demo deal is built from SEC Form 10-K, DEF 14A, and merger announcement filings (Broadcom / VMware, Pfizer / Seagen, Microsoft / Activision Blizzard, and Novo Holdings / Catalent), clearly marked as illustrative cases with zero affiliation.
- **Grounded industry defaults:** Industry WACC, EBITDA margins, tax rates, and volatility defaults come from Professor Aswath Damodaran's January 2026 NYU Stern datasets (94 US industries bundled locally). Every input shows a source badge (`From filing`, `Industry data, Damodaran Jan 2026`, `Analyst estimate`, or `Assumption`).
- **Open methodology:** Every equation, correlation choice, diligence impact rule, and limitation is documented in plain English in [docs/METHODOLOGY.md](https://github.com/josuetdedeus/hurdle/blob/main/docs/METHODOLOGY.md), and users can inspect `"Result with correlations off"` inside the app to see how much correlation moves the odds.
- **Verified by tests:** Automated tests pass across the engine, backend, Rovo/MCP layer, and React UI, including zero-volatility equivalence, analytical normal distribution verification, Monte Carlo convergence checks, `fast-check` property invariants, 20 Excel `IRR()` reference schedules, and regression spreadsheet imports.

## How It Uses Atlassian Forge and Rovo

- **Runs inside Jira and Confluence:** Hurdle renders on the Jira project page (`jira:projectPage`), inside deal tickets (`jira:issuePanel`, `jira:issueContext`), and as a live status card inside Confluence memos (`macro`, `confluence:contentBylineItem`) without rewriting memo prose.
- **Enforces approval rules automatically:** A live Jira update listener (`avi:jira:updated:issue`) recalculates deal odds when diligence tickets change and provides the zero-setup auto-revert guard, while a workflow validator (`jira:workflowValidator`, supporting both company-managed and team-managed projects) provides a hard pre-transition stop.
- **Native JQL search:** Hurdle writes indexed gate fields (`jira:entityProperty`) so teams can search `hurdleGate = "Blocked"` directly in Jira filters and boards while keeping enforcement strictly inside app-owned storage (`@forge/kvs`).
- **Rovo Deal Assistant and Forge MCP:** A Rovo agent (`rovo:agent`), structured review skill (`rovo:skill`), and native Forge MCP server (`rovo:mcp`) share 8 engine-backed actions (`action`) so committees and external MCP clients get the exact same computed numbers.
- **Zero external data egress:** Hurdle sends no data outside Atlassian (eligible for Runs on Atlassian).

For full module tables, storage partitioning, and technical specifications, see [docs/ARCHITECTURE.md](https://github.com/josuetdedeus/hurdle/blob/main/docs/ARCHITECTURE.md).

## What's Next

- Expand historical backtest coverage beyond the 12 public cases and add committee threshold calibration presets by sector.
- Add board-ready PDF and CSV exports of post-close synergy variance across multi-year integration milestones.
- Publish Hurdle on the Atlassian Marketplace with multi-currency portfolio rollups and custom role-based committee override approvals.
