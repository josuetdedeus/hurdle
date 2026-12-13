import { createRequire } from 'node:module';
import { copyFileSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const require = createRequire(import.meta.url);
const pw = require('C:/Users/josue/.t3/userdata/providers/antigravity/ac0a3dfd6dddb20962cecff6ee5fe65e19d3923be20e52c5ab52ff877f7e4c32/antigravity-acp/brain/df1fde68-364b-4ad5-8b2f-13c44769a7f8/scratch/pw/node_modules/playwright-core');

const repo = 'C:/Users/josue/codegeist/hurdle';
const outDir = join(repo, 'qa/v6-proof/prod-live');
mkdirSync(outDir, { recursive: true });

const PROD_URL =
  'https://one-atlas-zqwo.atlassian.net/jira/software/projects/CD/apps/86ef8c82-251e-4857-95fa-67837e29e99b/b5acaadf-6bfa-4d3f-90d3-6536c0c79c45';

const browser = await pw.chromium.connectOverCDP('http://localhost:9222');
const ctx = browser.contexts()[0];
// Reuse existing foreground page so compositor is always active and screenshot is instant!
const page = ctx.pages()[0] ?? (await ctx.newPage());
await page.bringToFront();
await page.goto(PROD_URL, { waitUntil: 'domcontentloaded', timeout: 45000 });

async function waitForHurdleFrame(timeoutMs = 30000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    const f = page.frames().find((fr) => fr.url().includes('hurdle-ui'));
    if (f) {
      const txt = await f.evaluate(() => document.body?.innerText || '').catch(() => '');
      if (txt.includes('Broadcom / VMware') || txt.includes('Load the demo portfolio')) return f;
    }
    await page.waitForTimeout(1000);
  }
  throw new Error('Production Hurdle iframe did not load');
}

const frame = await waitForHurdleFrame();
console.log('Production iframe loaded:', frame.url().slice(0, 110));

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

async function snap(filename) {
  await page.bringToFront();
  await page.screenshot({ path: join(outDir, filename), animations: 'disabled', timeout: 25000 });
  console.log('Saved screenshot:', filename);
}

await page.waitForTimeout(2000);
const portfolioText = await frame.evaluate(() => document.body.innerText);
await snap('01-prod-portfolio.png');

// Backtest tab
console.log('Clicking Backtest:', await domClickByText('Backtest: What happened next', 'button'));
await page.waitForTimeout(1500);
const backtestText = await frame.evaluate(() => document.body.innerText);
await snap('02-prod-backtest.png');

// Scroll down to Backtest table rows
await frame.evaluate(() => {
  const tbl = document.querySelector('table');
  tbl?.scrollIntoView({ block: 'start' });
});
await page.waitForTimeout(600);
await snap('02b-prod-backtest-table.png');

// Switch back to Active deals & open Microsoft / Activision
await frame.evaluate(() => window.scrollTo(0, 0));
console.log('Clicking Active deals:', await domClickByText('Active deals', 'button'));
await page.waitForTimeout(1500);

const msftOpen = await frame.evaluate(() => {
  const tr = Array.from(document.querySelectorAll('tr')).find((r) => r.textContent?.includes('Microsoft / Activision'));
  if (!tr) return null;
  tr.scrollIntoView({ block: 'center' });
  const btn = Array.from(tr.querySelectorAll('button')).find((b) => b.textContent?.trim() === 'Open');
  (btn || tr).click();
  return 'msft-opened';
});
console.log('Opened MSFT-ATVI:', msftOpen);
await page.waitForTimeout(3500);

// Click 2023-04-26 CMA block in Timeline Replay so screenshot proves live date stepping!
const cmaClick = await domClickByText('2023-04-26', 'button');
console.log('Clicked MSFT Timeline 2023-04-26:', cmaClick);
await page.waitForTimeout(1200);
const msftText = await frame.evaluate(() => document.body.innerText);
await snap('03-prod-msft-timeline.png');

// Go back to portfolio & open Nippon Steel / U.S. Steel to prove -84.7% (NOT -137.1%)
console.log('Back to portfolio:', await domClickByText('^Portfolio$|^All deals$|Back to portfolio', 'button, a'));
await page.waitForTimeout(2000);
const nscOpen = await frame.evaluate(() => {
  const tr = Array.from(document.querySelectorAll('tr')).find((r) => r.textContent?.includes('Nippon Steel'));
  if (!tr) return null;
  tr.scrollIntoView({ block: 'center' });
  const btn = Array.from(tr.querySelectorAll('button')).find((b) => b.textContent?.trim() === 'Open');
  (btn || tr).click();
  return 'nsc-opened';
});
console.log('Opened NSC-USS:', nscOpen);
await page.waitForTimeout(3000);
const nscText = await frame.evaluate(() => document.body.innerText);
await snap('04-prod-nsc-uss-fixed.png');

// Return to Portfolio view
await domClickByText('^Portfolio$|^All deals$|Back to portfolio', 'button, a');
await page.waitForTimeout(1500);

// Copy updated production screenshots to README & assets/submission/gallery
copyFileSync(join(outDir, '01-prod-portfolio.png'), join(repo, 'assets/readme-hero.png'));
copyFileSync(join(outDir, '01-prod-portfolio.png'), join(repo, 'assets/submission/gallery/01-portfolio.png'));
copyFileSync(join(outDir, '02-prod-backtest.png'), join(repo, 'assets/submission/gallery/07-backtest-what-happened-next.png'));
copyFileSync(join(outDir, '03-prod-msft-timeline.png'), join(repo, 'assets/submission/gallery/08-timeline-replay.png'));

const report = {
  verifiedAt: new Date().toISOString(),
  environment: 'production',
  version: '3.1.0',
  site: 'one-atlas-zqwo.atlassian.net',
  url: PROD_URL,
  checks: {
    spread2Clears1AtRisk9Blocked:
      portfolioText.includes('2\nClears hurdle') &&
      portfolioText.includes('1\nAt risk') &&
      portfolioText.includes('9\nBlocked'),
    noImpossibleLossBelow100: !/-1[0-9]{2}\.\d%/.test(portfolioText + nscText),
    noDanglingAndFlagged: !/\band flagged\b/i.test(portfolioText + msftText + nscText),
    nscFixedFromMinus137: !nscText.includes('-137') && !nscText.includes('-135') && /-8[345]\.\d%/.test(nscText),
    backtest4of4Blocked: backtestText.includes('4 / 4'),
    backtest3of4Worked: backtestText.includes('3 / 4'),
    msftTimelineReplaysCmaBlock: Boolean(cmaClick) && msftText.includes('2023-04-26') && msftText.includes('Blocked'),
  },
  portfolioSummary: portfolioText.slice(0, 2800),
  backtestSummary: backtestText.slice(0, 2800),
  msftTimelineExcerpt: msftText.includes('Timeline Replay')
    ? msftText.slice(msftText.indexOf('Timeline Replay'), msftText.indexOf('Timeline Replay') + 900)
    : '',
  nscExcerpt: nscText.slice(0, 1200),
};

writeFileSync(join(outDir, 'prod-verification-report.json'), JSON.stringify(report, null, 2));
console.log('PRODUCTION VERIFICATION CHECKS:', report.checks);
await browser.close();
