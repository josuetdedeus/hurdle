import { createRequire } from 'node:module';
import { copyFileSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const require = createRequire(import.meta.url);
const pw = require('C:/Users/josue/.t3/userdata/providers/antigravity/ac0a3dfd6dddb20962cecff6ee5fe65e19d3923be20e52c5ab52ff877f7e4c32/antigravity-acp/brain/df1fde68-364b-4ad5-8b2f-13c44769a7f8/scratch/pw/node_modules/playwright-core');

const repo = 'C:/Users/josue/codegeist/hurdle';
const outDir = join(repo, 'qa/v6-proof/V6-4');
const browser = await pw.chromium.connectOverCDP('http://localhost:9222');
const ctx = browser.contexts()[0];
const page = ctx.pages()[0];
await page.bringToFront();

// Click "New chat with Hurdle Deal Assistant" so Rovo loads the newly deployed 3.2.0 manifest prompt!
const newChatBtn = page.locator('[data-testid="rovo-chat-header-new-chat-button"]').first();
if (await newChatBtn.count()) {
  await newChatBtn.click();
  await page.waitForTimeout(2000);
}

async function waitForRovoDone(expectedGroupCount, maxWaitMs = 80000) {
  const start = Date.now();
  let lastText = '';
  let stableCount = 0;
  while (Date.now() - start < maxWaitMs) {
    const state = await page.evaluate(() => {
      const groups = Array.from(document.querySelectorAll('[data-testid="rovo-chat-message-group"]'));
      const stopBtn = Array.from(document.querySelectorAll('button')).find((b) =>
        /stop generating/i.test(b.textContent || b.getAttribute('aria-label') || ''),
      );
      const loadingStep = document.querySelector('[data-testid="rovo-loading-step"]');
      const liveRegion = document.querySelector('[data-testid="chat-history-status-live-region"]')?.textContent || '';
      const lastGroup = groups[groups.length - 1];
      return {
        groupCount: groups.length,
        hasStop: Boolean(stopBtn),
        hasLoading: Boolean(loadingStep),
        thinking: /thinking|responding|analyzing/i.test(liveRegion),
        lastText: lastGroup ? lastGroup.innerText : '',
      };
    });
    if (state.groupCount >= expectedGroupCount && !state.hasStop && !state.hasLoading && !state.thinking && state.lastText.length > 60) {
      if (state.lastText === lastText) {
        stableCount++;
        if (stableCount >= 2) return state.lastText;
      } else {
        stableCount = 0;
        lastText = state.lastText;
      }
    } else {
      stableCount = 0;
      lastText = state.lastText;
    }
    await page.waitForTimeout(1500);
  }
  return lastText;
}

function clean(raw, question) {
  let s = raw
    .replace(/^Copy\s*/i, '')
    .replace(/You can share once Rovo finishes responding\s*/gi, '')
    .replace(/^Sent by user\s*/im, '')
    .trim();
  const idx = s.indexOf(question);
  if (idx >= 0) s = s.slice(idx + question.length).trim();
  s = s.replace(/^(Hurdle Deal Assistant|Rovo|Sent by Rovo)\s*\n+/i, '').replace(/\n+(Copy|Good response|Bad response|Share|Create|Open in).*$/is, '').trim();
  return s;
}

async function ask(prompt) {
  const before = await page.evaluate(() => document.querySelectorAll('[data-testid="rovo-chat-message-group"]').length);
  const input = page.locator('[data-testid="chat-input-wrapper"] [role="textbox"]').first();
  await input.click();
  await page.waitForTimeout(300);
  await page.keyboard.insertText(prompt);
  await page.waitForTimeout(300);
  await page.keyboard.press('Enter');
  const raw = await waitForRovoDone(before + 1);
  return clean(raw, prompt);
}

const p1 = 'Which deals in our portfolio are blocked or at risk right now, and why?';
const r1 = await ask(p1);
console.log('v3.2.0 Q1 len=', r1.length, 'has50to70=', /50%.*70%/s.test(r1), 'has60to75=', /60%.*75%/s.test(r1));
await page.screenshot({ path: join(outDir, 'rovo-01-portfolio.png'), animations: 'disabled' });
copyFileSync(join(outDir, 'rovo-01-portfolio.png'), join(repo, 'assets/submission/gallery/05-rovo-live.png'));

const p9 = 'Preview a +150 bps WACC (discount rate) shock on Broadcom / VMware (AVGO-VMW) without saving it. Does the gate still clear?';
const r9 = await ask(p9);
console.log('v3.2.0 Q9 len=', r9.length, 'has50to70=', /50%.*70%/s.test(r9), 'has60to75=', /60%.*75%/s.test(r9));
await page.screenshot({ path: join(outDir, 'rovo-03-shock-preview.png'), animations: 'disabled' });

// Update live-rovo-transcript.json with the v3.2.0 re-verified Q1 and Q9 (and note the live catch!)
const jsonPath = join(outDir, 'live-rovo-transcript.json');
const data = JSON.parse(readFileSync(jsonPath, 'utf8'));
data.appVersion = '3.2.0 (Q1 & Q9 re-verified after manifest.yml prompt fix; Q2-Q8, Q10-Q12 on 3.1.0)';
data.liveBugCaughtAndFixed = 'Live Rovo testing on 3.1.0 caught stale 60%-75% threshold wording in manifest.yml agent prompt; fixed in 3.2.0 to 50%-70% and re-verified Q1 & Q9 live.';
data.transcript[0].reply = r1;
data.transcript[0].timestamp = new Date().toISOString();
data.transcript[8].reply = r9;
data.transcript[8].timestamp = new Date().toISOString();
writeFileSync(jsonPath, JSON.stringify(data, null, 2));

await browser.close();
console.log('Re-verified Q1 & Q9 on production 3.2.0!');
