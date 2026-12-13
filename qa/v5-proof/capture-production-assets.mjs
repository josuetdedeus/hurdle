import { createRequire } from 'node:module';
import { copyFileSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const require = createRequire(import.meta.url);
const { chromium } = require('C:/Users/josue/.t3/userdata/providers/antigravity/ac0a3dfd6dddb20962cecff6ee5fe65e19d3923be20e52c5ab52ff877f7e4c32/antigravity-acp/brain/df1fde68-364b-4ad5-8b2f-13c44769a7f8/scratch/pw/node_modules/playwright-core');

const ROOT = process.cwd();
const PROOF_DIR = join(ROOT, 'qa/v5-proof/phase6-prod');
mkdirSync(PROOF_DIR, { recursive: true });

const PROD_URL = 'https://one-atlas-zqwo.atlassian.net/jira/software/projects/CD/apps/86ef8c82-251e-4857-95fa-67837e29e99b/b5acaadf-6bfa-4d3f-90d3-6536c0c79c45';
const INSTALL_URL = 'https://developer.atlassian.com/console/install/86ef8c82-251e-4857-95fa-67837e29e99b?signature=AYABeN25nvSx1o7q53K9%2BbsdmzcAAAADAAdhd3Mta21zAEthcm46YXdzOmttczp1cy13ZXN0LTI6NzA5NTg3ODM1MjQzOmtleS83MDVlZDY3MC1mNTdjLTQxYjUtOWY5Yi1lM2YyZGNjMTQ2ZTcAuAECAQB4CxqLTo9l4lqXuFjNim1xJM%2Bp%2F3TVP9xHS2BrU5DRRucBCo55seSUadGVNFlBPIKWyQAAAH4wfAYJKoZIhvcNAQcGoG8wbQIBADBoBgkqhkiG9w0BBwEwHgYJYIZIAWUDBAEuMBEEDD74yQwuYcDiZ8bZGAIBEIA7Y2O5W3MazOhvVD%2BaKvD87vSUe%2BFwdHnyVWiJ50raVhGVkZYdP7ikngKKXPPZCLd9JPN0LUjAQJe7500AB2F3cy1rbXMAS2Fybjphd3M6a21zOmV1LXdlc3QtMTo3MDk1ODc4MzUyNDM6a2V5LzQ2MzBjZTZiLTAwYzMtNGRlMi04NzdiLTYyN2UyMDYwZTVjYwC4AQICAHi9bVMAkme4qVQX1fQHo6ePw3H40A7cGfz7yrmSfBWMXgEb7mRDP9ZxE%2FBLoXxfqfyPAAAAfjB8BgkqhkiG9w0BBwagbzBtAgEAMGgGCSqGSIb3DQEHATAeBglghkgBZQMEAS4wEQQMsNbtS9OvddCp4Ko5AgEQgDv7zzeNZ%2F7C5PGu5QYqi8xMSF2bzOeArMAWknErH6kHO6SIKcLRslgYB6jd824UuHUjfE%2Bos3kpfO2XrQAHYXdzLWttcwBLYXJuOmF3czprbXM6dXMtZWFzdC0xOjcwOTU4NzgzNTI0MzprZXkvNmMxMjBiYTAtNGNkNS00OTg1LWI4MmUtNDBhMDQ5NTJjYzU3ALgBAgIAeDYASx0XCjkny4iLV6vz%2BKtEGSGT6kdt0QRpkn6D%2FlVEAe00cNrsqABdwWzTe4oOGzMAAAB%2BMHwGCSqGSIb3DQEHBqBvMG0CAQAwaAYJKoZIhvcNAQcBMB4GCWCGSAFlAwQBLjARBAxhiWVCJfriBa5gd3ICARCAO%2FOG9kUgwCARrfvcr%2BdihYLewfGnSJxydW3rOTa%2BG0ZPNa51a3GBlnbdYlf3SLu9bl1aum5PY0N81Q6lAgAAAAAMAAAQAAAAAAAAAAAAAAAAAIPzC7C01R%2F%2Bfb62iFzo6uf%2F%2F%2F%2F%2FAAAAAQAAAAAAAAAAAAAAAQAAADJJ2DF%2F2t3UdUceBHTUXYZ0VEhgoeTJcjvvNX42PVpyoe7%2BG0qv75ZJxQ%2BLSBnePIrS4SFkXutd8Y%2B%2FyHUyscg%2Frl4%3D&product=jira&product=confluence';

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
    return true;
  }
  return false;
}

