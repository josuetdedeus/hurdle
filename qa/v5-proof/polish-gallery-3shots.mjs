import { createRequire } from 'node:module';
import { copyFileSync } from 'node:fs';
import { join } from 'node:path';

const require = createRequire(import.meta.url);
const { chromium } = require('C:/Users/josue/.t3/userdata/providers/antigravity/ac0a3dfd6dddb20962cecff6ee5fe65e19d3923be20e52c5ab52ff877f7e4c32/antigravity-acp/brain/df1fde68-364b-4ad5-8b2f-13c44769a7f8/scratch/pw/node_modules/playwright-core');

const ROOT = process.cwd();
const PROD_URL = 'https://one-atlas-zqwo.atlassian.net/jira/software/projects/CD/apps/86ef8c82-251e-4857-95fa-67837e29e99b/b5acaadf-6bfa-4d3f-90d3-6536c0c79c45';

async function getForgeFrame(page) {
  for (let i = 0; i < 45; i++) {
    const f = page.frames().find((fr) => fr !== page.mainFrame() && fr.url().includes('cdn.prod.atlassian-dev.net'));
    if (f) return f;
    await page.waitForTimeout(500);
  }
  throw new Error('Could not find Forge Custom UI iframe');
}

async function enterJiraFullScreen(page) {
  const fsBtn = page.locator('button[aria-label*="full screen" i], button[aria-label*="fullscreen" i], button[data-testid*="fullscreen" i]').first();
  if (await fsBtn.isVisible().catch(() => false)) {
    const label = await fsBtn.getAttribute('aria-label').catch(() => '');
    if (!/exit/i.test(label || '')) {
      await fsBtn.click().catch(() => {});
      await page.waitForTimeout(700);
    }
  }
}

async function fitFrameCleanly(frame) {
  await frame.evaluate(() => {
    if (window.innerWidth > 1480) {
      document.querySelectorAll('.h-page').forEach((el) => {
        el.style.margin = '0';
        el.style.maxWidth = '1320px';
      });
    }
  });
}

async function main() {
  const browser = await chromium.connectOverCDP('http://localhost:9222');
  const page = await browser.contexts()[0].newPage();

  try {
    // Copy crisp backtest shot into gallery as 07-backtest-what-happened-next.png
    copyFileSync(
      join(ROOT, 'qa/v5-proof/phase6-prod/01b-prod-backtest-1440.png'),
      join(ROOT, 'assets/submission/gallery/07-backtest-what-happened-next.png'),
    );

    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto(PROD_URL, { waitUntil: 'domcontentloaded', timeout: 30000 });
    const frame = await getForgeFrame(page);
    await frame.locator('table tbody tr').first().waitFor({ timeout: 25000 });
    await page.waitForTimeout(1000);
    await enterJiraFullScreen(page);
    await page.waitForTimeout(600);
    await fitFrameCleanly(frame);

    // 1. Shot 6: New deal modal -> scroll dialog cleanly to top of viewport!
    await frame.locator('button', { hasText: /New deal/i }).first().evaluate((el) => el.click());
    await frame.locator('[role="dialog"]').first().waitFor({ timeout: 10000 });
    await page.waitForTimeout(500);
    // Align modal cleanly in top half of iframe viewport
    await frame.evaluate(() => {
      const bd = document.querySelector('.h-modal-backdrop');
      if (bd) {
        bd.style.alignItems = 'flex-start';
        bd.style.paddingTop = '36px';
        if (window.innerWidth > 1480) {
          bd.style.justifyContent = 'flex-start';
          bd.style.paddingLeft = '260px';
        }
      }
    });
    await page.waitForTimeout(300);
    await page.screenshot({ path: join(ROOT, 'assets/submission/gallery/06-spreadsheet-import.png'), animations: 'disabled', timeout: 12000 });
    await frame.locator('[role="dialog"] button[aria-label="Close"]').first().evaluate((el) => el.click());
    await page.waitForTimeout(400);

    // 2. Shot 3: Broadcom / VMware scrolled cleanly to show Outcome Curve + "What has to be true" + source badges!
    await frame.locator('table tbody tr', { hasText: /Broadcom \/ VMware/i }).locator('button', { hasText: /^Open$/ }).first().evaluate((el) => el.click());
    await frame.locator('[role="tabpanel"]').first().waitFor({ timeout: 20000 });
    await page.waitForTimeout(1000);
    await fitFrameCleanly(frame);
    // Scroll the outer Jira container so Outcome curve + What has to be true fill the 1440x900 viewport
    await page.evaluate(() => {
      const scrollables = Array.from(document.querySelectorAll('*')).filter((el) => {
        const st = getComputedStyle(el);
        return (st.overflowY === 'auto' || st.overflowY === 'scroll') && el.scrollHeight > el.clientHeight + 200;
      });
      for (const el of scrollables) {
        el.scrollTop = 440;
      }
      window.scrollTo(0, 440);
    });
    await page.waitForTimeout(400);
    await page.screenshot({ path: join(ROOT, 'assets/submission/gallery/03-what-has-to-be-true.png'), animations: 'disabled', timeout: 12000 });

    // 3. Shot 5: Live Rovo panel (exit full screen so Jira's Rovo side drawer can open!)
    const exitFs = page.locator('button[aria-label*="Exit full screen" i], button[aria-label*="full screen" i]').first();
    if (await exitFs.isVisible().catch(() => false)) {
      await exitFs.click().catch(() => {});
      await page.waitForTimeout(600);
    }
    await page.evaluate(() => {
      const scrollables = Array.from(document.querySelectorAll('*')).filter((el) => el.scrollTop > 0);
      for (const el of scrollables) el.scrollTop = 0;
      window.scrollTo(0, 0);
    });
    await page.waitForTimeout(400);
    // Click Ask Hurdle in Rovo button
    await frame.locator('button', { hasText: /Ask Hurdle in Rovo/i }).first().evaluate((el) => el.click());
    await page.waitForTimeout(5500);
    // Also click Jira's top "Ask Rovo" button if Forge rovo.open didn't trigger panel in CDP
    const rovoDrawerVisible = await page.locator('[data-testid*="rovo" i], [aria-label*="Rovo" i]').count();
    await page.screenshot({ path: join(ROOT, 'assets/submission/gallery/05-rovo-live.png'), animations: 'disabled', timeout: 12000 });
    console.log(JSON.stringify({ ok: true, rovoDrawerVisible }));
  } finally {
    await page.close().catch(() => {});
    process.exit(0);
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
