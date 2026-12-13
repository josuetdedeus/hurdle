<p align="left">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="assets/brand/hurdle-brand-kit/svg/hurdle-lockup-mist.svg" />
    <source media="(prefers-color-scheme: light)" srcset="assets/brand/hurdle-brand-kit/svg/hurdle-lockup-deep.svg" />
    <img src="assets/brand/hurdle-brand-kit/svg/hurdle-lockup-deep.svg" alt="Hurdle" height="36" />
  </picture>
</p>

Hurdle stops an acquisition deal from being approved in Jira while the numbers or due diligence say no, and shows the committee what has to be true for it to pass.

Built for Codegeist 2026 in Apps for Specialized Industries (targeting Best Agents and Best Atlassian MCP). Hurdle sends zero data outside Atlassian (production `v3.4.0`, eligible for **Runs on Atlassian**).

![Hurdle 12-deal acquisition portfolio inside Jira](assets/readme-hero.png)

## Why Hurdle matters

In corporate development, due diligence tasks live in Jira, the committee memo lives in Confluence, and the valuation model lives in a spreadsheet. Nothing connects the three. When a diligence finding breaks an assumption days before the committee vote, nobody re-runs the deal case before the approval ticket moves to Done.

Published evidence shows the cost of that gap:

- **SEC impairment write-downs:** Teladoc recorded **$13.4B** in FY2022 goodwill impairment after its $18.5B Livongo merger; HP wrote down **$8.8B** on Autonomy; Microsoft wrote off **$7.6B** on Nokia.
- **Litigated diligence failures:** Delaware Chancery's *Akorn v. Fresenius* (2018) decision centered on post-signing regulatory diligence discoveries that broke the deal thesis.
- **M&A studies and Jira workflows:** Bain, McKinsey, PwC, and Deloitte M&A surveys consistently report that missed diligence risks and unrealized synergies drive deal value destruction. On the 2021 *M&A Science* podcast (*"Evolving Your M&A Integration Function"*), former Atlassian Head of M&A Integration Christina Amiry described managing M&A diligence and integration work plans in Jira with linked Confluence pages.

## What Hurdle does

- **Two-layer Jira approval guard:** Works out of the box with zero setup. Moving a Blocked deal ticket to Done or Approved automatically returns it to its previous status with the exact blocking reason (toggleable in settings). For a hard pre-transition stop, attach the **Hurdle Approval Gate** workflow validator (supported on both company-managed and team-managed Jira projects).
- **Textbook acquirer finance engine:** Evaluates NPV to acquirer, Deal IRR vs hurdle rate, Year-3 ROIC vs WACC, synergy coverage, and optional EPS accretion/dilution across **5,000 correlated Student-t scenarios** (`df = 5`), with standalone cash flows discounted at WACC, flat 0% perpetual growth on cost synergies, proportional Capex/NWC on revenue synergies, and foreign-currency exposure share on cross-border deals. Full equations and validation appendix live in [docs/METHODOLOGY.md](docs/METHODOLOGY.md).
- **12 international point-in-time deals and Timeline Replay backtest:** Ships 12 primary-sourced public acquisitions across North America, Europe, Middle East, and Asia-Pacific (`AVGO-VMW`, `PFE-SGEN`, `MSFT-ATVI`, `NOVO-CTLT`, `ADBE-FIGMA`, `TDOC-LVGO`, `CSCO-SPLK`, `NSC-USS`, `ADNOC-COV`, `RNECY-ALU`, `AMZN-IRBT`, `MARS-K`) built from announcement-date filings, announcement-year WACC, and zero hindsight ticket flags (`2` Clears, `1` At risk, `9` Blocked at announcement), plus a **Backtest: What happened next** view with interactive **Timeline Replay** across real public dates. Committee defaults were revised once after a calibration review in v6, then frozen; the 12 deals were hand-picked with known outcomes, so the backtest shows governance discipline and does not prove predictive power.
- **Default committee rules (editable):** Displays every threshold (`>= 70%` clears, `50%–70%` at risk, `< 50%` blocked, `-50%` worst-5% catastrophic downside limit with `-40%` warning buffer, `0` open critical diligence flags, optional Year-3 ROIC spread) with published rationale and inline per-deal editing.
- **Three real ways to add a deal:** Click **New deal** to import `.xlsx` or `.csv` spreadsheets attached to any Jira ticket (with [Hurdle-Deal-Template.xlsx](assets/templates/Hurdle-Deal-Template.xlsx), automatic unit detection, uncached-formula warnings, range validation, and cell mapping), import Confluence assumption tables, or use the guided form pre-filled from bundled Aswath Damodaran January 2026 NYU Stern data (94 US industries).
- **Live diligence coupling:** Flagging a linked Jira ticket widens that driver's uncertainty range using committee-configurable rules, re-runs the simulation, updates native JQL properties (`hurdleGate = "Blocked"`), and posts plain-English gate notes on the Jira ticket and Confluence memo footer without editing memo prose.
- **Rovo Deal Assistant and Forge MCP server:** Nine shared engine-backed actions split read-only shock previews (`preview_macro_shock`, `GET`) from confirmed writes (`commit_macro_shock`, `TRIGGER`) and refuse unknown deal IDs with the active deal list.

