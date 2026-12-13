import { createRequire } from 'node:module';
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const require = createRequire(import.meta.url);
const { chromium } = require('C:/Users/josue/.t3/userdata/providers/antigravity/ac0a3dfd6dddb20962cecff6ee5fe65e19d3923be20e52c5ab52ff877f7e4c32/antigravity-acp/brain/df1fde68-364b-4ad5-8b2f-13c44769a7f8/scratch/pw/node_modules/playwright-core');

const OUT = join(process.cwd(), 'qa/v5-proof/phase5-live');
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

    // 1. Click "Backtest: What happened next" tab in PortfolioView
    const backtestTab = frame.locator('[role="tab"]', { hasText: /Backtest: What happened next/i }).first();
    await backtestTab.waitFor({ timeout: 15000 });
    await backtestTab.evaluate((el) => el.click());
    await page.waitForTimeout(600);
    const backtestRows = await frame.locator('table tbody tr').count();
    const backtestText = await frame.locator('body').innerText();
    log.push({
      step: 'backtest-tab',
      backtestRows,
      hasCaveat: backtestText.includes('Small-sample caveat'),
      hasWarnedMetric: backtestText.includes('Warned before bad outcome'),
      hasFalseAlarms: backtestText.includes('False alarms'),
    });
    await page.screenshot({ path: join(OUT, '01-phase5-backtest.png'), animations: 'disabled', timeout: 12000 });

    // 2. Open Broadcom / VMware from Backtest tab and inspect "What happened next" + "Default committee rules (editable)"
    await frame.locator('table tbody tr', { hasText: /Broadcom/i }).first().evaluate((el) => el.click());
    await frame.locator('[role="tabpanel"]').first().waitFor({ timeout: 20000 }).catch(() => {});
    await page.waitForTimeout(1000);
    const detailText = await frame.locator('body').innerText();
    const hasWhnCard = detailText.includes('What happened next');
    const hasRulesCard = detailText.includes('Default committee rules (editable)');

    // Scroll to the committee rules & what happened next cards for screenshot
    await frame.evaluate(() => window.scrollTo(0, 850));
    await page.waitForTimeout(400);
    await page.screenshot({ path: join(OUT, '02-phase5-whn-and-rules.png'), animations: 'disabled', timeout: 12000 });

    // Click "Edit rules" to verify inline editor opens
    const editRulesBtn = frame.locator('button', { hasText: /Edit rules/i }).first();
    await editRulesBtn.evaluate((el) => el.click());
    await page.waitForTimeout(300);
    const hasRuleInputs = await frame.evaluate(() => Boolean(document.querySelector('#rule-max-cvar')));
    await page.screenshot({ path: join(OUT, '03-phase5-edit-rules.png'), animations: 'disabled', timeout: 12000 });
    log.push({ step: 'deal-whn-and-rules', hasWhnCard, hasRulesCard, hasRuleInputs });

    // 3. Test Scenarios tab motion: click a stress preset and verify gate flip / smooth preview
    await frame.evaluate(() => window.scrollTo(0, 0));
    await frame.locator('[role="tab"]', { hasText: /^Scenarios/i }).first().evaluate((el) => el.click());
    await page.waitForTimeout(500);
    const presetBtn = frame.locator('.h-scenario-grid button').first();
    await presetBtn.waitFor({ timeout: 10000 });
    await presetBtn.evaluate((el) => el.click());
    await page.waitForTimeout(1500);
    const scenarioText = await frame.locator('body').innerText();
    log.push({
      step: 'scenario-shock-motion',
      hasShockPreviewPill: scenarioText.includes('Shock preview'),
    });
    await page.screenshot({ path: join(OUT, '04-phase5-scenario-shock.png'), animations: 'disabled', timeout: 12000 });

    writeFileSync(join(OUT, 'live-check.json'), JSON.stringify(log, null, 2));
    console.log(JSON.stringify(log, null, 2));
  } catch (err) {
    console.error('VERIFY_ERROR:', err);
    process.exitCode = 1;
  } finally {
    await page.close().catch(() => {});
    process.exit(process.exitCode || 0);
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
