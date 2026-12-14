# Hurdle v6 Demo Video Script and Shot List (`SCRIPT_V6.md`)

**Status:** Final approved Version C script (short sentences for smooth Sonia delivery, open burned-in captions + matching `.srt`).
**Selected Voice:** Sonia (`en-GB-SoniaNeural`, [03-sonia-uk.mp3](voice-samples/03-sonia-uk.mp3)), generated one sentence at a time (`0.25 s` between sentences, `0.80 s` between shots, normalized to `-16 LUFS`).
**Production Build:** `https://one-atlas-zqwo.atlassian.net` (`production v3.4.0`, Runs on Atlassian eligible, clean single production install).
**Format:** Version C only (motion-graphics opener + live run-through), `1920x1080` at constant `60 fps` CFR, 1:1 pixels, zero zooms/pans/scaling/Ken Burns.
**Open Captions:** One line only (never two, `<= 50` characters each), bold white Geist on Deep `#0F2410` at 85% opacity, bottom centre, timed to word boundaries, never covering key numbers.

---

## Full Shot List and Approved Voiceover (Version C)

### Opener: Why Disconnected Deal Tools Cost Billions
- **Visual (motion graphics in Hurdle palette `#0F2410` / `#1F4D1A` / `#C6F24E` / `#F3F5EE`, Geist type, zero company logos or AI imagery):** Source-cited write-down bars (`Teladoc / Livongo: -$13.4B`, FY2022 Form 10-K; `HP / Autonomy: -$8.8B`, FY2012 Form 10-K), then two disconnected cards (`Diligence work` in Jira and `Deal model` in spreadsheets) with no link between them. Hard cut into Shot 1.
- **Voiceover:**
  > Big acquisitions can lose billions when the numbers behind them change. Teladoc wrote down thirteen point four billion dollars after buying Livongo. HP wrote down eight point eight billion dollars on Autonomy. Yet in many deal teams the diligence work and the deal model still don't talk to each other.

### Shot 1: The Problem and Who Has It
- **Visual (live `production v3.4.0`, 1920x1080 60fps):** Opens from Hurdle empty state clicking **Load the demo portfolio**, showing all 12 public filing acquisitions (`2 Clears hurdle`, `1 At risk`, `9 Blocked`, `AVGO-VMW` at `92% / -17.0%`).
- **Voiceover:**
  > Checks before a deal are called due diligence. In corporate development they live in Jira. Committee memos live in Confluence. Deal models live in spreadsheets. Nothing links them. Corporate development and integration teams already plan diligence work in Jira and Confluence. If a check fails the model often stays the same until approval.

### Shot 2: A Real Public Acquisition Case
- **Visual (live `production v3.4.0`):** Click **Broadcom / VMware (`AVGO-VMW`)**. Show **Chance of clearing (`92%`)**, **Downside case (`-17.0%`)**, **NPV to acquirer (`+$22.7B`)**, **IRR (`15.0%`) vs hurdle (`8.1%`)**, **What has to be true** breakevens, then **Scenarios -> 2022 Rates +150 bps** reshaping the curve live (`92% -> 64%`, `-17.0% -> -31.2%`, `+$22.7B -> +$4.3B`).
- **Voiceover:**
  > Hurdle puts the deal model inside Jira. Here is an illustrative case built from public filings for Broadcom and VMware. First Hurdle checks whether future cash flows are worth more than the price paid. This is called net present value. Next it checks whether the return beats the minimum the committee requires. This is called the hurdle rate. Then Hurdle runs the deal five thousand times with different assumptions. This is called a Monte Carlo simulation. It shows how often the deal clears.

### Shot 3: Flagging a Diligence Ticket Updates the Math
- **Visual (live `production v3.4.0`):** Open the linked critical antitrust Jira diligence ticket on Broadcom / VMware, add the `flagged` label, return to Hurdle, click **Refresh Jira**, and watch the gate flip to red **Blocked** automatically.
- **Voiceover:**
  > Every part of the model links to live Jira tickets. Say the team flags a problem during due diligence. Hurdle widens the range for that part of the model. Then it reruns all five thousand scenarios. It tracks the average of the worst five percent of outcomes. This is called conditional value at risk. If the downside breaks the committee limit the deal flips to Blocked on its own.

