import { copyFileSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const repo = 'C:/Users/josue/codegeist/hurdle';
const v64 = join(repo, 'qa/v6-proof/V6-4');

// 1. Archive old v5 direct-handler log to qa/tool-handler-test-log.md with clear honest header
const oldRovoPath = join(repo, 'qa/rovo-transcript.md');
const oldRovo = readFileSync(oldRovoPath, 'utf8');
if (oldRovo.includes('action handlers (`src/rovo/actions.ts`)')) {
  const archived =
    `# Hurdle Local Tool Handler Test Log (Archived v5 Reference)\n\n` +
    `> **Note:** This file is a local Node.js direct-handler test log invoking \`src/rovo/actions.ts\` functions directly (not a live Rovo chat session and not a live OAuth MCP session). For the **real live browser Rovo chat transcript** on production, see [qa/rovo-transcript.md](rovo-transcript.md). For the **real live OAuth 2.1 PKCE MCP client transcript** on production, see [qa/mcp-transcript.md](mcp-transcript.md).\n\n---\n\n` +
    oldRovo;
  writeFileSync(join(repo, 'qa/tool-handler-test-log.md'), archived);
}

// 2. Write REAL LIVE ROVO BROWSER TRANSCRIPT -> qa/rovo-transcript.md
const rovoData = JSON.parse(readFileSync(join(v64, 'live-rovo-transcript.json'), 'utf8'));
const rovoLines = [
  '# Hurdle Live Rovo Agent Transcript (Real Production Browser Session)',
  '',
  '- **Session Type:** **Real live Atlassian Rovo chat session** executed in Chrome against the live production site (not a direct handler test).',
  `- **Site:** \`${rovoData.site}\` (Jira project \`CD\`)`,
  `- **Environment & Version:** \`${rovoData.environment}\` — \`${rovoData.appVersion}\``,
  `- **Rovo Agent:** \`${rovoData.agentName}\` (\`hurdle-analyst-agent\`)`,
  `- **Captured (UTC):** \`${rovoData.capturedAt}\``,
  `- **Questions Tested:** ${rovoData.questionCount} live prompts across 7+ deals, read-only shock preview, IC summary draft, unknown-deal refusal (\`AAPL-NFLX\`), and out-of-scope stock-advice refusal.`,
  `- **Live Bug Caught & Fixed During Testing:** ${rovoData.liveBugCaughtAndFixed}`,
  '- **Browser Screenshots:** `qa/v6-proof/V6-4/rovo-01-portfolio.png`, `rovo-02-mars-path.png`, `rovo-03-shock-preview.png`, `rovo-04-unknown-refusal.png` (and `assets/submission/gallery/05-rovo-live.png`).',
  '- **Raw JSON Proof:** `qa/v6-proof/V6-4/live-rovo-transcript.json`',
  '- **Archived v5 Direct Handler Log:** `qa/tool-handler-test-log.md` (clearly labeled as local handler test log, not live Rovo).',
  '',
  '---',
  '',
];

for (const turn of rovoData.transcript) {
  rovoLines.push(`## ${turn.id} (${turn.category})`);
  rovoLines.push(`- **Timestamp (UTC):** \`${turn.timestamp}\``);
  if (turn.elapsedSec) rovoLines.push(`- **Live Response Time:** \`${turn.elapsedSec}s\``);
  rovoLines.push(`- **User Prompt:** ${turn.prompt}`);
  rovoLines.push('');
  rovoLines.push('**Hurdle Deal Assistant (Live Rovo Reply):**');
  rovoLines.push('');
  const cleanedReply = String(turn.reply)
    .replace(/^Sent by Rovo\s*\n*/i, '')
    .replace(/^Referencing\nhttps?:\/\/[^\n]+\n, \(opens new window\)\nSent by Rovo\s*\n*/i, '');
  for (const line of cleanedReply.split('\n')) {
    rovoLines.push(`> ${line}`);
  }
  rovoLines.push('');
  rovoLines.push('---');
  rovoLines.push('');
}

writeFileSync(join(repo, 'qa/rovo-transcript.md'), rovoLines.join('\n'));

// 3. Write REAL LIVE OAUTH 2.1 MCP CLIENT TRANSCRIPT -> qa/mcp-transcript.md
const mcpData = JSON.parse(readFileSync(join(v64, 'live-mcp-transcript.json'), 'utf8'));
const mcpLines = [
  '# Hurdle Live Forge MCP Server Transcript (Real OAuth 2.1 PKCE Client Session)',
  '',
  '- **Session Type:** **Real live Streamable HTTP MCP JSON-RPC session** authenticated end-to-end via RFC 9728 Protected Resource Metadata discovery, RFC 7591 Dynamic Client Registration (`auth.atlassian.com/.../dcr/register`), and OAuth 2.1 Authorization Code + PKCE (`S256`) consent on Atlassian Cloud (not a local mock or direct handler call).',
  `- **MCP Endpoint:** \`${mcpData.endpoint}\``,
  `- **Site:** \`https://${mcpData.site}\` (Jira project \`CD\`)`,
  `- **Environment & Version:** \`${mcpData.environment}\` (verified against production deployment \`${mcpData.appVersion}\`, with \`3.3.0\` syncing the \`gateThresholdGuide\` text)`,
  `- **Client:** \`${mcpData.clientName}\``,
  `- **Captured (UTC):** \`${mcpData.capturedAt}\``,
  '- **OAuth Token Handling:** Short-lived Bearer token held strictly in process memory for the session; never printed, logged, or written to disk.',
  '- **OAuth Consent Proof Screenshot:** `qa/v6-proof/V6-4/mcp-oauth-step-3.png`',
  '- **Raw JSON-RPC Proof:** `qa/v6-proof/V6-4/live-mcp-transcript.json`',
  '',
  '## Summary Table (All 9 Production MCP Tools + Protocol Handshake + Unknown Deal Refusal)',
  '',
  '| Step | JSON-RPC Method / Tool | HTTP Status | Latency | Error? |',
  '|---|---|---:|---:|---|',
];

for (const st of mcpData.steps) {
  const isErr = Boolean(st.response?.error || st.response?.result?.isError);
  mcpLines.push(
    `| ${st.step} | \`${st.tool ?? st.request?.method}\` | ${st.httpStatus} | ${st.elapsedMs} ms | ${isErr ? 'Yes' : 'No'} |`,
  );
}
mcpLines.push('');
mcpLines.push('---');
mcpLines.push('');

for (const st of mcpData.steps) {
  mcpLines.push(`## ${st.step}`);
  mcpLines.push(`- **HTTP Status:** \`${st.httpStatus}\` | **Latency:** \`${st.elapsedMs} ms\``);
  mcpLines.push('');
  mcpLines.push('**Request (JSON-RPC 2.0):**');
  mcpLines.push('```json');
  mcpLines.push(JSON.stringify(st.request, null, 2));
  mcpLines.push('```');
  mcpLines.push('');
  mcpLines.push('**Response (JSON-RPC 2.0):**');
  mcpLines.push('```json');
  // Pretty-print embedded tool text JSON cleanly if present, capped cleanly for readability while preserving full payload in raw JSON proof
  const respText = JSON.stringify(st.response, null, 2);
  if (respText.length > 4200) {
    mcpLines.push(respText.slice(0, 4200) + '\n... [truncated in Markdown summary; full verbatim JSON-RPC response saved in qa/v6-proof/V6-4/live-mcp-transcript.json]');
  } else {
    mcpLines.push(respText);
  }
  mcpLines.push('```');
  mcpLines.push('');
}

writeFileSync(join(repo, 'qa/mcp-transcript.md'), mcpLines.join('\n'));
console.log('Generated qa/rovo-transcript.md, qa/mcp-transcript.md, and archived qa/tool-handler-test-log.md!');
