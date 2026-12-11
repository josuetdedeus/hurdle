# Hurdle Privacy Policy

Last updated: December 11, 2026

Hurdle is a serverless Atlassian Forge application developed for Jira Cloud and Confluence Cloud.

## Data Processing & Residency
- **Zero External Egress:** Hurdle executes 100% inside Atlassian's Forge runtime and stores all application state exclusively inside Atlassian Forge Key-Value Storage (`@forge/kvs`) within the customer's Atlassian tenant.
- **No Third-Party Servers or LLMs:** Hurdle transmits zero deal assumptions, financial figures, Jira issues, or Confluence content to any external server or third-party AI provider. AI assistance runs natively through Atlassian Rovo and Atlassian Forge MCP.

## Data Accessed
Hurdle requests only the minimum Forge permissions required to operate:
- `storage:app` to store deal models, simulation snapshots, and SHA-256 audit logs inside tenant-scoped Forge KVS.
- `read:jira-work` and `write:jira-work` to read linked due-diligence issue states, write indexed gate entity properties, post plain-English gate notes, and enforce approval transitions.
- `read:page:confluence`, `write:page:confluence`, `read:space:confluence`, `read:comment:confluence`, and `write:comment:confluence` (optional) to read memo assumption tables, display the live Confluence macro, and post gate transition footer comments.

## Personal Data & Retention
- Hurdle records Atlassian `accountId` identifiers solely for audit trail attribution inside the customer's tenant storage. No email addresses, passwords, or payment details are collected.
- Uninstalling Hurdle from an Atlassian site removes access immediately, and site administrators can delete all demo/deal data at any time via the in-app Reset action.

## Contact
For privacy or security questions, contact the app maintainer via the Atlassian Marketplace support contact listed on the app profile.
