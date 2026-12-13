import { createRequire } from 'node:module';
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const require = createRequire(import.meta.url);
const { chromium } = require('C:/Users/josue/.t3/userdata/providers/antigravity/ac0a3dfd6dddb20962cecff6ee5fe65e19d3923be20e52c5ab52ff877f7e4c32/antigravity-acp/brain/df1fde68-364b-4ad5-8b2f-13c44769a7f8/scratch/pw/node_modules/playwright-core');

const OUT = join(process.cwd(), 'qa/v5-proof/phase3-live');
mkdirSync(OUT, { recursive: true });
const DEV_URL = 'https://one-atlas-zqwo.atlassian.net/jira/software/projects/CD/apps/86ef8c82-251e-4857-95fa-67837e29e99b/9a513d3d-a4bb-430f-8611-2a5c2963d4d7';

async function main() {
  const browser = await chromium.connectOverCDP('http://localhost:9222');
  const page = await browser.contexts()[0].newPage();
  const log = [];

  try {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto(DEV_URL, { waitUntil: 'domcontentloaded', timeout: 30000 });
    let frame;
    for (let i = 0; i < 40; i++) {
      frame = page.frames().find((f) => f !== page.mainFrame() && f.url().includes('cdn.prod.atlassian-dev.net'));
      if (frame) break;
      await page.waitForTimeout(500);
    }
    await frame.locator('table tbody tr, button').first().waitFor({ timeout: 25000 });
    await page.waitForTimeout(1500);

    // Check horizontal overflow (F-25) & CSS tokens
    const metrics = await frame.evaluate(() => {
      const cs = getComputedStyle(document.documentElement);
      return {
        scrollWidth: document.documentElement.scrollWidth,
        clientWidth: document.documentElement.clientWidth,
        hasOverflowX: document.documentElement.scrollWidth > document.documentElement.clientWidth + 4,
        bgSubtle: cs.getPropertyValue('--bg-subtle').trim(),
      };
    });
    log.push({ step: 'portfolio layout & tokens (F-25)', metrics });
    await page.screenshot({ path: join(OUT, '01-phase3-portfolio.png'), animations: 'disabled', timeout: 12000 });

    // Open New deal modal -> Guided form tab -> verify role=dialog, role=tablist, #guided-tax (F-23, F-24)
    const newDealBtn = frame.locator('button', { hasText: /New deal/i }).first();
    if (await newDealBtn.isVisible().catch(() => false)) {
      await newDealBtn.evaluate((el) => el.click());
      await page.waitForTimeout(500);
      await frame.locator('[role="tab"]', { hasText: /Guided form/i }).first().evaluate((el) => el.click());
      await page.waitForTimeout(400);
      const modalChecks = await frame.evaluate(() => ({
        hasDialogRole: Boolean(document.querySelector('[role="dialog"][aria-modal="true"]')),
        hasTablist: Boolean(document.querySelector('[role="tablist"]')),
        hasTaxInput: Boolean(document.querySelector('#guided-tax')),
      }));
      log.push({ step: 'new deal guided form (F-23, F-24)', modalChecks });
      await page.screenshot({ path: join(OUT, '02-phase3-guided-form.png'), animations: 'disabled', timeout: 12000 });
      await frame.locator('[role="dialog"] button[aria-label="Close"]').first().evaluate((el) => el.click());
      await page.waitForTimeout(300);
    }

    // Open AVGO-VMW and verify ARIA tabpanel & no right clipping
    await frame.locator('table tbody tr', { hasText: /Broadcom/i }).locator('button', { hasText: /^Open$/ }).first().evaluate((el) => el.click());
    await frame.locator('[role="tabpanel"]').first().waitFor({ timeout: 20000 }).catch(() => {});
    await page.waitForTimeout(1000);
    const dealMetrics = await frame.evaluate(() => ({
      hasTabpanel: Boolean(document.querySelector('[role="tabpanel"]')),
      scrollWidth: document.documentElement.scrollWidth,
      clientWidth: document.documentElement.clientWidth,
      hasOverflowX: document.documentElement.scrollWidth > document.documentElement.clientWidth + 4,
    }));
    log.push({ step: 'deal detail a11y & width (F-24, F-25)', dealMetrics });
    await page.screenshot({ path: join(OUT, '03-phase3-deal-detail.png'), animations: 'disabled', timeout: 12000 });

    writeFileSync(join(OUT, 'live-check.json'), JSON.stringify(log, null, 2));
    console.log(JSON.stringify(log, null, 2));
  } finally {
    await page.close().catch(() => {});
    process.exit(0);
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
