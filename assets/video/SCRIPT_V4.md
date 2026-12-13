# Hurdle v4 Demo Video Script and Shot List (`SCRIPT_V4.md`)

**Status:** Approved by Josué (Dec 12, 2026).
**Selected Voice:** Sonia (`en-GB-SoniaNeural`, [03-sonia-uk.mp3](voice-samples/03-sonia-uk.mp3)).
**Target length:** 2 minutes 40 seconds (160 seconds, ~375 words at a calm 140 words per minute).
**Capture spec:** 1920x1080, constant 60 fps (`-r 60 -vsync cfr`), live `https://one-atlas-zqwo.atlassian.net` (`production` install matching the judge install link), pre-loaded views with zero spinners, gentle eased zooms and crossfades.

## Voice Selection (3 Female Voices Tested)

1. **`en-GB-SoniaNeural`** ([03-sonia-uk.mp3](voice-samples/03-sonia-uk.mp3)): **Selected.** Crisp British English; calm, formal, measured executive tone.
2. **`en-US-AvaNeural`** ([01-ava-us.mp3](voice-samples/01-ava-us.mp3)): Warm American English alternative.
3. **`en-US-JennyNeural`** ([02-jenny-us.mp3](voice-samples/02-jenny-us.mp3)): Bright American English alternative.

---

## Shot List, Voiceover, and On-Screen Text

### Shot 1: The Problem and Who Has It (`0:00 to 0:22`, 22s)
- **Visual (live demo site):** Slow eased push-in on the Hurdle portfolio screen inside Jira (`one-atlas-zqwo.atlassian.net`) showing all 4 public filing acquisitions (`AVGO-VMW`, `PFE-SGEN`, `MSFT-ATVI`, `NOVO-CTLT`) with clean neutral status pills.
- **On-screen text:** `Jira due diligence · Confluence memos · Spreadsheet models` -> `Connected by one live approval gate`
- **Voiceover:**
  > In corporate development, pre-deal checks, called due diligence, live in Jira, committee memos live in Confluence, and deal models live in spreadsheets, with nothing linking them. Corporate development and integration teams already manage diligence work plans in Jira and Confluence. When checks fail, nobody updates the model before approval.

### Shot 2: A Real Public Acquisition Case (`0:22 to 0:50`, 28s)
- **Visual (live demo site):** Click **Broadcom / VMware (`AVGO-VMW`)**. Smooth scroll across **NPV to acquirer (`+$21.1B`)**, **Deal IRR (`16.0%`) vs hurdle (`9.3%`)**, **Price paid (`$69.4B`)**, synergy coverage, input source badges, the outcome curve, and **What has to be true**.
- **On-screen text:** `Real public filing case · Broadcom / VMware` | `NPV · IRR vs hurdle · Year-3 ROIC`
- **Voiceover:**
  > Hurdle puts the deal model inside Jira. Here is an illustrative case from public filings for Broadcom and VMware. Hurdle checks whether future cash flows beat the price paid, called net present value, and whether the return beats the minimum required, called the hurdle rate. To measure risk, Hurdle runs the deal five thousand times with different assumptions to see how often it clears. This is called a Monte Carlo simulation.

### Shot 3: Flagging a Diligence Ticket Updates the Math (`0:50 to 1:14`, 24s)
- **Visual (live demo site):** Click a linked Jira diligence ticket on Broadcom / VMware, flag it, return to Hurdle, and watch uncertainty widen, the curve shift left, the worst-5% downside worsen, and the gate flip to **Blocked**.
- **On-screen text:** `Jira diligence ticket flagged` -> `Uncertainty widens · Gate flips to Blocked`
- **Voiceover:**
  > Every model driver links to live Jira tickets. When a team flags a problem during due diligence, Hurdle widens that driver's range and re-runs all five thousand scenarios. It tracks the average of the worst five percent of outcomes, called conditional value at risk. When downside breaks the committee limit, the deal flips to Blocked automatically.

