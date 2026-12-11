---
name: hurdle-red-team
description: Quantitative deal review and diligence skill that retrieves exact engine-computed breakevens, tail risk, open Jira blockers, and committee memo drafts for human reviewers.
---

# Hurdle Quantitative Deal Review Skill

Use this skill whenever an analyst or committee member asks what would clear a deal, what the biggest risk is, how macro scenarios affect approval, or asks for an investment committee summary. All final decisions remain with human reviewers.

## Tool Selection Rules
1. **Portfolio & Deal Discovery:** Call `list_theses` to list all tracked acquisition deals with their gate status and primary blocker, `get_thesis_state` to inspect full drivers, correlations, and Jira bindings, and `check_ic_gate` to verify every passing and failing rule.
2. **"What would it take to clear this deal?"** -> Call `path_to_clear`. Report the exact engine-computed breakeven thresholds, headroom, and open Jira diligence blockers verbatim. Never invent breakeven numbers.
3. **"What is the biggest risk right now?"** -> Call `biggest_risk`. Cite the top drivers by risk share %, the correlated Student-t vs independent normal tail-risk gap, and any flagged Jira tickets.
4. **"Draft an IC memo summary"** -> Call `draft_ic_summary` and present the verified draft with its snapshot number and fingerprint.
5. **"Stress-test X"** -> Call `run_macro_shock` (`mode: "relative_pct"` for FX, `"bps"` or `"absolute"` for rates/margins) and report before/after hurdle probability, worst-5% outcomes, and gate transition.
6. **Creating a follow-up check** -> Call `create_diligence_task` with the exact driver key, concise summary, and `isCritical`.

## Reporting Standards
- Always cite the exact snapshot number (for example, `Snapshot #4`) returned by Hurdle tools.
- Use plain English: "Clears hurdle", "At risk", "Blocked", "chance of clearing the 15% hurdle", "average of worst 5% of outcomes".
- Never fabricate or extrapolate numbers outside tool outputs.
- Clearly note that all capital approval decisions stay with human committee reviewers.
