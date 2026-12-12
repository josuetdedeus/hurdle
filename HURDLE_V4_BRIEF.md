# Hurdle v4 brief: from good hackathon entry to MIT-level product

Read this whole file before doing anything. Then read PROJECT_NOTES.md, DEBATE.md and DESIGN_BRIEF.md.

## 0. Why this brief exists, and how to work

An independent review found 10 problems that would lose us Codegeist. The engineering effort is high, but the product is not credible yet: invented numbers, a finance model a banker would reject, an AI assistant that has never run live, a partly mocked video, and a main feature that does nothing after install. This brief fixes all of that and raises the bar.

The standard is: would this hold up if a Goldman Sachs MD, a VC partner and an Atlassian product director each spent 15 minutes trying to break it? Every claim must be true, every number must have a source or be labelled as an assumption, and every feature must work live on a real Atlassian site.

### How to work (non-negotiable)

- **Fast, but never wrong.** Work straight through the steps in order. Move to the next step as soon as the current one is verified. Never skip verification or mark something done because the code compiles.
- **Research before building.** For each phase, first write a short plan in PROJECT_NOTES.md: what you will build, which docs you read (with links), what could go wrong, and how you will prove it works. Use the Forge MCP server / Forge docs, not memory.
- **Proof, not claims.** A task is done only when you have attached evidence in PROJECT_NOTES.md: test output, a screenshot from the live demo site, a forge logs excerpt, or a recording. "Should work" is not done.
- **Test live on the demo site.** Atlassian confirmed judges use Forge demo sites, which include Rovo and Forge LLM. Provision one now (section 1) and treat it as the judge's machine. Every feature must be checked there.
- **One phase at a time.** Finish, verify, commit, update notes, then move on.
- **When something is hard, say so.** Write it under "Open problems" in PROJECT_NOTES.md with what you tried. Do not quietly fake, mock or skip it.
- Never present mock data, mock screens or staged output as the real product anywhere (app, README, Devpost, video).
- Writing style everywhere: plain English, short sentences, no em dashes, no "not X but Y", never the word "fluff", no hype words. Run the Unslop / stop-slop skill on all text.

### Permissions

Autonomous on development and the demo site: build, test, deploy, install, fix. Production deploy is approved once a phase passes on the demo site. Push to GitHub after each phase. Stop and ask only for logins, money, or anything that deletes data outside the project.

---

## 1. Set up the judge environment first

1. `npm install -g @forge/cli@latest`, then `forge site provision`. This creates a free demo site with enterprise Jira, Confluence, JSM and Rovo, active for 90 days.
2. `forge deploy` then `forge install --demo-site`.
3. Record the demo site URL in PROJECT_NOTES.md. From now on, this is where every feature is verified.
4. Note: the demo site comes with realistic seeded data. Hurdle must not damage or clutter it (see Problem 9).

---

## 2. The 10 problems and how to fix them

### Problem 1. The Rovo assistant has never run live, and the video shows a fake Rovo screen

**Why it matters:** we enter Best Agents and Best MCP. Rovo is not available on free dev sites, so nobody tested it. The Rovo still in the video (`assets/video/stills/06-rovo-1080p.png`) is a designed mockup with ticket KAN-23, which doesn't exist. A judge who notices will distrust everything.

**Fix:**
- Delete the mock Rovo still and any staged Rovo imagery from the app, assets, README and Devpost.
- On the demo site: open Chat in the top bar, Browse agents, find and enable "Hurdle Deal Assistant", and run a real test script of at least 15 questions covering every action: list deals, state of a deal, what it takes to clear, biggest risk, run a shock (preview only), create a diligence task, draft a committee summary. Save the transcript to `qa/rovo-transcript.md` with screenshots.
- Fix every bad answer: wrong action chosen, hallucinated numbers, poor formatting, slow responses. Improve action descriptions, input schemas and the agent prompt until all 15 pass. Every number Rovo states must come from an action result.
- Add conversation starters that a committee member would actually type.
- Add a button in the deal page: "Ask Hurdle in Rovo" using `rovo.open({ type: "forge", agentKey, agentName, prompt })` from `@forge/bridge`, prefilled with the current deal.
- MCP: in Atlassian Administration > Connected apps > Hurdle, turn on the MCP tools. Connect a real MCP client (for example Claude Desktop or the MCP Inspector) to `https://mcp.atlassian.com/forge/<appId>`. Run every tool and save the transcript to `qa/mcp-transcript.md`. Write a 5-line "Connect your MCP client" guide in the README.
- Respect Atlassian's agent rules: the assistant supports human reviewers and never claims to approve deals.

