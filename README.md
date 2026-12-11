<p align="left">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="assets/brand/hurdle-brand-kit/svg/hurdle-lockup-mist.svg" />
    <source media="(prefers-color-scheme: light)" srcset="assets/brand/hurdle-brand-kit/svg/hurdle-lockup-deep.svg" />
    <img src="assets/brand/hurdle-brand-kit/svg/hurdle-lockup-deep.svg" alt="Hurdle" height="36" />
  </picture>
</p>

Hurdle stops an acquisition deal from being approved in Jira while the numbers or due diligence say no, and shows the committee what has to be true for it to pass.

Built for Codegeist 2026 in Apps for Specialized Industries (targeting Best Agents, Best Atlassian MCP, and Best Marketplace Published App). Eligible for Runs on Atlassian with zero external data egress.

![Hurdle deal approval gate inside Jira](assets/readme-hero.png)

## Why Hurdle matters

Deal teams track due diligence in Jira and write committee memos in Confluence, while the financial model sits in a static spreadsheet. When an exchange rate moves or a diligence ticket is flagged days before the vote, nobody re-runs the downside numbers in time.

Hurdle puts the check directly inside Jira and Confluence:

- **Enforced Jira approval gate:** A Jira workflow validator stops moving a deal ticket to Approved or Done while the gate is Blocked, returning the exact mathematical and diligence reason inside Jira. Non-deal issues pass untouched. Committees can record a written override tied to the current state, and any input or ticket change revokes it automatically.
- **What has to be true:** Runs correlated downside scenarios inside Forge and solves the breakeven threshold for each driver in plain English (for example, "Deal fails if USD/MYR rises above 4.56").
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

| Rovo Deal Assistant | Confluence memo status |
| :---: | :---: |
| ![Rovo answer](assets/submission/gallery/05-rovo-answer.png) | ![Confluence memo](assets/submission/gallery/06-confluence-memo.png) |

## Judge testing guide

Everything below takes under five minutes on any Jira Cloud site (Confluence is optional; Hurdle runs cleanly on Jira-only sites).

- Install Hurdle from the production installation link.
- Open any Jira project, choose **Hurdle** in the left sidebar, and click **Load the demo portfolio**. Hurdle discovers your project and seeds three cross-border acquisition deals across all three states: Meridian Healthcare Malaysia (Clears hurdle), Harborline Cold Logistics MY (At risk), and Surya Diagnostics ASEAN (Blocked), plus a linked Confluence memo when Confluence is available.
- Click **Blocked deals in Jira** to verify native JQL search (`hurdleGate = "Blocked"`).
- Open **Meridian Healthcare Malaysia** to review the outcome curve and breakeven table. Open **Show the math** to inspect correlated fat-tail risk versus an independent normal curve and verify the audit chain. Switch to **Scenarios** and click **MYR -6%** or **Macro combo** to watch the curve and gate flip live.
- Optional workflow check: click **Workflow setup** in the portfolio view, attach **Hurdle Approval Gate** to your transition into Done or Approved, then move Surya Diagnostics ASEAN to Done to see Jira block the transition with the exact reason.
- Optional live trigger check: open any linked diligence ticket on Meridian Healthcare Malaysia, add the `flagged` label (or Jira's Add flag), and return to Hurdle to see the deal flip to Blocked and update **Changes since last review**.
- Optional Rovo check: open **Hurdle Deal Assistant** in Rovo and ask "What would it take to clear Surya Diagnostics ASEAN?"
- Click **Reset demo** in the portfolio view to remove all seeded deals, tickets, and pages cleanly.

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
