# Hurdle

<p align="left">
  <img src="assets/logo.svg" alt="Hurdle logo" height="44" />
</p>

**Hurdle stops an acquisition deal from being approved in Jira while the numbers or due diligence say no, and tells the committee exactly what has to be true for it to pass.**

Built for **Codegeist 2026** (`Apps for Specialized Industries` · Bonus tracks: `Best Agents`, `Best Atlassian MCP`, `Best Marketplace Published App`). Verified **eligible for Runs on Atlassian** (100% serverless on Atlassian Forge, zero external data egress).

![Hurdle Cover](assets/devpost-cover.png)

---

## Why Hurdle Matters

Corporate development teams, fintech risk committees, and capital allocation boards track due diligence in Jira and write deal memos in Confluence, yet rely on static spreadsheets to decide whether to ship capital. When an exchange rate moves or a critical Jira diligence check gets flagged days before the committee vote, nobody re-runs the downside math in time.

Hurdle closes that gap natively inside Jira and Confluence:

1. **Enforced Jira Approval Blocking (`jira:workflowValidator`):** Physically stops moving a deal ticket to `Approved` or `Done` while Hurdle shows `Blocked`, returning the exact plain-English mathematical and diligence reason inside Jira. Supports both company-managed and team-managed workflows, passes non-deal tickets through untouched, and includes an audited committee override anchored to a single snapshot hash.
2. **"What Has to Be True" Breakevens:** Runs 5,000 Cholesky-correlated Multivariate Student-t (`df = 5`) scenarios inside Forge (~75ms) and solves exact single-driver failure thresholds via Common Random Numbers bisection (e.g., *"Deal fails if USD/MYR rises above 4.73"*).
3. **Live Jira-to-Variance Coupling (`avi:jira:updated:issue`):** Flagging any bound Jira diligence ticket widens that driver's uncertainty range `2.0x`, updates indexed JQL properties (`hurdleGate = "Blocked"`), and posts plain-English gate notes on the Jira ticket and as Confluence footer comments (never overwriting the analyst's memo body).
4. **Changes Since Last Committee Review & Verified SHA-256 History:** Auto-tags committee review baselines when a deal enters review and shows exact input, ticket, probability, and tail-risk deltas since the previous meeting.
5. **Engine-Backed Rovo Deal Assistant & Atlassian Forge MCP Server:** Answers *"What would it take to clear this deal?"*, *"What is the biggest risk right now?"*, and drafts Investment Committee summaries citing exact snapshot numbers across 8 shared tools.

---

## Architecture

![Hurdle Architecture](assets/architecture-diagram.png)

### How It Works

![How Hurdle Works](assets/how-it-works.png)

---

## Product Walkthrough

| Portfolio Gate View (Light) | Deal Overview & Breakevens (Light) |
| :---: | :---: |
| ![Portfolio](assets/gallery/01-portfolio-view-light.png) | ![Deal Overview](assets/gallery/02-deal-overview-light.png) |

| Enforced Approval Blocking (Dark) | Rovo Assistant, Review Diff & Confluence Macro |
| :---: | :---: |
| ![Blocking Dark](assets/gallery/03-approval-blocking-dark.png) | ![Rovo & Confluence](assets/gallery/04-rovo-diff-confluence.png) |

---

## Judge Testing Guide (Under 5 Minutes)

1. **Install Hurdle** via the Production Installation Link on any Jira Cloud site (Confluence optional; works cleanly on Jira-only sites).
2. **Open Jira -> Any Project -> Hurdle (left sidebar)** and click **Seed 3-deal portfolio demo**.
   - Seeds 3 cross-border acquisition deals across all 3 gate states: **Meridian Healthcare Malaysia (`MHM-ACQ`, Clears hurdle)**, **Harborline Cold Logistics MY (`HCL-ACQ`, At risk)**, and **Surya Diagnostics ASEAN (`SDA-ACQ`, Blocked)**, plus a linked Confluence memo when Confluence is present.
3. **Inspect Native JQL:** Click **Open blocked deals in Jira** (`hurdleGate = "Blocked"`).
4. **Inspect "What has to be true" & Scenarios:** Open `MHM-ACQ`, inspect the hero outcome curve and breakeven table, toggle **Show the math** to see the correlated Student-t vs independent normal tail comparison, then open **Scenarios** and click **MYR -6%** or **Macro combo**.
5. **Test Real Jira Workflow Blocking (Optional 30s setup):** Click **Setup steps** in the Portfolio view, add **Hurdle Approval Gate** to your transition into `Done` / `Approved`, then try moving `SDA-ACQ` to `Done` to see Jira block the approval.
6. **Test Live Diligence Trigger:** Open any linked Jira diligence ticket on `MHM-ACQ`, add label `flagged` (or Jira's **Add flag**), and return to Hurdle to see `MHM-ACQ` flip to **Blocked**, log a plain-English gate note, and update **Changes since last review**.
7. **Test Rovo / MCP:** Ask **Hurdle Deal Assistant** in Rovo *"What would it take to clear SDA-ACQ?"* or connect an MCP client to `Hurdle Risk Engine`.
8. **Clean Reset:** Click **Reset demo** to delete all seeded issues, memo pages, and storage.

---

## Local Development & Verification

Requires Node.js 22 or 24 and Atlassian Forge CLI 16+.

```powershell
# Install dependencies
npm install
npm --prefix static/hurdle-ui install

# Build Custom UI (Atlassian Design System tokens + pure SVG)
npm run build:ui

# Type-check & run all 18 Vitest engine, backend, validator, and Rovo/MCP tests
npm run typecheck
npm test

# Static Forge validation & Runs on Atlassian eligibility
forge lint
forge eligibility -e production
```

## License

MIT
