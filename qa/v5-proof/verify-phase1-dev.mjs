import { createRequire } from 'node:module';
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const require = createRequire(import.meta.url);
const { chromium } = require('C:/Users/josue/.t3/userdata/providers/antigravity/ac0a3dfd6dddb20962cecff6ee5fe65e19d3923be20e52c5ab52ff877f7e4c32/antigravity-acp/brain/df1fde68-364b-4ad5-8b2f-13c44769a7f8/scratch/pw/node_modules/playwright-core');

const OUT = join(process.cwd(), 'qa/v5-proof/phase1-live');
mkdirSync(OUT, { recursive: true });
const DEV_URL = 'https://one-atlas-zqwo.atlassian.net/jira/software/projects/CD/apps/86ef8c82-251e-4857-95fa-67837e29e99b/9a513d3d-a4bb-430f-8611-2a5c2963d4d7';

async function main() {
  const browser = await chromium.connectOverCDP('http://localhost:9222');
  const page = await browser.contexts()[0].newPage();
  const log = [];

  try {
    await page.setViewportSize({ width: 1440, height: 900 });
    const t0 = Date.now();
    await page.goto(DEV_URL, { waitUntil: 'domcontentloaded', timeout: 30000 });
    let frame;
    for (let i = 0; i < 40; i++) {
      frame = page.frames().find((f) => f !== page.mainFrame() && f.url().includes('cdn.prod.atlassian-dev.net'));
      if (frame) break;
      await page.waitForTimeout(500);
    }
    await frame.locator('table tbody tr, button').first().waitFor({ timeout: 25000 });
    await page.waitForTimeout(1500);

    // Check current portfolio state (already seeded)
    const initialRows = await frame.locator('table tbody tr').count();
    const hideSetupVisible = await frame.locator('button', { hasText: /Hide setup/i }).isVisible().catch(() => false);
    const hardGateSetupVisible = await frame.locator('button', { hasText: /Hard gate setup/i }).isVisible().catch(() => false);
    const deleteBtns = await frame.locator('button[aria-label^="Delete "]').count();
    log.push({
      step: 'portfolio loaded on dev',
      ms: Date.now() - t0,
      initialRows,
      guardCollapsedByDefault: !hideSetupVisible && hardGateSetupVisible,
      deleteBtnCount: deleteBtns,
    });
    await page.screenshot({ path: join(OUT, '01-dev-portfolio.png'), animations: 'disabled', timeout: 12000 });

    // Open Delete confirmation modal (F-02)
    if (deleteBtns > 0) {
      await frame.locator('button[aria-label^="Delete "]').first().evaluate((el) => el.click());
      await page.waitForTimeout(600);
      const modalText = await frame.locator('[role="dialog"]').innerText().catch(() => '');
      log.push({ step: 'delete confirm modal (F-02)', visible: Boolean(modalText), snippet: modalText.replace(/\s+/g, ' ').slice(0, 200) });
      await page.screenshot({ path: join(OUT, '02-dev-delete-confirm.png'), animations: 'disabled', timeout: 12000 });
      await frame.locator('[role="dialog"] button', { hasText: /^Cancel$/ }).first().evaluate((el) => el.click());
      await page.waitForTimeout(400);
    }

    // Test Reset demo (F-08) and time it
    const resetBtn = frame.locator('button', { hasText: /^Reset demo$/ }).first();
    if (await resetBtn.isVisible().catch(() => false)) {
      await resetBtn.evaluate((el) => el.click());
      await page.waitForTimeout(400);
      const confirmResetBtn = frame.locator('[role="dialog"] button, .h-modal button', { hasText: /Reset demo|Remove demo|Confirm/i }).last();
      const tr = Date.now();
      await confirmResetBtn.evaluate((el) => el.click());
      await frame.locator('button', { hasText: /Load the demo portfolio/i }).first().waitFor({ timeout: 25000 });
      const resetMs = Date.now() - tr;
      const noticeText = await frame.locator('.h-notice').first().innerText().catch(() => '');
      log.push({ step: 'reset demo (F-08)', ms: resetMs, noticeText: noticeText.replace(/\s+/g, ' ') });
      await page.screenshot({ path: join(OUT, '03-dev-after-reset.png'), animations: 'disabled', timeout: 12000 });

      // Re-seed demo and time it (F-17)
      const ts = Date.now();
      await frame.locator('button', { hasText: /Load the demo portfolio/i }).first().evaluate((el) => el.click());
      await frame.locator('table tbody tr').first().waitFor({ timeout: 25000 });
      const seedMs = Date.now() - ts;
      const rowsAfter = await frame.locator('table tbody tr').count();
      const seedNotice = await frame.locator('.h-notice').first().innerText().catch(() => '');
      log.push({ step: 're-seed demo (F-17)', ms: seedMs, rowsAfter, seedNotice: seedNotice.replace(/\s+/g, ' ') });
      await page.screenshot({ path: join(OUT, '04-dev-reseeded.png'), animations: 'disabled', timeout: 12000 });
    }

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
