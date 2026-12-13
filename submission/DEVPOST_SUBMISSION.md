# Hurdle Devpost Submission Copy (Codegeist 2026)

Ready-to-paste copy for `codegeist2026.devpost.com`.

## Project Title

Hurdle

## Tagline

Hurdle stops an acquisition deal from being approved in Jira while the numbers or due diligence say no, and shows the committee what has to be true for it to pass.

## Category

Apps for Specialized Industries

## Targeted Bonus Prizes

- **Best Agents (Rovo):** `Hurdle Deal Assistant` answers portfolio, downside risk, breakeven, and scenario questions inside Jira and Confluence using engine-verified snapshots.
- **Best Atlassian MCP:** `Hurdle Risk Engine` exposes all 9 deal-check, breakeven, read-only shock preview, confirmed save, and diligence tools over Atlassian's native Forge MCP endpoint.

## Production Installation Link

https://developer.atlassian.com/console/install/86ef8c82-251e-4857-95fa-67837e29e99b?signature=AYABeN25nvSx1o7q53K9%2BbsdmzcAAAADAAdhd3Mta21zAEthcm46YXdzOmttczp1cy13ZXN0LTI6NzA5NTg3ODM1MjQzOmtleS83MDVlZDY3MC1mNTdjLTQxYjUtOWY5Yi1lM2YyZGNjMTQ2ZTcAuAECAQB4CxqLTo9l4lqXuFjNim1xJM%2Bp%2F3TVP9xHS2BrU5DRRucBCo55seSUadGVNFlBPIKWyQAAAH4wfAYJKoZIhvcNAQcGoG8wbQIBADBoBgkqhkiG9w0BBwEwHgYJYIZIAWUDBAEuMBEEDD74yQwuYcDiZ8bZGAIBEIA7Y2O5W3MazOhvVD%2BaKvD87vSUe%2BFwdHnyVWiJ50raVhGVkZYdP7ikngKKXPPZCLd9JPN0LUjAQJe7500AB2F3cy1rbXMAS2Fybjphd3M6a21zOmV1LXdlc3QtMTo3MDk1ODc4MzUyNDM6a2V5LzQ2MzBjZTZiLTAwYzMtNGRlMi04NzdiLTYyN2UyMDYwZTVjYwC4AQICAHi9bVMAkme4qVQX1fQHo6ePw3H40A7cGfz7yrmSfBWMXgEb7mRDP9ZxE%2FBLoXxfqfyPAAAAfjB8BgkqhkiG9w0BBwagbzBtAgEAMGgGCSqGSIb3DQEHATAeBglghkgBZQMEAS4wEQQMsNbtS9OvddCp4Ko5AgEQgDv7zzeNZ%2F7C5PGu5QYqi8xMSF2bzOeArMAWknErH6kHO6SIKcLRslgYB6jd824UuHUjfE%2Bos3kpfO2XrQAHYXdzLWttcwBLYXJuOmF3czprbXM6dXMtZWFzdC0xOjcwOTU4NzgzNTI0MzprZXkvNmMxMjBiYTAtNGNkNS00OTg1LWI4MmUtNDBhMDQ5NTJjYzU3ALgBAgIAeDYASx0XCjkny4iLV6vz%2BKtEGSGT6kdt0QRpkn6D%2FlVEAe00cNrsqABdwWzTe4oOGzMAAAB%2BMHwGCSqGSIb3DQEHBqBvMG0CAQAwaAYJKoZIhvcNAQcBMB4GCWCGSAFlAwQBLjARBAxhiWVCJfriBa5gd3ICARCAO%2FOG9kUgwCARrfvcr%2BdihYLewfGnSJxydW3rOTa%2BG0ZPNa51a3GBlnbdYlf3SLu9bl1aum5PY0N81Q6lAgAAAAAMAAAQAAAAAAAAAAAAAAAAAIPzC7C01R%2F%2Bfb62iFzo6uf%2F%2F%2F%2F%2FAAAAAQAAAAAAAAAAAAAAAQAAADJJ2DF%2F2t3UdUceBHTUXYZ0VEhgoeTJcjvvNX42PVpyoe7%2BG0qv75ZJxQ%2BLSBnePIrS4SFkXutd8Y%2B%2FyHUyscg%2Frl4%3D&product=jira&product=confluence

