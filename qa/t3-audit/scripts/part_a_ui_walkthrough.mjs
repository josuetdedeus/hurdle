import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const { chromium } = require('C:/Users/josue/.t3/userdata/providers/antigravity/ac0a3dfd6dddb20962cecff6ee5fe65e19d3923be20e52c5ab52ff877f7e4c32/antigravity-acp/brain/df1fde68-364b-4ad5-8b2f-13c44769a7f8/scratch/pw/node_modules/playwright-core');

const SITE = 'https://one-atlas-zqwo.atlassian.net';
const HURDLE_URL = `${SITE}/jira/software/projects/CD/apps/86ef8c82-251e-4857-95fa-67837e29e99b/b5acaadf-6bfa-4d3f-90d3-6536c0c79c45`;
const SHOT_DIR = join(process.cwd(), 'qa/t3-audit/screenshots');
const LOG_PATH = join(process.cwd(), 'qa/t3-audit/part_a_walkthrough.json');

const timings = [];
const observations = [];

function recordTiming(step, ms, extra = {}) {
  const entry = { step, ms: Math.round(ms), over2s: ms > 2000, ...extra };
  timings.push(entry);
  console.log(`[TIME] ${step}: ${Math.round(ms)}ms${ms > 2000 ? ' (>2s!)' : ''}`, Object.keys(extra).length ? JSON.stringify(extra) : '');
}

function note(area, msg) {
  observations.push({ area, msg });
  console.log(`[NOTE] [${area}] ${msg}`);
}

async function findHurdleFrame(page, timeoutMs = 25000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    for (const f of page.frames()) {
      if (f === page.mainFrame()) continue;
      const url = f.url();
      if (url.includes('cdn.prod.atlassian-dev.net') || url.includes('forge-cdn') || url.includes('86ef8c82')) {
        const text = await f.locator('body').innerText().catch(() => '');
        if (text && text.trim().length > 20) return f;
      }
    }
    await page.waitForTimeout(250);
  }
  throw new Error('Timed out waiting for Hurdle iframe');
}

async function domClick(loc) {
  await loc.waitFor({ state: 'visible', timeout: 15000 });
  await loc.evaluate((el) => el.click());
}

async function shot(page, name) {
  const p = join(SHOT_DIR, `${name}.png`);
  await page.screenshot({ path: p, animations: 'disabled', timeout: 12000 });
  console.log(`[SHOT] ${name}.png`);
}

