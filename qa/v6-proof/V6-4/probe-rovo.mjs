import { createRequire } from 'node:module';
import { mkdirSync } from 'node:fs';
const require = createRequire(import.meta.url);
const pw = require('C:/Users/josue/.t3/userdata/providers/antigravity/ac0a3dfd6dddb20962cecff6ee5fe65e19d3923be20e52c5ab52ff877f7e4c32/antigravity-acp/brain/df1fde68-364b-4ad5-8b2f-13c44769a7f8/scratch/pw/node_modules/playwright-core');

const outDir = 'C:/Users/josue/codegeist/hurdle/qa/v6-proof/V6-4';
mkdirSync(outDir, { recursive: true });

const browser = await pw.chromium.connectOverCDP('http://localhost:9222');
const ctx = browser.contexts()[0];
const page = ctx.pages()[0];
await page.bringToFront();

// Click "Ask Hurdle in Rovo" inside Hurdle iframe, which uses Forge rovo.open() to open Hurdle Deal Assistant directly!
const frame = page.frames().find((f) => f.url().includes('hurdle-ui'));
if (frame) {
  const clicked = await frame.evaluate(() => {
    const b = Array.from(document.querySelectorAll('button')).find((x) => /Ask Hurdle in Rovo/i.test(x.textContent || ''));
    if (b) { b.click(); return b.textContent.trim(); }
    return null;
  });
  console.log('Clicked Ask Hurdle in Rovo:', clicked);
} else {
  const rovoBtn = page.locator('button:has-text("Ask Rovo")').first();
  await rovoBtn.click();
}

await page.waitForTimeout(6000);
await page.screenshot({ path: `${outDir}/probe-rovo-drawer.png`, animations: 'disabled' });

// Inspect Rovo drawer DOM elements
const info = await page.evaluate(() => {
  const inputs = Array.from(document.querySelectorAll('textarea, [contenteditable="true"], input[type="text"]')).map((el) => ({
    tag: el.tagName,
    role: el.getAttribute('role'),
    placeholder: el.getAttribute('placeholder') || el.getAttribute('aria-label') || el.getAttribute('data-placeholder'),
    testid: el.getAttribute('data-testid'),
    rect: el.getBoundingClientRect(),
  }));
  const rovoPanels = Array.from(document.querySelectorAll('[data-testid*="rovo"], [data-testid*="chat"], [aria-label*="Rovo"]')).map((el) => ({
    tag: el.tagName,
    testid: el.getAttribute('data-testid'),
    aria: el.getAttribute('aria-label'),
    text: (el.innerText || '').slice(0, 200),
  }));
  return { inputs: inputs.slice(0, 12), rovoPanels: rovoPanels.slice(0, 15) };
});
console.log('Rovo DOM probe:', JSON.stringify(info, null, 2));
await browser.close();
