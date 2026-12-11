# Hurdle — Atlassian Marketplace Listing Prep

Ready-to-paste copy and checklist for submitting Hurdle to the Atlassian Marketplace (free Forge app, eligible for `Runs on Atlassian`). Submit by Dec 18 to get your Marketplace review ticket link for the Codegeist 2026 bonus prize.

## Listing Metadata
- **App Name:** Hurdle
- **Tagline (max 120 chars):** Enforced acquisition approval gates in Jira & Confluence powered by correlated stress-testing and live diligence checks.
- **Category:** Finance / Project Management / Workflow
- **Pricing:** Free
- **Hosting:** Cloud (Atlassian Forge, zero external egress, eligible for Runs on Atlassian)
- **Compatible Products:** Jira (required), Confluence (optional)

## Highlights (3 Bullets)
1. **Enforce Deal Approvals in Jira:** Block deal tickets from moving to Approved or Done while hurdle probability, tail risk, or flagged critical diligence checks fail.
2. **See Exactly What Has to Be True:** Run 5,000 correlated Student-t scenarios inside Forge and read plain-English driver breakevens, review diffs, and verified SHA-256 history.
3. **Native Confluence, Rovo & MCP:** Embed live gate status inside Confluence memos without overwriting prose, query deals in JQL (`hurdleGate = "Blocked"`), and ask Rovo Deal Assistant what clears a deal.

## Assets Ready in `/assets`
- App Icon (512x512 PNG): `assets/app-icon-512.png`
- App Icon (144x144 PNG): `assets/app-icon-144.png`
- Cover / Banner (1600x900 PNG): `assets/devpost-cover.png`
- Gallery Screenshots (4 PNGs): `assets/gallery/01-portfolio-view-light.png` through `04-rovo-diff-confluence.png`
- Architecture & Workflow Diagrams: `assets/architecture-diagram.png`, `assets/how-it-works.png`

## Privacy & Security Questionnaire Answers (Runs on Atlassian)
- **Does the app store customer data outside Atlassian?** No. All data stays in `@forge/kvs` inside the customer's Atlassian tenant.
- **Does the app make outbound external network requests?** No. Zero `external.fetch` permissions declared in `manifest.yml`.
- **Personal data stored:** Only Atlassian `accountId` strings recorded as audit snapshot actors inside tenant-scoped Forge KVS; no email addresses, names, or secrets stored.
- **Privacy Policy Document:** `submission/PRIVACY_POLICY.md` (publish via GitHub Pages or a public Confluence page to supply a public URL during listing submission).
