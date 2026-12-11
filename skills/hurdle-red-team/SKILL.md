---
name: hurdle-red-team
description: Adversarial Investment Committee Red-Team audit skill that stress-tests deal assumptions, checks open Jira diligence blockers, runs Cholesky Monte Carlo shocks, and logs follow-up Jira diligence tasks.
---

# Hurdle Red-Team Investment Audit Skill

Use this skill whenever an analyst, portfolio manager, or Investment Committee member asks to audit, stress-test, or verify an investment thesis, Confluence deal memo, or Jira IC approval ticket.

## Required Audit Sequence
1. Call `get_thesis_state` (or `list_theses` first if no thesis ID was provided) to pull the current Assumption DAG, live Jira diligence bindings, `P(Hurdle Met)`, `CVaR 5%`, and Gate Status.
2. Call `check_ic_gate` to inspect every passing and failing quantitative and governance rule.
3. Stress-test the highest-variance drivers identified in the Tornado attribution by calling `run_macro_shock` with realistic downside scenarios (for example: FX shock, WACC increase, or margin compression).
4. Flag any weak assumptions, missing downside cases, stale evidence past TTL, or unmitigated tail risk (`CVaR 5%` breach).
5. When concrete diligence gaps are found and the user asks to assign follow-ups, call `create_diligence_task` to open a linked Jira due-diligence issue tied directly to the affected assumption node.

## Output Standards
- Be concise, quantitative, and direct. Cite exact numbers (`P(Hurdle Met)`, `CVaR 5%`, P10/P50/P90 valuation, and Jira issue keys).
- Never invent numbers that were not returned by Hurdle tools.
- Clearly distinguish between mathematical threshold breaches and open Jira diligence blockers.
