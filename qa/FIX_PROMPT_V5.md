# Hurdle v5: fix everything and reach the top 1 to 5 percent

Read these files fully before you change anything:
1. `qa/AUDIT_V4.md`: the combined audit and the **decisions** in section 4. The decisions are final.
2. `qa/T3_AUDIT.md`: your own audit, with findings F-01 to F-33, fix options and research.
3. `qa/t3-audit/`: your evidence, scripts and test spreadsheets. Reuse them as regression tests.

The goal: a judge, a finance professor, a corporate development head and a Forge security reviewer should each find **nothing** to fault. Treat this like a graduate project defence: every number sourced, every claim checkable, every screen and state polished, nothing that breaks in any click order.

## How to work

- **Keep a tracker.** Create `qa/FIX_TRACKER.md` before you start: one row per item (F-01 to F-33, C-1 to C-6, and every task below) with status, what changed, test added, and proof. Update it as you go, not at the end.
- **Proof or it isn't done.** For every item: reproduce it first, fix it, add an automated test that fails before and passes after (where the item is testable), deploy to development, re-check it live in the browser, and save before and after evidence in `qa/v5-proof/<item-id>/`. Never mark an item done without that.
- **Use the recommended fix option** from T3_AUDIT.md section 5, unless AUDIT_V4.md section 4 says otherwise. If you choose differently, write why in the tracker.
- **Don't break what works.** After each phase, run the full test suite, `npm run typecheck` (including the UI tests and preview, which are currently excluded), and `forge lint`, then redo the judge path in section 7 below on development. Fix any regression before moving on.
- **Commit at the end of each phase** with a clear message. Deploy to production only at the end of Phase 6, after the development checks pass.
- **Never invent** sources, numbers, quotes or people. If a number can't be verified from a primary source, label it "Analyst estimate" or "Assumption" and say why. Every source needs a working URL.
- Plain words in all user-facing text. No em dashes. Keep the existing brand (Signal identity, palette, Inter Tight, Geist).
- Don't stop early, and don't summarise before every phase is complete. If something truly can't be done, record why in the tracker and continue with the rest.

## Phase 1: Judge-breaking and security (all critical items)

- **F-01:** user-initiated reads run as the user (`asUser`); mutations (overrides, guard settings, reset, deal edits) check Jira project permissions first. Background triggers and the validator stay as the app. Test that a user without access to a restricted project gets a clear refusal.
- **F-02 and F-08:** "Load the demo portfolio" is always available when demo deals aren't loaded, whatever else exists. Add "Delete deal" with a confirm dialog. Reset and re-seed must find and remove every earlier demo ticket and page (use a reserved label), including legacy ones, and must never leave a deal pointing at a deleted ticket.
- **F-03:** an unknown or ambiguous deal returns "not found" plus the list of active deals, in every Rovo and MCP tool. Never fall back to another deal.
- **F-04:** add the Confluence delete scope, drop the unused comment scope, and surface any delete failure in the reset summary.
- **F-05:** fix the currency convention and apply currency only to the foreign-currency share of cash flows.
- **F-06:** delete the stale transcripts. They get re-recorded in Phase 6.
- **F-07:** spreadsheet import never crashes. It detects units (thousands, millions, billions, raw dollars), warns on formulas without cached values, checks ranges (negative price, discount rate below growth, margins above 100%, tax above 60%), and gives plain-English errors. All 10 files in `qa/t3-audit/spreadsheets/` must give a correct result or a clear warning.
- **F-17:** seeding and reset must finish well inside the Forge limit with 12 deals (Phase 4). Use bounded parallel batches or a background job with progress shown in the UI. Raise memory if needed and cap workbook size before buffering.
- **C-6 and the doc mismatches in F-27:** collapse the guard setup panel to one line by default. Make README, Devpost text and script match the real UI exactly: Hurdle is a **tab along the top of the Jira space**, and the button is "New deal".

## Phase 2: Integrity, reliability and finance method (all high items)

- **F-09:** actor stored as a fixed role list only. Fix "Unassigned saved as Assigned". The privacy policy must match exactly what is stored.
- **F-10:** the validator decides first and logs after; a logging failure can never allow a blocked deal. Respect the transition direction.
- **F-11:** make the audit chain safe under concurrent updates and size-safe. Prefer the smallest reliable change (one key per snapshot with a version check, or serialised processing through Forge async events). Migrate to Forge SQL only if that is clearly simpler and safer.
- **F-12:** "correlations off" draws independent tails, uses the same random numbers and the full trial count.
- **F-13:** cost synergies don't grow forever (flat in real terms or fading); revenue synergies carry their own capital needs; standalone value is discounted at WACC. Document the change and show its effect per deal.
- **F-14:** breakevens use the same trials and every gate rule as the verdict, across the full allowed range.
- **F-15:** correct every input of the existing 4 deals against primary filings, remove or clearly label anything not in a filing (including the Broadcom post-close milestones), and fix the look-ahead problem per decision 3.
- **F-16:** fix the Christina Amiry wording (former Atlassian M&A integration lead, 2021, talking about integration work in Jira), and add the stronger published evidence from your research. No interviews (decision 1).
- **F-18:** "Create blank deal" starts clean, with no Broadcom data.
- **F-19:** every number on screen comes from one snapshot at all times, including mid-animation. Add request sequencing, cancellation and error handling to every async UI flow.
- **F-20:** split Rovo shock previews (read-only, no confirm card) from saves (confirm card). IC summaries show enterprise value and price properly for private and imported deals.

