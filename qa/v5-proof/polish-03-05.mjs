import { createRequire } from 'node:module';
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

async function main() {
  const browser = await chromium.connectOverCDP('http://localhost:9222');
  const page = await browser.contexts()[0].newPage();

  try {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto(PROD_URL, { waitUntil: 'domcontentloaded', timeout: 30000 });
    const frame = await getForgeFrame(page);
    await frame.locator('table tbody tr').first().waitFor({ timeout: 25000 });
    await page.waitForTimeout(800);
    await enterJiraFullScreen(page);
    await page.waitForTimeout(600);

    // Open Broadcom / VMware
    await frame.locator('table tbody tr', { hasText: /Broadcom \/ VMware/i }).locator('button', { hasText: /^Open$/ }).first().evaluate((el) => el.click());
    await frame.locator('[role="tabpanel"]').first().waitFor({ timeout: 20000 });
    await page.waitForTimeout(900);
    await frame.evaluate(() => {
      if (window.innerWidth > 1480) {
        document.querySelectorAll('.h-page').forEach((el) => {
          el.style.margin = '0';
          el.style.maxWidth = '1320px';
        });
      }
    });

    // Scroll "What has to be true" + Outcome Curve into view cleanly
    await frame.locator('text=What has to be true').first().scrollIntoViewIfNeeded();
    await page.waitForTimeout(500);
    await page.screenshot({ path: join(ROOT, 'assets/submission/gallery/03-what-has-to-be-true.png'), animations: 'disabled', timeout: 12000 });

    // Scroll back to top, open Rovo, and wait up to 35s for finished response (zero "is thinking...")
    await frame.locator('h1').first().scrollIntoViewIfNeeded();
    await page.waitForTimeout(400);
    const rovoFab = page.locator('button[aria-label*="Rovo" i], button[data-testid*="rovo" i]').last();
    if (await rovoFab.isVisible().catch(() => false)) {
      await rovoFab.click().catch(() => {});
    } else {
      await page.mouse.click(1392, 855);
    }
    await page.waitForTimeout(2000);
    await frame.locator('button', { hasText: /Ask Hurdle in Rovo/i }).first().evaluate((el) => el.click());
    // Wait until Rovo finishes thinking and displays real computed numbers
    let finished = false;
    for (let i = 0; i < 45; i++) {
      await page.waitForTimeout(1000);
      const txt = await page.locator('body').innerText().catch(() => '');
      if (txt.includes('Hurdle Deal Assist') && !txt.includes('is thinking') && (txt.includes('92%') || txt.includes('Clears') || txt.includes('Snapshot') || txt.includes('AVGO-VMW'))) {
        if (i >= 6) {
          finished = true;
          break;
        }
      }
    }
    await page.waitForTimeout(1500);
    await page.screenshot({ path: join(ROOT, 'assets/submission/gallery/05-rovo-live.png'), animations: 'disabled', timeout: 12000 });
    console.log(JSON.stringify({ ok: true, rovoFinished: finished }));
  } finally {
    await page.close().catch(() => {});
    process.exit(0);
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