### Shot 4: Jira Stops the Blocked Approval (`1:14 to 1:33`, 19s)
- **Visual (live demo site):** Open **Microsoft / Activision Blizzard (`MSFT-ATVI`)** (Blocked by a flagged UK CMA ticket). Open its Jira ticket and move it to **Done**. Hurdle's zero-setup guard returns it to its previous status with the blocking comment (plus brief view of the optional hard workflow gate setup).
- **On-screen text:** `Zero-setup guard returns blocked tickets` | `Hard workflow gate stops the click`
- **Voiceover:**
  > Now someone tries to approve a blocked deal in Jira anyway. With zero admin setup, Hurdle catches the move to Done, sends the ticket back to its previous status, and comments with the exact blocker. Teams can also attach the workflow validator to block the click before it happens.

### Shot 5: Live Rovo Deal Assistant and Forge MCP (`1:33 to 1:54`, 21s)
- **Visual (live demo site):** Click **Ask Hurdle in Rovo**. Live Rovo chat opens on `one-atlas-zqwo.atlassian.net` and answers *"What would it take to clear Microsoft / Activision Blizzard?"* citing exact breakevens and snapshot number. Clean cut to a live MCP client calling Hurdle's Forge MCP server (`list_theses` and `path_to_clear`).
- **On-screen text:** `Live Rovo Deal Assistant` | `Live Forge MCP Server · 8 engine-verified tools`
- **Voiceover:**
  > To see how to rescue a deal, reviewers click Ask Hurdle in Rovo. Hurdle's assistant calls the calculation engine directly and cites exact breakeven thresholds and the saved check number. Those same eight tools also run over Atlassian's standard interface for external AI tools, called the Model Context Protocol.

### Shot 6: Spreadsheet Import in 10 Seconds (`1:54 to 2:10`, 16s)
- **Visual (live demo site):** Click **New deal**, select an attached `.xlsx` model on a Jira ticket, inspect **Confirm detected cell mappings**, and click **Create deal** to land on the live curve.
- **On-screen text:** `Attach .xlsx or .csv to Jira` -> `Confirm cell mappings` -> `Live deal in 10 seconds`
- **Voiceover:**
  > Adding a real deal takes ten seconds. Attach an Excel or CSV model to any Jira ticket, confirm the detected cell mappings on screen, and save. You can also import a Confluence table or start from a guided form.

### Shot 7: Keeping Deals Honest After Approval (`2:10 to 2:20`, 10s)
- **Visual (live demo site):** Click **Post-close** on Broadcom / VMware showing **Promised vs delivered** milestones linked to Jira integration tickets, plus a quick cut to the Confluence **Decision Record** page.
- **On-screen text:** `Promised vs delivered synergies` · `Automatic Confluence Decision Record`
- **Voiceover:**
  > After approval, Hurdle writes a clean Confluence decision record and tracks promised synergies against delivered results in Jira integration tickets.

### Shot 8: Credibility and Close (`2:20 to 2:40`, 20s)
- **Visual (live demo site):** Clean overlay showing `docs/METHODOLOGY.md`, NYU Stern source badges, and the final Hurdle lockup with production install link.
- **On-screen text:** `Public SEC filings · Industry data from NYU Stern · Zero external egress` | `Hurdle for Jira and Confluence`
- **Voiceover:**
  > Every demo deal comes from public filings, and default benchmarks come from industry data from NYU Stern. All calculations, history, and approval checks stay inside your Atlassian site with zero external data egress. Hurdle stops deals in Jira when the numbers say no.

---

## Script Compliance Check
- Voice: **Sonia (`en-GB-SoniaNeural`)**.
- Duration: **2:40** (160 seconds, ~375 words at 140 wpm, per-shot durations matched).
- Plain words first, then technical name: due diligence, net present value, hurdle rate, Monte Carlo simulation, conditional value at risk, workflow validator, Model Context Protocol.
- Plain English throughout, zero em dashes, zero buzzwords.
- 100% live demo site footage (`https://one-atlas-zqwo.atlassian.net`).
