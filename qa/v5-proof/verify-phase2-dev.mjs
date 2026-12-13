import { createRequire } from 'node:module';
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const require = createRequire(import.meta.url);
const { chromium } = require('C:/Users/josue/.t3/userdata/providers/antigravity/ac0a3dfd6dddb20962cecff6ee5fe65e19d3923be20e52c5ab52ff877f7e4c32/antigravity-acp/brain/df1fde68-364b-4ad5-8b2f-13c44769a7f8/scratch/pw/node_modules/playwright-core');

const OUT = join(process.cwd(), 'qa/v5-proof/phase2-live');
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
    await page.waitForTimeout(1200);

    // Reset + re-seed so Phase 2 reconciled cases load cleanly into KVS
    const resetBtn = frame.locator('button', { hasText: /^Reset demo$/ }).first();
    if (await resetBtn.isVisible().catch(() => false)) {
      await resetBtn.evaluate((el) => el.click());
      await page.waitForTimeout(400);
      await frame.locator('[role="dialog"] button, .h-modal button', { hasText: /Reset demo|Remove demo|Confirm/i }).last().evaluate((el) => el.click());
      await frame.locator('button', { hasText: /Load the demo portfolio/i }).first().waitFor({ timeout: 25000 });
    }
    const loadBtn = frame.locator('button', { hasText: /Load the demo portfolio/i }).first();
    if (await loadBtn.isVisible().catch(() => false)) {
      const ts = Date.now();
      await loadBtn.evaluate((el) => el.click());
      await frame.locator('table tbody tr').first().waitFor({ timeout: 25000 });
      await page.waitForTimeout(1200);
      log.push({ step: 're-seeded phase 2 cases', ms: Date.now() - ts });
    }

    const portfolioRows = await frame.locator('table tbody tr').allInnerTexts();
    log.push({ step: 'portfolio rows', rows: portfolioRows.map((r) => r.replace(/\s+/g, ' ').trim()) });
    await page.screenshot({ path: join(OUT, '01-phase2-portfolio.png'), animations: 'disabled', timeout: 12000 });

    // Open AVGO-VMW
    await frame.locator('table tbody tr', { hasText: /Broadcom/i }).locator('button', { hasText: /^Open$/ }).first().evaluate((el) => el.click());
    await frame.locator('text=What has to be true').first().waitFor({ timeout: 20000 }).catch(() => {});
    await page.waitForTimeout(1200);
    const avgoText = await frame.locator('body').innerText();
    log.push({ step: 'avgo overview', snippet: avgoText.replace(/\s+/g, ' ').slice(0, 700) });
    await page.screenshot({ path: join(OUT, '02-phase2-avgo-overview.png'), animations: 'disabled', timeout: 12000 });

    // Check Post-close tab (F-15: only 1 disclosed $8.5B milestone, $0 delivered)
    const postCloseTab = frame.locator('button', { hasText: /Post-close/i }).first();
    if (await postCloseTab.isVisible().catch(() => false)) {
      await postCloseTab.evaluate((el) => el.click());
      await page.waitForTimeout(600);
      const pcText = await frame.locator('body').innerText();
      log.push({
        step: 'avgo post-close (F-15)',
        hasFabricated1800: pcText.includes('1,800') || pcText.includes('$1.8B'),
        has8500Target: pcText.includes('$8.5B') || pcText.includes('8,500'),
      });
      await page.screenshot({ path: join(OUT, '03-phase2-avgo-postclose.png'), animations: 'disabled', timeout: 12000 });
    }

    // Check History tab & Verify audit chain (F-11)
    const histTab = frame.locator('button', { hasText: /History/i }).first();
    if (await histTab.isVisible().catch(() => false)) {
      await histTab.evaluate((el) => el.click());
      await page.waitForTimeout(600);
      const verifyBtn = frame.locator('button', { hasText: /Verify/i }).first();
      if (await verifyBtn.isVisible().catch(() => false)) {
        await verifyBtn.evaluate((el) => el.click());
        await page.waitForTimeout(1500);
      }
      const histText = await frame.locator('body').innerText();
      log.push({
        step: 'avgo audit history (F-11)',
        verified: /valid|verified|intact/i.test(histText),
        snippet: histText.replace(/\s+/g, ' ').slice(0, 500),
      });
      await page.screenshot({ path: join(OUT, '04-phase2-avgo-history.png'), animations: 'disabled', timeout: 12000 });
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