**Done when:** both transcripts exist from the live demo site, every tool works, and the video and gallery use only real screenshots.

### Problem 2. The video is not the real product

**Why it matters:** presentation is 20% of the score. The video was recorded in a local mock harness, shows ticket numbers that don't match the live site, never shows Jira actually blocking a transition, has a blank loading frame around 1:05, and stutters.

**Fix now (video is cut later):** capture real footage from the demo site only. Requirements for capture:
- Record at 1920x1080, 60 fps, with a stable frame rate. Playwright's built-in `recordVideo` is low and variable frame rate, which causes the stutter. Use a fixed-rate method instead: Chrome DevTools Protocol screencast or deterministic frame capture, then encode at constant 60 fps with ffmpeg (`-r 60 -vsync cfr`).
- Pre-load every screen before recording so no spinner or skeleton appears on camera. Use a clean browser profile, 100% zoom, hidden scrollbars, and no cursor jitter (scripted, eased mouse movement).
- Capture the hero moment for real: a user drags a blocked deal to Done, Jira refuses, and the reason appears.
- Capture the real Rovo chat and a real MCP client call.
- Save raw clips to `assets/video/capture-v4/` with a shot list. Do not cut the final video yet (see section 4).

**Done when:** every clip comes from the live demo site, plays smoothly frame by frame, and matches the live data exactly.

### Problem 3. "Who actually uses this?" has no answer

**Why it matters:** impact is 20%. Most deal teams use DealCloud, Midaxo, DealRoom or Excel. Judges will ask why a deal team would use Jira.

**Fix: reposition around who really runs deals in Jira and Confluence.**
- Primary user: corporate development and integration teams at software and tech companies, which already run diligence workstreams in Jira and Confluence. The strongest evidence is Atlassian itself: on the M&A Science podcast ("Evolving Your M&A Integration Function"), Atlassian's integration lead says they manage their entire diligence process in Confluence and Jira, with the whole work plan in Jira and Confluence pages linked to it. Cite this in the README and Devpost.
- Secondary users: private equity value creation teams and any company whose integration management office already lives in Jira.
- Rewrite the problem statement around this: diligence tasks live in Jira, the memo lives in Confluence, the model lives in a spreadsheet, and nothing connects the three. When a diligence finding changes the numbers, nobody re-runs the case before the approval.
- Josué will interview 3 to 5 finance and corp dev people from his network. Create `research/interviews.md` with a 10-question interview guide (current tools, how diligence findings reach the model, how approvals happen, what they'd pay for, what's missing). Leave space for answers and quotes. Use real quotes only once Josué adds them. Never invent quotes.
- Add a short "Who it's for" section to README and Devpost, with the Atlassian evidence and, later, the interview quotes.

**Done when:** README and Devpost name a specific user, cite real evidence, and contain zero invented claims.

### Problem 4. The finance would not survive a real banker

**Why it matters:** the "hurdle" is "15% value above offer price per share", which is not how acquirers decide. Private targets have no share price. KPMG lists the common deal metrics as NPV, IRR, ROIC, payback period and implied multiples.

**Fix: rebuild the decision model around how acquirers actually approve deals.**
- The deal case is the acquirer's view: purchase price (equity value plus net debt assumed, plus fees), the target's standalone cash flows, plus synergies (revenue and cost, with phase-in and cost to achieve), discounted at the acquirer's hurdle rate.
- Gate metrics, each configurable per committee:
  1. **NPV to the acquirer** = value of standalone cash flows + value of synergies − total price paid. Must be above zero.
  2. **Deal IRR vs hurdle rate** (hurdle rate = WACC plus a risk premium the committee sets).
  3. **ROIC on the deal by year 3** vs WACC.
  4. **Synergy coverage**: the premium paid over standalone value must be covered by risk-adjusted synergies. Show "premium paid" vs "synergies needed" in plain words.
  5. Optional for listed acquirers: **EPS accretion or dilution** in year 1 and 2.
- Probability outputs become "Chance NPV is positive" and "Chance IRR beats the hurdle", plus a downside case (average of the worst 5%).
- Support private targets: no per-share price needed. Per-share figures appear only when the target was listed.
- Keep the Monte Carlo engine, but every driver maps to a real model line.
- Write `docs/METHODOLOGY.md`: every formula, every assumption, every limitation, in plain English with the technical name after. Have it read like something a finance professor would sign off on.

