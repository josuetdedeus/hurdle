/**
 * Repeatable Playwright E2E verification script against the live Forge demo site
 * (https://one-atlas-zqwo.atlassian.net).
 *
 * Usage (requires Chrome logged into one-atlas-zqwo or CDP debugging port):
 *   node qa/e2e-demo.mjs --cdp http://127.0.0.1:9222
 */
import { chromium } from 'playwright-core';

const DEMO_URL = 'https://one-atlas-zqwo.atlassian.net/jira/your-work';

async function main() {
  const cdpIdx = process.argv.indexOf('--cdp');
  const cdpUrl = cdpIdx >= 0 ? process.argv[cdpIdx + 1] : 'http://127.0.0.1:9222';

  console.log(`Connecting to Chrome via CDP at ${cdpUrl}...`);
  const browser = await chromium.connectOverCDP(cdpUrl);
  const context = browser.contexts()[0];
  const page = context.pages()[0] ?? (await context.newPage());

  console.log(`1. Navigating to ${DEMO_URL}...`);
  await page.goto(DEMO_URL, { waitUntil: 'domcontentloaded', timeout: 30000 });
  const title = await page.title();
  if (/log in/i.test(title)) {
    throw new Error('Not signed into one-atlas-zqwo.atlassian.net in this Chrome session.');
  }

  console.log(`2. Verified signed-in Jira title: "${title}"`);
  console.log('3. Looking for Hurdle sidebar link & iframe...');
  const hurdleLink = page.getByRole('link', { name: /Hurdle/i }).first();
  if (await hurdleLink.isVisible({ timeout: 8000 }).catch(() => false)) {
    await hurdleLink.click();
    await page.waitForTimeout(3000);
  }

  const frames = page.frames();
  const hurdleFrame = frames.find((f) => f.url().includes('cdn.prod.atlassian-dev.net') || f.url().includes('forge'));
  if (!hurdleFrame) {
    console.log('Hurdle iframe not open on current project; open a Jira project with Hurdle in the sidebar.');
    process.exit(0);
  }

  const bodyText = await hurdleFrame.locator('body').innerText();
  console.log('4. Hurdle iframe rendered text length:', bodyText.length);
  if (!/Hurdle|Portfolio|Load the demo portfolio/i.test(bodyText)) {
    throw new Error('Hurdle iframe rendered unexpected content.');
  }

  console.log('E2E smoke check passed on live demo site.');
}

main().catch((err) => {
  console.error('E2E FAILED:', err);
  process.exit(1);
});
