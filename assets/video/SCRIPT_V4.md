# Hurdle v4 Demo Video Script and Shot List (`SCRIPT_V4.md`)

**Status:** Draft ready for Josué's approval before recording/editing the final cut.
**Target length:** 2 minutes 40 seconds (~375 words at a calm 140 words per minute).
**Capture spec:** 1920x1080, constant 60 fps (`-r 60 -vsync cfr`), live `https://one-atlas-zqwo.atlassian.net` (`production` install matching the judge install link), pre-loaded views with zero spinners, gentle eased zooms and crossfades.

## Voice Selection (3 Female Voices Tested)

Listen to all three samples generated with `edge-tts` (`-2%` rate) in `assets/video/voice-samples/`:

1. **`en-US-AvaNeural`** ([01-ava-us.mp3](voice-samples/01-ava-us.mp3)): **Recommended.** Warm, calm, measured executive tone; reads financial figures and acronyms (`IRR`, `ROIC`, `NPV`, `Jira`) cleanly without sounding rushed or robotic.
2. **`en-US-JennyNeural`** ([02-jenny-us.mp3](voice-samples/02-jenny-us.mp3)): Clear and bright American English; slightly more upbeat and conversational.
3. **`en-GB-SoniaNeural`** ([03-sonia-uk.mp3](voice-samples/03-sonia-uk.mp3)): Crisp British English; formal and measured, strong alternative if you prefer a UK financial tone.

---

## Shot List, Voiceover, and On-Screen Text

### Shot 1: The Problem and Who Has It (`0:00 to 0:18`, 18s)
- **Visual (live demo site):** Slow eased push-in on the Hurdle portfolio screen inside Jira (`one-atlas-zqwo.atlassian.net`) showing all 4 public filing acquisitions (`AVGO-VMW`, `PFE-SGEN`, `MSFT-ATVI`, `NOVO-CTLT`) with clean neutral status pills.
- **On-screen text:** `Jira diligence · Confluence memos · Spreadsheet models` -> `Connected by one live approval gate`
- **Voiceover:**
  > In corporate development, due diligence tasks live in Jira, the committee memo lives in Confluence, and the valuation model lives in a spreadsheet, with nothing connecting the three. Corporate development and M&A integration teams, including Atlassian's own team, already run their deal workstreams in Jira and Confluence. When a diligence check fails days before a vote, nobody re-runs the spreadsheet before the approval goes through.

### Shot 2: A Real Public Acquisition Case (`0:18 to 0:44`, 26s)
- **Visual (live demo site):** Click **Broadcom / VMware (`AVGO-VMW`)**. Smooth scroll across the acquirer summary: **NPV to acquirer**, **Deal IRR vs hurdle**, **Year-3 ROIC vs WACC**, input source badges (`From filing`, `Industry data, Damodaran Jan 2026`), the outcome curve, and the plain-English **What has to be true** table.
- **On-screen text:** `Real public filing case · Broadcom / VMware` | `NPV · IRR vs hurdle · Year-3 ROIC`
- **Voiceover:**
  > Hurdle connects the deal model directly to Jira. Here is an illustrative case built from public filings for Broadcom and VMware. Hurdle tests the acquisition on the numbers committees actually vote on: net present value to the buyer, deal return against the hurdle rate, and year-three return on invested capital. To measure risk, Hurdle runs the deal five thousand times with different market and operating numbers to see how often it still works. This is called a Monte Carlo simulation. Every number shows its source, and the table below states in plain English what has to stay true for the deal to clear.

### Shot 3: Flagging a Diligence Ticket Updates the Math (`0:44 to 1:06`, 22s)
- **Visual (live demo site):** Click a linked Jira diligence ticket from Broadcom / VMware, add Jira's **Flagged** mark (or label `flagged`), switch back to Hurdle, and watch the driver's uncertainty range widen, the outcome curve shift left, the worst-5% downside case worsen, and the gate flip to **Blocked**.
- **On-screen text:** `Jira diligence ticket flagged` -> `Uncertainty widens · Gate flips to Blocked`
- **Voiceover:**
  > Each model driver links to live due-diligence tickets in Jira. Suppose legal or commercial diligence uncovers a problem and flags a linked ticket. Hurdle immediately widens the range of possible outcomes for that driver and re-runs all five thousand scenarios, paying extra attention to the average of the worst five percent of outcomes, known as conditional value at risk. When the downside breaks the committee limit, the deal flips to Blocked on its own and logs the exact reason.