### Shot 4: Jira Stops the Blocked Approval
- **Visual (live `production v3.4.0`):** Open **Teladoc / Livongo (`TDOC-LVGO`, Blocked at `3%`, `-96.2%`, `-$13.4B`)**, move its Jira ticket to **Done**, watch Hurdle return it to its previous status with the blocking comment, plus the optional workflow validator setup.
- **Voiceover:**
  > Now someone tries to approve a blocked deal in Jira anyway. Hurdle catches the move to Done with no admin setup. It sends the ticket back to its previous status. It also leaves a comment with the exact reason. Teams can also add a workflow validator. It stops the click before it happens.

### Shot 5: Live Rovo Deal Assistant and Forge MCP
- **Visual (live `production v3.4.0`):** Click **Ask Hurdle in Rovo**, ask about **Mars / Kellanova (`58%`, At risk)**, show the engine-backed answer with exact breakevens and `Snapshot #1`, then cut to the live OAuth 2.1 PKCE MCP client calling Hurdle's 9 production Forge MCP tools (`list_theses`, `path_to_clear`).
- **Voiceover:**
  > Reviewers can ask how to rescue a deal. They click Ask Hurdle in Rovo. The assistant gets its numbers straight from the calculation engine. It cites the exact thresholds the deal must meet and the saved check number. The same nine tools also work with outside AI tools. They connect through Atlassian's standard link for AI tools. This is called the Model Context Protocol.

### Shot 6: Spreadsheet Import in 10 Seconds
- **Visual (live `production v3.4.0`):** Click **New deal**, import `Hurdle-Deal-Template.xlsx` attached to a Jira ticket, inspect the 18 detected cell mappings on screen, and save to land on the live **Acme Cloud Security** model (`98%`, `-1.3%`, `+$3.2B`).
- **Voiceover:**
  > Adding a real deal takes ten seconds. Attach an Excel or CSV model to any Jira ticket. Check the cells Hurdle found on screen. Then save. You can also import a Confluence table or start from a guided form.

### Shot 7: Historical Check and Timeline Replay
- **Visual (live `production v3.4.0`):** Click **Backtest: What happened next (12)** showing `4 / 4` blocked at announcement before bad outcome, `3 / 4` cleared or at risk among deals that worked (`1` false alarm: Cisco / Splunk), and `2 / 1 / 9` announcement spread. Step through **Microsoft / Activision (`MSFT-ATVI`)** Timeline Replay dates (`2022-01-18 Clears` -> `2023-04-26 Blocked` UK CMA -> `2023-08-22 Clears` Ubisoft remedy).
- **Voiceover:**
  > Hurdle also includes a historical check. This is called a backtest. It replays twelve public deals using only what was known on announcement day. Then it compares its verdict with what happened next. It blocked all four deals that later failed. It wrongly blocked one of the four that worked. That was Cisco and Splunk. Timeline Replay steps through the real public dates. The gate changes as each event happens.

### Shot 8: Keeping Deals Honest After Approval
- **Visual (live `production v3.4.0`):** **Post-close** tab on Broadcom / VMware (`$8.5B` Year-3 pro forma EBITDA target) and clean **History** audit log (`92% / -17.0%`).
- **Voiceover:**
  > After approval Hurdle writes a clean decision record in Confluence. It also tracks promised synergies against delivered results in Jira.

### Shot 9: Credibility and Close
- **Visual (live `production v3.4.0`):** **Default committee rules (editable)** and methodology footer (`All calculations stay inside your Atlassian site`), followed by the final Hurdle lockup (`Runs on Atlassian · Zero External Egress · Jira · Confluence · Rovo · MCP`).
- **Voiceover:**
  > Every demo deal comes from public filings. Default benchmarks come from NYU Stern industry data. Every calculation stays inside your Atlassian site. No data leaves it. Hurdle stops deals in Jira when the numbers say no.
