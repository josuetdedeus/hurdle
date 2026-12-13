import { createRequire } from 'node:module';
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const require = createRequire(import.meta.url);
const pw = require('C:/Users/josue/.t3/userdata/providers/antigravity/ac0a3dfd6dddb20962cecff6ee5fe65e19d3923be20e52c5ab52ff877f7e4c32/antigravity-acp/brain/df1fde68-364b-4ad5-8b2f-13c44769a7f8/scratch/pw/node_modules/playwright-core');

const outDir = 'C:/Users/josue/codegeist/hurdle/qa/v6-proof/dev-live';
mkdirSync(outDir, { recursive: true });

const DEV_ENV_ID = '9a513d3d-a4bb-430f-8611-2a5c2963d4d7';
const SITE = 'https://one-atlas-zqwo.atlassian.net';
const targetUrl = `${SITE}/jira/software/projects/CD/apps/86ef8c82-251e-4857-95fa-67837e29e99b/${DEV_ENV_ID}`;

const browser = await pw.chromium.connectOverCDP('http://localhost:9222');
const ctx = browser.contexts()[0];
const page = await ctx.newPage();

console.log('Opening development Hurdle:', targetUrl);
await page.goto(targetUrl, { waitUntil: 'domcontentloaded', timeout: 45000 });
await page.waitForTimeout(8000);

const frame = page.frames().find((f) => f.url().includes('hurdle-ui'));
if (!frame) throw new Error('No hurdle-ui iframe found');

async function domClickByText(pattern, tagSelector = 'button, a, [role="tab"]') {
  return frame.evaluate(([pat, sel]) => {
    const rx = new RegExp(pat, 'i');
    const els = Array.from(document.querySelectorAll(sel));
    const el = els.find((e) => rx.test((e.textContent || '').trim()));
    if (!el) return null;
    el.scrollIntoView({ block: 'center' });
    el.click();
    return (el.textContent || '').trim().slice(0, 80);
  }, [pattern, tagSelector]);
}

const portfolioText = await frame.evaluate(() => document.body.innerText);
const hasBrokenDownside = /-13[0-9]\.\d%|-10[1-9]\.\d%/.test(portfolioText);
const hasBrokenPhrase = /\band flagged\b/i.test(portfolioText);
const hasNscFixed = portfolioText.includes('-84.') || portfolioText.includes('-85.') || portfolioText.includes('-83.');
await page.screenshot({ path: join(outDir, '01-dev-portfolio.png') });

// 1. Backtest tab
console.log('Clicking Backtest:', await domClickByText('Backtest: What happened next'));
await page.waitForTimeout(1500);
const backtestText = await frame.evaluate(() => document.body.innerText);
await page.screenshot({ path: join(outDir, '02-dev-backtest.png') });

// 2. Active deals -> open Microsoft / Activision
console.log('Clicking Active deals:', await domClickByText('Active deals'));
await page.waitForTimeout(1200);
const msftClick = await frame.evaluate(() => {
  const tr = Array.from(document.querySelectorAll('tr')).find((r) => r.textContent?.includes('Microsoft / Activision'));
  if (!tr) return null;
  tr.scrollIntoView({ block: 'center' });
  const btn = tr.querySelector('button');
  (btn || tr).click();
  return 'clicked-msft';
});
console.log('Opened MSFT-ATVI:', msftClick);
await page.waitForTimeout(3500);

// Scroll to Timeline Replay & click 2023-04-26 CMA block
const cmaClick = await domClickByText('2023-04-26', 'button');
console.log('Clicked Timeline 2023-04-26:', cmaClick);
await page.waitForTimeout(1200);
const msftText = await frame.evaluate(() => document.body.innerText);
await page.screenshot({ path: join(outDir, '03-dev-msft-timeline.png') });

// 3. Return to portfolio & reset demo so dev leaves zero duplicate Jira tickets in CD
console.log('Back to portfolio:', await domClickByText('Portfolio|All deals', 'button, a'));
await page.waitForTimeout(2000);
console.log('Click Reset demo:', await domClickByText('Reset demo', 'button'));
await page.waitForTimeout(1500);
const confirmedReset = await frame.evaluate(() => {
  const btns = Array.from(document.querySelectorAll('button')).filter((b) =>
    /delete demo|confirm|reset demo/i.test(b.textContent || ''),
  );
  const last = btns[btns.length - 1];
  if (last) {
    last.click();
    return last.textContent?.trim();
  }
  return null;
});
console.log('Confirmed dev reset:', confirmedReset);
await page.waitForTimeout(10000);

writeFileSync(
  join(outDir, 'dev-verification-report.json'),
  JSON.stringify(
    {
      verifiedAt: new Date().toISOString(),
      environment: 'development',
      site: 'one-atlas-zqwo.atlassian.net',
      hasBroadcom: portfolioText.includes('Broadcom / VMware'),
      hasBrokenDownside,
      hasBrokenPhrase,
      hasNscFixed,
      backtest4of4: backtestText.includes('4 / 4'),
      backtest3of4: backtestText.includes('3 / 4'),
      msftTimelineClicked: Boolean(cmaClick),
      msftTimelineBlockedOnCma: msftText.includes('2023-04-26') && msftText.includes('CMA') && msftText.includes('Blocked'),
      msftTimelineSnippet: msftText.includes('Timeline Replay')
        ? msftText.slice(msftText.indexOf('Timeline Replay'), msftText.indexOf('Timeline Replay') + 900)
        : '',
    },
    null,
    2,
  ),
);

console.log('Dev live verification report written!');
await page.close();
await browser.close();