## How it works

![How Hurdle connects deal models, Jira diligence, and approval gates](assets/submission/how-it-works.png)

## Architecture

![Hurdle system architecture inside Atlassian Forge](assets/submission/architecture.png)

## Documentation

- [docs/METHODOLOGY.md](docs/METHODOLOGY.md): Plain-English financial model, equations, Damodaran Jan 2026 sources, committee rules, limitations, and Section 8 Validation Appendix (IRR parity, Monte Carlo convergence, analytic checks, 12-deal independent rebuild parity `<= 0.0047M`, F-13 method sensitivity, backtest summary).
- [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md): Forge runtime (`512 MB`, `nodejs24.x`, `arm64`), 12 Forge modules, 29 resolvers, `asUser()` security boundary, per-snapshot KVS audit chain, and 64 automated tests.
- [qa/rovo-transcript.md](qa/rovo-transcript.md) and [qa/mcp-transcript.md](qa/mcp-transcript.md): live 12-question browser Rovo chat transcript and live OAuth 2.1 PKCE 9/9 Forge MCP client transcript against production `one-atlas-zqwo.atlassian.net`.
- [submission/PRIVACY_POLICY.md](submission/PRIVACY_POLICY.md) and [submission/TERMS_OF_SERVICE.md](submission/TERMS_OF_SERVICE.md).

## Judge testing guide (3 minutes, any click order)

Works on any Jira Cloud site with zero manual setup (Confluence is optional; Jira-only sites are fully supported):

