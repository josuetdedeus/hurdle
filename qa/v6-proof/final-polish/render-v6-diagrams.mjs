import { createRequire } from 'node:module';
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';

const require = createRequire(import.meta.url);
const { chromium } = require('C:/Users/josue/.t3/userdata/providers/antigravity/ac0a3dfd6dddb20962cecff6ee5fe65e19d3923be20e52c5ab52ff877f7e4c32/antigravity-acp/brain/df1fde68-364b-4ad5-8b2f-13c44769a7f8/scratch/pw/node_modules/playwright-core');

const ROOT = 'C:/Users/josue/codegeist/hurdle';
const PROOF = join(ROOT, 'qa/v6-proof/final-polish');
mkdirSync(PROOF, { recursive: true });

const ARCH_HTML = `<!DOCTYPE html>
<html>
<head>
<meta charset="utf-8" />
<style>
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body {
    width: 1600px; height: 920px; background: #F3F5EE; color: #0F2410;
    font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Inter, sans-serif;
    padding: 40px 48px; display: flex; flex-direction: column; justify-content: space-between;
  }
  .header { display: flex; justify-content: space-between; align-items: flex-end; border-bottom: 1px solid rgba(15,36,16,0.14); padding-bottom: 18px; }
  .brand { font-size: 13px; font-weight: 700; letter-spacing: 0.08em; text-transform: uppercase; color: #1F4D1A; margin-bottom: 6px; }
  h1 { font-size: 30px; font-weight: 700; letter-spacing: -0.02em; }
  .badge { background: #1F4D1A; color: #F3F5EE; padding: 7px 14px; border-radius: 999px; font-size: 13px; font-weight: 600; }
  .grid { display: grid; grid-template-columns: 1.05fr 1.25fr 1.05fr; gap: 22px; flex: 1; margin: 24px 0; }
  .col { background: #FFFFFF; border: 1px solid rgba(15,36,16,0.13); border-radius: 14px; padding: 22px; display: flex; flex-direction: column; gap: 14px; box-shadow: 0 6px 20px rgba(15,36,16,0.05); }
  .col-title { font-size: 13px; font-weight: 700; letter-spacing: 0.06em; text-transform: uppercase; color: #1F4D1A; display: flex; justify-content: space-between; align-items: center; }
  .card { background: #F8FAF4; border: 1px solid rgba(15,36,16,0.10); border-radius: 10px; padding: 14px 16px; }
  .card.dark { background: #0F2410; color: #F3F5EE; border-color: #1F4D1A; }
  .card h3 { font-size: 15px; font-weight: 650; margin-bottom: 5px; }
  .card p { font-size: 13px; line-height: 1.45; color: #3F4E3E; }
  .card.dark p { color: rgba(243,245,238,0.82); }
  .mono { font-family: ui-monospace, Consolas, monospace; font-size: 12px; background: rgba(15,36,16,0.07); padding: 2px 6px; border-radius: 4px; }
  .card.dark .mono { background: rgba(198,242,78,0.18); color: #C6F24E; }
  .pill-row { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 8px; }
  .pill { font-size: 11.5px; font-weight: 600; padding: 3px 9px; border-radius: 999px; background: #E8EFE2; color: #1F4D1A; }
  .card.dark .pill { background: rgba(198,242,78,0.18); color: #C6F24E; }
  .footer { display: flex; justify-content: space-between; font-size: 13px; color: #3F4E3E; border-top: 1px solid rgba(15,36,16,0.12); padding-top: 14px; }
</style>
</head>
<body>
  <div class="header">
    <div>
      <div class="brand">HURDLE · ATLASSIAN FORGE SYSTEM ARCHITECTURE (v6 / PRODUCTION)</div>
      <h1>Zero-egress M&amp;A decision gate running natively inside Jira, Confluence, Rovo &amp; MCP</h1>
    </div>
    <div class="badge">Runs on Atlassian · Zero External Egress · 512 MB Arm64</div>
  </div>

  <div class="grid">
    <div class="col">
      <div class="col-title"><span>1. Atlassian Surfaces</span><span class="mono">React 18 + ADS</span></div>
      <div class="card">
        <h3>Jira Project Space Tab &amp; Issue Views</h3>
        <p>Full-height space tab (<span class="mono">jira:projectPage</span>), deal ticket panel (<span class="mono">jira:issuePanel</span>), and right-hand glance (<span class="mono">jira:issueContext</span>).</p>
        <div class="pill-row"><span class="pill">12 International Deals</span><span class="pill">Timeline Replay</span><span class="pill">Editable Rules</span></div>
      </div>
      <div class="card">
        <h3>Confluence Live Memo &amp; Decision Record</h3>
        <p>Non-destructive live card (<span class="mono">macro</span>), header status (<span class="mono">contentBylineItem</span>), and footer gate notes.</p>
      </div>
      <div class="card">
        <h3>Deal Intake &amp; Security Boundary</h3>
        <p>Excel/CSV attachment import (10 MB cap), Confluence table import, and Damodaran Jan 2026 guided form. User reads run as <span class="mono">api.asUser()</span>; mutations verify Jira project permissions.</p>
      </div>
    </div>

    <div class="col">
      <div class="col-title"><span>2. Forge Quant Engine &amp; Storage</span><span class="mono">Node.js 24</span></div>
      <div class="card dark">
        <h3>Correlated Student-t Monte Carlo Engine</h3>
        <p>5,000 deterministic Mulberry32 trials (df=5, Cholesky PSD repair) evaluating acquirer NPV, Deal IRR, Year-3 ROIC vs WACC, steady-state terminal Capex, limited-liability floor (&gt;= -100%), and CRN breakevens in &lt;250 ms.</p>
        <div class="pill-row"><span class="pill">Damodaran Jan 2026 (94 industries)</span><span class="pill">50%/70% · -50% CVaR</span></div>
      </div>
      <div class="card">
        <h3>Two-Layer Approval Guard</h3>
        <p><strong>Layer 1 (zero setup):</strong> <span class="mono">avi:jira:updated:issue</span> auto-reverts Blocked tickets moved to Done with 20s loop cooldown.<br/><strong>Layer 2 (hard stop):</strong> <span class="mono">jira:workflowValidator</span> blocks transitions on company- &amp; team-managed workflows.</p>
      </div>
      <div class="card">
        <h3>Partitioned Forge KVS &amp; SHA-256 Audit Chain</h3>
        <p>Per-snapshot keys (<span class="mono">thesis:{id}:audit:{seq}</span>) + versioned head index for concurrent safety, O(1) issue/page maps, zero PII stored (fixed role labels only).</p>
      </div>
    </div>

    <div class="col">
      <div class="col-title"><span>3. Rovo Agent &amp; Forge MCP</span><span class="mono">9 Shared Actions</span></div>
      <div class="card dark">
        <h3>Rovo Deal Assistant (<span class="mono">rovo:agent</span>)</h3>
        <p>Structured review skill (<span class="mono">rovo:skill</span>) answers breakeven, downside risk, and IC memo requests inside Jira &amp; Confluence using engine-verified snapshots.</p>
      </div>
      <div class="card">
        <h3>Forge MCP Server (<span class="mono">rovo:mcp</span>)</h3>
        <p>Native Atlassian OAuth 2.1 PKCE endpoint:<br/><span class="mono">mcp.atlassian.com/forge/86ef8c82...</span></p>
        <div class="pill-row">
          <span class="pill">list_theses</span><span class="pill">get_thesis_state</span><span class="pill">check_ic_gate</span>
          <span class="pill">path_to_clear</span><span class="pill">biggest_risk</span><span class="pill">draft_ic_summary</span>
          <span class="pill">preview_macro_shock (GET)</span><span class="pill">commit_macro_shock (TRIGGER)</span><span class="pill">create_diligence_task</span>
        </div>
      </div>
      <div class="card">
        <h3>Native Jira Search &amp; Governance</h3>
        <p>Indexed <span class="mono">jira:entityProperty</span> enables JQL (<span class="mono">hurdleGate = "Blocked"</span>) while enforcement reads exclusively from app-owned Forge KVS.</p>
      </div>
    </div>
  </div>

  <div class="footer">
    <span><strong>8 minimal Forge scopes:</strong> storage:app · read/write:jira-work · read/write/delete:page:confluence · read:space:confluence · write:comment:confluence</span>
    <span><strong>Verified:</strong> 64 automated tests (59 backend + 5 UI) · 29 Forge resolvers · Live Rovo + OAuth 2.1 MCP verified</span>
  </div>
</body>
</html>`;