---

## Inspiration

As a business student and finance research analyst studying how corporate acquisitions are evaluated, I noticed a recurring structural gap in M&A execution: due diligence workstreams live in trackers like Jira, committee memos live in Confluence, and valuation models sit in disconnected spreadsheets. When a regulatory review, commercial diligence finding, or rate shock changes the underlying deal case before an investment committee vote, nothing automatically links that change back to the approval workflow. I built Hurdle so live diligence status and quantitative risk checks directly govern whether an acquisition can clear approval inside Jira.

<!-- Optional stronger personal phrasing for Josué to confirm before pasting to Devpost:
"As a business student and finance analyst, I saw how easily due diligence findings and valuation models drift apart whenever teams evaluated a deal. Days before an investment committee vote, a flagged risk or rate shift could change the economics while the approval ticket still looked green. I built Hurdle so live diligence findings and financial risk math directly control whether an acquisition can clear approval inside Jira."
-->

### Why it matters

Published evidence shows how expensive that disconnect gets:

- **Multi-billion SEC write-downs:** Teladoc recorded **$13.4B** in FY2022 goodwill impairment after its $18.5B Livongo merger; HP took an **$8.8B** write-down on Autonomy; Microsoft wrote off **$7.6B** on Nokia.
- **Regulatory and diligence failures:** In Delaware Chancery's *Akorn v. Fresenius* (2018), post-signing diligence exposed FDA data-integrity failures severe enough to terminate the merger.
- **Industry research and Jira M&A workflows:** Bain, McKinsey, PwC, and Deloitte M&A surveys consistently attribute value destruction to incomplete diligence and unrealized synergies. On the 2021 *M&A Science* podcast (*"Evolving Your M&A Integration Function"*), former Atlassian Head of M&A Integration Christina Amiry described running M&A diligence and integration work plans directly in Jira with linked Confluence pages.

---

## What it does

Hurdle turns Jira, Confluence, Rovo, and Forge MCP into a connected acquisition decision gate with zero external data egress:

