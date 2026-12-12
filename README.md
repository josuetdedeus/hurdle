<p align="left">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="assets/brand/hurdle-brand-kit/svg/hurdle-lockup-mist.svg" />
    <source media="(prefers-color-scheme: light)" srcset="assets/brand/hurdle-brand-kit/svg/hurdle-lockup-deep.svg" />
    <img src="assets/brand/hurdle-brand-kit/svg/hurdle-lockup-deep.svg" alt="Hurdle" height="36" />
  </picture>
</p>

Hurdle stops an acquisition deal from being approved in Jira while the numbers or due diligence say no, and shows the committee what has to be true for it to pass.

Built for Codegeist 2026 in Apps for Specialized Industries (targeting Best Agents and Best Atlassian MCP). Eligible for Runs on Atlassian with zero external data egress.

![Hurdle deal approval gate inside Jira](assets/readme-hero.png)

## Why Hurdle matters

In corporate development, due diligence tasks live in Jira, the committee memo lives in Confluence, and the financial model lives in a spreadsheet. Nothing connects the three. When a diligence finding changes the numbers days before the committee vote, nobody re-runs the deal case before the approval goes through.

## Who it's for

- **Primary users:** Corporate development and M&A integration teams at software and technology companies that already run diligence workstreams in Jira and Confluence. Atlassian itself works this way: on the *M&A Science* podcast (*"Evolving Your M&A Integration Function"*), Atlassian's M&A integration lead Christina Amiry describes managing their diligence and integration work plan in Jira with Confluence pages linked to each workstream.
- **Secondary users:** Private equity value-creation teams and integration management offices whose deal execution and post-close tracking already live in Jira.

Hurdle puts the quantitative approval check directly inside the tools these teams already open every day:

- **Enforced Jira approval gate:** A Jira workflow validator stops moving a deal ticket to Approved or Done while the gate is Blocked, returning the exact mathematical and diligence reason inside Jira. Non-deal issues pass untouched. Committees can record a written override tied to the current state, and any input or ticket change revokes it automatically.
- **What has to be true:** Runs correlated downside scenarios inside Forge around acquirer M&A metrics (NPV to acquirer, Deal IRR vs hurdle rate, Year-3 ROIC vs WACC, synergy coverage, and optional EPS accretion/dilution) and solves the breakeven threshold for each driver in plain English. Industry defaults are grounded in Professor Aswath Damodaran's January 2026 NYU Stern datasets (bundled locally for zero external egress), and full equations live in [docs/METHODOLOGY.md](docs/METHODOLOGY.md).
- **Live diligence coupling:** Flagging a linked Jira due-diligence ticket widens that driver's uncertainty range, re-runs the model, updates native JQL properties (`hurdleGate = "Blocked"`), and posts a plain-English gate note on the Jira ticket and as a Confluence footer comment without altering memo text.
- **Changes since last review:** Compares the current deal state against the previous committee review baseline and keeps a verifiable hash-chained audit trail.
- **Rovo Deal Assistant and Forge MCP server:** Answers what it would take to clear a deal, identifies the biggest risk, and drafts committee summaries using computed engine figures.

## How it works

![How Hurdle works](assets/submission/how-it-works.png)

## Architecture

![Hurdle system architecture inside Atlassian Forge](assets/submission/architecture.png)

## Product tour

| Acquisition portfolio in Jira | Flagged diligence blocking approval |
| :---: | :---: |
| ![Portfolio](assets/submission/gallery/01-portfolio.png) | ![Flagged ticket blocking approval](assets/submission/gallery/02-flagged-ticket-blocking.png) |

| Outcome curve and breakevens | Live macro shock testing |
| :---: | :---: |
| ![What has to be true](assets/submission/gallery/03-what-has-to-be-true.png) | ![Shock re-running numbers](assets/submission/gallery/04-shock-reruns-numbers.png) |

| Confluence memo status |
| :---: |
| ![Confluence memo](assets/submission/gallery/06-confluence-memo.png) |

## Judge testing guide

Everything below takes under five minutes on any Jira Cloud site (Confluence is optional; Hurdle runs cleanly on Jira-only sites).

