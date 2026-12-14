import { createRequire } from 'node:module';
import { execFileSync } from 'node:child_process';
import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const require = createRequire(import.meta.url);
const pw = require('C:/Users/josue/.t3/userdata/providers/antigravity/ac0a3dfd6dddb20962cecff6ee5fe65e19d3923be20e52c5ab52ff877f7e4c32/antigravity-acp/brain/df1fde68-364b-4ad5-8b2f-13c44769a7f8/scratch/pw/node_modules/playwright-core');

const ROOT = 'C:/Users/josue/codegeist/hurdle';
const CAP = join(ROOT, 'assets/video/capture-v6');
const GRAPHICS = join(CAP, 'graphics');
const OPENER_DIR = join(CAP, 'opener-c-v2');
const CAPTION_DIR = join(CAP, 'captions-c');
const FONT_DIR = join(ROOT, 'static/hurdle-ui/dist/assets');

rmSync(OPENER_DIR, { recursive: true, force: true });
rmSync(CAPTION_DIR, { recursive: true, force: true });
mkdirSync(OPENER_DIR, { recursive: true });
mkdirSync(CAPTION_DIR, { recursive: true });
mkdirSync(GRAPHICS, { recursive: true });

// Embed real bundled Geist Sans & Geist Mono woff2 fonts so Chromium uses exact Hurdle brand typography!
function fontB64(filename) {
  return readFileSync(join(FONT_DIR, filename)).toString('base64');
}
const FONT_FACE_CSS = `
  @font-face {
    font-family: 'Geist';
    font-style: normal;
    font-weight: 400;
    src: url(data:font/woff2;base64,${fontB64('geist-sans-latin-400-normal-gapTbOY8.woff2')}) format('woff2');
  }
  @font-face {
    font-family: 'Geist';
    font-style: normal;
    font-weight: 500;
    src: url(data:font/woff2;base64,${fontB64('geist-sans-latin-500-normal-uokXdC-Q.woff2')}) format('woff2');
  }
  @font-face {
    font-family: 'Geist';
    font-style: normal;
    font-weight: 600;
    src: url(data:font/woff2;base64,${fontB64('geist-sans-latin-600-normal-DFOURf8L.woff2')}) format('woff2');
  }
  @font-face {
    font-family: 'Geist';
    font-style: normal;
    font-weight: 700;
    src: url(data:font/woff2;base64,${fontB64('geist-sans-latin-600-normal-DFOURf8L.woff2')}) format('woff2');
  }
  @font-face {
    font-family: 'Geist Mono';
    font-style: normal;
    font-weight: 400;
    src: url(data:font/woff2;base64,${fontB64('geist-mono-latin-400-normal-DTRLJnHl.woff2')}) format('woff2');
  }
  @font-face {
    font-family: 'Geist Mono';
    font-style: normal;
    font-weight: 600;
    src: url(data:font/woff2;base64,${fontB64('geist-mono-latin-600-normal-V-KvD_pi.woff2')}) format('woff2');
  }
`;

const lockupWhiteSvg = readFileSync(
  join(ROOT, 'assets/brand/hurdle-brand-kit/svg/hurdle-lockup-white.svg'),
  'utf8',
);
const lockupWhiteDataUri = 'data:image/svg+xml;base64,' + Buffer.from(lockupWhiteSvg).toString('base64');

const timingsC = JSON.parse(readFileSync(join(ROOT, 'assets/video/audio-v6c/timings-C.json'), 'utf8'));

const browser = await pw.chromium.connectOverCDP('http://localhost:9222');
const ctx = browser.contexts()[0];
const page = await ctx.newPage();
await page.bringToFront();
const cdp = await ctx.newCDPSession(page);
await cdp.send('Emulation.setDeviceMetricsOverride', {
  width: 1536,
  height: 864,
  deviceScaleFactor: 1.25,
  mobile: false,
});