- **Two-layer Jira approval guard:** Works out of the box with zero setup. Moving a Blocked deal ticket to Done or Approved automatically reverts it to its previous status and comments with the exact blocking reason. For a hard pre-transition stop, admins can attach the **Hurdle Approval Gate** workflow validator (supported on both company-managed and team-managed Jira projects).
- **Textbook acquirer finance engine:** Evaluates NPV to acquirer, Deal IRR vs hurdle rate, Year-3 ROIC vs WACC, synergy coverage of premium paid, and optional EPS accretion/dilution across **5,000 correlated Student-t scenarios** (`df = 5`, Mulberry32 PRNG, Cholesky PSD repair). Standalone cash flows discount at WACC, cost synergies carry 0% perpetual growth, revenue synergies carry proportional Capex and incremental working capital, and cross-border FX scales only the foreign-currency share of revenue.
- **Live Jira diligence coupling:** Linking a Jira diligence ticket to a driver widens that driver's uncertainty range as tickets become overdue or flagged (up to `2.50x`), locks critical checks, updates native JQL properties (`hurdleGate = "Blocked"`), and posts plain-English notes on the Jira ticket and Confluence memo footer without touching memo prose.
- **Default committee rules (editable):** Displays every gate rule (`>= 70%` clears, `50%–70%` at risk, `< 50%` blocked, `-50%` worst-5% catastrophic downside limit with `-40%` warning buffer, `0` open critical diligence flags, optional Year-3 ROIC spread) with published rationale and inline editing per deal.
- **12 international point-in-time deals and Timeline Replay backtest:** Ships 12 primary-sourced public acquisitions across North America, Europe, Middle East, and Asia-Pacific using strictly announcement-date filings, announcement-year WACC, and zero hindsight ticket flags (`2` Clears, `1` At risk, `9` Blocked at announcement), paired with an interactive **Backtest: What happened next** view and **Timeline Replay** across real public dates. Among the 8 deals with clear resolved outcomes: **4 of 5** deals that later suffered impairments, terminations, or regulatory blocks were Blocked at announcement (`TDOC-LVGO`, `ADBE-FIGMA`, `AMZN-IRBT`, `NSC-USS`), and the 5th (`MSFT-ATVI`) Cleared at Jan 2022 announcement (`95%`) before flipping to Blocked during Timeline Replay when the FTC sued (Dec 2022) and UK CMA blocked (Apr 2023); among the 3 deals that closed smoothly, **2** were Cleared or At risk (`AVGO-VMW` Cleared, `MARS-K` At risk) and **1** was a conservative DCF false alarm (`CSCO-SPLK`); the remaining **4** multi-year or carve-out deals (`PFE-SGEN`, `NOVO-CTLT`, `ADNOC-COV`, `RNECY-ALU`) are marked too early to call.
- **Three real ways to add a deal:** Click **New deal** to import `.xlsx` or `.csv` attachments from Jira (with unit detection, uncached-formula warnings, range validation, and cell mapping), import tables from Confluence, or fill the guided form pre-populated from bundled Aswath Damodaran January 2026 NYU Stern data (94 US industries).
- **Rovo Deal Assistant and Forge MCP server:** Nine shared engine-backed tools (`list_theses`, `get_thesis_state`, `check_ic_gate`, `path_to_clear`, `biggest_risk`, `preview_macro_shock`, `commit_macro_shock`, `create_diligence_task`, `draft_ic_summary`) split read-only scenario previews (`GET`) from confirmed saves (`TRIGGER`) and refuse unknown deal IDs with the active deal list.

---

## 3-Minute Judge Path (works in any click order)

Works on any Jira Cloud site with zero manual setup (Confluence is optional; Jira-only sites are fully supported):

1. **Open Hurdle:** Install via the production link above, open any Jira space, and click the **Hurdle** tab along the top of the space.
   - If the portfolio is empty or has only your own deals, click **Load the demo portfolio** (always available in the header when demo deals are absent) to seed all 12 international deals and 27 Jira tickets in under 15 seconds.
   - If the 12-deal demo is already loaded, jump straight to Step 2 (or click **Reset demo** any time to test a clean reload).
2. **Test the zero-setup approval guard (45 seconds):** Open **Microsoft / Activision Blizzard (`MSFT-ATVI`)** (Blocked by a flagged UK CMA diligence ticket) or **Teladoc / Livongo (`TDOC-LVGO`)** (Blocked at 2% chance of clearing, -$13.8B NPV). Click its Jira ticket link, move the ticket to **Done**, and refresh: Hurdle returns it automatically and posts the exact blocking reason.
3. **Inspect finance rigour and stress scenarios (45 seconds):** Open **Broadcom / VMware (`AVGO-VMW`)** to inspect acquirer NPV, Deal IRR vs hurdle, Year-3 ROIC, **What has to be true** breakevens, **What happened next**, and **Default committee rules (editable)**. Switch to **Scenarios** and click **2022 Rates +150 bps** to watch the curve morph and numbers update atomically.
4. **Check Backtest, Rovo, and Spreadsheet Import (60 seconds):** Back in the portfolio, click **Backtest: What happened next (12)** to review point-in-time historical outcomes with primary filing links. Click **Ask Hurdle in Rovo** to ask *"What would it take to clear Microsoft / Activision Blizzard?"*, or click **New deal** to test Excel/CSV import, Confluence import, or the Damodaran guided form.
5. **Clean reset or single-deal delete:** Delete any individual deal with its **Delete** button, or click **Reset demo** to delete every seeded ticket, Confluence page, and storage record cleanly without touching unrelated site work.

---

## How we built it

