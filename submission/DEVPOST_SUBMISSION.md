# Hurdle Devpost Submission Copy (Codegeist 2026)

Ready-to-paste copy for `codegeist2026.devpost.com`.

## Project Title

Hurdle

## Tagline

Hurdle stops an acquisition deal from being approved in Jira while the numbers or due diligence say no, and shows the committee what has to be true for it to pass.

## Category

Apps for Specialized Industries

## Targeted Bonus Prizes

- **Best Agents (Rovo):** Uses `rovo:agent` (`Hurdle Deal Assistant`), `rovo:skill` (`hurdle-audit-skill`), and engine-backed Forge `action` modules. Every Rovo response cites deterministic figures and breakeven thresholds computed by the engine.
- **Best Atlassian MCP:** Uses `rovo:mcp` (`Hurdle Risk Engine`) exposing the same verified deal state, breakeven, shock, and diligence actions as a native Forge MCP server with zero external egress.

## Production Installation Link

https://developer.atlassian.com/console/install/86ef8c82-251e-4857-95fa-67837e29e99b?signature=AYABeN25nvSx1o7q53K9%2BbsdmzcAAAADAAdhd3Mta21zAEthcm46YXdzOmttczp1cy13ZXN0LTI6NzA5NTg3ODM1MjQzOmtleS83MDVlZDY3MC1mNTdjLTQxYjUtOWY5Yi1lM2YyZGNjMTQ2ZTcAuAECAQB4CxqLTo9l4lqXuFjNim1xJM%2Bp%2F3TVP9xHS2BrU5DRRucBCo55seSUadGVNFlBPIKWyQAAAH4wfAYJKoZIhvcNAQcGoG8wbQIBADBoBgkqhkiG9w0BBwEwHgYJYIZIAWUDBAEuMBEEDD74yQwuYcDiZ8bZGAIBEIA7Y2O5W3MazOhvVD%2BaKvD87vSUe%2BFwdHnyVWiJ50raVhGVkZYdP7ikngKKXPPZCLd9JPN0LUjAQJe7500AB2F3cy1rbXMAS2Fybjphd3M6a21zOmV1LXdlc3QtMTo3MDk1ODc4MzUyNDM6a2V5LzQ2MzBjZTZiLTAwYzMtNGRlMi04NzdiLTYyN2UyMDYwZTVjYwC4AQICAHi9bVMAkme4qVQX1fQHo6ePw3H40A7cGfz7yrmSfBWMXgEb7mRDP9ZxE%2FBLoXxfqfyPAAAAfjB8BgkqhkiG9w0BBwagbzBtAgEAMGgGCSqGSIb3DQEHATAeBglghkgBZQMEAS4wEQQMsNbtS9OvddCp4Ko5AgEQgDv7zzeNZ%2F7C5PGu5QYqi8xMSF2bzOeArMAWknErH6kHO6SIKcLRslgYB6jd824UuHUjfE%2Bos3kpfO2XrQAHYXdzLWttcwBLYXJuOmF3czprbXM6dXMtZWFzdC0xOjcwOTU4NzgzNTI0MzprZXkvNmMxMjBiYTAtNGNkNS00OTg1LWI4MmUtNDBhMDQ5NTJjYzU3ALgBAgIAeDYASx0XCjkny4iLV6vz%2BKtEGSGT6kdt0QRpkn6D%2FlVEAe00cNrsqABdwWzTe4oOGzMAAAB%2BMHwGCSqGSIb3DQEHBqBvMG0CAQAwaAYJKoZIhvcNAQcBMB4GCWCGSAFlAwQBLjARBAxhiWVCJfriBa5gd3ICARCAO%2FOG9kUgwCARrfvcr%2BdihYLewfGnSJxydW3rOTa%2BG0ZPNa51a3GBlnbdYlf3SLu9bl1aum5PY0N81Q6lAgAAAAAMAAAQAAAAAAAAAAAAAAAAAIPzC7C01R%2F%2Bfb62iFzo6uf%2F%2F%2F%2F%2FAAAAAQAAAAAAAAAAAAAAAQAAADJJ2DF%2F2t3UdUceBHTUXYZ0VEhgoeTJcjvvNX42PVpyoe7%2BG0qv75ZJxQ%2BLSBnePIrS4SFkXutd8Y%2B%2FyHUyscg%2Frl4%3D&product=jira&product=confluence