// 1. Render updated Closing Lockup Card lifted slightly above bottom caption safe area
await page.setContent(`<!DOCTYPE html><html><head><meta charset="utf-8"/><style>
  ${FONT_FACE_CSS}
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body {
    width: 1536px; height: 864px;
    background: radial-gradient(circle at 30% 25%, #1F4D1A 0%, #0F2410 68%);
    color: #F3F5EE; font-family: 'Geist', sans-serif;
    display: flex; flex-direction: column; align-items: center; justify-content: center;
    padding-bottom: 72px; position: relative;
  }
  .frame { position: absolute; inset: 32px 32px 92px 32px; border: 1px solid rgba(243,245,238,0.16); border-radius: 16px; }
  img { height: 64px; margin-bottom: 28px; }
  h1 { font-size: 40px; font-weight: 600; letter-spacing: -0.02em; margin-bottom: 24px; text-align: center; }
  .pills { display: flex; gap: 12px; margin-bottom: 24px; }
  .pill { background: rgba(198,242,78,0.14); border: 1px solid rgba(198,242,78,0.45); color: #C6F24E;
    padding: 8px 18px; border-radius: 999px; font-size: 16px; font-weight: 600; font-family: 'Geist Mono', monospace; }
  .sub { font-size: 17px; color: rgba(243,245,238,0.78); }
</style></head><body>
  <div class="frame"></div>
  <img src="${lockupWhiteDataUri}" alt="Hurdle" />
  <h1>Stop acquisition deals in Jira when the numbers say no.</h1>
  <div class="pills">
    <span class="pill">Runs on Atlassian</span>
    <span class="pill">Zero External Egress</span>
    <span class="pill">Jira · Confluence · Rovo · MCP</span>
  </div>
  <div class="sub">Built on Atlassian Forge · Public SEC Filings · NYU Stern Industry Data (Jan 2026)</div>
</body></html>`);
await page.evaluate(() => document.fonts.ready);
await page.waitForTimeout(100);
await page.screenshot({ path: join(GRAPHICS, 'card-closing-c.png'), animations: 'disabled' });
console.log('Rendered card-closing-c.png (safe above open captions)');

// 2. Render Version C Motion-Graphics Opener synced to new timings-C.json (safe above bottom captions!)
const openerSlot = timingsC.shots[0];
const s1 = openerSlot.sentences[0];
const s2 = openerSlot.sentences[1];
const s3 = openerSlot.sentences[2];
const s4 = openerSlot.sentences[3];
const openerDur = openerSlot.slotEnd;