async function fitFrameCleanly(frame) {
  // Ensure inner page fills the visible iframe without right-side clipping even if host Chrome has custom zoom
  await frame.evaluate(() => {
    const pageEl = document.querySelector('.h-page');
    if (pageEl && window.innerWidth > 1480) {
      // Host Chrome is zoomed out (~80%), so center-alignment pushes right edge off viewport; left-align with maxWidth 1300px
      document.querySelectorAll('.h-page').forEach((el) => {
        el.style.margin = '0';
        el.style.maxWidth = '1320px';
      });
    }
  });
}

async function main() {
  const browser = await chromium.connectOverCDP('http://localhost:9222');
  const ctx = browser.contexts()[0];
  const page = await ctx.newPage();
  const log = [];

  try {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto(PROD_URL, { waitUntil: 'domcontentloaded', timeout: 30000 });
    const frame = await getForgeFrame(page);
    await frame.locator('table tbody tr, button').first().waitFor({ timeout: 25000 });
    await page.waitForTimeout(1500);

    // Ensure clean 12-deal portfolio (and sweep any legacy hurdle-demo tickets!)
    const hasSeedBtn = await frame.locator('button', { hasText: /Load the demo portfolio|Load demo portfolio/i }).first().isVisible().catch(() => false);
    const hasResetBtn = await frame.locator('button', { hasText: /^Reset demo$/i }).first().isVisible().catch(() => false);

    if (hasResetBtn) {
      const t0 = Date.now();
      await frame.locator('button', { hasText: /^Reset demo$/i }).first().evaluate((el) => el.click());
      await page.waitForTimeout(400);
      await frame.locator('[role="dialog"] button', { hasText: /Reset demo/i }).first().evaluate((el) => el.click());
      await frame.locator('button', { hasText: /Load the demo portfolio|Load demo portfolio/i }).first().waitFor({ timeout: 45000 });
      log.push({ step: 'prod-reset-demo', ms: Date.now() - t0 });
      await page.waitForTimeout(600);
    }

    // Now seed all 12 deals on production
    const seedBtn = frame.locator('button', { hasText: /Load the demo portfolio|Load demo portfolio/i }).first();
    if (await seedBtn.isVisible().catch(() => false) || hasSeedBtn) {
      const s0 = Date.now();
      await seedBtn.evaluate((el) => el.click());
      for (let i = 0; i < 90; i++) {
        const count = await frame.locator('table tbody tr').count().catch(() => 0);
        if (count >= 12) break;
        await page.waitForTimeout(500);
      }
      const rowsAfterSeed = await frame.locator('table tbody tr').count();
      log.push({ step: 'prod-seed-12-deals', ms: Date.now() - s0, rows: rowsAfterSeed });
      await page.waitForTimeout(1000);
    }

    // If we hadn't reset before (because site started empty), do one clean Reset + Re-seed to guarantee legacy Malaysian hurdle-demo tickets are swept!
    if (!hasResetBtn) {
      const t0 = Date.now();
      await frame.locator('button', { hasText: /^Reset demo$/i }).first().evaluate((el) => el.click());
      await page.waitForTimeout(400);
      await frame.locator('[role="dialog"] button', { hasText: /Reset demo/i }).first().evaluate((el) => el.click());
      await frame.locator('button', { hasText: /Load the demo portfolio|Load demo portfolio/i }).first().waitFor({ timeout: 45000 });
      const resetBanner = await frame.locator('.h-notice').first().innerText().catch(() => '');
      log.push({ step: 'prod-legacy-sweep-reset', ms: Date.now() - t0, resetBanner });
      await page.waitForTimeout(600);

      const s0 = Date.now();
      await frame.locator('button', { hasText: /Load the demo portfolio|Load demo portfolio/i }).first().evaluate((el) => el.click());
      for (let i = 0; i < 90; i++) {
        const count = await frame.locator('table tbody tr').count().catch(() => 0);
        if (count >= 12) break;
        await page.waitForTimeout(500);
      }
      log.push({ step: 'prod-final-seed-12-deals', ms: Date.now() - s0, rows: await frame.locator('table tbody tr').count() });
      await page.waitForTimeout(1000);
    }

    // Dismiss notice banner & walkthrough card for crisp gallery hero
    const dismissNotice = frame.locator('.h-notice button', { hasText: /^Dismiss$/i }).first();
    if (await dismissNotice.isVisible().catch(() => false)) {
      await dismissNotice.evaluate((el) => el.click());
      await page.waitForTimeout(250);
    }
    const dismissWalkthrough = frame.locator('button', { hasText: /^Dismiss$/i }).first();
    if (await dismissWalkthrough.isVisible().catch(() => false)) {
      await dismissWalkthrough.evaluate((el) => el.click());
      await page.waitForTimeout(250);
    }

    const fullScreenOk = await enterJiraFullScreen(page);
    await page.waitForTimeout(700);
    await fitFrameCleanly(frame);
    await page.waitForTimeout(300);

    const box = await frame.evaluate(() => ({
      innerWidth: window.innerWidth,
      clientWidth: document.documentElement.clientWidth,
      scrollWidth: document.documentElement.scrollWidth,
    }));
    log.push({ step: 'fullscreen-frame-metrics', fullScreenOk, box });

    // Shot 1: README hero & Gallery 01 (12-deal portfolio, clean above the fold)
    await page.screenshot({ path: join(ROOT, 'assets/readme-hero.png'), animations: 'disabled', timeout: 12000 });
    copyFileSync(join(ROOT, 'assets/readme-hero.png'), join(ROOT, 'assets/submission/gallery/01-portfolio.png'));
    copyFileSync(join(ROOT, 'assets/readme-hero.png'), join(PROOF_DIR, '01-prod-portfolio-1440.png'));

    // Capture Backtest view proof (12 deals)
    await frame.locator('[role="tab"]', { hasText: /Backtest: What happened next/i }).first().evaluate((el) => el.click());
    await page.waitForTimeout(600);
    await fitFrameCleanly(frame);
    await page.screenshot({ path: join(PROOF_DIR, '01b-prod-backtest-1440.png'), animations: 'disabled', timeout: 12000 });
    await frame.locator('[role="tab"]', { hasText: /Active deals/i }).first().evaluate((el) => el.click());
    await page.waitForTimeout(400);

    // Shot 6: New deal -> Spreadsheet import modal
    await frame.locator('button', { hasText: /New deal/i }).first().evaluate((el) => el.click());
    await page.waitForTimeout(600);
    await page.screenshot({ path: join(ROOT, 'assets/submission/gallery/06-spreadsheet-import.png'), animations: 'disabled', timeout: 12000 });
    await frame.locator('[role="dialog"] button[aria-label="Close"]').first().evaluate((el) => el.click());
    await page.waitForTimeout(400);

    // Shot 2: Flagged ticket blocking (Microsoft / Activision Blizzard blocked by UK CMA Jira ticket)
    await frame.locator('table tbody tr', { hasText: /Microsoft \/ Activision/i }).locator('button', { hasText: /^Open$/ }).first().evaluate((el) => el.click());
    await frame.locator('[role="tabpanel"]').first().waitFor({ timeout: 20000 });
    await page.waitForTimeout(1000);
    await fitFrameCleanly(frame);
    await page.screenshot({ path: join(ROOT, 'assets/submission/gallery/02-flagged-ticket-blocking.png'), animations: 'disabled', timeout: 12000 });

    // Back to portfolio -> Open Broadcom / VMware
    await frame.locator('button', { hasText: /Portfolio/i }).first().evaluate((el) => el.click());
    await frame.locator('table tbody tr').first().waitFor({ timeout: 20000 });
    await page.waitForTimeout(600);
    await frame.locator('table tbody tr', { hasText: /Broadcom \/ VMware/i }).locator('button', { hasText: /^Open$/ }).first().evaluate((el) => el.click());
    await frame.locator('[role="tabpanel"]').first().waitFor({ timeout: 20000 });
    await page.waitForTimeout(1000);
    await fitFrameCleanly(frame);

    // Shot 3: Broadcom / VMware Overview (outcome curve + What has to be true + source badges)
    await page.screenshot({ path: join(ROOT, 'assets/submission/gallery/03-what-has-to-be-true.png'), animations: 'disabled', timeout: 12000 });

    // Shot 4: Scenarios tab with 2022 Rates +150 bps settled (ZERO spinner!)
    await frame.locator('[role="tab"]', { hasText: /^Scenarios/i }).first().evaluate((el) => el.click());
    await page.waitForTimeout(500);
    await frame.locator('.h-scenario-grid button').first().evaluate((el) => el.click());
    for (let i = 0; i < 40; i++) {
      const txt = await frame.locator('body').innerText();
      if (txt.includes('Shock preview') && !txt.includes('Running 5,000')) break;
      await page.waitForTimeout(400);
    }
    await page.waitForTimeout(700);
    await fitFrameCleanly(frame);
    await page.screenshot({ path: join(ROOT, 'assets/submission/gallery/04-shock-reruns-numbers.png'), animations: 'disabled', timeout: 12000 });

    // Shot 5: Live Rovo panel on production
    const rovoBtn = frame.locator('button', { hasText: /Ask Hurdle in Rovo/i }).first();
    await rovoBtn.evaluate((el) => el.click());
    await page.waitForTimeout(5000);
    await page.screenshot({ path: join(ROOT, 'assets/submission/gallery/05-rovo-live.png'), animations: 'disabled', timeout: 12000 });

    // Capture 1840x900 Marketplace highlights
    await page.setViewportSize({ width: 1840, height: 900 });
    await page.goto(PROD_URL, { waitUntil: 'domcontentloaded', timeout: 30000 });
    const frame2 = await getForgeFrame(page);
    await frame2.locator('table tbody tr').first().waitFor({ timeout: 25000 });
    await page.waitForTimeout(1000);
    await enterJiraFullScreen(page);
    await page.waitForTimeout(700);
    await fitFrameCleanly(frame2);
    await page.screenshot({ path: join(ROOT, 'assets/marketplace/highlight-1-portfolio-1840x900.png'), animations: 'disabled', timeout: 12000 });

    await frame2.locator('table tbody tr', { hasText: /Broadcom \/ VMware/i }).locator('button', { hasText: /^Open$/ }).first().evaluate((el) => el.click());
    await frame2.locator('[role="tabpanel"]').first().waitFor({ timeout: 20000 });
    await page.waitForTimeout(900);
    await fitFrameCleanly(frame2);
    await page.screenshot({ path: join(ROOT, 'assets/marketplace/highlight-2-breakevens-1840x900.png'), animations: 'disabled', timeout: 12000 });

    await frame2.locator('button', { hasText: /Portfolio/i }).first().evaluate((el) => el.click());
    await frame2.locator('table tbody tr').first().waitFor({ timeout: 20000 });
    await page.waitForTimeout(500);
    await frame2.locator('table tbody tr', { hasText: /Microsoft \/ Activision/i }).locator('button', { hasText: /^Open$/ }).first().evaluate((el) => el.click());
    await frame2.locator('[role="tabpanel"]').first().waitFor({ timeout: 20000 });
    await page.waitForTimeout(900);
    await fitFrameCleanly(frame2);
    await page.screenshot({ path: join(ROOT, 'assets/marketplace/highlight-3-blocking-1840x900.png'), animations: 'disabled', timeout: 12000 });

    // Verify production install link loads cleanly on Developer Console
    const installPage = await ctx.newPage();
    await installPage.setViewportSize({ width: 1440, height: 900 });
    await installPage.goto(INSTALL_URL, { waitUntil: 'domcontentloaded', timeout: 30000 });
    await installPage.waitForTimeout(3500);
    const installTitle = await installPage.title();
    const installBody = await installPage.locator('body').innerText().catch(() => '');
    await installPage.screenshot({ path: join(PROOF_DIR, '07-prod-install-link.png'), animations: 'disabled', timeout: 12000 });
    await installPage.close();
    log.push({
      step: 'verify-install-link',
      installTitle,
      mentionsHurdle: /Hurdle/i.test(installBody),
      mentionsInstallFlow: /site|install|authorize|get it now|continue/i.test(installBody),
    });

    // Check Jira search for any leftover Malaysian or Acme tickets
    const jiraSearchPage = await ctx.newPage();
    await jiraSearchPage.goto('https://one-atlas-zqwo.atlassian.net/issues/?jql=project%20%3D%20CD%20AND%20(text%20~%20%22Malaysian%22%20OR%20text%20~%20%22Maybank%22%20OR%20text%20~%20%22Petronas%22%20OR%20text%20~%20%22Acme%22)', { waitUntil: 'domcontentloaded', timeout: 30000 });
    await jiraSearchPage.waitForTimeout(3500);
    const jqlText = await jiraSearchPage.locator('body').innerText().catch(() => '');
    await jiraSearchPage.close();
    log.push({
      step: 'verify-no-legacy-tickets',
      noLegacyFound: /no work items|no issues|couldn't find|0 of 0/i.test(jqlText),
      snippet: jqlText.slice(0, 260),
    });

    writeFileSync(join(PROOF_DIR, 'prod-capture-log.json'), JSON.stringify(log, null, 2));
    console.log(JSON.stringify(log, null, 2));
  } catch (err) {
    console.error('CAPTURE_ERROR:', err);
    process.exitCode = 1;
  } finally {
    await page.close().catch(() => {});
    process.exit(process.exitCode || 0);
  }
}

main();
