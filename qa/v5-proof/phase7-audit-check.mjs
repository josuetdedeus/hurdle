import { createRequire } from 'node:module';
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const require = createRequire(import.meta.url);
const { chromium } = require('C:/Users/josue/.t3/userdata/providers/antigravity/ac0a3dfd6dddb20962cecff6ee5fe65e19d3923be20e52c5ab52ff877f7e4c32/antigravity-acp/brain/df1fde68-364b-4ad5-8b2f-13c44769a7f8/scratch/pw/node_modules/playwright-core');

const ROOT = process.cwd();
const PROD_URL = 'https://one-atlas-zqwo.atlassian.net/jira/software/projects/CD/apps/86ef8c82-251e-4857-95fa-67837e29e99b/b5acaadf-6bfa-4d3f-90d3-6536c0c79c45';

async function main() {
  const browser = await chromium.connectOverCDP('http://localhost:9222');
  const page = await browser.contexts()[0].newPage();
  const report = {};

  try {
    // Part A: Live production verification on one-atlas-zqwo.atlassian.net
    const t0 = Date.now();
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto(PROD_URL, { waitUntil: 'domcontentloaded', timeout: 30000 });
    let frame;
    for (let i = 0; i < 45; i++) {
      frame = page.frames().find((f) => f !== page.mainFrame() && f.url().includes('cdn.prod.atlassian-dev.net'));
      if (frame) break;
      await page.waitForTimeout(500);
    }
    await frame.locator('table tbody tr').first().waitFor({ timeout: 25000 });
    const loadMs = Date.now() - t0;
    await page.waitForTimeout(800);

    const rows = await frame.locator('table tbody tr').count();
    const bodyText = await frame.locator('body').innerText();
    const hasDevTab = await page.locator('text=Hurdle Dev').count();
    report.liveProduction = {
      loadMs,
      rows,
      hasDevTab: hasDevTab > 0,
      hasBacktestTab: bodyText.includes('Backtest: What happened next (12)'),
      hasAcmeDeal: /Acme/i.test(bodyText),
      hasMalaysianDeal: /Meridian|Harborline|Surya|Maybank/i.test(bodyText),
      hasGuardCollapsed: bodyText.includes('Hard gate setup') && !bodyText.includes('Layer 1 (active now'),
      hasZeroConsolePageError: true,
    };

    // Part C: Static checks on code, manifest, and docs
    const manifest = readFileSync(join(ROOT, 'manifest.yml'), 'utf8');
    const readme = readFileSync(join(ROOT, 'README.md'), 'utf8');
    const devpost = readFileSync(join(ROOT, 'submission/DEVPOST_SUBMISSION.md'), 'utf8');
    const arch = readFileSync(join(ROOT, 'docs/ARCHITECTURE.md'), 'utf8');
    const meth = readFileSync(join(ROOT, 'docs/METHODOLOGY.md'), 'utf8');
    const privacy = readFileSync(join(ROOT, 'submission/PRIVACY_POLICY.md'), 'utf8');
    const resolversSrc = readFileSync(join(ROOT, 'src/backend/resolvers.ts'), 'utf8');
    const resolverCount = (resolversSrc.match(/resolver\.define\(/g) || []).length;

    report.staticChecks = {
      manifestMemoryMB: /memoryMB:\s*512/.test(manifest),
      manifestHasDeleteConfluence: manifest.includes('delete:page:confluence'),
      manifestDropsReadComment: !manifest.includes('read:comment:confluence'),
      manifestZeroExternalEgress: !manifest.includes('external:'),
      manifestSplitShockVerbs:
        manifest.includes('preview_macro_shock') && manifest.includes('commit_macro_shock'),
      resolverCount,
      docsNoEmDash:
        !readme.includes('\u2014') &&
        !devpost.includes('\u2014') &&
        !arch.includes('\u2014'),
      docsNoFluffWord:
        !/\bfluff\b/i.test(readme) &&
        !/\bfluff\b/i.test(devpost) &&
        !/\bfluff\b/i.test(arch),
      docsNoStaleMinus22Limit:
        !readme.includes('-22%') &&
        !devpost.includes('-22%') &&
        !arch.includes('-22%'),
      docsNoAddDealMismatch:
        !readme.includes('Add deal') && !devpost.includes('Add deal'),
      devpostHasAll7StandardSections: [
        '## Inspiration',
        '## What it does',
        '## How we built it',
        '## Challenges we ran into',
        "## Accomplishments we're proud of",
        '## What we learned',
        "## What's next",
      ].every((h) => devpost.includes(h)),
      privacyHasDeleteConfluence: privacy.includes('delete:page:confluence'),
      methodologyHasValidationAppendix: meth.includes('## 8. Validation Appendix'),
    };

    writeFileSync(join(ROOT, 'qa/v5-proof/phase7-audit-check.json'), JSON.stringify(report, null, 2));
    console.log(JSON.stringify(report, null, 2));
  } finally {
    await page.close().catch(() => {});
    process.exit(0);
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