## Phase 3: Everything medium and low

F-21 to F-33 in full: model mechanics, workflow edge cases, guided form (add Tax Rate; zero must stay zero), accessibility to WCAG 2.2 AA (focus traps, roles, labels, keyboard use, contrast, live regions), host-theme dark mode instead of a dark box, the "1 active deals" pluralisation, performance (project page under 2.5 s warm, scenario preview under 1 s, Rovo tool calls as fast as the platform allows), doc consistency, tests and typechecking that cover the UI and preview, shared types, pagination, unused dependencies, and every polish item listed.

## Phase 4: Twelve international deals

Build the portfolio described in AUDIT_V4.md decision 2 (the existing 4, corrected, plus the 8 named deals). For each new deal:
- Build it only from primary sources (filings, official announcements, regulator decisions, the Damodaran table of the right year), and list them in the deal's `filings` with URLs.
- Use point-in-time inputs (decision 3). For deals with a known outcome, add a short "What happened next" note with sources (write-down, termination fee, regulator block), and show whether Hurdle's gate would have warned at announcement. Don't tune inputs to make the gate "right". If it wouldn't have warned, say so honestly.
- Link realistic diligence tickets from the real public story (for example the regulator review, an accounting issue or a key customer risk) with the source.
- Run your Part B independent rebuild script on every deal and keep the comparison in `qa/v5-proof/deals/`.
- Make sure seeding all 12 stays fast and reliable (F-17), and that the portfolio view stays readable with 12 rows (sorting, filtering by status, region and outcome).

## Phase 5: Graduate-level rigour

- **Backtest page:** a "What happened next" view (in the app and in docs) across the deals with known outcomes, reporting plainly how often the gate warned before a bad outcome and how often it raised a false alarm. Include the honest limits of a small sample.
- **Validation appendix in METHODOLOGY.md:** IRR against Excel, Monte Carlo convergence, the analytic checks, the independent rebuild results, the sensitivity of each demo deal to the main method choices, and a clear limitations section.
- **Committee rules explained:** show the gate thresholds in the app as "Default committee rules (editable)" with a one-line reason and where they come from, and make docs, code and UI use the same numbers.
- **Meaningful motion:** the outcome curve reshapes smoothly when inputs change, the gate pill animates when the verdict flips with the reason appearing, the breaking "What has to be true" row highlights briefly, and a short "Running 5,000 scenarios" state while computing. Motion must never show two different numbers at once (F-19), and must respect reduced-motion settings.

## Phase 6: Submission materials

- **README and Devpost text** (`submission/DEVPOST_SUBMISSION.md`) rewritten in the standard Devpost structure: Inspiration, What it does, How we built it, Challenges we ran into, Accomplishments we're proud of, What we learned, What's next. Inspiration is a short, honest note in Josué's voice: a business student and finance analyst who saw how diligence findings and deal models drift apart. Don't mention any organisations he founded or the other companies he works with. Include a "Why it matters" evidence section using the published sources, and a judge path that works in any click order.
- **Images:** recapture the gallery, README hero and Marketplace highlights from the final production build, with Jira in full-screen mode at a 1440px-wide window so Hurdle fills the frame and text is readable. One clear moment per image, no spinners, no cut-off text, file names that match the content. Update how-it-works.png and architecture.png to describe the current product accurately.
- **Proof files:** re-record `qa/rovo-transcript.md` (25 questions) and `qa/mcp-transcript.md` (all tools, production names) against production with the 12 deals.
- **Deploy to production**, then confirm the install link still installs cleanly on a site that doesn't have Hurdle.

## Phase 7: Final self-audit

Rerun `qa/T3_AUDIT_PROMPT.md` Parts A to C on the final production build, with fresh eyes, as if you had never seen the project. Write the result to `qa/T3_AUDIT_V5.md` with the same scorecard. Any new critical or high finding goes back into the tracker and gets fixed before you finish.

Leave the demo site (`one-atlas-zqwo.atlassian.net`) clean at the end: legacy Malaysian tickets and the Acme test deal removed, the 12-deal demo loaded, MCP tools enabled.

## When you finish

Reply with only:
1. The tracker summary: items done, items not done (with reasons).
2. The new scorecard from `qa/T3_AUDIT_V5.md`.
3. Production version number, and confirmation that tests, typecheck and lint pass.

Don't make the video yet. That comes next, in a separate brief.
