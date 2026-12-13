# Hurdle Privacy Policy

Last updated: December 13, 2026

Hurdle is a serverless Atlassian Forge application for Jira Cloud and Confluence Cloud.

## Data Residency and Egress

- **Zero external egress:** Hurdle executes inside Atlassian's Forge runtime and stores all application data inside Atlassian Forge Key-Value Storage (`@forge/kvs`) within the customer's Atlassian tenant.
- **No external servers or third-party AI:** Hurdle sends no deal assumptions, financial figures, Jira issues, or Confluence content to any external server or external AI service. Industry reference tables (Aswath Damodaran NYU Stern historical and Jan 2026 datasets) are bundled locally inside the app package. AI features run exclusively through Atlassian Rovo and Atlassian Forge MCP.

## Permissions and Data Accessed

Hurdle requests 8 minimal Forge scopes:

- `storage:app` to store deal models, simulation results, saved import mappings, and tamper-evident audit logs inside tenant-scoped Forge storage.
- `read:jira-work` and `write:jira-work` to verify user project permissions (`api.asUser()`), read linked diligence ticket states and `.xlsx`/`.csv` attachments (capped at 10 MB), write indexed gate properties (`hurdleGate`, `hurdleChance`, `hurdleBlockers`), post gate comments, create diligence tasks, and perform zero-setup auto-revert transitions.
- `read:page:confluence`, `write:page:confluence`, `read:space:confluence`, `delete:page:confluence`, and `write:comment:confluence` (optional) to read memo assumption tables, render the live Confluence macro, post gate notes as footer comments, maintain Confluence Decision Record pages, and clean up demo pages on reset.

## Personal Data and Retention

- **Zero personal data stored:** Hurdle does not persist Atlassian `accountId` strings, email addresses, or user display names in Forge storage. Audit records store only a closed set of 5 non-personal role references (`Analyst`, `Committee reviewer`, `Jira automation`, `Rovo assistant`, or `System`), and ticket bindings store assignment status (`Assigned` or `Unassigned`) without user names.
- **Clean uninstall and deletion:** Uninstalling Hurdle from your Atlassian site immediately revokes all app permissions and isolates/removes app access. Before or without uninstalling, site users can delete any single deal or remove all seeded demo deals, Jira tickets, Confluence pages, and storage records in one click using **Reset demo** inside Hurdle.

## Contact

For privacy or security questions, email josuetdedeus@gmail.com.