## What It Does

In corporate development, due diligence tasks live in Jira, the committee memo lives in Confluence, and the valuation model lives in a spreadsheet. Nothing connects the three. When a diligence finding or market shift changes the numbers days before a committee vote, the memo still reads green until someone remembers to re-run the model.

### Who It's For

- **Primary users:** Corporate development and M&A integration teams at software and technology companies that already run diligence in Jira and Confluence. Atlassian itself runs M&A this way: on the *M&A Science* podcast (*"Evolving Your M&A Integration Function"*), Atlassian's M&A integration lead Christina Amiry describes managing their diligence and integration work plan in Jira with Confluence pages linked to each workstream.
- **Secondary users:** Private equity value-creation teams and integration management offices whose deal workstreams already live in Jira.

Hurdle puts an enforced quantitative approval gate directly inside Jira and Confluence:

- **Jira workflow blocking (`jira:workflowValidator`):** Stops moving a deal ticket to Approved or Done while Hurdle shows Blocked, returning the exact mathematical and diligence reason inside Jira. Supports company-managed and team-managed workflows, lets non-deal tickets pass untouched, and allows a written committee override tied to the current audit hash. Any input or ticket change revokes the override automatically.
- **Live diligence coupling (`avi:jira:updated:issue`):** Each valuation driver links to Jira due-diligence tickets. Flagging a linked ticket widens that driver's uncertainty range, re-runs the downside model, updates native JQL properties (`hurdleGate = "Blocked"`), and posts plain-English gate notes on the Jira ticket and as Confluence footer comments without touching memo text.
- **Correlated fat-tail risk and breakevens:** Runs deterministic correlated Student-t scenarios inside Forge and solves the single-driver threshold where each assumption breaks the return hurdle (for example, "Deal fails if USD/MYR rises above 4.56").
- **Changes since last review and verified history:** Compares the current deal state against the previous committee review baseline and stores a hash-chained audit trail inside Forge storage.
- **Confluence live macro (`macro`):** Displays current gate status, key figures, and top breakeven conditions inside a Confluence memo while leaving analyst prose untouched.
- **Rovo Deal Assistant and Forge MCP server:** Answers what it takes to clear a deal, names the largest risk, and drafts committee summaries backed strictly by engine outputs.

## How It Uses Atlassian Forge

Hurdle runs serverlessly on Atlassian Forge (`nodejs24.x`, `arm64`) with zero external network egress and is eligible for Runs on Atlassian (`forge eligibility -e production`):

- **Modules:** `jira:projectPage`, `jira:issuePanel`, `jira:issueContext`, `jira:workflowValidator`, `jira:entityProperty`, `macro`, `confluence:contentBylineItem`, `trigger` (`avi:jira:updated:issue`), `rovo:agent`, `rovo:skill`, `rovo:mcp`, and `action`.
- **Storage (`@forge/kvs`):** Partitioned keys per deal (`meta`, `graph`, `latest`, `audit`, issue and page lookup maps, and validator heartbeat) kept under Forge storage limits. The workflow validator reads Forge storage directly so users cannot bypass approval checks by editing issue properties.
- **Custom UI:** Built with Atlassian Design System tokens (`@atlaskit/tokens`) and `@forge/bridge` (`view.theme.enable()`, `router.open()`) with self-hosted fonts and zero external asset requests.

## Testing Instructions

Takes under five minutes on any Jira Cloud site (Confluence is optional; Jira-only sites are fully supported):