**Done when:** a finance professional reading METHODOLOGY.md finds no definitional errors, and the UI uses NPV, IRR and synergy language correctly.

### Problem 5. The numbers are invented and hand-tuned

**Why it matters:** volatilities, correlations and penalties (flagged 2.0x, overdue 1.5x, stale 1.15x) are fixed constants with no source, and demo offer prices were tuned to land each deal in a chosen state. "24% chance of clearing" claims precision we can't support.

**Fix:**
- **Ground defaults in published data.** Bundle a dated snapshot of Aswath Damodaran's January 2026 industry datasets (NYU Stern, free): cost of capital by industry, operating margins, and standard deviation of returns by industry. Use them for default discount rates, margin ranges and volatility ranges. Store as JSON in the repo with source URL and date (no network calls, so Runs on Atlassian is kept). Credit Damodaran in the app and README.
- **Every input shows its source.** In the UI, each driver says one of: "From filing" (with document name and page), "Industry data, Damodaran Jan 2026", "Analyst estimate", or "Assumption". Assumptions are visually marked.
- **Replace magic multipliers with an explainable rule.** A flagged diligence item widens the range of the drivers it affects by an amount the committee sets per item (low / medium / high impact, with defaults documented in METHODOLOGY.md), and the app shows exactly what changed. Remove the 1.15x stale multiplier or make it a documented, editable setting.
- **Correlations:** default to a small, documented set with stated rationale, editable, and show a sensitivity check ("result with correlations off").
- **Honest precision:** show probabilities rounded to the nearest 5% with a range across seeds or a confidence band, and say "model estimate" next to them.
- **No tuned demos.** Demo deal inputs come from filings and public data only. Whatever result they produce is the result.

**Done when:** every number in the UI has a visible source label, METHODOLOGY.md documents every default, and no demo input is reverse-engineered.

### Problem 6. There's no real way to bring a real deal in

**Why it matters:** "New deal" only asks for a name and code and fills template defaults. Real analysts have a spreadsheet model.

**Fix: three ways in, best first.**
1. **Spreadsheet import (headline feature).** User attaches their .xlsx or .csv model to the Jira deal ticket, clicks "Import from attachment". Hurdle reads the file through the Jira attachment API (`/rest/api/3/attachment/content/{id}`, scope `read:jira-work` or `read:attachment:jira`), parses it inside Forge with a maintained library (exceljs or SheetJS from its official distribution, not the outdated npm `xlsx` package), and shows a mapping screen: "We found Revenue in B12, EBITDA margin in C14..." The user confirms or fixes each mapping, then Hurdle builds the case. Save the mapping so re-imports are one click. Keep parsing within the 25-second resolver limit, or move it to an async event (up to 900 seconds with timeoutSeconds).
   - Ship a clean downloadable template (`Hurdle-Deal-Template.xlsx`) with named cells, so import is exact. Also support unknown layouts by label matching ("Revenue", "EBITDA", "Capex").
   - Optional: use Forge LLM (available on judge demo sites, and runs on Atlassian) only to suggest mappings for messy sheets. The user always confirms. Numbers are never invented by the LLM. Check its pricing first, since there are no hackathon credits.
2. **Confluence table import.** The parser already exists. Make it a visible "Import from Confluence page" button with the same mapping screen.
3. **Guided form.** A short form (price, revenue, margin, growth, capex, synergies, debt) with industry defaults pre-filled from Damodaran data and labelled as such.

**Done when:** on the demo site, a user can attach the template, import it, and see a correct gate in under 2 minutes, and a messy real-world sheet maps correctly after confirming suggestions. Add tests with 5 sample spreadsheets.

### Problem 7. The demo is regional, not global

**Why it matters:** all 3 deals are Malaysian or ASEAN, "MYR" and "ringgit" appear more than 40 times in the code, and the stress test is "Ringgit weakens".

