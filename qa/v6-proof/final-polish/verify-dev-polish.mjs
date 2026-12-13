import { createRequire } from 'node:module';
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const require = createRequire(import.meta.url);
const pw = require('C:/Users/josue/.t3/userdata/providers/antigravity/ac0a3dfd6dddb20962cecff6ee5fe65e19d3923be20e52c5ab52ff877f7e4c32/antigravity-acp/brain/df1fde68-364b-4ad5-8b2f-13c44769a7f8/scratch/pw/node_modules/playwright-core');

const outDir = 'C:/Users/josue/codegeist/hurdle/qa/v6-proof/final-polish';
mkdirSync(outDir, { recursive: true });

const DEV_URL =
  'https://one-atlas-zqwo.atlassian.net/jira/software/projects/CD/apps/86ef8c82-251e-4857-95fa-67837e29e99b/9a513d3d-a4bb-430f-8611-2a5c2963d4d7';

const browser = await pw.chromium.connectOverCDP('http://localhost:9222');
const ctx = browser.contexts()[0];
const page = ctx.pages()[0] ?? (await ctx.newPage());
await page.bringToFront();
await page.goto(DEV_URL, { waitUntil: 'domcontentloaded', timeout: 45000 });

async function waitForFrame() {
  for (let i = 0; i < 30; i++) {
    const f = page.frames().find((fr) => fr.url().includes('hurdle-ui'));
    if (f) {
      const txt = await f.evaluate(() => document.body?.innerText || '').catch(() => '');
      if (txt.length > 60) return f;
    }
    await page.waitForTimeout(1000);
  }
  throw new Error('Dev iframe did not load');
}

const frame = await waitForFrame();
let txt = await frame.evaluate(() => document.body.innerText);

// Ensure walkthrough is NOT dismissed in localStorage so we verify "Open TDOC-LVGO" live
await frame.evaluate(() => {
  try { localStorage.removeItem('hurdle_quickstart_done'); } catch {}
});

if (txt.includes('Load the demo portfolio')) {
  console.log('Seeding dev demo portfolio...');
  await frame.evaluate(() => {
    const b = Array.from(document.querySelectorAll('button')).find((x) => /Load the demo portfolio/i.test(x.textContent || ''));
    b?.click();
  });
  for (let i = 0; i < 35; i++) {
    await page.waitForTimeout(2000);
    txt = await frame.evaluate(() => document.body.innerText);
    if (txt.includes('Broadcom / VMware') && txt.includes('Teladoc / Livongo')) break;
  }
} else {
  await page.reload({ waitUntil: 'domcontentloaded' });
  await waitForFrame();
  await page.waitForTimeout(2000);
}

const frame2 = await waitForFrame();
await page.waitForTimeout(2000);
const portfolioText = await frame2.evaluate(() => document.body.innerText);

// Check outer Jira page scrollability vs iframe scrollability (prove layout: blank eliminates double scroll!)
const scrollAudit = await page.evaluate(() => {
  const outerScrollable = document.documentElement.scrollHeight > window.innerHeight + 8;
  const h1HurdlePresent = Array.from(document.querySelectorAll('h1')).some((h) => h.textContent?.trim() === 'Hurdle');
  return {
    outerScrollHeight: document.documentElement.scrollHeight,
    outerInnerHeight: window.innerHeight,
    outerScrollable,
    h1HurdlePresent,
  };
});

await page.screenshot({ path: join(outDir, 'dev-live-check.png'), animations: 'disabled' });

const checks = {
  headerReworded: portfolioText.includes('blocked from approval by the numbers or open checks.'),
  noOldHeaderCopy: !portfolioText.includes('until open checks clear'),
  walkthroughPointsToTdoc: portfolioText.includes('Open TDOC-LVGO'),
  walkthroughNotAdnoc: !portfolioText.includes('Open ADNOC-COV'),
  outerNoDoubleScroll: !scrollAudit.outerScrollable,
  redundantJiraH1Removed: !scrollAudit.h1HurdlePresent,
};
console.log('DEV LIVE POLISH CHECKS:', checks, scrollAudit);

// Clean up dev demo tickets right away before uninstalling dev!
await frame2.evaluate(() => {
  const b = Array.from(document.querySelectorAll('button')).find((x) => /^Reset demo$/i.test((x.textContent || '').trim()));
  b?.click();
});
await page.waitForTimeout(1500);
await frame2.evaluate(() => {
  const btns = Array.from(document.querySelectorAll('button')).filter((b) => /reset demo|confirm|delete demo/i.test(b.textContent || ''));
  btns[btns.length - 1]?.click();
});
await page.waitForTimeout(8000);

writeFileSync(join(outDir, 'dev-polish-report.json'), JSON.stringify({ verifiedAt: new Date().toISOString(), devVersion: '4.10.0', checks, scrollAudit }, null, 2));
await browser.close();
