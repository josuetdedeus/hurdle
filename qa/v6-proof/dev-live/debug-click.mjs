import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const pw = require('C:/Users/josue/.t3/userdata/providers/antigravity/ac0a3dfd6dddb20962cecff6ee5fe65e19d3923be20e52c5ab52ff877f7e4c32/antigravity-acp/brain/df1fde68-364b-4ad5-8b2f-13c44769a7f8/scratch/pw/node_modules/playwright-core');

const browser = await pw.chromium.connectOverCDP('http://localhost:9222');
const ctx = browser.contexts()[0];
const page = await ctx.newPage();
await page.setViewportSize({ width: 1440, height: 960 });

ctx.on('page', (p2) => console.log('NEW POPUP PAGE:', p2.url()));

await page.goto('https://one-atlas-zqwo.atlassian.net/jira/software/projects/CD/apps/86ef8c82-251e-4857-95fa-67837e29e99b/9a513d3d-a4bb-430f-8611-2a5c2963d4d7', { waitUntil: 'domcontentloaded', timeout: 45000 });
await page.waitForTimeout(8000);

console.log('All frames:', page.frames().map(f => f.url().slice(0, 100)));
const frame = page.frames().find(f => f.url().includes('hurdle-ui'));
const btnInfo = await frame.evaluate(() => {
  const btns = Array.from(document.querySelectorAll('button')).map(b => ({
    text: b.innerText.trim(),
    disabled: b.disabled,
    rect: b.getBoundingClientRect(),
  }));
  return btns;
});
console.log('Buttons in hurdle-ui:', JSON.stringify(btnInfo, null, 2));

// Check element at center of Load the demo portfolio button!
const hitTest = await frame.evaluate(() => {
  const b = Array.from(document.querySelectorAll('button')).find(x => x.innerText.includes('Load the demo portfolio'));
  if (!b) return null;
  const r = b.getBoundingClientRect();
  const topEl = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
  return {
    same: topEl === b || b.contains(topEl),
    topTag: topEl?.tagName,
    topClass: topEl?.className,
  };
});
console.log('Hit test on button:', hitTest);

// Click via DOM click and watch DOM text every 500ms for 10s
await frame.evaluate(() => {
  const b = Array.from(document.querySelectorAll('button')).find(x => x.innerText.includes('Load the demo portfolio'));
  b?.click();
});

for (let i = 0; i < 15; i++) {
  await page.waitForTimeout(1000);
  const fullText = await frame.evaluate(() => document.body.innerText);
  const outerText = await page.evaluate(() => {
    const dialogs = Array.from(document.querySelectorAll('[role="dialog"], [data-testid*="consent"], [data-testid*="allow"]'));
    return dialogs.map(d => d.innerText.slice(0, 200));
  });
  console.log(`T+${i+1}s | btn="${fullText.match(/Loading demo portfolio\.\.\.|Load the demo portfolio/)?.[0]}" | notice="${fullText.slice(0, 120).replace(/\s+/g,' ')}" | dialogs=${JSON.stringify(outerText)}`);
  if (fullText.includes('Broadcom / VMware')) break;
}

await page.screenshot({ path: 'C:/Users/josue/codegeist/hurdle/qa/v6-proof/dev-live/debug-after-dom-click.png' });
await page.close();
await browser.close();