**Fix: replace the demo portfolio with real, famous public acquisitions, built from filings.**
- **Microsoft / Activision Blizzard**: announced January 18 2022 at $95 per share, about $68.7B, closed October 13 2023. Gaming. Regulatory risk is a real diligence theme (UK CMA, US FTC).
- **Broadcom / VMware**: announced May 26 2022, $142.50 cash or 0.2520 Broadcom shares per VMware share, about $61B equity plus about $8B of VMware net debt assumed. Broadcom publicly targeted about $8.5B of pro forma EBITDA from the deal within three years. Perfect synergy-tracking case.
- **Pfizer / Seagen**: $229 per share in cash, about $43B enterprise value, completed December 14 2023, financed largely with $31B of new debt. Biotech, pipeline and financing risk.
- Pull every figure from the companies' press releases and SEC filings (10-K, 10-Q, DEF 14A, 8-K). Store each figure with its source document and date in `src/engine/cases/*.json`. Where we must assume (for example synergy phasing), label it.
- Every demo deal carries a visible label: "Illustrative case built from public filings. Not affiliated with or endorsed by the companies." Never imply these companies used Hurdle.
- Diligence tickets reflect what really mattered in each deal (regulatory approval, financing, integration, key products), written as tasks a corp dev team would actually create.
- Make currency generic: any deal currency plus an optional FX exposure driver. Remove every hardcoded MYR / ringgit / Malaysia / Klang / Penang reference from code, copy and tests.
- Optional fourth case for range: one cross-border deal with real FX exposure (pick one with clear public numbers).

**Done when:** `grep -ri "myr\|ringgit\|malaysia\|klang\|penang" src static` returns nothing except an optional FX example, and every demo number traces to a filing.

### Problem 8. Overbuilt and under-tested

**Why it matters:** about 7,700 lines of code, 18 tests, no UI tests, and the gate was only tested live once. Breadth without proof reads as AI-generated.

**Fix:**
- **Cut what doesn't earn its place.** Review every feature against one question: does it show up in the 3-minute judge path or protect correctness? Remove or hide the rest. Keep the hash-chained audit trail only if it's shown simply ("history can't be edited").
- **Verify the engine against theory.** Add tests that a quant would expect:
  - With zero volatility, simulation equals the deterministic model exactly.
  - With normal inputs and no correlation, results match closed-form mean and variance within tolerance.
  - Convergence: the estimate stabilises as trials increase; report the standard error.
  - Property-based tests (fast-check): more debt never raises equity value; higher price never raises NPV; wider ranges never shrink the downside.
  - IRR solver matches Excel's IRR on 20 reference cash flows.
- **Backend and integration tests** for import, validator, trigger, Rovo actions, and seeding and reset.
- **End-to-end tests** with Playwright against the live demo site: install, load demo, import spreadsheet, flag a ticket, watch the gate change, try to approve and get blocked, ask Rovo. Run them before every production deploy.
- **Interface tests** for the main components (states, empty, loading, error, light and dark).
- Report coverage in PROJECT_NOTES.md. Target at least 80% on engine and backend.

**Done when:** test count and coverage are reported, E2E passes on the demo site, and every removed feature is listed with a reason.

### Problem 9. The headline feature does nothing out of the box

**Why it matters:** the workflow validator only works after a Jira admin attaches it by hand. Atlassian confirms there is no API to add it programmatically. Most judges will skip that step and never see blocking.

**Fix: two layers.**
1. **Guard that works with zero setup.** Using the existing `avi:jira:updated:issue` trigger: when a deal ticket that Hurdle shows as Blocked moves to Done or Approved, Hurdle immediately moves it back to its previous status and posts a clear comment: "Moved back to In Review. This deal is blocked: [reason]. Attach the Hurdle approval gate to stop this before it happens." Make this behaviour clearly labelled and switchable in settings. Test loops and permissions carefully.
2. **Hard gate when the validator is attached.** Keep the validator. Make setup painless: a short in-app guide with screenshots, a deep link to the right workflow screen, and a live "Gate active / not active" check. Confirm in docs whether team-managed projects support it on current Jira; if not, say so and recommend company-managed.
- **Don't pollute the judge's site.** Loading the demo should create its own space ("Hurdle Demo: Acquisitions") if the app has permission, or clearly ask which project to use. Reset must remove everything it created and nothing else.
- **First-run experience:** a 60-second guided path on first open: load demo, open the blocked deal, try to approve it, see the guard work.

**Done when:** on a fresh demo site, with no manual setup, a judge can see a blocked deal get stopped within 3 minutes of install.

### Problem 10. The submission reads like a spec sheet