const HOW_HTML = `<!DOCTYPE html>
<html>
<head>
<meta charset="utf-8" />
<style>
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body {
    width: 1600px; height: 840px; background: #F3F5EE; color: #0F2410;
    font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Inter, sans-serif;
    padding: 44px 52px; display: flex; flex-direction: column; justify-content: space-between;
  }
  .brand { font-size: 13px; font-weight: 700; letter-spacing: 0.08em; text-transform: uppercase; color: #1F4D1A; margin-bottom: 6px; }
  h1 { font-size: 32px; font-weight: 700; letter-spacing: -0.02em; }
  .sub { font-size: 16px; color: #3F4E3E; margin-top: 6px; }
  .steps { display: grid; grid-template-columns: repeat(4, 1fr); gap: 22px; margin: 30px 0; flex: 1; }
  .step { background: #FFFFFF; border: 1px solid rgba(15,36,16,0.12); border-radius: 16px; padding: 26px 22px; display: flex; flex-direction: column; justify-content: space-between; box-shadow: 0 8px 24px rgba(15,36,16,0.06); }
  .step.hero { background: #0F2410; color: #F3F5EE; border-color: #1F4D1A; }
  .num { display: inline-flex; align-items: center; justify-content: center; width: 34px; height: 34px; border-radius: 999px; background: #C6F24E; color: #0F2410; font-weight: 800; font-size: 16px; margin-bottom: 16px; }
  .step h2 { font-size: 20px; font-weight: 700; margin-bottom: 10px; line-height: 1.25; }
  .step p { font-size: 14px; line-height: 1.55; color: #3F4E3E; }
  .step.hero p { color: rgba(243,245,238,0.85); }
  .tag { margin-top: 18px; padding-top: 14px; border-top: 1px solid rgba(15,36,16,0.10); font-family: ui-monospace, Consolas, monospace; font-size: 12px; color: #1F4D1A; font-weight: 600; }
  .step.hero .tag { border-top-color: rgba(243,245,238,0.15); color: #C6F24E; }
  .footer { display: flex; justify-content: space-between; font-size: 13.5px; color: #3F4E3E; border-top: 1px solid rgba(15,36,16,0.12); padding-top: 16px; gap: 24px; }
</style>
</head>
<body>
  <div>
    <div class="brand">HOW HURDLE WORKS INSIDE JIRA &amp; CONFLUENCE</div>
    <h1>Connect deal models, Jira due diligence, and approval gates in four steps</h1>
    <div class="sub">No external servers, no spreadsheets drifting out of date before the committee vote.</div>
  </div>

  <div class="steps">
    <div class="step">
      <div>
        <div class="num">1</div>
        <h2>Import or load deal assumptions</h2>
        <p>Click <strong>New deal</strong> to upload an Excel/CSV model from Jira, import a Confluence assumption table, or start from bundled Damodaran Jan 2026 industry defaults.</p>
      </div>
      <div class="tag">Excel · CSV · Confluence · 12 Public Filings</div>
    </div>

    <div class="step">
      <div>
        <div class="num">2</div>
        <h2>Bind drivers to Jira diligence checks</h2>
        <p>Link regulatory, legal, or commercial Jira tickets directly to model drivers. Flagging a ticket widens uncertainty (up to 2.5x) and locks critical approval checks live.</p>
      </div>
      <div class="tag">avi:jira:updated:issue · JQL hurdleGate</div>
    </div>

    <div class="step hero">
      <div>
        <div class="num">3</div>
        <h2>Run 5,000 scenarios &amp; enforce the gate</h2>
        <p>Correlated Student-t Monte Carlo checks NPV (&gt;=70% Clears, 50% to 70% At risk, &lt;50% Blocked) and worst-5% downside (-50% cap, editable). Blocked deals auto-revert or stop via validator.</p>
      </div>
      <div class="tag">Auto-revert Guard + Hard Workflow Validator</div>
    </div>

    <div class="step">
      <div>
        <div class="num">4</div>
        <h2>Ask Rovo, MCP, or step Timeline Replay</h2>
        <p>Ask <strong>Hurdle Deal Assistant</strong> in Rovo or any OAuth 2.1 Forge MCP client what has to be true to clear, preview shocks read-only, and step through Timeline Replay dates.</p>
      </div>
      <div class="tag">9 Live Rovo &amp; MCP Tools · SHA-256 Audit</div>
    </div>
  </div>

  <div class="footer">
    <span><strong>12 hand-picked public deals (2 Clears · 1 At risk · 9 Blocked):</strong> 4/4 blocked before bad outcome, 3/4 cleared or at risk among worked deals (1 false alarm, 4 early). Defaults revised once in v6, then frozen.</span>
    <span><strong>100% Runs on Atlassian</strong> · Zero PII stored</span>
  </div>
</body>
</html>`;

async function main() {
  const browser = await chromium.connectOverCDP('http://localhost:9222');
  const page = await browser.contexts()[0].newPage();
  await page.bringToFront();
  try {
    await page.setViewportSize({ width: 1600, height: 920 });
    await page.setContent(ARCH_HTML, { waitUntil: 'load' });
    await page.screenshot({ path: join(ROOT, 'assets/submission/architecture.png'), animations: 'disabled' });

    await page.setViewportSize({ width: 1600, height: 840 });
    await page.setContent(HOW_HTML, { waitUntil: 'load' });
    await page.screenshot({ path: join(ROOT, 'assets/submission/how-it-works.png'), animations: 'disabled' });
    await page.screenshot({ path: join(PROOF, 'how-it-works-v6.png'), animations: 'disabled' });
    console.log('Rendered updated v6 architecture.png and how-it-works.png!');
  } finally {
    await page.close().catch(() => {});
    await browser.close().catch(() => {});
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
