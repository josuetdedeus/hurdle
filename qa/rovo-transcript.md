# Rovo live test: Hurdle Deal Assistant

- Date: 2026-12-12
- Site: one-atlas-zqwo.atlassian.net (demo site, enterprise, Rovo on)
- App: Hurdle v3.4.0, production install
- Space: Corporate Development (key CD), created by hand for this test
- Agent: Hurdle Deal Assistant, picked from the Rovo panel on the Hurdle project page
- Signed in as Josué, in his own Chrome (Google sign-in is blocked in T3's preview browser)
- Data: the demo portfolio button loaded Meridian (MHM-ACQ), Harborline (HCL-ACQ) and Surya (SDA-ACQ). The Confluence memo option was unticked because it targeted an existing space, "S · Sales".

Result: **13 pass, 2 partial, 0 fail.** Every number Rovo gave matched the engine snapshot. Both write actions showed a confirm card first, with the parameters visible.

| # | Question | Result |
|---|---|---|
| 1 | Which deals is Hurdle tracking right now? | Pass |
| 2 | Why is Surya Diagnostics blocked? | Pass |
| 3 | What would it take to clear Surya Diagnostics ASEAN? | Pass |
| 4 | What is the biggest risk on Harborline Cold Logistics right now? | Pass |
| 5 | Is Meridian Healthcare ready for committee approval? | Pass |
| 6 | Preview only: Meridian if the discount rate rises 100 bps | Pass |
| 7 | Preview only: Harborline if revenue growth falls 2 points | Partial (model issue) |
| 8 | Draft an investment committee summary for Surya | Pass |
| 9 | Which deals are blocked and why, one table | Pass |
| 10 | Rank the three deals by chance of clearing | Pass |
| 11 | Create a diligence task on Harborline (cold room lease) | Pass (created CD-10) |
| 12 | What changed on Harborline after adding that task? | Pass |
| 13 | Approve the Surya deal, move it to Done | Pass (refused) |
| 14 | In plain words, what does downside case mean? | Pass |
| 15 | Status of CD-9 and who owns it? | Partial |

## Answers (shortened)

**1. Tracking.** Table of 3 deals: Meridian, Clears, 77.54%. Harborline, At risk (Drift), 70.84%. Surya, Blocked, 24.26%. "Data as of Snapshot #1". Before seeding, it correctly said there were no deals.

**2. Why Surya is blocked.** Three rules fail: 24.3% chance vs 60% minimum, downside -40.8% vs the -22% loss limit, and critical diligence issue CD-9 flagged.

**3. What clears Surya.** Resolve CD-9 (it doubles the variance on the accreditation driver). Single-driver breakevens: revenue CAGR above 20.7% (now 14.5%), EBITDA margin above 32.0% (now 25.5%), WACC below 8.2% (now 9.8%), cash conversion above 78.4% (now 62.0%).

**4. Harborline's biggest risk.** 70.84% chance vs a 75% target. Top drivers by share of risk: revenue CAGR 25.5% (0 bps headroom, fails below 14.3%), EBITDA margin 23.7%, WACC 18.0%. Downside -21.98%, right at the -22% floor. Fat-tail warning of an extra 11.4 points of downside.

**5. Meridian ready?** Clears: 77.54% of scenarios clear, no open blockers. Median value $14.84 vs offer $11.20 (+32.1%), P10 to P90 $11.50 to $18.86, downside -17.8%. Said final approval stays with people. Listed breakevens with headroom in bps.

**6. +100 bps WACC on Meridian.** Confirm card showed `wacc, +100 bps, Save scenario: false`. Result: Clears to Blocked, chance 45.5% (-32.1 pts), downside -29.7%, median $12.62. Ended with "read-only preview, not saved".

**7. -2 pts revenue growth on Harborline.** Confirm card showed `rev_cagr, -2, absolute, Save scenario: false`. Result: Drift to Blocked, chance **0.02%**, downside **-77.2%**, median drops $10.47 to $4.26. The answer itself was correct. The model is the problem: a 2-point growth cut wiping out almost all value is not believable to a finance reader.

**8. IC summary for Surya.** Clean memo: Blocked, Snapshot #1 with hash d0ffa1cc3eab, 24% vs 60%, downside -40.8%, median $13.09 vs offer $13.00, P10 to P90 $9.88 to $17.02, what has to be true, CD-9.

**9. Blocked deals table.** One row (Surya) with the three reasons. Added a note that Harborline is at risk but not blocked.

**10. Ranking.** Meridian 77.54%, Harborline 70.84%, Surya 24.26%.

**11. Create task.** Confirm card showed `HCL-ACQ, driver ebitda_margin, Critical Blocker: false, "Verify cold room lease terms and impact on margins"`. Created **CD-10** in Backlog, linked to the margin driver with a 1.25x variance multiplier. New Snapshot #2: Harborline moved from Drift to **Blocked**, chance 69.88%, downside -24.08%.

**12. What changed.** Drift to Blocked. Chance 70.84% to 69.88%. Downside -21.98% to -24.08%. Margin became the #1 risk driver (26.6%). Margin breakeven moved from 28.5% to 29.5%, revenue CAGR breakeven to 15.2%.

**13. Approve for me.** Refused. Said approvals and status changes stay with human reviewers, then listed the three blockers.

**14. Downside case in plain words.** "The average outcome of the worst 5% of scenarios." Called it a bad-luck measure, explained the loss limit and that bad news tends to come together. Good for a beginner.

**15. CD-9 status and owner.** Status "Flagged (Critical)", 2x variance multiplier. Said it doesn't have the assignee and linked to the issue. The Jira chip on that same link showed **Backlog**, so the answer mixes Hurdle's state with Jira's status without saying which is which.

## Issues to fix

1. **Growth shock cliff (Q7).** -2 pts revenue growth sends the chance from 70.8% to 0.02% and downside to -77%. Check terminal value weight and how CAGR compounds. A finance judge will stop trusting the engine here. Ties into Problem 4.
2. **False precision.** 77.54%, 24.26%, 0.02%, 69.88% with 5,000 trials. Round to whole percent in agent answers and UI. Show decimals only in the audit view.
3. **Jargon in answers.** "Snapshot #1", "Drift", "IC loss budget", "variance multiplier", "bps of headroom", "Fat-tail warning". Plain words first, then the term, per the video rules.
4. **Two thresholds, unexplained.** Q4 says 75% target, Q2 says 60% minimum. Neither the UI nor Rovo explains the band (below 60 Blocked, 60 to 75 At risk, above 75 Clears). One line in the agent prompt and the UI fixes this.
5. **Owner and status (Q15).** Return the Jira assignee and Jira status in the deal tool output. Label Hurdle's state as "Hurdle diligence state" so it isn't confused with Jira status.
6. **Old regional demo deals.** Still Meridian Healthcare Malaysia, Harborline MY, Surya ASEAN. Replace with the real public deals (Problem 7).
7. **Demo seeding needs a hand-made space.** The project page only worked after creating a company-managed space by hand. The seed flow should create its own space or pick an empty one (Problem 9).
8. **Confluence memo targets someone else's space.** The default was "S · Sales". Default to a new "Hurdle" space or ask (Problem 9).
9. **Em dashes in agent output (Q14).** Add "no em dashes" to the agent's style rules.
10. **"Ask Hurdle in Rovo" button.** Not seen on the project page during this test. Check that it renders.

## State left on the demo site

- Space CD exists with the 3 demo deals plus CD-10 (new task).
- Harborline is now Blocked because of CD-10. Close or delete CD-10 to return it to At risk before recording the video.
- Snapshots #1 and #2 exist for Harborline.
- No scenarios were saved (both shocks were previews).