async function main() {
  const browser = await chromium.connectOverCDP('http://localhost:9222');
  const context = browser.contexts()[0];
  const page = context.pages().find((p) => p.url().includes('one-atlas-zqwo.atlassian.net')) ?? context.pages()[0];
  await page.bringToFront();

  // 1. Load Hurdle project page and measure cold/warm navigation time
  let t0 = Date.now();
  await page.goto(HURDLE_URL, { waitUntil: 'domcontentloaded', timeout: 30000 });
  let frame = await findHurdleFrame(page);
  await frame.locator('body').waitFor({ state: 'visible', timeout: 15000 });
  recordTiming('Initial Hurdle project page load', Date.now() - t0);

  // Check current state (remember ACME-ACQ was still present from earlier!)
  let bodyTxt = await frame.locator('body').innerText();
  note('Initial State', bodyTxt.slice(0, 260).replace(/\s+/g, ' '));
  await shot(page, '00-initial-state-before-audit');

  // 2. Test Alternate Order (Part A.2): Open New Deal modal BEFORE loading demo portfolio
  // First check if Reset demo is visible
  const resetBtn = frame.getByRole('button', { name: /Reset demo/i }).first();
  if (await resetBtn.isVisible({ timeout: 2000 }).catch(() => false)) {
    t0 = Date.now();
    await domClick(resetBtn);
    await page.waitForTimeout(300);
    await shot(page, '01-reset-confirm-modal');
    const confirmReset = frame.locator('[role=dialog] button', { hasText: /Reset demo/i }).first();
    await domClick(confirmReset);
    await page.waitForTimeout(4000);
    recordTiming('Reset demo action', Date.now() - t0);
    bodyTxt = await frame.locator('body').innerText();
    note('After Reset Demo', bodyTxt.slice(0, 240).replace(/\s+/g, ' '));
  }

  // Test New Deal modal tabs (Spreadsheet, Confluence, Guided form) BEFORE demo load
  const newDealBtn = frame.getByRole('button', { name: /New deal/i }).first();
  if (await newDealBtn.isVisible({ timeout: 3000 }).catch(() => false)) {
    await domClick(newDealBtn);
    await page.waitForTimeout(500);
    await shot(page, '02a-modal-newdeal-spreadsheet');

    await domClick(frame.getByRole('button', { name: /Import from Confluence/i }).first());
    await page.waitForTimeout(400);
    await shot(page, '02b-modal-newdeal-confluence');

    await domClick(frame.getByRole('button', { name: /Guided form/i }).first());
    await page.waitForTimeout(500);
    const guidedTxt = await frame.locator('[role=dialog], .h-card').last().innerText().catch(() => '');
    note('Guided Form Text Check', `Has tax rate input label? ${/tax rate/i.test(guidedTxt)} | text snippet: ${guidedTxt.slice(0, 240).replace(/\s+/g, ' ')}`);
    await shot(page, '02c-modal-newdeal-guided');

    await domClick(frame.getByRole('button', { name: /Close/i }).first());
    await page.waitForTimeout(400);
  }

  // Now check if we are on Empty state or Portfolio (if ACME-ACQ survived Reset demo, note that!)
  const loadDemoBtn = frame.getByRole('button', { name: /Load the demo portfolio/i }).first();
  const isOnEmpty = await loadDemoBtn.isVisible({ timeout: 2500 }).catch(() => false);
  note('Reset Demo vs Imported Deal', isOnEmpty
    ? 'Reset demo returned cleanly to Empty State.'
    : 'Reset demo left non-demo imported deal (ACME-ACQ) in portfolio -> Load the demo portfolio button is NOT visible on PortfolioView! A judge who starts with New deal before loading demo has NO button to load the demo portfolio afterward!');

  if (!isOnEmpty) {
    // Check if there is ANY way to delete ACME-ACQ or load demo from PortfolioView
    const allBtns = await frame.locator('button').allInnerTexts();
    note('PortfolioView buttons when 1 user deal exists', JSON.stringify(allBtns));
    await shot(page, '03-stuck-without-load-demo-btn');
  }

  // Check Jira issues & Confluence pages via signed-in REST
  const jiraIssues = await page.evaluate(async () => {
    const r = await fetch('/rest/api/3/search/jql?jql=project%20%3D%20CD%20ORDER%20BY%20created%20DESC&maxResults=30&fields=summary,status,labels');
    return await r.json();
  });
  note('Live Jira CD issues', JSON.stringify((jiraIssues.issues || []).map((i) => ({ key: i.key, status: i.fields?.status?.name, labels: i.fields?.labels, summary: i.fields?.summary }))));

  const confPages = await page.evaluate(async () => {
    const r = await fetch('/wiki/api/v2/pages?limit=25&sort=-modified-date');
    if (!r.ok) return { error: r.status };
    const j = await r.json();
    return (j.results || []).map((p) => ({ id: p.id, title: p.title, spaceId: p.spaceId, status: p.status }));
  });
  note('Live Confluence pages', JSON.stringify(confPages));

  if (isOnEmpty) {
    await shot(page, '03a-empty-state-light');
    const themeBtn = frame.locator('button[aria-label*="dark" i], button[aria-label*="theme" i], button[title*="dark" i]').first();
    if (await themeBtn.isVisible({ timeout: 1500 }).catch(() => false)) {
      await domClick(themeBtn);
      await page.waitForTimeout(300);
      await shot(page, '03b-empty-state-dark');
      await domClick(themeBtn);
      await page.waitForTimeout(300);
    }

    const confChk = frame.locator('input[type="checkbox"]').first();
    if (await confChk.isVisible({ timeout: 2000 }).catch(() => false)) {
      await confChk.evaluate((el) => el.click());
      await page.waitForTimeout(300);
      await shot(page, '03c-empty-state-confluence-optin');
    }

    t0 = Date.now();
    await domClick(loadDemoBtn);
    await frame.locator('tr', { hasText: /AVGO-VMW/i }).first().waitFor({ state: 'visible', timeout: 60000 });
    recordTiming('Load the demo portfolio (4 deals + Jira + Confluence)', Date.now() - t0);
  }

  await page.waitForTimeout(600);
  await shot(page, '04a-portfolio-light');

  const gateSetupBtn = frame.locator('button', { hasText: /Hard gate setup|Hide setup/i }).first();
  if (await gateSetupBtn.isVisible({ timeout: 2000 }).catch(() => false)) {
    const txt = await gateSetupBtn.innerText();
    if (/Hard gate setup/i.test(txt)) {
      await domClick(gateSetupBtn);
      await page.waitForTimeout(300);
    }
    await shot(page, '04b-portfolio-hard-gate-expanded');
    const wfLink = frame.locator('a', { hasText: /workflow settings/i }).first();
    if (await wfLink.isVisible({ timeout: 1500 }).catch(() => false)) {
      note('Hard gate workflow link', `href=${await wfLink.getAttribute('href')}`);
    }
  }

  const darkBtn = frame.locator('button[aria-label*="mode" i], button[title*="mode" i], button[aria-label*="theme" i]').first();
  if (await darkBtn.isVisible({ timeout: 2000 }).catch(() => false)) {
    await domClick(darkBtn);
    await page.waitForTimeout(400);
    await shot(page, '04c-portfolio-dark');
    await domClick(darkBtn);
    await page.waitForTimeout(400);
  }

  const jqlLink = frame.locator('a', { hasText: /Blocked deals in Jira/i }).first();
  if (await jqlLink.isVisible({ timeout: 2000 }).catch(() => false)) {
    const href = await jqlLink.getAttribute('href');
    note('Blocked deals JQL link', `href=${href}`);
  }

  const jqlRes = await page.evaluate(async () => {
    const r = await fetch('/rest/api/3/search/jql?jql=' + encodeURIComponent('hurdleGate = "Blocked"') + '&fields=summary,status');
    const txt = await r.text();
    return { status: r.status, body: txt.slice(0, 600) };
  });
  note('Live JQL hurdleGate = "Blocked"', JSON.stringify(jqlRes));

  const rows = frame.locator('tbody tr');
  const rowCount = await rows.count();
  note('Portfolio row count', String(rowCount));

  for (let i = 0; i < rowCount; i++) {
    const rowText = await frame.locator('tbody tr').nth(i).innerText();
    const codeMatch = rowText.match(/AVGO-VMW|PFE-SGEN|MSFT-ATVI|NOVO-CTLT|ACME-ACQ/);
    const code = codeMatch ? codeMatch[0] : `deal-${i}`;
    t0 = Date.now();
    await domClick(frame.locator('tbody tr').nth(i).getByRole('button', { name: /^Open$/i }));
    await frame.getByText(/NPV to acquirer/i).first().waitFor({ state: 'visible', timeout: 15000 });
    recordTiming(`Open deal ${code}`, Date.now() - t0);
    await page.waitForTimeout(500);
    await shot(page, `05-deal-${code}-overview`);

    if (i === 0) {
      const dBtn = frame.locator('button[aria-label*="mode" i], button[title*="mode" i], button[aria-label*="theme" i]').first();
      if (await dBtn.isVisible({ timeout: 2000 }).catch(() => false)) {
        await domClick(dBtn);
        await page.waitForTimeout(400);
        await shot(page, `05-deal-${code}-dark`);
        await domClick(dBtn);
        await page.waitForTimeout(400);
      }

      const mathBtn = frame.getByRole('button', { name: /Show the math/i }).first();
      if (await mathBtn.isVisible({ timeout: 2000 }).catch(() => false)) {
        await domClick(mathBtn);
        await page.waitForTimeout(500);
        const verifyBtn = frame.getByRole('button', { name: /Verify hash chain/i }).first();
        if (await verifyBtn.isVisible({ timeout: 2000 }).catch(() => false)) {
          t0 = Date.now();
          await domClick(verifyBtn);
          await page.waitForTimeout(1500);
          recordTiming('Verify hash chain', Date.now() - t0);
        }
        await frame.evaluate(() => window.scrollTo(0, 900));
        await page.waitForTimeout(300);
        await shot(page, `05-deal-${code}-math-verified`);
        await frame.evaluate(() => window.scrollTo(0, 0));
      }

      const editBtn = frame.locator('button[aria-label*="Edit" i], button[title*="Edit" i]').first();
      if (await editBtn.isVisible({ timeout: 2000 }).catch(() => false)) {
        await domClick(editBtn);
        await page.waitForTimeout(400);
        await shot(page, `05-modal-edit-assumption`);
        await domClick(frame.getByRole('button', { name: /Cancel|Close/i }).first());
        await page.waitForTimeout(300);
      }

      const addDilBtn = frame.locator('button[aria-label*="Add diligence" i], button[title*="Add diligence" i], button[aria-label*="Create diligence" i]').first();
      if (await addDilBtn.isVisible({ timeout: 2000 }).catch(() => false)) {
        await domClick(addDilBtn);
        await page.waitForTimeout(400);
        await shot(page, `05-modal-add-diligence`);
        await domClick(frame.getByRole('button', { name: /Cancel|Close/i }).first());
        await page.waitForTimeout(300);
      }

      await domClick(frame.getByText(/^Scenarios/i).first());
      await page.waitForTimeout(500);
      const shockBtn = frame.locator('button', { hasText: /2022 Rates|Rate Hike/i }).first();
      if (await shockBtn.isVisible({ timeout: 2000 }).catch(() => false)) {
        t0 = Date.now();
        await domClick(shockBtn);
        await frame.getByText(/Shock preview/i).first().waitFor({ state: 'visible', timeout: 10000 }).catch(() => {});
        recordTiming('Scenarios shock preview (2022 Rates)', Date.now() - t0);
      }
      await shot(page, `05-deal-${code}-scenarios`);

      await domClick(frame.getByText(/^Post-close/i).first());
      await page.waitForTimeout(500);
      await shot(page, `05-deal-${code}-postclose`);

      await domClick(frame.getByText(/^Changes since last review/i).first());
      await page.waitForTimeout(500);
      await shot(page, `05-deal-${code}-changes`);

      await domClick(frame.getByText(/^History$/i).first());
      await page.waitForTimeout(500);
      await shot(page, `05-deal-${code}-history`);
    }

    await domClick(frame.getByRole('button', { name: /Portfolio/i }).first());
    await frame.locator('tbody tr').first().waitFor({ state: 'visible', timeout: 15000 });
    await page.waitForTimeout(300);
  }

  const firstTicket = (jiraIssues.issues || []).find((i) => (i.fields?.labels || []).includes('hurdle-deal-gate')) || (jiraIssues.issues || [])[0];
  if (firstTicket) {
    const jiraTab = await context.newPage();
    t0 = Date.now();
    await jiraTab.goto(`${SITE}/browse/${firstTicket.key}`, { waitUntil: 'domcontentloaded', timeout: 30000 });
    await jiraTab.waitForTimeout(4500);
    recordTiming(`Jira issue page (${firstTicket.key}) load`, Date.now() - t0);
    await shot(jiraTab, `06a-jira-issue-${firstTicket.key}-top`);

    const glanceBtn = jiraTab.getByText('Hurdle Gate', { exact: false }).first();
    if (await glanceBtn.isVisible({ timeout: 3000 }).catch(() => false)) {
      await glanceBtn.click().catch(() => {});
      await jiraTab.waitForTimeout(2500);
      await shot(jiraTab, `06b-jira-issue-${firstTicket.key}-glance`);
    }
    await jiraTab.close();
  }

  if (Array.isArray(confPages) && confPages.length > 0) {
    const hurdlePage = confPages.find((p) => /Broadcom|VMware|Hurdle|Decision|Memo/i.test(p.title)) || confPages[0];
    const confTab = await context.newPage();
    t0 = Date.now();
    await confTab.goto(`${SITE}/wiki/pages/viewpage.action?pageId=${hurdlePage.id}`, { waitUntil: 'domcontentloaded', timeout: 30000 });
    await confTab.waitForTimeout(5000);
    recordTiming(`Confluence page (${hurdlePage.title}) load`, Date.now() - t0);
    await shot(confTab, `07-confluence-page-${hurdlePage.id}`);
    await confTab.close();
  }

  const jqlTab = await context.newPage();
  await jqlTab.goto(`${SITE}/issues/?jql=${encodeURIComponent('hurdleGate = "Blocked"')}`, { waitUntil: 'domcontentloaded', timeout: 30000 });
  await jqlTab.waitForTimeout(4000);
  await shot(jqlTab, '08-jira-jql-blocked');
  await jqlTab.close();

  writeFileSync(LOG_PATH, JSON.stringify({ timings, observations }, null, 2), 'utf8');
  console.log('SAVED WALKTHROUGH LOG:', LOG_PATH);
  await browser.close();
}

main().catch((err) => {
  console.error('WALKTHROUGH ERROR:', err);
  process.exit(1);
});