const OPENER_HTML = `<!DOCTYPE html><html><head><meta charset="utf-8"/><style>
  ${FONT_FACE_CSS}
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body {
    width: 1536px; height: 864px; background: #0F2410; color: #F3F5EE;
    font-family: 'Geist', sans-serif; padding: 54px 88px 104px 88px; display: flex; flex-direction: column;
    justify-content: space-between; position: relative; overflow: hidden;
  }
  .frame { position: absolute; inset: 28px 32px 92px 32px; border: 1px solid rgba(243,245,238,0.12); border-radius: 16px; pointer-events: none; }
  .top { display: flex; justify-content: space-between; align-items: center; }
  .logo { height: 28px; }
  .eyebrow { font-family: 'Geist Mono', monospace; font-size: 14px; letter-spacing: 0.12em; color: #C6F24E; font-weight: 600; }
  .stage { flex: 1; display: flex; flex-direction: column; justify-content: center; gap: 30px; }
  .headline { font-size: 48px; font-weight: 600; letter-spacing: -0.025em; line-height: 1.16; max-width: 1180px; }
  .accent { color: #C6F24E; }
  .bars { display: flex; flex-direction: column; gap: 20px; max-width: 1220px; }
  .bar-row { background: rgba(243,245,238,0.05); border: 1px solid rgba(243,245,238,0.14); border-radius: 14px; padding: 20px 28px; }
  .bar-head { display: flex; justify-content: space-between; align-items: baseline; margin-bottom: 12px; }
  .deal-name { font-size: 24px; font-weight: 600; }
  .deal-amt { font-family: 'Geist Mono', monospace; font-size: 32px; font-weight: 600; color: #F87168; }
  .track { width: 100%; height: 18px; border-radius: 999px; background: rgba(243,245,238,0.10); overflow: hidden; margin-bottom: 10px; }
  .fill { height: 100%; border-radius: 999px; background: linear-gradient(90deg, #E2483D 0%, #F87168 100%); }
  .src { font-family: 'Geist Mono', monospace; font-size: 13px; color: rgba(243,245,238,0.68); }
  .silos { display: grid; grid-template-columns: 1fr 130px 1fr; align-items: center; max-width: 1180px; }
  .card { background: #172E18; border: 1px solid rgba(243,245,238,0.22); border-radius: 16px; padding: 34px 32px; }
  .card-tag { font-family: 'Geist Mono', monospace; font-size: 14px; color: #C6F24E; letter-spacing: 0.08em; margin-bottom: 12px; font-weight: 600; }
  .card h3 { font-size: 30px; font-weight: 600; margin-bottom: 12px; }
  .card p { font-size: 18px; color: rgba(243,245,238,0.82); line-height: 1.48; }
  .card.warn { border-color: rgba(248,113,104,0.65); }
  .gap { display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 6px; color: #F87168; font-family: 'Geist Mono', monospace; font-size: 30px; font-weight: 600; }
  .gap span { font-size: 12px; letter-spacing: 0.08em; color: rgba(248,113,104,0.88); }
  .foot { font-family: 'Geist Mono', monospace; font-size: 13px; color: rgba(243,245,238,0.60); display: flex; justify-content: space-between; }
</style></head><body>
  <div class="frame"></div>
  <div class="top">
    <img class="logo" src="${lockupWhiteDataUri}" alt="Hurdle" />
    <div class="eyebrow">DOCUMENTED M&amp;A IMPAIRMENTS · SEC FILINGS</div>
  </div>
  <div class="stage" id="stage"></div>
  <div class="foot">
    <span>Public SEC Form 10-K filings · Illustrative governance context</span>
    <span>Hurdle for Jira &amp; Confluence</span>
  </div>
  <script>
    window.renderAt = function(t) {
      const stage = document.getElementById('stage');
      if (t < ${s4.start}) {
        const pTdoc = Math.max(0, Math.min(1, (t - ${s2.start}) / 0.85));
        const pHp = Math.max(0, Math.min(1, (t - ${s3.start}) / 0.85));
        const showTdoc = t >= ${s2.start};
        const showHp = t >= ${s3.start};
        stage.innerHTML = \`
          <div class="headline">Big acquisitions can lose <span class="accent">billions</span> when the numbers behind them change.</div>
          <div class="bars">
            <div class="bar-row" style="opacity:\${showTdoc ? 1 : 0}">
              <div class="bar-head">
                <span class="deal-name">Teladoc / Livongo goodwill impairment</span>
                <span class="deal-amt">-$13.4B</span>
              </div>
              <div class="track"><div class="fill" style="width:\${(pTdoc * 100).toFixed(1)}%"></div></div>
              <div class="src">Source: Teladoc Health FY2022 Form 10-K (SEC EDGAR)</div>
            </div>
            <div class="bar-row" style="opacity:\${showHp ? 1 : 0}">
              <div class="bar-head">
                <span class="deal-name">HP / Autonomy impairment write-down</span>
                <span class="deal-amt">-$8.8B</span>
              </div>
              <div class="track"><div class="fill" style="width:\${(pHp * 65.7).toFixed(1)}%"></div></div>
              <div class="src">Source: Hewlett-Packard FY2012 Form 10-K (SEC EDGAR)</div>
            </div>
          </div>\`;
      } else {
        const dt = t - ${s4.start};
        const op1 = Math.min(1, dt / 0.35);
        const opGap = Math.max(0, Math.min(1, (dt - 0.55) / 0.35));
        const op2 = Math.max(0, Math.min(1, (dt - 0.90) / 0.35));
        stage.innerHTML = \`
          <div class="headline" style="font-size:42px">Diligence work and the deal model still <span style="color:#F87168">don't talk to each other</span>.</div>
          <div class="silos">
            <div class="card warn" style="opacity:\${op1}">
              <div class="card-tag">01 · DILIGENCE WORK</div>
              <h3>Jira tickets &amp; Confluence memos</h3>
              <p>Regulatory, legal, and commercial checks get flagged late in committee review.</p>
            </div>
            <div class="gap" style="opacity:\${opGap}">✕<span>NO LINK</span></div>
            <div class="card" style="opacity:\${op2}">
              <div class="card-tag">02 · DEAL MODEL</div>
              <h3>Disconnected spreadsheet</h3>
              <p>Valuation assumptions stay untouched while the approval ticket still looks green.</p>
            </div>
          </div>\`;
      }
    };
  </script>
</body></html>`;

