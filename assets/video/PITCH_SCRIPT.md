# Hurdle — Case-Pitch Video Script & Shot List (Under 3 Minutes)

Target length: **2 minutes 15 seconds** (well under Devpost's 5:00 cap).  
Tone: Sharp institutional M&A / Investment Committee case presentation. Plain English, zero hype.

---

## Scene-by-Scene Script & Shot List

### Scene 1 (0:00 – 0:22) — The Problem: Static Memos, Live Risk
- **Visual:** Devpost Cover / Executive Title Card (`assets/devpost-cover.png`) transitioning into the 4-step workflow overview (`assets/how-it-works.png`).
- **Voiceover / Caption:**
  > "Investment committees approve billion-dollar acquisitions using static memos and spreadsheets, while the actual due diligence lives in Jira. When an exchange rate shifts or an analyst flags a customer renewal check days before the vote, nobody re-runs the downside math in time. Hurdle fixes that inside Jira and Confluence."

### Scene 2 (0:22 – 0:46) — Portfolio Gate View & Native JQL
- **Visual:** Acquisition Portfolio Table (`assets/gallery/01-portfolio-view-light.png`).
- **Voiceover / Caption:**
  > "Open Hurdle inside any Jira project and the committee immediately sees every active acquisition in one native Atlassian table: Meridian Healthcare Malaysia clears the hurdle, Harborline Cold Logistics is at risk, and Surya Diagnostics is blocked by a flagged accreditation ticket. Gate status is indexed as a native Jira property, so 'hurdleGate equals Blocked' works in standard Jira filters and boards."

### Scene 3 (0:46 – 1:14) — Hero Outcome Curve & "What Has to Be True"
- **Visual:** Deal Overview (`assets/gallery/02-deal-overview-light.png`).
- **Voiceover / Caption:**
  > "Drill into Meridian Healthcare Malaysia, a cross-border acquisition with Ringgit hospital revenue for a US dollar buyer. One verdict at the top, one outcome curve across five thousand correlated Student-t scenarios, and one table underneath answering the question every Managing Director asks: what has to be true? The deal fails if USD/MYR rises above 4.73, or if hospital EBITDA margin drops below 25.8 percent."

### Scene 4 (1:14 – 1:42) — Enforced Jira Approval Blocking & Committee Override
- **Visual:** Dark Mode Blocked Jira Transition (`assets/gallery/03-approval-blocking-dark.png`).
- **Voiceover / Caption:**
  > "Hurdle is not a passive warning banner. When a diligence ticket gets flagged in Jira, our Forge trigger doubles that driver's uncertainty range, recalculates tail risk, and flips the gate. If someone tries to move a blocked deal to Approved or Done, Jira's workflow validator physically stops the transition with the exact reason. And if the committee votes to proceed with eyes open, they can log a written override anchored to that single snapshot hash."

### Scene 5 (1:42 – 2:04) — Engine-Backed Rovo Assistant, MCP & Confluence Macro
- **Visual:** Rovo + Review Diff + Confluence Macro (`assets/gallery/04-rovo-diff-confluence.png`).
- **Voiceover / Caption:**
  > "In Confluence, a live macro shows current gate status without ever overwriting the analyst's memo prose, posting plain-English notes as footer comments when the gate moves. And in Atlassian Rovo or via our Forge MCP server, committee members ask what it takes to clear a deal or what the biggest risk is, with every figure computed deterministically by the engine and tied to a verified snapshot number."

### Scene 6 (2:04 – 2:22) — Architecture & Closing Impact
- **Visual:** Architecture Diagram (`assets/architecture-diagram.png`).
- **Voiceover / Caption:**
  > "Everything runs serverlessly inside Atlassian Forge with zero external data egress, verified eligible for Runs on Atlassian. Hurdle turns Jira and Confluence into an enforceable, mathematically honest ship gate for capital decisions."
