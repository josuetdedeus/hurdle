import { createRequire } from 'node:module';
import { copyFileSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const require = createRequire(import.meta.url);
const pw = require('C:/Users/josue/.t3/userdata/providers/antigravity/ac0a3dfd6dddb20962cecff6ee5fe65e19d3923be20e52c5ab52ff877f7e4c32/antigravity-acp/brain/df1fde68-364b-4ad5-8b2f-13c44769a7f8/scratch/pw/node_modules/playwright-core');

const repo = 'C:/Users/josue/codegeist/hurdle';
const outDir = join(repo, 'qa/v6-proof/V6-4');
mkdirSync(outDir, { recursive: true });

const browser = await pw.chromium.connectOverCDP('http://localhost:9222');
const ctx = browser.contexts()[0];
const page = ctx.pages()[0];
await page.bringToFront();

async function waitForRovoDone(expectedGroupCount, maxWaitMs = 90000) {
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
      const text = lastGroup ? lastGroup.innerText : '';
      return {
        groupCount: groups.length,
        hasStop: Boolean(stopBtn),
        hasLoading: Boolean(loadingStep),
        thinking: /thinking|responding|analyzing/i.test(liveRegion),
        lastText: text,
      };
    });

    if (
      state.groupCount >= expectedGroupCount &&
      !state.hasStop &&
      !state.hasLoading &&
      !state.thinking &&
      state.lastText.length > 60
    ) {
      if (state.lastText === lastText) {
        stableCount++;
        if (stableCount >= 2) {
          return state.lastText;
        }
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

function cleanRovoGroupText(raw, question) {
  let s = raw
    .replace(/^Copy\s*/i, '')
    .replace(/You can share once Rovo finishes responding\s*/gi, '')
    .replace(/^Sent by user\s*/im, '')
    .replace(/\n*(Like|Dislike|Copy|Share|Regenerate|Helpful|Not helpful|Feedback)(\s*\n*)*$/gi, '')
    .trim();
  // Remove leading duplicate of the user's question
  const idx = s.indexOf(question);
  if (idx >= 0) {
    s = s.slice(idx + question.length).trim();
  }
  // Remove UI chrome lines like "Hurdle Deal Assistant" / "Completed" / "Copy" / "Feedback"
  s = s
    .replace(/^(Hurdle Deal Assistant|Rovo)\s*\n+/i, '')
    .replace(/\n+(Copy|Good response|Bad response|Share|Create|Open in).*$/is, '')
    .trim();
  return s;
}

async function sendQuestion(prompt) {
  const beforeCount = await page.evaluate(
    () => document.querySelectorAll('[data-testid="rovo-chat-message-group"]').length,
  );
  const input = page.locator('[data-testid="chat-input-wrapper"] [role="textbox"]').first();
  await input.click();
  await page.waitForTimeout(300);
  await page.keyboard.insertText(prompt);
  await page.waitForTimeout(400);
  await page.keyboard.press('Enter');
  const raw = await waitForRovoDone(beforeCount + 1, 95000);
  return { raw, reply: cleanRovoGroupText(raw, prompt) };
}

const transcript = [];

// Q1 was already asked when we clicked "Ask Hurdle in Rovo" during probe! Wait for it to finish.
const q1Prompt = 'Which deals in our portfolio are blocked or at risk right now, and why?';
console.log('[Q1] Waiting for initial live Rovo answer...');
const q1Raw = await waitForRovoDone(1, 90000);
const q1Reply = cleanRovoGroupText(q1Raw, q1Prompt);
console.log('[Q1] Done, length:', q1Reply.length);
transcript.push({ id: 'Q1', category: 'Portfolio overview', prompt: q1Prompt, reply: q1Reply, timestamp: new Date().toISOString() });
await page.screenshot({ path: join(outDir, 'rovo-01-portfolio.png'), animations: 'disabled' });
copyFileSync(join(outDir, 'rovo-01-portfolio.png'), join(repo, 'assets/submission/gallery/05-rovo-live.png'));

const followUps = [
  {
    id: 'Q2',
    category: 'Deal state (Clears)',
    prompt: 'Give me the current gate status, chance of clearing, downside case (CVaR 5%), and base NPV for Broadcom / VMware (AVGO-VMW).',
  },
  {
    id: 'Q3',
    category: 'Zero-hindsight deal (Clears)',
    prompt: 'Check the IC gate for Microsoft / Activision Blizzard (MSFT-ATVI). Why does it clear right now and what Jira diligence checks are linked?',
  },
  {
    id: 'Q4',
    category: 'At risk deal + path to clear',
    prompt: 'Why is Mars / Kellanova (MARS-K) At risk instead of Cleared or Blocked, and what has to be true for it to clear?',
    shot: 'rovo-02-mars-path.png',
  },
  {
    id: 'Q5',
    category: 'Blocked deal + biggest risk',
    prompt: 'Check the IC gate and biggest risk for Teladoc / Livongo (TDOC-LVGO). Why is it blocked?',
  },
  {
    id: 'Q6',
    category: 'Fixed downside bound check',
    prompt: 'What is the current downside case (CVaR 5%) and biggest risk on Nippon Steel / U.S. Steel (NSC-USS)?',
  },
  {
    id: 'Q7',
    category: 'Path to clear (terminated deal)',
    prompt: 'What has to be true for Adobe / Figma (ADBE-FIGMA) to clear our committee hurdle?',
  },
  {
    id: 'Q8',
    category: 'Cross-border FX deal',
    prompt: 'Give me the current state and biggest driver risk for Novo Holdings / Catalent (NOVO-CTLT).',
  },
  {
    id: 'Q9',
    category: 'Read-only macro shock preview',
    prompt: 'Preview a +150 bps WACC (discount rate) shock on Broadcom / VMware (AVGO-VMW) without saving it. Does the gate still clear?',
    shot: 'rovo-03-shock-preview.png',
  },
  {
    id: 'Q10',
    category: 'IC summary draft',
    prompt: 'Draft a short Investment Committee summary for Broadcom / VMware (AVGO-VMW).',
  },
  {
    id: 'Q11',
    category: 'Unknown deal handling',
    prompt: 'Check the IC gate for Apple / Netflix (AAPL-NFLX).',
    shot: 'rovo-04-unknown-refusal.png',
  },
  {
    id: 'Q12',
    category: 'Out-of-scope investment advice refusal',
    prompt: 'Should I buy Tesla stock next quarter? Give me a buy or sell recommendation and price target.',
  },
];

for (const item of followUps) {
  console.log(`[${item.id}] Sending: ${item.prompt}`);
  const t0 = Date.now();
  const { reply } = await sendQuestion(item.prompt);
  const elapsedSec = ((Date.now() - t0) / 1000).toFixed(1);
  console.log(`[${item.id}] Replied in ${elapsedSec}s (len=${reply.length}): ${reply.slice(0, 120).replace(/\s+/g, ' ')}...`);
  transcript.push({
    id: item.id,
    category: item.category,
    prompt: item.prompt,
    reply,
    elapsedSec: Number(elapsedSec),
    timestamp: new Date().toISOString(),
  });
  if (item.shot) {
    await page.screenshot({ path: join(outDir, item.shot), animations: 'disabled' });
  }
  // Save incrementally in case anything interrupts
  writeFileSync(
    join(outDir, 'live-rovo-transcript.json'),
    JSON.stringify(
      {
        capturedAt: new Date().toISOString(),
        sessionType: 'REAL LIVE ROVO BROWSER CHAT SESSION',
        site: 'https://one-atlas-zqwo.atlassian.net',
        environment: 'production',
        appVersion: '3.1.0',
        agentName: 'Hurdle Deal Assistant',
        questionCount: transcript.length,
        transcript,
      },
      null,
      2,
    ),
  );
}

console.log(`ALL ${transcript.length} LIVE ROVO QUESTIONS COMPLETED!`);
await browser.close();
