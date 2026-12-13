import { createRequire } from 'node:module';
import { copyFileSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const require = createRequire(import.meta.url);
const pw = require('C:/Users/josue/.t3/userdata/providers/antigravity/ac0a3dfd6dddb20962cecff6ee5fe65e19d3923be20e52c5ab52ff877f7e4c32/antigravity-acp/brain/df1fde68-364b-4ad5-8b2f-13c44769a7f8/scratch/pw/node_modules/playwright-core');

const ROOT = 'C:/Users/josue/codegeist/hurdle';
const PROOF = join(ROOT, 'qa/v6-proof/final-polish');
mkdirSync(PROOF, { recursive: true });

const PROD_URL =
  'https://one-atlas-zqwo.atlassian.net/jira/software/projects/CD/apps/86ef8c82-251e-4857-95fa-67837e29e99b/b5acaadf-6bfa-4d3f-90d3-6536c0c79c45';

const browser = await pw.chromium.connectOverCDP('http://localhost:9222');
const ctx = browser.contexts()[0];
const page = ctx.pages()[0] ?? (await ctx.newPage());
await page.bringToFront();

async function waitForFrame() {
  for (let i = 0; i < 30; i++) {
    const f = page.frames().find((fr) => fr.url().includes('hurdle-ui'));
    if (f) {
      const txt = await f.evaluate(() => document.body?.innerText || '').catch(() => '');
      if (txt.includes('Broadcom / VMware')) return f;
    }
    await page.waitForTimeout(1000);
  }
  throw new Error('Production Hurdle iframe did not load');
}

async function openDeal(frame, namePattern) {
  return frame.evaluate((pat) => {
    const rx = new RegExp(pat, 'i');
    const tr = Array.from(document.querySelectorAll('tr')).find((r) => rx.test(r.textContent || ''));
    if (!tr) return null;
    tr.scrollIntoView({ block: 'center' });
    const btn = Array.from(tr.querySelectorAll('button')).find((b) => b.textContent?.trim() === 'Open');
    (btn || tr).click();
    return pat;
  }, namePattern);
}

async function clickBtn(frame, pat) {
  return frame.evaluate((p) => {
    const rx = new RegExp(p, 'i');
    const el = Array.from(document.querySelectorAll('button, a, [role="tab"]')).find((e) =>
      rx.test((e.textContent || '').trim()),
    );
    if (!el) return null;
    el.scrollIntoView({ block: 'center' });
    el.click();
    return (el.textContent || '').trim();
  }, pat);
}

// 1. Standard 1440x900 desktop pass (README hero + Gallery + live verification)
await page.goto(PROD_URL, { waitUntil: 'domcontentloaded', timeout: 45000 });
const frame = await waitForFrame();
await page.waitForTimeout(2000);

const portfolioText = await frame.evaluate(() => document.body.innerText);
const scrollAudit = await page.evaluate(() => ({
  outerScrollHeight: document.documentElement.scrollHeight,
  outerInnerHeight: window.innerHeight,
  outerScrollable: document.documentElement.scrollHeight > window.innerHeight + 8,
  h1HurdlePresent: Array.from(document.querySelectorAll('h1')).some((h) => h.textContent?.trim() === 'Hurdle'),
}));

// Verify walkthrough shows Open TDOC-LVGO when visible
await frame.evaluate(() => {
  try { localStorage.removeItem('hurdle_quickstart_done'); } catch {}
});
await page.reload({ waitUntil: 'domcontentloaded', timeout: 45000 });
const frameWT = await waitForFrame();
await page.waitForTimeout(1800);
const wtText = await frameWT.evaluate(() => document.body.innerText);
await page.screenshot({ path: join(PROOF, 'prod-01-portfolio-with-walkthrough.png'), animations: 'disabled' });

// Dismiss walkthrough for crisp clean README hero / Gallery 01 so deal rows are immediately visible
await clickBtn(frameWT, '^Dismiss$');
await page.waitForTimeout(500);
await page.screenshot({ path: join(PROOF, 'prod-01-portfolio-clean.png'), animations: 'disabled' });
copyFileSync(join(PROOF, 'prod-01-portfolio-clean.png'), join(ROOT, 'assets/readme-hero.png'));
copyFileSync(join(PROOF, 'prod-01-portfolio-clean.png'), join(ROOT, 'assets/submission/gallery/01-portfolio.png'));

// Gallery 07: Backtest tab
await clickBtn(frameWT, 'Backtest: What happened next');
await page.waitForTimeout(1200);
await page.screenshot({ path: join(ROOT, 'assets/submission/gallery/07-backtest-what-happened-next.png'), animations: 'disabled' });
await clickBtn(frameWT, 'Active deals');
await page.waitForTimeout(1000);

// Gallery 02: Teladoc / Livongo clearly blocked deal
await openDeal(frameWT, 'Teladoc / Livongo');
await page.waitForTimeout(2500);
await page.screenshot({ path: join(ROOT, 'assets/submission/gallery/02-flagged-ticket-blocking.png'), animations: 'disabled' });
await clickBtn(frameWT, '^Portfolio$');
await page.waitForTimeout(1500);

// Gallery 08: Microsoft / Activision Timeline Replay (2023-04-26 CMA Block)
await openDeal(frameWT, 'Microsoft / Activision');
await page.waitForTimeout(2500);
await clickBtn(frameWT, '2023-04-26');
await page.waitForTimeout(900);
await page.screenshot({ path: join(ROOT, 'assets/submission/gallery/08-timeline-replay.png'), animations: 'disabled' });

// 2. Exact 1840x900 Marketplace Highlights via CDP viewport on a clean dedicated page
const mpPage = await ctx.newPage();
await mpPage.bringToFront();
await mpPage.setViewportSize({ width: 1840, height: 900 });
await mpPage.goto(PROD_URL, { waitUntil: 'domcontentloaded', timeout: 45000 });

async function waitMpFrame() {
  for (let i = 0; i < 30; i++) {
    const f = mpPage.frames().find((fr) => fr.url().includes('hurdle-ui'));
    if (f) {
      const t = await f.evaluate(() => document.body?.innerText || '').catch(() => '');
      if (t.includes('Broadcom / VMware')) return f;
    }
    await mpPage.waitForTimeout(1000);
  }
  throw new Error('Marketplace capture iframe did not load');
}

const mpFrame = await waitMpFrame();
await mpPage.waitForTimeout(2000);

// Highlight 1: 1840x900 Portfolio (2 Clears, 1 At risk, 9 Blocked, single scroll, new header)
await mpPage.screenshot({ path: join(ROOT, 'assets/marketplace/highlight-1-portfolio-1840x900.png'), animations: 'disabled' });
copyFileSync(join(ROOT, 'assets/marketplace/highlight-1-portfolio-1840x900.png'), join(PROOF, 'highlight-1-portfolio-1840x900.png'));

// Highlight 2: 1840x900 Broadcom / VMware Overview & What has to be true
await openDeal(mpFrame, 'Broadcom / VMware');
await mpPage.waitForTimeout(2500);
await mpPage.screenshot({ path: join(ROOT, 'assets/marketplace/highlight-2-breakevens-1840x900.png'), animations: 'disabled' });
copyFileSync(join(ROOT, 'assets/marketplace/highlight-2-breakevens-1840x900.png'), join(PROOF, 'highlight-2-breakevens-1840x900.png'));

// Highlight 3: 1840x900 Teladoc / Livongo Blocked gate (2% chance, -96% downside)
await clickBtn(mpFrame, '^Portfolio$');
await mpPage.waitForTimeout(1500);
await openDeal(mpFrame, 'Teladoc / Livongo');
await mpPage.waitForTimeout(2500);
await mpPage.screenshot({ path: join(ROOT, 'assets/marketplace/highlight-3-blocking-1840x900.png'), animations: 'disabled' });
copyFileSync(join(ROOT, 'assets/marketplace/highlight-3-blocking-1840x900.png'), join(PROOF, 'highlight-3-blocking-1840x900.png'));

await mpPage.close();

// Return main tab to Portfolio cleanly
await page.bringToFront();
await clickBtn(frameWT, '^Portfolio$');

const report = {
  verifiedAt: new Date().toISOString(),
  environment: 'production',
  site: 'one-atlas-zqwo.atlassian.net',
  checks: {
    headerReworded: wtText.includes('blocked from approval by the numbers or open checks.'),
    noOldHeaderCopy: !wtText.includes('until open checks clear'),
    walkthroughPointsToTdoc: wtText.includes('Open TDOC-LVGO'),
    walkthroughNotAdnoc: !wtText.includes('Open ADNOC-COV'),
    outerNoDoubleScroll: !scrollAudit.outerScrollable,
    redundantJiraH1Removed: !scrollAudit.h1HurdlePresent,
    spread2Clears1AtRisk9Blocked:
      wtText.includes('2\nClears hurdle') && wtText.includes('1\nAt risk') && wtText.includes('9\nBlocked'),
  },
  scrollAudit,
};
writeFileSync(join(PROOF, 'prod-polish-report.json'), JSON.stringify(report, null, 2));
console.log('PRODUCTION POLISH CHECKS:', report.checks);

await browser.close();