- Install Hurdle via the production installation link above: https://developer.atlassian.com/console/install/86ef8c82-251e-4857-95fa-67837e29e99b?signature=AYABeN25nvSx1o7q53K9%2BbsdmzcAAAADAAdhd3Mta21zAEthcm46YXdzOmttczp1cy13ZXN0LTI6NzA5NTg3ODM1MjQzOmtleS83MDVlZDY3MC1mNTdjLTQxYjUtOWY5Yi1lM2YyZGNjMTQ2ZTcAuAECAQB4CxqLTo9l4lqXuFjNim1xJM%2Bp%2F3TVP9xHS2BrU5DRRucBCo55seSUadGVNFlBPIKWyQAAAH4wfAYJKoZIhvcNAQcGoG8wbQIBADBoBgkqhkiG9w0BBwEwHgYJYIZIAWUDBAEuMBEEDD74yQwuYcDiZ8bZGAIBEIA7Y2O5W3MazOhvVD%2BaKvD87vSUe%2BFwdHnyVWiJ50raVhGVkZYdP7ikngKKXPPZCLd9JPN0LUjAQJe7500AB2F3cy1rbXMAS2Fybjphd3M6a21zOmV1LXdlc3QtMTo3MDk1ODc4MzUyNDM6a2V5LzQ2MzBjZTZiLTAwYzMtNGRlMi04NzdiLTYyN2UyMDYwZTVjYwC4AQICAHi9bVMAkme4qVQX1fQHo6ePw3H40A7cGfz7yrmSfBWMXgEb7mRDP9ZxE%2FBLoXxfqfyPAAAAfjB8BgkqhkiG9w0BBwagbzBtAgEAMGgGCSqGSIb3DQEHATAeBglghkgBZQMEAS4wEQQMsNbtS9OvddCp4Ko5AgEQgDv7zzeNZ%2F7C5PGu5QYqi8xMSF2bzOeArMAWknErH6kHO6SIKcLRslgYB6jd824UuHUjfE%2Bos3kpfO2XrQAHYXdzLWttcwBLYXJuOmF3czprbXM6dXMtZWFzdC0xOjcwOTU4NzgzNTI0MzprZXkvNmMxMjBiYTAtNGNkNS00OTg1LWI4MmUtNDBhMDQ5NTJjYzU3ALgBAgIAeDYASx0XCjkny4iLV6vz%2BKtEGSGT6kdt0QRpkn6D%2FlVEAe00cNrsqABdwWzTe4oOGzMAAAB%2BMHwGCSqGSIb3DQEHBqBvMG0CAQAwaAYJKoZIhvcNAQcBMB4GCWCGSAFlAwQBLjARBAxhiWVCJfriBa5gd3ICARCAO%2FOG9kUgwCARrfvcr%2BdihYLewfGnSJxydW3rOTa%2BG0ZPNa51a3GBlnbdYlf3SLu9bl1aum5PY0N81Q6lAgAAAAAMAAAQAAAAAAAAAAAAAAAAAIPzC7C01R%2F%2Bfb62iFzo6uf%2F%2F%2F%2F%2FAAAAAQAAAAAAAAAAAAAAAQAAADJJ2DF%2F2t3UdUceBHTUXYZ0VEhgoeTJcjvvNX42PVpyoe7%2BG0qv75ZJxQ%2BLSBnePIrS4SFkXutd8Y%2B%2FyHUyscg%2Frl4%3D&product=jira&product=confluence
- Open any Jira project, click **Hurdle** in the left sidebar, and click **Load the demo portfolio**. Hurdle discovers your project and seeds three cross-border acquisition deals covering all three states: Meridian Healthcare Malaysia (Clears hurdle), Harborline Cold Logistics MY (At risk), and Surya Diagnostics ASEAN (Blocked), plus a linked Confluence memo when Confluence is present.
- Click **Blocked deals in Jira** to verify native JQL filtering (`hurdleGate = "Blocked"`).
- Open **Meridian Healthcare Malaysia** to view the outcome curve and breakeven thresholds. Expand **Show the math** to compare correlated fat-tail downside against an independent normal curve and verify the audit hash chain. Switch to **Scenarios** and click **MYR -6%** or **Macro combo** to watch the curve and gate flip live.
- Optional workflow blocking test: click **Workflow setup** in the portfolio view, add **Hurdle Approval Gate** to the transition into Done or Approved, then attempt to move Surya Diagnostics ASEAN to Done to see Jira block the transition with the exact reason.
- Optional live trigger test: open any linked diligence ticket on Meridian Healthcare Malaysia, add the `flagged` label (or Jira's Add flag), and return to Hurdle to see the deal flip to Blocked, log a plain-English gate note, and update **Changes since last review**.
- Optional Rovo and MCP test: open **Hurdle Deal Assistant** in Rovo and ask "What would it take to clear Surya Diagnostics ASEAN?" or connect an MCP client to `Hurdle Risk Engine`.
- Click **Reset demo** in the portfolio view to delete all seeded issues, pages, and storage cleanly.
