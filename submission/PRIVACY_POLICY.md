# Hurdle Privacy Policy

Last updated: December 12, 2026

Hurdle is a serverless Atlassian Forge application for Jira Cloud and Confluence Cloud.

## Data Residency and Egress

- **Zero external egress:** Hurdle executes inside Atlassian's Forge runtime and stores all application data inside Atlassian Forge Key-Value Storage (`@forge/kvs`) within the customer's Atlassian tenant.
- **No external servers or third-party AI:** Hurdle sends no deal assumptions, financial figures, Jira issues, or Confluence content to any external server or external AI service. Industry reference tables (Aswath Damodaran, January 2026 NYU Stern) are bundled locally inside the app package. AI features run exclusively through Atlassian Rovo and Atlassian Forge MCP.

## Permissions and Data Accessed

Hurdle requests 8 minimal Forge scopes:

- `storage:app` to store deal models, simulation results, saved import mappings, and tamper-evident audit logs inside tenant-scoped Forge storage.
- `read:jira-work` and `write:jira-work` to read linked diligence ticket states and `.xlsx`/`.csv` attachments, write indexed gate properties (`hurdleGate`, `hurdleChance`, `hurdleBlockers`), post gate comments, create diligence tasks, and perform zero-setup auto-revert transitions.
- `read:page:confluence`, `write:page:confluence`, `read:space:confluence`, `read:comment:confluence`, and `write:comment:confluence` (optional) to read memo assumption tables, render the live Confluence macro, post gate notes as footer comments, and maintain Confluence Decision Record pages.

## Personal Data and Retention

- **Zero personal data stored:** Hurdle does not persist Atlassian `accountId` strings, email addresses, or user display names in Forge storage. Audit records store non-personal role references (for example `Committee reviewer`, `Analyst`, `Jira automation`, or `Rovo assistant`), and ticket bindings store assignment status (`Assigned` or `Unassigned`) without user names.
- **Clean uninstall and deletion:** Uninstalling Hurdle from your Atlassian site immediately revokes all app permissions and isolates/removes app access. Before or without uninstalling, site users can delete all seeded demo deals, Jira tickets, Confluence pages, and storage records in one click using **Reset demo** inside Hurdle.

## Contact

For privacy or security questions, email josuetdedeus@gmail.com.
