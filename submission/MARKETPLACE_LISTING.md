# Hurdle Atlassian Marketplace Listing Prep

Ready-to-paste copy and asset paths for Atlassian Marketplace submission. Free Cloud Forge app, eligible for Runs on Atlassian.

## Listing Metadata

- **App Name:** Hurdle
- **Tagline:** Enforced acquisition approval gates in Jira and Confluence backed by correlated downside math and live diligence checks.
- **Category:** Finance / Project Management / Workflow
- **Pricing:** Free
- **Hosting:** Cloud (Atlassian Forge, zero external egress, eligible for Runs on Atlassian)
- **Compatible Products:** Jira (required), Confluence (optional)

## Highlights

- **Block failing deal approvals in Jira:** Stop deal tickets from moving to Approved or Done when return probability, downside tail risk, or flagged critical diligence checks breach committee limits.
- **See what has to be true:** Run correlated downside scenarios inside Forge and read plain-English breakeven thresholds, review diffs, and verified audit history.
- **Connect Confluence, Rovo, and Forge MCP:** Display live gate status inside Confluence memos without modifying page text, filter blocked deals in JQL (`hurdleGate = "Blocked"`), and ask Rovo Deal Assistant what clears a deal.

## Marketplace Assets Ready in `assets/marketplace/`

- App icon (144x144 PNG): `assets/marketplace/app-icon-144.png`
- App icon (512x512 PNG): `assets/marketplace/app-icon-512.png`
- App icon (SVG): `assets/marketplace/app-icon.svg`
- Hero banner (1120x548 PNG): `assets/marketplace/banner-1120x548.png`
- Highlight 1 (1840x900 PNG): `assets/marketplace/highlight-1-portfolio-1840x900.png`
- Highlight 2 (1840x900 PNG): `assets/marketplace/highlight-2-breakevens-1840x900.png`
- Highlight 3 (1840x900 PNG): `assets/marketplace/highlight-3-blocking-1840x900.png`

## Privacy and Security Questionnaire Answers

- **Does the app store customer data outside Atlassian?** No. All state stays inside `@forge/kvs` within the customer's Atlassian tenant.
- **Does the app make outbound external network requests?** No. Zero external fetch permissions are declared in `manifest.yml`.
- **Personal data stored:** None. Hurdle does not persist Atlassian `accountId` strings, email addresses, or user display names in Forge storage. Audit history uses non-personal role references (`Committee reviewer`, `Analyst`, `Jira automation`, `Rovo assistant`).
- **Privacy policy:** `submission/PRIVACY_POLICY.md`