- Install Hurdle from the [production installation link](https://developer.atlassian.com/console/install/86ef8c82-251e-4857-95fa-67837e29e99b?signature=AYABeN25nvSx1o7q53K9%2BbsdmzcAAAADAAdhd3Mta21zAEthcm46YXdzOmttczp1cy13ZXN0LTI6NzA5NTg3ODM1MjQzOmtleS83MDVlZDY3MC1mNTdjLTQxYjUtOWY5Yi1lM2YyZGNjMTQ2ZTcAuAECAQB4CxqLTo9l4lqXuFjNim1xJM%2Bp%2F3TVP9xHS2BrU5DRRucBCo55seSUadGVNFlBPIKWyQAAAH4wfAYJKoZIhvcNAQcGoG8wbQIBADBoBgkqhkiG9w0BBwEwHgYJYIZIAWUDBAEuMBEEDD74yQwuYcDiZ8bZGAIBEIA7Y2O5W3MazOhvVD%2BaKvD87vSUe%2BFwdHnyVWiJ50raVhGVkZYdP7ikngKKXPPZCLd9JPN0LUjAQJe7500AB2F3cy1rbXMAS2Fybjphd3M6a21zOmV1LXdlc3QtMTo3MDk1ODc4MzUyNDM6a2V5LzQ2MzBjZTZiLTAwYzMtNGRlMi04NzdiLTYyN2UyMDYwZTVjYwC4AQICAHi9bVMAkme4qVQX1fQHo6ePw3H40A7cGfz7yrmSfBWMXgEb7mRDP9ZxE%2FBLoXxfqfyPAAAAfjB8BgkqhkiG9w0BBwagbzBtAgEAMGgGCSqGSIb3DQEHATAeBglghkgBZQMEAS4wEQQMsNbtS9OvddCp4Ko5AgEQgDv7zzeNZ%2F7C5PGu5QYqi8xMSF2bzOeArMAWknErH6kHO6SIKcLRslgYB6jd824UuHUjfE%2Bos3kpfO2XrQAHYXdzLWttcwBLYXJuOmF3czprbXM6dXMtZWFzdC0xOjcwOTU4NzgzNTI0MzprZXkvNmMxMjBiYTAtNGNkNS00OTg1LWI4MmUtNDBhMDQ5NTJjYzU3ALgBAgIAeDYASx0XCjkny4iLV6vz%2BKtEGSGT6kdt0QRpkn6D%2FlVEAe00cNrsqABdwWzTe4oOGzMAAAB%2BMHwGCSqGSIb3DQEHBqBvMG0CAQAwaAYJKoZIhvcNAQcBMB4GCWCGSAFlAwQBLjARBAxhiWVCJfriBa5gd3ICARCAO%2FOG9kUgwCARrfvcr%2BdihYLewfGnSJxydW3rOTa%2BG0ZPNa51a3GBlnbdYlf3SLu9bl1aum5PY0N81Q6lAgAAAAAMAAAQAAAAAAAAAAAAAAAAAIPzC7C01R%2F%2Bfb62iFzo6uf%2F%2F%2F%2F%2FAAAAAQAAAAAAAAAAAAAAAQAAADJJ2DF%2F2t3UdUceBHTUXYZ0VEhgoeTJcjvvNX42PVpyoe7%2BG0qv75ZJxQ%2BLSBnePIrS4SFkXutd8Y%2B%2FyHUyscg%2Frl4%3D&product=jira&product=confluence).
- Open any Jira project, choose **Hurdle** in the left sidebar, and click **Load the demo portfolio**. Hurdle discovers your project and seeds three cross-border acquisition deals across all three states: Meridian Healthcare Malaysia (Clears hurdle), Harborline Cold Logistics MY (At risk), and Surya Diagnostics ASEAN (Blocked), plus a linked Confluence memo when Confluence is available.
- Click **Blocked deals in Jira** to verify native JQL search (`hurdleGate = "Blocked"`).
- Open **Meridian Healthcare Malaysia** to review the outcome curve and breakeven table. Open **Show the math** to inspect correlated fat-tail risk versus an independent normal curve and verify the audit chain. Switch to **Scenarios** and click **MYR -6%** or **Macro combo** to watch the curve and gate flip live.
- Optional workflow check: click **Workflow setup** in the portfolio view, attach **Hurdle Approval Gate** to your transition into Done or Approved, then move Surya Diagnostics ASEAN to Done to see Jira block the transition with the exact reason.
- Optional live trigger check: open any linked diligence ticket on Meridian Healthcare Malaysia, add the `flagged` label (or Jira's Add flag), and return to Hurdle to see the deal flip to Blocked and update **Changes since last review**.
- Optional Rovo check: open **Hurdle Deal Assistant** in Rovo and ask "What would it take to clear Surya Diagnostics ASEAN?"
- Click **Reset demo** in the portfolio view to remove all seeded deals, tickets, and pages cleanly.

## Connect your MCP client

1. In Atlassian Administration, open **Apps > Sites > your site > Connected apps > Hurdle** and turn on **Expose tools to MCP-compatible apps**.
2. Copy Hurdle's Forge MCP URL: `https://mcp.atlassian.com/forge/86ef8c82-251e-4857-95fa-67837e29e99b`.
3. Add it to your MCP client over Streamable HTTP (for example: `claude mcp add --transport http hurdle https://mcp.atlassian.com/forge/86ef8c82-251e-4857-95fa-67837e29e99b`).
4. Sign in with your Atlassian account via OAuth when prompted.
5. Call any Hurdle tool (`list_theses`, `get_thesis_state`, `check_ic_gate`, `path_to_clear`, `biggest_risk`, `run_macro_shock`, `create_diligence_task`, `draft_ic_summary`).

## Local development

Requires Node.js 22 or 24 and Atlassian Forge CLI 16 or newer.

```powershell
npm install
npm --prefix static/hurdle-ui install
npm run build:ui
npm run typecheck
npm test
forge lint
```

## License

MIT
