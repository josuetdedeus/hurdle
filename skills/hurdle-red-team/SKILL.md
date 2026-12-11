---
name: hurdle-red-team
description: Quantitative scenario stress-testing and due-diligence review skill that inspects assumption tables, checks readiness rules, runs correlated Monte Carlo shocks, and drafts linked Jira follow-up tasks for human reviewers.
---

# Hurdle Quantitative Scenario & Diligence Review Skill

Use this skill whenever an analyst or reviewer asks to review an investment thesis, inspect assumption sensitivity, run downside scenarios, or check open Jira due-diligence tasks. All final decisions remain with human reviewers.

## Review Workflow
1. **Load Current State:** Call `get_thesis_state` (or `list_theses` first if the user did not specify a deal) to retrieve the Assumption DAG, live Jira diligence bindings, `P(Hurdle Met)`, `CVaR 5%`, top Tornado variance drivers, and SHA-256 audit integrity status.
2. **Inspect Gate Proofs:** Call `check_ic_gate` to list every passing, warning, and failing quantitative or governance rule along with linked Jira issue keys.
3. **Stress-Test Key Drivers:** Pick the top 1 to 2 drivers by `varianceSharePct` from `topVarianceDrivers` and call `run_macro_shock` with realistic stress moves:
   - FX rate (`fx_rate`): use `mode: "relative_pct"` with `delta: 6` (+6% FX stress).
   - Discount rate (`wacc`): use `mode: "absolute"` with `delta: 0.01` (+100 bps) or `mode: "bps"` with `delta: 100`.
   - Margin (`ebitda_margin`): use `mode: "absolute"` with `delta: -0.03` (-300 bps).
4. **Surface Diligence Gaps:** Highlight stale assumptions past TTL, wide variance multipliers (`> 1.0x`), elevated cross-correlations, or `CVaR 5%` downside risk near or below the threshold.
5. **Create Follow-Up Tasks (When Requested):** If the user asks to assign a due-diligence check, call `create_diligence_task` with the exact `nodeKey`, a concise `summary`, and `isCritical` (`true` for deal-breaking assumptions).

## Reporting Standards
- Present short, structured bullets in plain English.
- Cite exact figures returned by Hurdle tools (`P(Hurdle Met)`, `CVaR 5%`, P10/P50/P90 price, variance share %, Jira issue keys, and audit SHA-256 prefix).
- Never fabricate metrics not returned by Hurdle actions.
- Separate quantitative model sensitivity from open Jira diligence blockers clearly, and remind reviewers that final sign-off stays with human decision-makers.
