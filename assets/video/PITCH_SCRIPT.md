# Hurdle Demo Video Shot List and Script

Target length: 2 minutes 15 seconds (under the 5-minute Devpost cap).
Media ready for assembly in `assets/video/stills/` and `assets/video/recordings/`.

## Shot List

- **Opening title card** (`assets/video/stills/01-title-4k.png` over `assets/video/recordings/hero-background-loop.mp4`):
  > "Investment committees approve acquisitions from static memos while the real due diligence lives in Jira. When an exchange rate moves or a diligence check gets flagged days before the vote, nobody re-runs the downside math in time. Hurdle puts an enforceable approval gate directly inside Jira and Confluence."

- **Portfolio gate view** (`assets/video/recordings/01-portfolio-to-deal.mp4`, `assets/video/stills/02-portfolio-4k.png`):
  > "Open Hurdle inside any Jira project and the committee sees every active deal in one view. Meridian Healthcare Malaysia clears the hurdle, Harborline Cold Logistics is at risk, and Surya Diagnostics is blocked by a flagged accreditation ticket. Gate status writes to native Jira issue properties, so filtering blocked deals works in standard JQL."

- **Outcome curve and breakevens** (`assets/video/stills/03-deal-cleared-1080p.png`):
  > "Open Meridian Healthcare Malaysia. One verdict at the top, three key figures, one outcome curve, and plain-English breakevens underneath. The committee sees immediately where the deal fails: if revenue growth drops below 13.8%, or if USD/MYR rises above 4.56."

- **Live macro shock** (`assets/video/recordings/02-shock-morph.mp4`, `assets/video/stills/04-shock-1080p.png`):
  > "Switch to Scenarios and apply a ringgit stress or macro combo shock. The correlated downside engine recalculates inside Forge, the outcome curve morphs, and the gate flips to Blocked when the downside case crosses the committee loss limit."

- **Show the math and audit verification** (`assets/video/recordings/03-show-the-math.mp4`):
  > "All technical detail stays behind Show the math: correlated fat-tailed scenarios compared against a naive independent normal curve, the full driver correlation matrix, and one-click verification of the audit hash chain."

- **Flagged diligence blocking Jira approval** (`assets/video/recordings/04-blocked-deal-dark.mp4`, `assets/video/stills/05-blocked-4k.png`):
  > "On Surya Diagnostics ASEAN, a flagged Jira accreditation ticket widens uncertainty and locks the gate. When someone tries to move the ticket to Approved or Done, our Jira workflow validator blocks the transition with the exact reason. If the committee proceeds anyway, they record a written override that revokes automatically on any input change."

- **Confluence live macro and Rovo Deal Assistant** (`assets/video/recordings/05-confluence-macro.mp4`, `assets/video/stills/06-rovo-1080p.png`, `assets/video/stills/07-confluence-1080p.png`):
  > "Inside Confluence, the live macro displays gate status without modifying memo text, posting updates as footer comments. In Rovo or over our Forge MCP server, committee members ask what it takes to clear a deal and get exact engine-verified thresholds."

- **Architecture close** (`assets/submission/architecture.png`, `assets/submission/how-it-works.png`):
  > "Everything runs inside Atlassian Forge with zero external data egress, eligible for Runs on Atlassian."