- **Runtime:** 100% Atlassian Forge (`nodejs24.x`, `arm64`, `512 MB` memory, zero external egress, eligible for **Runs on Atlassian**).
- **Security model:** User-initiated reads run as `api.asUser()`, every mutation checks Jira project permissions (`/rest/api/3/mypermissions`) before writing, and background triggers/workflow validators run strictly as the app. Zero personal data (`accountId`, email, display name) is stored in Forge KVS; audit entries use a closed 5-role enum.
- **Storage and audit integrity:** Partitioned `@forge/kvs` with per-snapshot audit keys (`thesis:{id}:audit:{seq}`) and a versioned head index for concurrent-safe SHA-256 hash chaining, plus O(1) reverse lookup maps for issues and pages.
- **Frontend:** React 18, TypeScript, Vite, `@atlaskit/tokens`, `@forge/bridge` (`view.theme.enable()`, `router.open()`, `rovo.open()`), self-hosted Geist Sans and Geist Mono fonts, and WCAG 2.2 AA accessibility (focus traps, ARIA tabs/live regions, keyboard navigation, host-synced dark mode, reduced-motion support).

---

## Challenges we ran into

- **Preventing infinite auto-revert loops in Jira:** When `avi:jira:updated:issue` reverts a blocked ticket, Jira emits another update event. We solved this with a pre-transition 20-second cooldown key in Forge KVS and strict status-category checks (including excluding `Disapproved` / `Rejected` from approval status matching).
- **Concurrency and size limits in Forge KVS:** Storing an entire audit log in one KVS value risks race conditions and Forge's 240 KiB cap. Moving to per-snapshot KVS keys with a versioned head index and serialized re-chaining made concurrent updates safe.
- **Eliminating look-ahead bias in historical cases:** Early versions used 2026 WACC on 2020-2023 deals and grew cost synergies perpetually. Rebuilding all 12 deals strictly from announcement-date filings, announcement-year WACC, flat real cost synergies, and revenue synergy Capex/NWC made the backtest honest even where it surfaced conservative false alarms.
- **Scaling 12-deal seeding inside Forge's 25-second timeout:** Sequential Jira issue creation timed out past 8 deals. Bounded parallel batching (6 concurrent deals, 5 concurrent deletes) brought full 12-deal (27-ticket) seeding down to ~14 seconds and clean reset to ~9 seconds live on Forge.

---

## Accomplishments we're proud of

- **Zero-egress institutional quant engine inside Forge:** 5,000 correlated Student-t trials plus Common Random Numbers breakevens run locally inside Forge in under 250 ms, verified by an independent rebuild script across all 12 international deals with a maximum parity difference of **$0.0047M**.
- **64 automated tests passing across backend, engine, Rovo/MCP, and UI** (`59` backend/engine tests + `5` UI component tests), including Excel `IRR()` parity, Monte Carlo `1/sqrt(N)` convergence, Gaussian analytic checks, `fast-check` monotonicity invariants, economic limited-liability bounds (`CVaR >= -100%`), zero-hindsight Timeline Replay verification, 10 adversarial spreadsheet regression files, permission refusal tests, and full 29-resolver backend coverage.
- **Honest point-in-time backtest inside the product:** Every figure, equation, sensitivity table, and small-sample limitation is visible in the app and documented in `docs/METHODOLOGY.md`.

---

## What we learned

- **Governance tools win when they fail safely:** Making the workflow validator decide before logging heartbeats, separating read-only Rovo shock previews (`GET`) from confirmed writes (`TRIGGER`), and enforcing `asUser()` permission checks matter as much as the valuation math.
- **Plain English beats jargon:** Corporate finance committees care about "Chance of clearing", "Downside case", and "What has to be true", with the exact Cholesky, Student-t, and IRR equations one click away inside **Show the math**.

---

## What's next

- Expand the point-in-time public deal backtest dataset beyond 12 deals and add sector-specific committee rule presets.
- Add board-ready PDF and CSV exports of post-close synergy tracking variance across multi-year integration milestones.
- Publish Hurdle on the Atlassian Marketplace with multi-currency portfolio rollups and role-based multi-approver override workflows.
