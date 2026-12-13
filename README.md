<p align="left">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="assets/brand/hurdle-brand-kit/svg/hurdle-lockup-mist.svg" />
    <source media="(prefers-color-scheme: light)" srcset="assets/brand/hurdle-brand-kit/svg/hurdle-lockup-deep.svg" />
    <img src="assets/brand/hurdle-brand-kit/svg/hurdle-lockup-deep.svg" alt="Hurdle" height="36" />
  </picture>
</p>

Hurdle stops an acquisition deal from being approved in Jira while the numbers or due diligence say no, and shows the committee what has to be true for it to pass.

Built for Codegeist 2026 in Apps for Specialized Industries (targeting Best Agents and Best Atlassian MCP). Hurdle sends no data outside Atlassian (eligible for Runs on Atlassian).

![Hurdle deal approval gate inside Jira](assets/readme-hero.png)

## Why Hurdle matters

In corporate development, due diligence tasks live in Jira, the committee memo lives in Confluence, and the financial model lives in a spreadsheet. Nothing connects the three. When a diligence finding changes the numbers days before the committee vote, nobody re-runs the deal case before the approval goes through.

## Who it's for

- **Primary users:** Corporate development and M&A integration teams at software and technology companies that already run diligence workstreams in Jira and Confluence. On the 2021 *M&A Science* podcast (*"Evolving Your M&A Integration Function"*), former Atlassian Head of M&A Integration Christina Amiry described managing diligence and integration work plans in Jira with Confluence pages linked to each workstream. Published evidence shows why linking diligence to deal math matters: SEC filings record multi-billion post-close write-downs when diligence risks or synergy assumptions miss (Teladoc/Livongo $13.4B goodwill impairment in 2022, HP/Autonomy $8.8B, Microsoft/Nokia $7.6B); Delaware Chancery's *Akorn v. Fresenius* (2018) decision centered on post-signing regulatory diligence findings; and Bain, McKinsey, PwC, and Deloitte M&A surveys consistently report that incomplete diligence and missed synergy execution drive deal value destruction.
- **Secondary users:** Private equity value-creation teams and integration management offices whose deal execution and post-close tracking already live in Jira.

## What Hurdle does

- **Two-layer Jira approval guard:** Works out of the box with zero setup: moving a Blocked deal ticket to Done or Approved automatically returns it to its previous status with the exact blocking reason (switchable in settings). For a hard stop before the transition happens, attach the **Hurdle Approval Gate** workflow validator (supported on both company-managed and team-managed Jira projects).
- **Acquirer M&A finance engine:** Evaluates NPV to acquirer, Deal IRR vs hurdle rate, Year-3 ROIC vs WACC, synergy coverage, and optional EPS accretion/dilution across 5,000 correlated downside scenarios, and solves plain-English breakeven thresholds for every driver. Defaults are grounded in Professor Aswath Damodaran's January 2026 NYU Stern datasets (94 US industries bundled locally), with full equations in [docs/METHODOLOGY.md](docs/METHODOLOGY.md).
- **Three real ways to add a deal:** Import `.xlsx` or `.csv` spreadsheets attached to any Jira ticket (with a downloadable [Hurdle-Deal-Template.xlsx](assets/templates/Hurdle-Deal-Template.xlsx) and a cell-mapping confirmation screen), import assumption tables from a Confluence page, or use the guided form pre-filled with Damodaran Jan 2026 defaults.
- **Live diligence coupling:** Flagging a linked Jira due-diligence ticket widens that driver's uncertainty range using committee-configurable rules, re-runs the model, updates native JQL properties (`hurdleGate = "Blocked"`), and posts plain-English gate notes on the Jira ticket and as Confluence footer comments without touching memo prose.
- **Rovo Deal Assistant and Forge MCP server:** Answers what it would take to clear a deal, names the biggest risk, and drafts committee summaries using computed engine figures.

## Documentation

