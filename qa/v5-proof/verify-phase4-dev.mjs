import { createRequire } from 'node:module';
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const require = createRequire(import.meta.url);
const { chromium } = require('C:/Users/josue/.t3/userdata/providers/antigravity/ac0a3dfd6dddb20962cecff6ee5fe65e19d3923be20e52c5ab52ff877f7e4c32/antigravity-acp/brain/df1fde68-364b-4ad5-8b2f-13c44769a7f8/scratch/pw/node_modules/playwright-core');

const OUT = join(process.cwd(), 'qa/v5-proof/phase4-live');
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

    // Measure iframe box inside Jira host
    const iframeBox = await page.evaluate(() => {
      const ifr = document.querySelector('iframe[src*="cdn.prod.atlassian-dev.net"]');
      if (!ifr) return null;
      const r = ifr.getBoundingClientRect();
      return { left: Math.round(r.left), width: Math.round(r.width), right: Math.round(r.right), vpWidth: window.innerWidth };
    });
    const innerBox = await frame.evaluate(() => ({
      innerWidth: window.innerWidth,
      clientWidth: document.documentElement.clientWidth,
      scrollWidth: document.documentElement.scrollWidth,
    }));
    log.push({ step: 'iframe-layout', iframeBox, innerBox });

    // 1. Reset demo if Reset button exists
    const resetBtn = frame.locator('button', { hasText: /^Reset demo$/i }).first();
    if (await resetBtn.isVisible().catch(() => false)) {
      const t0 = Date.now();
      await resetBtn.evaluate((el) => el.click());
      await page.waitForTimeout(400);
      const confirmReset = frame.locator('[role="dialog"] button', { hasText: /Reset demo/i }).first();
      if (await confirmReset.isVisible().catch(() => false)) {
        await confirmReset.evaluate((el) => el.click());
      }
      await frame.locator('button', { hasText: /Load the demo portfolio|Load demo portfolio/i }).first().waitFor({ timeout: 35000 });
      const resetMs = Date.now() - t0;
      log.push({ step: 'reset-demo', resetMs });
    }

    // 2. Seed all 12 international deals and measure live Forge time
    const seedBtn = frame.locator('button', { hasText: /Load the demo portfolio|Load demo portfolio/i }).first();
    await seedBtn.waitFor({ timeout: 15000 });
    const s0 = Date.now();
    await seedBtn.evaluate((el) => el.click());
    for (let i = 0; i < 80; i++) {
      const count = await frame.locator('table tbody tr').count().catch(() => 0);
      if (count >= 12) break;
      await page.waitForTimeout(500);
    }
    const seedMs = Date.now() - s0;
    await page.waitForTimeout(800);
    const totalRows = await frame.locator('table tbody tr').count();
    const rowTitles = await frame.locator('table tbody tr td:first-child').allInnerTexts();
    log.push({ step: 'seed-12-deals', seedMs, totalRows, rowCount: rowTitles.length });
    await page.screenshot({ path: join(OUT, '01-phase4-12-deals.png'), animations: 'disabled', timeout: 12000 });

    // 3. Test Region, Gate, Outcome filters, and Sort
    const regionSelect = frame.locator('select[aria-label="Filter by region"]');
    const regionOptions = await regionSelect.locator('option').allTextContents();
    await regionSelect.selectOption({ index: 2 });
    await page.waitForTimeout(300);
    const filteredRegionCount = await frame.locator('table tbody tr').count();
    await regionSelect.selectOption('ALL');
    await page.waitForTimeout(300);

    // Gate filter button (Clears)
    await frame.locator('button', { hasText: /^Clears \(/i }).first().evaluate((el) => el.click());
    await page.waitForTimeout(300);
    const clearedCount = await frame.locator('table tbody tr').count();
    await frame.locator('button', { hasText: /^All \(/i }).first().evaluate((el) => el.click());
    await page.waitForTimeout(300);

    // Outcome filter
    const outcomeSelect = frame.locator('select[aria-label="Filter by outcome"]');
    const outcomeOptions = await outcomeSelect.locator('option').allTextContents();
    await outcomeSelect.selectOption('closed_impaired');
    await page.waitForTimeout(300);
    const impairedCount = await frame.locator('table tbody tr').count();
    await page.screenshot({ path: join(OUT, '02-phase4-filtered.png'), animations: 'disabled', timeout: 12000 });
    await outcomeSelect.selectOption('ALL');
    await page.waitForTimeout(300);

    log.push({
      step: 'filters-and-sort',
      regionOptions,
      filteredRegionCount,
      clearedCount,
      outcomeOptions,
      impairedCount,
    });

    // 4. Open Teladoc/Livongo and capture screenshot
    const tdocRow = frame.locator('table tbody tr', { hasText: /Teladoc/i }).first();
    await tdocRow.locator('button', { hasText: /^Open$/ }).first().evaluate((el) => el.click());
    await frame.locator('[role="tabpanel"]').first().waitFor({ timeout: 20000 }).catch(() => {});
    await page.waitForTimeout(1000);
    const detailText = await frame.locator('body').innerText();
    log.push({
      step: 'open-tdoc-lvgo',
      hasTeladoc: detailText.includes('Teladoc'),
      hasBlocked: detailText.includes('Blocked'),
    });
    await page.screenshot({ path: join(OUT, '03-phase4-tdoc-detail.png'), animations: 'disabled', timeout: 12000 });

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
