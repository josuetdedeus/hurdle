# Hurdle — Devpost Submission Copy (Codegeist 2026)

Use this copy directly in the Codegeist 2026 submission form (`codegeist2026.devpost.com`). Plain, concrete, and verified against Hurdle v3.0.

---

## Project Title
**Hurdle**

## Tagline (One Sentence)
Hurdle stops an acquisition deal from being approved in Jira while the numbers or due diligence say no, and tells the committee exactly what has to be true for it to pass.

## Main Category
**Apps for Specialized Industries** (Finance: Corporate Development, M&A, and Capital Allocation Committees)

## Targeted Bonus Prizes
1. **Best Agents (Rovo):** Uses `rovo:agent` (`Hurdle Deal Assistant`), `rovo:skill` (`hurdle-audit-skill`), and 8 engine-backed `action` modules. Every Rovo answer cites the exact snapshot number and breakeven calculation computed by Hurdle's deterministic engine, never LLM-guessed math.
2. **Best Atlassian MCP:** Uses `rovo:mcp` (`Hurdle Risk Engine`) exposing the same 8 actions (`list_theses`, `get_thesis_state`, `check_ic_gate`, `path_to_clear`, `biggest_risk`, `draft_ic_summary`, `run_macro_shock`, `create_diligence_task`) as a native Atlassian Forge MCP server with zero outbound tenant egress.
3. **Best Marketplace Published App:** Review ticket submitted for Atlassian Marketplace (free Forge app, eligible for `Runs on Atlassian`). *(Insert review ticket link once submitted.)*

---

## What It Does
Corporate development teams, fintech risk committees, and enterprise capital allocation boards approve acquisitions using static memos while critical due-diligence tasks (insurer contract renewals, FX hedge audits, regulatory accreditations) live in Jira. When market rates move or a diligence ticket gets flagged before the committee vote, nobody re-runs the downside math in time.

Hurdle embeds an enforced quantitative approval gate natively into Jira and Confluence:
- **Real Jira Approval Blocking (`jira:workflowValidator`):** Physically stops a deal ticket from transitioning to `Approved` or `Done` whenever Hurdle shows `Blocked`, returning the exact plain-English reason inside Jira's transition dialog. Works across both company-managed and team-managed workflows, passes non-deal tickets through untouched, and supports an audited committee override anchored to a single snapshot hash.
- **Live Jira Diligence Coupling (`avi:jira:updated:issue`):** Each financial driver links directly to Jira due-diligence tickets. Flagging a ticket (via Jira's native Impediment flag or label) automatically widens that driver's uncertainty range 2x, re-runs the 5,000-trial simulation, updates indexed JQL properties (`hurdleGate = "Blocked"`), and posts plain-English gate notes to the Jira deal ticket and as Confluence footer comments (without overwriting the analyst's memo body).
- **Correlated Fat-Tailed Simulation & "What Has to Be True" Breakevens:** Runs 5,000 Cholesky-correlated Multivariate Student-t (`df = 5`) scenarios inside Forge Node.js 24 (~75ms) with a deterministic seeded PRNG (`Mulberry32`). Uses Common Random Numbers and bisection to state exact failure thresholds in plain English (for example: *"Deal fails if USD/MYR rises above 4.73"*).
- **Changes Since Last Committee Review & SHA-256 History:** Auto-tags committee review baselines when a deal enters review and shows exact driver, Jira ticket, hurdle probability, and tail-risk deltas since the last meeting, backed by a verifiable SHA-256 snapshot chain.
- **Confluence Live Macro (`macro`):** Renders the live gate card inside any Confluence deal memo while keeping the memo text completely untouched.
- **Rovo Deal Assistant & Forge MCP Server:** Answers *"What would it take to clear this deal?"*, *"What is the biggest risk right now?"*, and drafts Investment Committee summaries using verified engine outputs.

---

## How It Uses Atlassian Forge
Hurdle runs 100% serverlessly on Atlassian Forge (`nodejs24.x`, `arm64`) with **zero external network egress** (verified eligible for **Runs on Atlassian** via `forge eligibility -e production`):
- **Forge Modules Used (11 module types):** `jira:projectPage`, `jira:issuePanel`, `jira:issueContext`, `jira:workflowValidator`, `jira:entityProperty`, `macro` (Confluence), `confluence:contentBylineItem`, `trigger` (`avi:jira:updated:issue`), `rovo:agent`, `rovo:skill`, `rovo:mcp`, and 8 `action` modules.
- **Forge Storage (`@forge/kvs`):** Partitioned keys (`index:theses`, `thesis:{id}:meta`, `thesis:{id}:graph`, `thesis:{id}:latest`, `thesis:{id}:audit`, O(1) `map:issue:*` and `map:page:*`, plus `meta:validator:heartbeat`) guarded under 220 KiB per key. Workflow enforcement reads KVS directly so users cannot bypass the gate by editing issue properties.
- **Atlassian Design System UI:** Built with `@atlaskit/tokens` and `@forge/bridge` (`view.theme.enable()`, `router.open()`) for native Jira light and dark mode parity across all embedded surfaces.

---

## Judge Testing Instructions (Under 5 Minutes)

1. **Install Hurdle** using the Production Installation Link on any Jira Cloud site (Confluence optional; works cleanly on Jira-only sites too).
2. **Open Jira -> Any Project -> Hurdle (left sidebar)** and click **Seed 3-deal portfolio demo**.
   - Hurdle discovers your project automatically and seeds 3 acquisition deals across all 3 states: **Meridian Healthcare Malaysia** (`Clears hurdle`), **Harborline Cold Logistics MY** (`At risk`), and **Surya Diagnostics ASEAN** (`Blocked`), plus a linked Confluence IC memo if Confluence is installed.
3. **Test Portfolio & Native JQL:** Click **Open blocked deals in Jira** to verify `hurdleGate = "Blocked"` finds the blocked acquisition ticket natively.
4. **Explore "What has to be true" & Scenarios:** Open **Meridian Healthcare Malaysia (`MHM-ACQ`)**, inspect the hero outcome curve and breakeven table, expand **Show the math** to see the correlated Student-t vs naive normal tail gap, then open the **Scenarios** tab and click **MYR -6%** or **Macro combo** to watch the curve and gate flip live.
5. **Test Real Jira Workflow Blocking (Optional 30-Second Setup):** Click **Setup steps** in the Portfolio view, add **Hurdle Approval Gate** to your project's transition into `Done`/`Approved`, then try moving the blocked deal (`SDA-ACQ`) to `Done` — Jira stops the transition with the exact mathematical and diligence explanation.
6. **Test Live Diligence Trigger:** Open any linked Jira diligence ticket on `MHM-ACQ` (such as the Insurer Panel check), add the label `flagged` (or Jira's native **Add flag**), and refresh Hurdle to see `MHM-ACQ` flip from **Clears hurdle** to **Blocked**, log a plain-English gate note on the deal ticket, and populate **Changes since last review**.
7. **Test Rovo or MCP:** Open **Atlassian Rovo**, choose **Hurdle Deal Assistant**, and ask *"What would it take to clear SDA-ACQ?"* (or connect an MCP client to `Hurdle Risk Engine`).
8. **Clean Reset:** Click **Reset demo** in the Portfolio view to delete all seeded demo issues, memo pages, and storage cleanly.
