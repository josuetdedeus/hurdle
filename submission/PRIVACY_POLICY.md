# Hurdle Privacy Policy

Last updated: December 11, 2026

Hurdle is a serverless Atlassian Forge application for Jira Cloud and Confluence Cloud.

## Data Residency and Egress

- **Zero external egress:** Hurdle executes inside Atlassian's Forge runtime and stores all application data inside Atlassian Forge Key-Value Storage (`@forge/kvs`) within the customer's Atlassian tenant.
- **No external servers or third-party AI:** Hurdle sends no deal assumptions, financial figures, Jira issues, or Confluence content to any external server or external AI service. AI features run through Atlassian Rovo and Atlassian Forge MCP.

## Permissions and Data Accessed

Hurdle requests the minimum Forge scopes required to operate:

- `storage:app` to store deal models, simulation results, and audit logs inside tenant-scoped Forge storage.
- `read:jira-work` and `write:jira-work` to read linked diligence ticket states, write indexed gate properties, post gate notes, and enforce approval transitions.
- `read:page:confluence`, `write:page:confluence`, `read:space:confluence`, `read:comment:confluence`, and `write:comment:confluence` (optional) to read memo assumption tables, render the live Confluence macro, and post gate notes as footer comments.

## Personal Data and Retention

- Hurdle stores Atlassian `accountId` strings strictly for audit attribution inside the customer's tenant storage. No email addresses, passwords, or payment details are collected.
- Uninstalling Hurdle revokes access immediately. Site administrators can remove demo or deal records at any time from inside the app.

## Contact

For privacy or security questions, contact the maintainer through the Atlassian Marketplace support contact listed on the app profile.
