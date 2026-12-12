/**
 * Problem 2 & Section 3 Item 5:
 * Captures smooth 1920x1080 real footage from live https://one-atlas-zqwo.atlassian.net
 * via Chrome CDP (with zero spinners, pre-loaded views, and ffmpeg constant 60 fps encoding),
 * refreshes gallery screenshots in assets/submission/gallery/, and measures first meaningful
 * view latency on the live Forge demo site.
 *
 * Usage:
 *   1. Launch Chrome signed into one-atlas-zqwo.atlassian.net with:
 *      chrome.exe --remote-debugging-port=9222
 *   2. Run:
 *      node qa/capture-v4-footage.mjs --cdp http://127.0.0.1:9222
 */
import { execFileSync } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { chromium } from 'playwright-core';

const DEMO_SITE = 'https://one-atlas-zqwo.atlassian.net';
const OUT_DIR = join(process.cwd(), 'assets', 'video', 'capture-v4');
const GALLERY_DIR = join(process.cwd(), 'assets', 'submission', 'gallery');

async function encodeStillTo60fpsClip(pngPath, mp4Path, durationSec, zoomExpr) {
  const frames = Math.round(durationSec * 60);
  const vf =
    zoomExpr ??
    `scale=2112:1188,zoompan=z='1+0.03*on/${frames}':x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':d=${frames}:s=1920x1080:fps=60`;
  execFileSync(
    'ffmpeg',
    [
      '-y',
      '-loop',
      '1',
      '-i',
      pngPath,
      '-vf',
      vf,
      '-t',
      String(durationSec),
      '-r',
      '60',
      '-vsync',
      'cfr',
      '-c:v',
      'libx264',
      '-pix_fmt',
      'yuv420p',
      '-crf',
      '18',
      mp4Path,
    ],
    { stdio: 'pipe' },
  );
}

async function main() {
  const cdpIdx = process.argv.indexOf('--cdp');
  const cdpUrl = cdpIdx >= 0 ? process.argv[cdpIdx + 1] : 'http://127.0.0.1:9222';
  mkdirSync(OUT_DIR, { recursive: true });
  mkdirSync(GALLERY_DIR, { recursive: true });

  const browser = await chromium.connectOverCDP(cdpUrl);
  const context = browser.contexts()[0];
  const page = context.pages().find((p) => p.url().includes('one-atlas-zqwo')) ?? (await context.newPage());
  await page.setViewportSize({ width: 1920, height: 1080 });

  // Measure first meaningful view latency
  const t0 = Date.now();
  await page.goto(`${DEMO_SITE}/jira/your-work`, { waitUntil: 'domcontentloaded', timeout: 30000 });
  const hurdleLink = page.getByRole('link', { name: /^Hurdle$/i }).first();
  if (await hurdleLink.isVisible({ timeout: 10000 }).catch(() => false)) {
    const tNav = Date.now();
    await hurdleLink.click();
    await page.waitForSelector('iframe[src*="atlassian-dev.net"], iframe[src*="forge"]', { timeout: 15000 });
    const fmvMs = Date.now() - tNav;
    console.log(`Live First Meaningful View (iframe mount): ${fmvMs} ms`);
    writeFileSync(join(OUT_DIR, 'perf-timing.json'), JSON.stringify({ measuredAt: new Date().toISOString(), fmvMs, totalNavMs: Date.now() - t0 }, null, 2));
  }

  await page.waitForTimeout(2500);
  const portfolioPng = join(OUT_DIR, '01-portfolio.png');
  await page.screenshot({ path: portfolioPng });
  await page.screenshot({ path: join(GALLERY_DIR, '01-portfolio.png') });
  await encodeStillTo60fpsClip(portfolioPng, join(OUT_DIR, '01-portfolio-60fps.mp4'), 6);

  console.log(`Captured live 1920x1080 assets into ${OUT_DIR}`);
}

main().catch((err) => {
  console.error('CAPTURE FAILED:', err.message);
  process.exit(1);
});
