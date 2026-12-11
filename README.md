# Hurdle

Automated stress-testing and approval gates inside Jira and Confluence that block investment deals the moment a market shift or due-diligence issue breaks the underlying numbers.

Built for **Codegeist 2026** (Atlassian Forge, Specialized Industries).

## Architecture
- `src/shared/` - Shared TypeScript contracts across engine, backend, Rovo/MCP, and UI.
- `src/engine/` - Pure TypeScript quantitative kernel (Cholesky correlated Student-t Monte Carlo, Assumption DAG, variance attribution, auditable IC Gate state machine).
- `src/backend/` - Partitioned Forge KVS persistence, Jira/Confluence API sync, event triggers, SHA-256 audit chain, and 1-click Demo Seed.
- `src/rovo/` - Shared action handlers powering the Hurdle Red-Team Rovo Agent (`rovo:agent`), reusable skill (`rovo:skill`), and Forge MCP server (`rovo:mcp`).
- `static/hurdle-ui/` - Custom UI (React + TypeScript + SVG) adapting automatically to Jira Project Page, Jira Issue Panel, Confluence Space Page, and Confluence Byline.