1. Install Hurdle from the [production installation link](https://developer.atlassian.com/console/install/86ef8c82-251e-4857-95fa-67837e29e99b?signature=AYABeN25nvSx1o7q53K9%2BbsdmzcAAAADAAdhd3Mta21zAEthcm46YXdzOmttczp1cy13ZXN0LTI6NzA5NTg3ODM1MjQzOmtleS83MDVlZDY3MC1mNTdjLTQxYjUtOWY5Yi1lM2YyZGNjMTQ2ZTcAuAECAQB4CxqLTo9l4lqXuFjNim1xJM%2Bp%2F3TVP9xHS2BrU5DRRucBCo55seSUadGVNFlBPIKWyQAAAH4wfAYJKoZIhvcNAQcGoG8wbQIBADBoBgkqhkiG9w0BBwEwHgYJYIZIAWUDBAEuMBEEDD74yQwuYcDiZ8bZGAIBEIA7Y2O5W3MazOhvVD%2BaKvD87vSUe%2BFwdHnyVWiJ50raVhGVkZYdP7ikngKKXPPZCLd9JPN0LUjAQJe7500AB2F3cy1rbXMAS2Fybjphd3M6a21zOmV1LXdlc3QtMTo3MDk1ODc4MzUyNDM6a2V5LzQ2MzBjZTZiLTAwYzMtNGRlMi04NzdiLTYyN2UyMDYwZTVjYwC4AQICAHi9bVMAkme4qVQX1fQHo6ePw3H40A7cGfz7yrmSfBWMXgEb7mRDP9ZxE%2FBLoXxfqfyPAAAAfjB8BgkqhkiG9w0BBwagbzBtAgEAMGgGCSqGSIb3DQEHATAeBglghkgBZQMEAS4wEQQMsNbtS9OvddCp4Ko5AgEQgDv7zzeNZ%2F7C5PGu5QYqi8xMSF2bzOeArMAWknErH6kHO6SIKcLRslgYB6jd824UuHUjfE%2Bos3kpfO2XrQAHYXdzLWttcwBLYXJuOmF3czprbXM6dXMtZWFzdC0xOjcwOTU4NzgzNTI0MzprZXkvNmMxMjBiYTAtNGNkNS00OTg1LWI4MmUtNDBhMDQ5NTJjYzU3ALgBAgIAeDYASx0XCjkny4iLV6vz%2BKtEGSGT6kdt0QRpkn6D%2FlVEAe00cNrsqABdwWzTe4oOGzMAAAB%2BMHwGCSqGSIb3DQEHBqBvMG0CAQAwaAYJKoZIhvcNAQcBMB4GCWCGSAFlAwQBLjARBAxhiWVCJfriBa5gd3ICARCAO%2FOG9kUgwCARrfvcr%2BdihYLewfGnSJxydW3rOTa%2BG0ZPNa51a3GBlnbdYlf3SLu9bl1aum5PY0N81Q6lAgAAAAAMAAAQAAAAAAAAAAAAAAAAAIPzC7C01R%2F%2Bfb62iFzo6uf%2F%2F%2F%2F%2FAAAAAQAAAAAAAAAAAAAAAQAAADJJ2DF%2F2t3UdUceBHTUXYZ0VEhgoeTJcjvvNX42PVpyoe7%2BG0qv75ZJxQ%2BLSBnePIrS4SFkXutd8Y%2B%2FyHUyscg%2Frl4%3D&product=jira&product=confluence).
2. Open any Jira space and click the **Hurdle** tab along the top of the space.
   - If the demo portfolio is not loaded yet (even if you created your own deal first), click **Load the demo portfolio** in the header to seed all 12 international deals and 27 Jira tickets.
   - If the 12-deal portfolio is already loaded, filter by gate, region, or outcome, or click **Backtest: What happened next (12)** to inspect point-in-time historical results.
3. Open **Teladoc / Livongo (`TDOC-LVGO`)** (Blocked at 2% chance of clearing, -96% downside) or **Adobe / Figma (`ADBE-FIGMA`)**, click its Jira ticket link, and move it to **Done**. Hurdle's zero-setup guard returns it to its previous status and comments with the exact blocking reason.
4. Open **Broadcom / VMware (`AVGO-VMW`)** to inspect acquirer NPV, Deal IRR vs hurdle, Year-3 ROIC, **What has to be true** breakevens, **What happened next**, and **Default committee rules (editable)**, or open **Microsoft / Activision Blizzard (`MSFT-ATVI`)** to step through **Timeline Replay** (`2022-01` Clears -> `2023-04` CMA Block -> `2023-08` Ubisoft Remedy Clears). Switch to **Scenarios** and test **2022 Rates +150 bps** or **Regulatory remedy**.
5. Click **Ask Hurdle in Rovo** to ask *"Why is Mars / Kellanova At risk and what has to be true for it to clear?"*, or click **New deal** to test `.xlsx`/`.csv` import with [Hurdle-Deal-Template.xlsx](assets/templates/Hurdle-Deal-Template.xlsx).
6. Delete any individual deal with its **Delete** button, or click **Reset demo** to delete every seeded issue, page, and storage record cleanly without touching unrelated work on your site.

## Connect your MCP client

1. In Atlassian Administration, open **Apps > Sites > your site > Connected apps > Hurdle** and turn on **Expose tools to MCP-compatible apps**.
2. Copy Hurdle's Forge MCP URL: `https://mcp.atlassian.com/forge/86ef8c82-251e-4857-95fa-67837e29e99b`.
3. Add it to your MCP client over Streamable HTTP (for example: `claude mcp add --transport http hurdle https://mcp.atlassian.com/forge/86ef8c82-251e-4857-95fa-67837e29e99b`).
4. Sign in with your Atlassian account via OAuth when prompted.
5. Call any of the 9 Hurdle tools (`list_theses`, `get_thesis_state`, `check_ic_gate`, `path_to_clear`, `biggest_risk`, `preview_macro_shock`, `commit_macro_shock`, `create_diligence_task`, `draft_ic_summary`).

## Permissions and Scopes

Hurdle requests 8 minimal Forge scopes and zero external egress:

- `storage:app`: Store deal models, simulation snapshots, saved import mappings, and per-snapshot audit logs in tenant-scoped Forge storage.
- `read:jira-work`: Read linked diligence ticket states, user project permissions (`asUser()`), workflow transitions, and `.xlsx`/`.csv` ticket attachments.
- `write:jira-work`: Write JQL entity properties (`hurdleGate`, `hurdleChance`, `hurdleBlockers`), post gate comments, create diligence tasks, and perform zero-setup auto-revert transitions.
- `read:page:confluence`, `write:page:confluence`, `delete:page:confluence`, `read:space:confluence`, `write:comment:confluence` (optional): Read Confluence assumption tables, render the live macro, post gate notes as footer comments, write optional Confluence decision records, and delete seeded demo pages cleanly on reset.

## Privacy, Uninstall, and Data Deletion

- **Zero personal data stored:** Hurdle never persists Atlassian `accountId` strings, email addresses, or user display names in Forge storage. Audit history uses a closed 5-role enum (`Committee reviewer`, `Analyst`, `Jira automation`, `Rovo assistant`, `System`).
- **Clean demo reset:** Click **Reset demo** inside Hurdle to remove every seeded Jira ticket (including legacy demo tickets), Confluence memo, Confluence decision record, and Forge storage partition without touching unrelated work.
- **Clean uninstall:** Uninstalling Hurdle in Atlassian Administration immediately revokes all app permissions and removes access to tenant-scoped Forge storage.

## Local development

Requires Node.js 22 or 24 and Atlassian Forge CLI 16 or newer.

```powershell
npm install
npm --prefix static/hurdle-ui install
npm run build:ui
npm run typecheck
npm test
npm run test:ui
forge lint
```

## License

MIT