- [docs/METHODOLOGY.md](docs/METHODOLOGY.md): Plain-English financial model, equations, Damodaran Jan 2026 sources, and limitations.
- [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md): Forge runtime, modules, storage partitioning, two-layer guard, and test coverage.
- [submission/PRIVACY_POLICY.md](submission/PRIVACY_POLICY.md) and [submission/TERMS_OF_SERVICE.md](submission/TERMS_OF_SERVICE.md).

## Architecture

![Hurdle system architecture inside Atlassian Forge](assets/submission/architecture.png)

## Judge testing guide (3 minutes)

Works on any Jira Cloud site with zero manual setup (Confluence is optional; Jira-only sites are fully supported):

1. Install Hurdle from the [production installation link](https://developer.atlassian.com/console/install/86ef8c82-251e-4857-95fa-67837e29e99b?signature=AYABeN25nvSx1o7q53K9%2BbsdmzcAAAADAAdhd3Mta21zAEthcm46YXdzOmttczp1cy13ZXN0LTI6NzA5NTg3ODM1MjQzOmtleS83MDVlZDY3MC1mNTdjLTQxYjUtOWY5Yi1lM2YyZGNjMTQ2ZTcAuAECAQB4CxqLTo9l4lqXuFjNim1xJM%2Bp%2F3TVP9xHS2BrU5DRRucBCo55seSUadGVNFlBPIKWyQAAAH4wfAYJKoZIhvcNAQcGoG8wbQIBADBoBgkqhkiG9w0BBwEwHgYJYIZIAWUDBAEuMBEEDD74yQwuYcDiZ8bZGAIBEIA7Y2O5W3MazOhvVD%2BaKvD87vSUe%2BFwdHnyVWiJ50raVhGVkZYdP7ikngKKXPPZCLd9JPN0LUjAQJe7500AB2F3cy1rbXMAS2Fybjphd3M6a21zOmV1LXdlc3QtMTo3MDk1ODc4MzUyNDM6a2V5LzQ2MzBjZTZiLTAwYzMtNGRlMi04NzdiLTYyN2UyMDYwZTVjYwC4AQICAHi9bVMAkme4qVQX1fQHo6ePw3H40A7cGfz7yrmSfBWMXgEb7mRDP9ZxE%2FBLoXxfqfyPAAAAfjB8BgkqhkiG9w0BBwagbzBtAgEAMGgGCSqGSIb3DQEHATAeBglghkgBZQMEAS4wEQQMsNbtS9OvddCp4Ko5AgEQgDv7zzeNZ%2F7C5PGu5QYqi8xMSF2bzOeArMAWknErH6kHO6SIKcLRslgYB6jd824UuHUjfE%2Bos3kpfO2XrQAHYXdzLWttcwBLYXJuOmF3czprbXM6dXMtZWFzdC0xOjcwOTU4NzgzNTI0MzprZXkvNmMxMjBiYTAtNGNkNS00OTg1LWI4MmUtNDBhMDQ5NTJjYzU3ALgBAgIAeDYASx0XCjkny4iLV6vz%2BKtEGSGT6kdt0QRpkn6D%2FlVEAe00cNrsqABdwWzTe4oOGzMAAAB%2BMHwGCSqGSIb3DQEHBqBvMG0CAQAwaAYJKoZIhvcNAQcBMB4GCWCGSAFlAwQBLjARBAxhiWVCJfriBa5gd3ICARCAO%2FOG9kUgwCARrfvcr%2BdihYLewfGnSJxydW3rOTa%2BG0ZPNa51a3GBlnbdYlf3SLu9bl1aum5PY0N81Q6lAgAAAAAMAAAQAAAAAAAAAAAAAAAAAIPzC7C01R%2F%2Bfb62iFzo6uf%2F%2F%2F%2F%2FAAAAAQAAAAAAAAAAAAAAAQAAADJJ2DF%2F2t3UdUceBHTUXYZ0VEhgoeTJcjvvNX42PVpyoe7%2BG0qv75ZJxQ%2BLSBnePIrS4SFkXutd8Y%2B%2FyHUyscg%2Frl4%3D&product=jira&product=confluence).
2. Open any Jira space, click the **Hurdle** tab along the top of the space, confirm your target project, and click **Load the demo portfolio**. Hurdle loads illustrative public acquisitions built from filings: **Broadcom / VMware (`AVGO-VMW`)**, **Pfizer / Seagen (`PFE-SGEN`)**, **Microsoft / Activision Blizzard (`MSFT-ATVI`)**, and **Novo Holdings / Catalent (`NOVO-CTLT`)**.
3. Open **Microsoft / Activision Blizzard (`MSFT-ATVI`)** (Blocked by a flagged UK CMA diligence ticket), click its Jira ticket link, and move it to **Done**. Hurdle's zero-setup guard returns it to its previous status and comments with the exact blocking reason.
4. Open **Broadcom / VMware (`AVGO-VMW`)** to inspect acquirer NPV, Deal IRR vs hurdle, Year-3 ROIC, input source badges, and plain-English breakevens. Switch to **Scenarios** and test **2022 Rate Hike Cycle** or **Regulatory Remedy**.
5. Click **Ask Hurdle in Rovo** to ask *"What would it take to clear Microsoft / Activision Blizzard?"*, or click **New deal** to test `.xlsx`/`.csv` import with [Hurdle-Deal-Template.xlsx](assets/templates/Hurdle-Deal-Template.xlsx).
6. Click **Reset demo** to delete every seeded issue, page, and storage record cleanly without touching anything else on your site. If you add your own deal first, **Load the demo portfolio** remains available in the portfolio header, and any individual deal can be removed with its **Delete** action.

## Connect your MCP client

1. In Atlassian Administration, open **Apps > Sites > your site > Connected apps > Hurdle** and turn on **Expose tools to MCP-compatible apps**.
2. Copy Hurdle's Forge MCP URL: `https://mcp.atlassian.com/forge/86ef8c82-251e-4857-95fa-67837e29e99b`.
3. Add it to your MCP client over Streamable HTTP (for example: `claude mcp add --transport http hurdle https://mcp.atlassian.com/forge/86ef8c82-251e-4857-95fa-67837e29e99b`).
4. Sign in with your Atlassian account via OAuth when prompted.
5. Call any Hurdle tool (`list_theses`, `get_thesis_state`, `check_ic_gate`, `path_to_clear`, `biggest_risk`, `run_macro_shock`, `create_diligence_task`, `draft_ic_summary`).

## Permissions and Scopes

Hurdle requests 8 minimal Forge scopes and zero external egress:

- `storage:app`: Store deal models, simulation snapshots, saved import mappings, and audit logs in tenant-scoped Forge storage.
- `read:jira-work`: Read linked diligence ticket states, workflow transitions, and `.xlsx`/`.csv` ticket attachments.
- `write:jira-work`: Write JQL entity properties (`hurdleGate`, `hurdleChance`, `hurdleBlockers`), post gate comments, create diligence tasks, and perform zero-setup auto-revert transitions.
- `read:page:confluence`, `write:page:confluence`, `delete:page:confluence`, `read:space:confluence`, `write:comment:confluence` (optional): Read Confluence assumption tables, render the live macro, post gate notes as footer comments, write optional Confluence decision records, and delete seeded demo pages cleanly on reset.

## Privacy, Uninstall, and Data Deletion

- **Zero personal data stored:** Hurdle does not persist Atlassian `accountId` strings, email addresses, or user display names in Forge storage. Audit history uses non-personal role references (`Committee reviewer`, `Analyst`, `Jira automation`, `Rovo assistant`).
- **Clean demo reset:** Click **Reset demo** inside Hurdle to remove every seeded Jira ticket, Confluence memo, Confluence decision record, and Forge storage partition without touching unrelated work on your site.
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