await page.setContent(OPENER_HTML, { waitUntil: 'load' });
await page.evaluate(() => document.fonts.ready);

const H264_COMMON = [
  '-r', '60', '-fps_mode', 'cfr',
  '-c:v', 'libx264', '-profile:v', 'high', '-level', '4.2', '-pix_fmt', 'yuv420p',
  '-g', '1200', '-keyint_min', '1200', '-sc_threshold', '0', '-bf', '0',
  '-crf', '16', '-preset', 'ultrafast', '-video_track_timescale', '60000',
];

const openerSegments = [];
async function renderOpenerHold(name, tSample, dur) {
  await page.evaluate((t) => window.renderAt(t), tSample);
  const img = join(OPENER_DIR, `${name}.png`);
  await page.screenshot({ path: img, animations: 'disabled' });
  openerSegments.push({ type: 'still', file: img, dur });
}
async function renderOpenerAnim(name, tStart, tEnd, fps = 30) {
  const n = Math.max(2, Math.round((tEnd - tStart) * fps));
  const animDir = join(OPENER_DIR, name);
  mkdirSync(animDir, { recursive: true });
  for (let i = 0; i < n; i++) {
    const t = tStart + (i / (n - 1)) * (tEnd - tStart);
    await page.evaluate((ts) => window.renderAt(ts), t);
    await page.screenshot({ path: join(animDir, `f_${String(i).padStart(4, '0')}.png`), animations: 'disabled' });
  }
  const clip = join(OPENER_DIR, `${name}.mp4`);
  execFileSync('ffmpeg', [
    '-y', '-framerate', String(fps), '-i', join(animDir, 'f_%04d.png'),
    ...H264_COMMON, clip,
  ], { stdio: 'ignore' });
  openerSegments.push({ type: 'clip', file: clip, dur: tEnd - tStart });
}

await renderOpenerHold('s1_hold', 1.0, s2.start);
await renderOpenerAnim('s2_bar', s2.start, s2.start + 0.90, 30);
await renderOpenerHold('s2_hold', s2.start + 1.2, s3.start - (s2.start + 0.90));
await renderOpenerAnim('s3_bar', s3.start, s3.start + 0.90, 30);
await renderOpenerHold('s3_hold', s3.start + 1.2, s4.start - (s3.start + 0.90));
await renderOpenerAnim('s4_cards', s4.start, s4.start + 1.40, 30);
await renderOpenerHold('s4_hold', s4.start + 1.8, openerDur - (s4.start + 1.40));