**Why it matters:** the Devpost text is full of internal names (`avi:jira:updated:issue`, `nodejs24.x`, `arm64`, `@forge/kvs`, "Student-t") and buries the story. The app footer shows "Eligible for Runs on Atlassian", which looks like a badge we haven't been awarded.

**Fix:**
- Rewrite Devpost in this order: the problem in one paragraph (who, what breaks, what it costs), what Hurdle does in 3 sentences, the 3-minute judge path, why it's credible (filings, Damodaran data, methodology, tests), how it uses Forge and Rovo (plain words first, technical names after), what's next.
- Technical detail moves to an "Architecture" section and docs/ARCHITECTURE.md.
- Remove "Eligible for Runs on Atlassian" from the app footer. In Devpost, state it once as a fact: "Hurdle sends no data outside Atlassian (eligible for Runs on Atlassian)."
- Every claim in README and Devpost must be verifiable on the demo site or in the repo.

**Done when:** a non-technical reader understands the Devpost page in 60 seconds, and a technical reader finds the detail they want in one click.

---

## 3. Beyond the 10: what makes this 10 times better

1. **Track the thesis after approval.** Broadcom promised about $8.5B of EBITDA within three years. Let a committee record the promised synergies and milestones, link them to integration tickets in Jira, and show "promised vs delivered" over time. This turns Hurdle from a one-time gate into a system for keeping deals honest, and it's where Jira is genuinely the right home.
2. **Decision record.** Every approval, block and override is written to a clean, readable Confluence page: what was decided, by whom, on which numbers, and what has to stay true. Committees need this anyway.
3. **Scenario library from history.** Ship named stress scenarios based on real events (2022 rate rises, a major regulatory block, a financing market shutdown), each with a short sourced note.
4. **Accessibility.** WCAG 2.2 AA: keyboard navigation, focus states, screen-reader labels, colour contrast checked, reduced motion respected.
5. **Performance.** First meaningful view under 1.5 seconds on the demo site. Measure and report it.
6. **Privacy.** We declared "stores personal data". Check Atlassian's current Forge rules for apps that store account IDs and comply fully, or stop storing account IDs (store a display-safe reference instead) and update the declaration. Document the choice.
7. **Permissions.** Request the fewest scopes possible. List each scope and why in the README. Freeze scopes before the final production deploy.
8. **Uninstall and data deletion** behave cleanly and are documented.
9. **Reliability.** Every resolver handles Jira or Confluence being slow, missing, or permission-denied, with a calm message and no broken screen.
10. **Atlassian-native polish.** Use Atlassian's own patterns for flags, modals, empty states and tables wherever it fits, while keeping the Signal brand.

---

## 4. The video (later, but plan for it now)

Josué's requirements, from his review of the last cut:
- **Smooth.** No shaking, stutter or dropped frames. Constant 60 fps capture, clean transitions, gentle eased zooms and pans, the quality of the earlier Zips demo video.
- **Female voice.** Natural, calm, professional. Test 3 voices and pick the best.
- **Plain words.** No jargon or showy words ("morph into", "leverage", "seamless"). When a system is complex: explain it simply first, then give its professional name, then explain what it does. Example: "Hurdle runs the deal thousands of times with different numbers to see how often it still works. This is called a Monte Carlo simulation."
- **Real product only.** Every shot is the live demo site.
- **Structure (under 3 minutes):** the problem in one sentence, who has it, the deal (a real public case), a diligence ticket gets flagged, the numbers update, someone tries to approve, Jira stops it, Rovo explains what it would take, spreadsheet import in 10 seconds, why it's trustworthy (sources, methodology, tests), close.
- Write `assets/video/SCRIPT_V4.md` with shot list, voiceover script and on-screen text. Get Josué's approval on the script before producing the video.

---

## 5. Order of work

Work through the brief in this exact order, one step at a time. Start the next step as soon as the current one is finished and verified:

1. Section 1: set up the demo site
2. Problem 1, then Problem 2, then Problem 3, and so on through Problem 10
3. Section 3, items 1 to 10
4. Section 4: write the video script and wait for Josué's approval before making the video

For Problem 2, capture the real footage after Problems 4 to 9 are done, so it shows the final product.

## 6. Reporting

After each phase, post a short update: what's done, the evidence (links to files and screenshots), what's next, and anything Josué must do. Keep PROJECT_NOTES.md current so any model can continue. At the end, write a final summary at the top of PROJECT_NOTES.md listing every problem, its fix, and where the proof is.
