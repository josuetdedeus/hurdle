# Hurdle v6: credibility pass (independent review of v5)

An independent reviewer checked v5 on production (3.0.0) and in the repo. A lot of the v5 work is real and good: the 12 deals, Load demo / Delete deal, the strict "not found" in Rovo tools, the asUser reads, the cost-synergy fix and the FX fix are all in place. But the v5 self-scores (8 to 9+) are too generous. The issues below would still be caught by a finance judge in minutes. Fix all of them with the same rules as before: tracker rows in `qa/FIX_TRACKER.md`, a test where testable, before and after proof in `qa/v6-proof/`, development first, then production. No em dashes, plain words, never invent sources.

## V6-1: The gate says no to almost everything

On production the portfolio shows **1 Clears, 0 At risk, 11 Blocked**. Deals that closed and are widely seen as working are blocked: Mars / Kellanova (55%), Cisco / Splunk (28%), Microsoft / Activision (95% chance, blocked by a ticket), and several show downside cases of -70% to -98%. A tool that blocks 11 of 12 real deals looks uncalibrated, and the "5 / 5 warned before bad outcome" headline means little when nearly every deal is blocked.

- Find out **why** before changing anything. For each deal, break down the chance of clearing and the downside case by driver: which ranges, correlations, tail settings or rules push it into Blocked? Write the analysis to `qa/v6-proof/V6-1/calibration.md`.
- Check the uncertainty ranges against real evidence of how much those inputs actually vary (for example the dispersion of analyst forecasts, historical volatility of growth and margins by industry from Damodaran's data, and actual forecast errors in announced deals). Ranges must be sourced, not guessed.
- Check whether a 5% worst-case average no worse than -25% of price paid, with fat tails, is a standard a real committee would use. Find published practice and set the default rules from it.
- **Do not tune to the outcomes.** Decide and document the method and rules first (write them in METHODOLOGY.md with sources), then run all 12 deals and report whatever comes out. A balanced, explainable spread of Clears / At risk / Blocked is the expected result of a well-calibrated tool, but the outcome must come from the method, not the other way round.

## V6-2: Hindsight in the backtest

The backtest says it uses no hindsight, but some diligence tickets are flagged at the announcement date for events that happened much later:
- Adobe / Figma (announced 2022-09-15): a critical flagged ticket "Assess UK CMA and EC Phase 2 antitrust risk". The CMA Phase 2 review came later.
- Microsoft / Activision (announced 2022-01-18): a critical flagged ticket about the "Ubisoft streaming rights carve-out", which was agreed in August 2023. A verified ticket about the 10-year PlayStation parity deal is also from much later.

Check every ticket and input of all 12 deals for this.
- At the announcement date, a ticket may only reflect what was publicly known then. Antitrust risk that was openly discussed at announcement can be an open ticket under review, not a flagged critical blocker.
- Then add a **timeline replay** to the backtest: each deal steps through its real public dates (announcement, regulator actions, price changes, close or termination, write-down), with tickets changing state on the date the event actually happened. Show the gate at each date. This proves when Hurdle would have warned, honestly.
- Recompute the backtest summary from the corrected data and show the full picture: blocked deals that later failed, blocked deals that later worked, cleared deals in each group, and too-early-to-call cases.

## V6-3: Impossible and broken numbers

- Nippon Steel / U.S. Steel shows a downside case of **-137.1%**, a loss bigger than the price paid. Find the cause (negative standalone value, FX, debt or a formula) and fix it. Add a test that no deal can show a result outside what is economically possible, or that the app explains it if a negative value is genuinely implied.
- The "Primary reason" column shows broken text: "Assess UK CMA and flagged" (Adobe / Figma). Write proper plain sentences for every reason, for example "UK and EU antitrust review flagged".
- Check every number shown on every screen for all 12 deals for similar problems.

## V6-4: The Rovo and MCP transcripts are not live

`qa/rovo-transcript.md` says it was recorded "against production v3.0.0 action handlers (`src/rovo/actions.ts`)". That means the tool functions were called directly, not the live Rovo agent. Judges will read it as a live Rovo chat.
- Record a real Rovo session on production in the browser: at least 12 questions across the deals, including an unknown deal and a refusal, with the agent's actual written answers and screenshots in `qa/v6-proof/V6-4/`.
- Record a real MCP session from an actual MCP client signed in with OAuth (for example the MCP Inspector or a CLI client) calling all 9 tools on production, with the raw requests and responses.
- Label each file honestly: what was live, which client, which date. Keep the direct-handler run only as a clearly labelled "tool test log", if at all.

## V6-5: The Inspiration paragraph claims experience Josué hasn't confirmed

`submission/DEVPOST_SUBMISSION.md` says "whenever teams evaluated a deal... days before an investment committee vote...". Don't put words in his mouth. Replace it with a neutral, true version (he is a business student and finance research analyst who studies how deals are evaluated), and put the stronger personal wording in a comment for him to confirm.

## V6-6: Honest self-audit

Rerun `qa/T3_AUDIT_PROMPT.md` Parts A to C on the final production build and write `qa/T3_AUDIT_V6.md`. This time, for every score you give, list the single strongest objection a hostile reviewer would raise against it. Don't score above 8 on any line unless you can show that the objection has been answered with evidence.

## When you finish

Reply with: what you found in V6-1 and the new Clears / At risk / Blocked spread, the corrected backtest table, the tracker summary, and the new scorecard with objections. Don't make the video yet.