const openerParts = [];
const openerHoldWindows = [];
let tAcc = 0.0;
for (let i = 0; i < openerSegments.length; i++) {
  const seg = openerSegments[i];
  if (seg.type === 'still') {
    const segMp4 = join(OPENER_DIR, `seg_${i}.mp4`);
    execFileSync('ffmpeg', [
      '-y', '-loop', '1', '-framerate', '60', '-i', seg.file, '-t', seg.dur.toFixed(4),
      ...H264_COMMON, segMp4,
    ], { stdio: 'ignore' });
    openerParts.push(segMp4);
    openerHoldWindows.push({ label: `opener_hold_${i}`, tStart: +(tAcc + 0.2).toFixed(3), tEnd: +(tAcc + seg.dur - 0.2).toFixed(3) });
  } else {
    openerParts.push(seg.file);
  }
  tAcc += seg.dur;
}
const openerList = join(OPENER_DIR, 'concat.txt');
writeFileSync(openerList, openerParts.map((p) => `file '${p.replace(/\\/g, '/')}'`).join('\n'));
const openerFinal = join(OPENER_DIR, 'opener-c.mp4');
execFileSync('ffmpeg', [
  '-y', '-f', 'concat', '-safe', '0', '-i', openerList,
  '-t', openerDur.toFixed(4), '-c:v', 'copy', '-video_track_timescale', '60000', openerFinal,
], { stdio: 'ignore' });
writeFileSync(join(OPENER_DIR, 'opener-holds.json'), JSON.stringify({ openerDur, holds: openerHoldWindows }, null, 2));
console.log(`Rendered opener-c.mp4 (${openerDur.toFixed(2)}s) cleanly!`);

// 3. Render every single open caption as an exact 1920x1080 transparent PNG (1 line only, bold white Geist on Deep #0F2410 @ 85%)
await page.setContent(`<!DOCTYPE html><html><head><meta charset="utf-8"/><style>
  ${FONT_FACE_CSS}
  * { box-sizing: border-box; margin: 0; padding: 0; }
  html, body {
    width: 1536px; height: 864px; background: transparent;
    font-family: 'Geist', sans-serif; overflow: hidden;
  }
  #cap {
    position: fixed;
    left: 50%;
    bottom: 20px;
    transform: translateX(-50%);
    background: rgba(15, 36, 16, 0.85);
    border: 1px solid rgba(243, 245, 238, 0.18);
    color: #FFFFFF;
    font-family: 'Geist', sans-serif;
    font-weight: 600;
    font-size: 28px;
    line-height: 1.2;
    letter-spacing: -0.01em;
    padding: 11px 24px;
    border-radius: 10px;
    white-space: nowrap;
    box-shadow: 0 6px 20px rgba(0, 0, 0, 0.28);
    text-rendering: geometricPrecision;
    -webkit-font-smoothing: antialiased;
  }
</style></head><body><div id="cap"></div></body></html>`);
await page.evaluate(() => document.fonts.ready);

// Blank transparent frame (when Sonia pauses between sentences/shots)
await page.evaluate(() => { document.getElementById('cap').style.display = 'none'; });
await page.screenshot({ path: join(CAPTION_DIR, 'blank.png'), omitBackground: true, animations: 'disabled' });

let maxWidthPx = 0;
let maxHeightPx = 0;
for (const cap of timingsC.captions) {
  const dims = await page.evaluate((txt) => {
    const el = document.getElementById('cap');
    el.style.display = 'inline-block';
    el.textContent = txt;
    const r = el.getBoundingClientRect();
    return { w: Math.round(r.width), h: Math.round(r.height) };
  }, cap.text);
  if (dims.h > 64) {
    throw new Error(`Caption wrapped onto 2 lines! id=${cap.id} h=${dims.h} text=${cap.text}`);
  }
  if (dims.w > 1380) {
    throw new Error(`Caption too wide! id=${cap.id} w=${dims.w} text=${cap.text}`);
  }
  maxWidthPx = Math.max(maxWidthPx, dims.w);
  maxHeightPx = Math.max(maxHeightPx, dims.h);
  await page.screenshot({
    path: join(CAPTION_DIR, `cap_${String(cap.id).padStart(3, '0')}.png`),
    omitBackground: true,
    animations: 'disabled',
  });
}
console.log(`Rendered ${timingsC.captions.length} single-line open caption PNGs (max box ${Math.round(maxWidthPx * 1.25)}x${Math.round(maxHeightPx * 1.25)} px at 1080p)!`);
await page.close();
await browser.close();
