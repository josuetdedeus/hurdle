# Hurdle v4 audit: combined (Claude review + T3 independent audit)

Date: 2026-12-13. Two independent reviews of production v2.6.0, the repo and the submission materials:
- **Claude review** (first version of this file): judge walkthrough, video, gallery, Devpost text.
- **T3 independent audit** (`qa/T3_AUDIT.md`): 33 findings (7 critical, 13 high, 9 medium, 4 low), with evidence in `qa/t3-audit/`.

Both reached the same verdict independently: a strong prototype (T3 says top 15 to 25 percent, Claude said top 10 to 15 percent) that is not yet top 1 to 5 percent. The gap is **trust**: things a judge can break in the first three minutes, numbers a finance reviewer can disprove, and security shortcuts a Forge reviewer will reject.

## 1. What both audits agree on

| Topic | Claude | T3 |
|---|---|---|
| Demo dead end once any real deal exists; Reset leaves a broken CD-33 link | Found | F-02, F-08 |
| Judge instructions don't match the app | "left sidebar" (it's a top tab) | "Add deal" (button is "New deal"), F-27 |
| Christina Amiry described as current Atlassian staff; quote is about post-close integration | Found | F-16 |
| Broadcom/VMware EBITDA margin cited from the FCF margin | Found | F-15 |
| Year-3 ROIC below WACC on a "Clears" deal, unexplained | Found | F-15 (all 4 deals fail ROIC vs WACC, hidden by an undefined rule) |
| Committee rules (60%, -25%) look arbitrary and conflict with docs (-22%) | Found | F-27 |
| Submission images polished but flawed | Gallery names wrong, how-it-works outdated | F-25 marketplace highlights cut and mid-load, F-31 architecture label |

## 2. Found only by T3 (most serious first)

- **F-01 Security:** every resolver and Rovo action runs as the app (`asApp`) with no permission checks, so any Jira user could read restricted spreadsheets or override a gate.
- **F-03 Rovo and MCP give the wrong deal:** five tools fall back to another deal instead of "not found". Live, Rovo answered the README's own Microsoft question with Acme's numbers.
- **F-04 Missing Confluence delete scope:** Reset silently fails to delete Confluence pages.
- **F-05 Novo/Catalent currency is inverted**, and FX is applied to 100% of a mostly-US business.
- **F-06 Stale proof files:** the Rovo and MCP transcripts linked from the README are from the old Malaysian deals and still list open issues.
- **F-07 Spreadsheet import:** crashes without an Industry field; turns thousands into trillions; drops formulas silently.
- **F-09 to F-11:** names stored despite the "zero personal data" claim; the validator fails open if a log write errors; the audit chain corrupts under concurrent updates.
- **F-12 to F-14 and F-21:** "correlations off" still shares tail risk; cost synergies grow forever (flips Microsoft/Activision NPV negative when fixed); four breakeven solver bugs.
- **F-15:** filing mismatches in all 4 deals, invented Broadcom post-close milestones, and 2026 discount rates used on 2022 to 2024 deals (look-ahead bias).
- **F-17:** demo seeding runs about 25 serial calls inside a 25-second limit; large workbooks can run out of memory.
- **F-18:** "Create blank deal" copies Broadcom's numbers.
- **F-19:** the Scenarios screen shows 91% and 89% at the same time while numbers animate.
- **F-20:** Rovo previews need a confirm click; IC summaries print "Offer $0.00".
- **F-22 to F-33:** workflow edge cases, guided form bugs, accessibility (WCAG 2.2 AA), dark mode, speed (page 5 to 6 s, Rovo median 12 s), doc contradictions, weak tests, duplicated types, unused scope, polish.

## 3. Found only by Claude

- **C-1 The video is not the product running.** It is still screenshots with slow zooms (the shake). Handled later in a separate video brief.
- **C-2 Nothing is readable.** In the video and gallery, Hurdle fills about 40% of a 1920px Jira page and body text is about 11px.
- **C-3 Gallery file names don't match their content:** 02-flagged-ticket-blocking shows the deal page; 03-what-has-to-be-true shows the overview cards.
- **C-4 how-it-works.png describes the old Confluence-first product.**
- **C-5 Devpost text is missing the standard sections:** Inspiration, How we built it, Challenges, Accomplishments, What we learned.
- **C-6 The guard setup panel is expanded by default** and pushes the deals below the fold.

## 4. Decisions for the fix round

1. **No practitioner interviews.** Josué has decided against them. Replace with published evidence: SEC filings, court rulings, consulting and academic studies (T3 research appendix D.1 to D.3). The Devpost "Why it matters" section cites these.
2. **Expand the demo to 12 international deals.** Keep and correct the current 4, and add 8 from T3's shortlist (section 7 of T3_AUDIT.md). Recommended 8: Adobe/Figma, Teladoc/Livongo, Cisco/Splunk, Nippon Steel/U.S. Steel, ADNOC/Covestro, Renesas/Altium, Amazon/iRobot, Mars/Kellanova. Skip Capital One/Discover (a bank doesn't fit an EBITDA model) and Vodacom/Maziv (key numbers unverified). The portfolio must include clears, at-risk, blocked, written-down and regulator-blocked outcomes.
3. **Point-in-time inputs.** Each deal uses only data available at announcement (filings, and the market rate or Damodaran table of that year where available), so the app shows what a committee could have known then. Deals with known outcomes become a "What happened next" backtest: did Hurdle's gate warn before the write-down or block?
4. **Security over convenience:** user-initiated reads run as the user, and mutations check Jira permissions.
5. **Finance method follows standard textbook practice** (Koller/McKinsey, Damodaran) even when it moves demo results. Honest numbers beat flattering ones.
6. **Keep the brand and layout.** Fix and polish; no redesign.
7. **Video comes last**, in a separate brief, after everything else is final.

## 5. Prompt for T3

The full fix prompt is in `qa/FIX_PROMPT_V5.md`.