### Shot 4: Jira Stops the Blocked Approval (`1:06 to 1:26`, 20s)
- **Visual (live demo site):** Open **Microsoft / Activision Blizzard (`MSFT-ATVI`)**, which is Blocked by a flagged UK CMA regulatory ticket. Open its Jira approval ticket and move it to **Done**. Show Jira stopping the approval: Hurdle's zero-setup guard moves the ticket straight back to its previous status and posts the exact blocking comment (and show the hard **Hurdle Approval Gate** workflow validator blocking the transition directly when attached).
- **On-screen text:** `Zero-setup guard returns blocked tickets` | `Hard workflow gate stops the click`
- **Voiceover:**
  > Now someone tries to approve a blocked deal in Jira anyway. Even with zero admin setup, Hurdle's guard catches the move to Done, sends the ticket straight back to its previous status, and posts a comment naming the exact blocker. Teams that want a hard stop before the click can attach the Hurdle workflow validator in two minutes on either company-managed or team-managed projects.

### Shot 5: Live Rovo Deal Assistant and Forge MCP (`1:26 to 1:52`, 26s)
- **Visual (live demo site):** Click **Ask Hurdle in Rovo** right from the deal header. Live Rovo chat opens on `one-atlas-zqwo.atlassian.net` and answers *"What would it take to clear Microsoft / Activision Blizzard?"* citing exact engine breakevens and the saved check number. Cut cleanly to a live terminal/MCP client calling Hurdle's Forge MCP server (`https://mcp.atlassian.com/forge/86ef8c82-251e-4857-95fa-67837e29e99b`) returning `list_theses` and `path_to_clear` JSON.
- **On-screen text:** `Live Rovo Deal Assistant` | `Live Forge MCP Server · 8 engine-verified tools`
- **Voiceover:**
  > When a committee member asks what it would take to rescue the deal, they click Ask Hurdle in Rovo. Hurdle's Rovo assistant calls the calculation engine directly, citing exact breakeven numbers and the saved check number without guessing. Those same eight tools are exposed over Atlassian's Forge Model Context Protocol server, so external AI clients can query live deal risk under the same Atlassian permissions.

### Shot 6: Spreadsheet Import in 10 Seconds (`1:52 to 2:10`, 18s)
- **Visual (live demo site):** Click **Add deal**, select an attached `.xlsx` model on a Jira ticket, inspect the **Confirm detected cell mappings** table showing exact cell coordinates (`B4`, `B5`, `B8`) and confidence pills, and click **Create deal** to land straight on the live outcome curve.
- **On-screen text:** `Attach .xlsx or .csv to Jira` -> `Confirm cell mappings` -> `Live deal in 10 seconds`
- **Voiceover:**
  > Adding a real deal takes ten seconds. Attach an Excel or CSV model to any Jira ticket, inspect the detected cell mappings on a confirmation screen, and save. You can also import a Confluence table or start from a guided form pre-filled with industry data.

### Shot 7: Keeping Deals Honest After Approval (`2:10 to 2:24`, 14s)
- **Visual (live demo site):** Click the **Post-close** tab on Broadcom / VMware showing **Promised vs delivered** synergy milestones (`$8.5B` 3-year EBITDA bridge) linked to Jira integration tickets, plus a brief cut to the Confluence **Decision Record** page.
- **On-screen text:** `Promised vs delivered synergies` · `Automatic Confluence Decision Record`
- **Voiceover:**
  > After a deal clears, Hurdle writes a clean Confluence decision record and lets the committee track promised synergies against delivered results in Jira integration tickets.

### Shot 8: Credibility and Close (`2:24 to 2:40`, 16s)
- **Visual (live demo site):** Clean split/overlay showing `docs/METHODOLOGY.md`, Aswath Damodaran Jan 2026 NYU Stern source badge, `42/42` automated tests (`91.4%` engine coverage, `86.8%` backend coverage), and final Hurdle Signal lockup with the production install link.
- **On-screen text:** `Public SEC filings · Damodaran Jan 2026 · 42 tests · Zero external egress` | `Hurdle for Jira and Confluence`
- **Voiceover:**
  > Every demo deal comes from public filings, every industry default comes from Professor Aswath Damodaran's January twenty twenty-six NYU Stern datasets, and forty-two automated tests verify the math against closed-form theory and twenty Excel IRR schedules. Hurdle sends zero data outside Atlassian. Stop deals in Jira when the numbers say no.

---

## Script Compliance Check
- Under 3 minutes: **2:40** (~375 words).
- Plain words first, then technical name: Monte Carlo simulation, conditional value at risk, workflow validator, Model Context Protocol.
- Plain English throughout, zero em dashes, zero buzzwords.
- 100% live demo site footage (`https://one-atlas-zqwo.atlassian.net`).
