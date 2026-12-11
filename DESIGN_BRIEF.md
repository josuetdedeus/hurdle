# Hurdle design brief: visual redesign and submission assets

This pass is about how Hurdle looks and reads. The engine, backend, validator, Rovo/MCP actions and tests stay as they are. The goal is one consistent, professional visual standard across the app, the README, the Devpost page, the Marketplace listing and every image, so the whole project feels like it came from one serious tech company.

## 1. Brand

The brand is final. Don't redesign it or propose alternatives.

- Kit: `C:\Users\josue\codegeist\hurdle\assets\brand\hurdle-brand-kit\`
  - `BRAND.md`: read it first and follow it exactly.
  - `Hurdle-Brand-Identity.pdf`: the full guide. Read every page.
  - `svg\`, `png\`, `hurdle-favicon.ico`, `social\`: the only logo and icon files you may use. Never redraw the mark or retype the wordmark.
- Mark: "Bar", one bar on two posts. Identity: "Signal", dark and light green.
- Delete or archive the old logo, icon and brand files (`assets\logo.svg`, `assets\app-icon*.png`, `assets\app-icon.svg`, `assets\brand\BRAND_DECISION.md` and the old three directions) and replace every reference to them, including the Forge manifest icon.

## 2. One standard

Fewer fonts and fewer colours. Everything uses the same small set of rules.

**Type**
- Geist for all UI, docs and marketing text. Weights 400, 500 and 600 only.
- Geist Mono with tabular figures for every number.
- Inter Tight appears only inside the outlined wordmark files. Don't use it as a UI font.
- Type scale (use typescale.com, Major Third): 12, 14, 16, 20, 25, 31, 39. No other sizes.

**Colour**
- Greens and neutrals only: Mist #F3F5EE, Lime #C6F24E, Leaf #5E9E2E, Forest #1F4D1A, Moss #26301F, Deep #0F2410, plus white and ADS neutral tokens inside Jira.
- The only other hues allowed are the ADS warning and danger tokens. They appear only on the "At risk" and "Blocked" state pills and the CVaR tail in the chart. Nowhere else.
- Lime is only ever a fill for "Cleared" or a highlight on dark backgrounds. Never use it as text on light backgrounds.
- Check every colour pair at realtimecolors.com and keep text at WCAG AA or better.

**Geometry**
- 8 px spacing grid. Radius scale: 6 px for controls, 10 px for cards, 16 px for panels, and full rounding for pills. Nothing else.
- Hairline 1 px borders in a neutral at low opacity. One shadow level at most, soft and neutral. Never coloured.
- Align everything to a clear column grid. Equal gutters. No element without a reason to be there.
- Icons: Iconoir (iconoir.com) only, 1.5 px stroke, 16 and 20 px. One icon set across the whole project.

## 3. Banned

Remove every instance of these from the app, README, Devpost copy, Marketplace copy, images and video stills:

- Coloured stripes or borders on the left edge of cards, rows, callouts or alerts
- Coloured "info / tip / key insight" boxes and callout panels
- Rainbow badges, multiple accent colours, gradient text, neon glows, coloured shadows
- Emoji, decorative icons in circles, icon grids used as filler
- Section numbering like "01 ·", "Step 1", "Phase 2" or "Chapter 3" in user-facing places
- Eyebrow labels stacked over headings, headings that only introduce the next heading, headings with one line under them
- Decorative or vanity numbers: test counts, bundle sizes, line counts, "8 tools", "5,000 trials" in headlines, version numbers in the UI, made-up percentages. A number appears only if it helps a user decide something.
- Jargon labels in the default view (Cholesky, Student-t, Spearman, KVS, SHA-256). They stay behind "Show the math".
- Filler copy: "seamless", "robust", "leverage", "unlock", "empower", "cutting-edge", "game-changing", "in today's fast-paced", "not just X, it's Y", rule-of-three lists, exclamation marks
- Em dashes anywhere

## 4. Copy

- Use the Unslop / stop-slop skill on every piece of text: UI labels, tooltips, empty states, errors, README, Devpost text, Marketplace listing, privacy policy, video script and image captions. If you can't find the skill, apply its rules yourself.
- Write like a sharp deal-team analyst. Short, specific, calm. Say what changed and why.
  - Good: "Blocked. The FX hedge review was flagged, so the chance of clearing the 15% hurdle fell from 77% to 54%."
  - Bad: "🚨 Critical Gate Alert! Our robust engine has detected elevated risk across multiple vectors."
- Cut every heading, paragraph, number and label that doesn't change what the reader knows or does. When in doubt, delete it.

## 5. Liquid glass

- Use Glisse (https://glisse.kelvinzhang.com/), a React implementation of Apple's Liquid Glass. Find its source repo and npm package, read how it works and its limits, and install it in `static\hurdle-ui`.
- Use it only where there's something behind it to refract:
  - The floating verdict bar and the Shock Lab control rail on full-page surfaces, over the green gradient header
  - Marketing surfaces: README hero, Devpost cover and gallery, video stills
- Never put glass over charts, tables or dense numbers, and never use it inside the small issue panel or Confluence macro.
- Text on glass must pass AA. Provide a solid fallback when `backdrop-filter` isn't supported or `prefers-reduced-transparency` is set. Check it renders inside Forge's Custom UI iframe in Jira light and dark mode. If it causes performance or rendering problems in the iframe, keep it on marketing surfaces only.

## 6. Backgrounds and imagery

One look everywhere: deep green to light green, soft and blurred, like light through leaves or green clouds. Calm and premium, never busy.

- Pick one hero background and reuse it everywhere instead of mixing styles. Candidates:
  - shadergradient.co: an animated mesh gradient in the brand greens (export as video and as a static image)
  - unicorn.studio: an interactive WebGL scene in the brand greens (marketing only)
  - A free 4K clip of green clouds, foliage or soft light from Pexels, Coverr, Mixkit or Videezy (check each licence allows commercial use without attribution, or credit it), colour-graded to the palette
- Inside Jira, use the background only in the page header band and the empty state, never behind data.
- Add thin crosshair marks in corners as in the brand guide. That's the only decorative device.
- Keep a `assets\brand\SOURCES.md` listing every outside asset with its URL and licence.

## 7. Resources

Browse these with Chrome or WebFetch, take what fits the standard above and ignore the rest:

- Layout and UI references: land-book.com, darkmodedesign.com, recent.design, designbookmark.com, shotbase.com, cosmos.so, tobiadonadon.com/design, footer.design
- Components and motion: smoothui.dev, fancycomponents.dev, bencho.dev, uiverse.io (pick at most two subtle interactions, such as number count-up and a curve morph)
- Animation: rive.app, lottiefiles.com (only for one small state-change animation, if any)
- Gradients and 3D: shadergradient.co, unicorn.studio, ThreeUI
- Type and colour: fontshare.com (reference only; we use Geist), typescale.com, realtimecolors.com
- Icons: iconoir.com (the chosen set), neaticons.com (reference only)
- Mockups and slides: shotreel.app, slidshift.com, djectstudio.com (device and browser frames for gallery images)
- Free tools directory: uwarp.design (500+ free browser tools, including image, video and colour tools)
- Design rules: atlassian.design for tokens and patterns inside Jira, and the frontend-design skill from github.com/anthropics/skills

## 8. Give yourself eyes first

1. Build a local preview harness for `static\hurdle-ui` that mocks `@forge/bridge` `invoke()` with the seeded 3-deal portfolio.
2. Use Playwright to screenshot every surface and state: portfolio, deal detail (cleared, at risk, blocked), shock applied, "Show the math" open, issue panel, issue glance, Confluence macro, empty state, loading, error. Each in Jira light and dark, at 1440 and 1024 px wide.
3. Save the screenshots to `assets\screens\before\` now and `assets\screens\after\` when done.
4. Work in a loop: screenshot, critique as a senior product designer at Linear or Stripe would, fix, screenshot again. Stop only when every screen would pass as a product shot on land-book.

## 9. Screens

- One idea per screen. At the top: deal name, gate state pill, and one sentence on why.
- One hero chart, the outcome curve, with the hurdle line and offer price labelled directly on it. No legend box.
- At most 3 key figures per view, large Geist Mono, with plain labels underneath.
- "What has to be true": 3 or 4 short sentences, breakeven values in mono.
- Everything technical goes behind one "Show the math" toggle, styled as calmly as the rest.
- Motion: numbers count to new values and the curve morphs on a shock, 200 to 300 ms ease-out. Skeleton loaders shaped like the final layout. Respect `prefers-reduced-motion`.
- Empty state: the brand background, the mark, crosshairs in the corners, one line of copy, one button: "Load the demo portfolio".

## 10. Assets to rebuild

Everything goes in `C:\Users\josue\codegeist\hurdle\assets\`, all in the one standard:

- `submission\devpost-cover.png` (3:2, 1500x1000 or larger): the brand background, liquid glass card, lockup and one line
- `submission\gallery\01-*.png` to `06-*.png` (16:9, 1920x1080): real `after` screenshots in a clean browser frame on the brand background, with a short caption in Geist on each. One per key moment: portfolio, a flagged ticket blocking approval, what has to be true, a shock re-running the numbers, the Rovo answer, the Confluence memo status.
- `submission\architecture.png` and `submission\how-it-works.png`: redrawn in the standard. Neutral boxes, hairline lines, one green accent, Iconoir icons, no colour coding by component.
- `marketplace\`: icon sizes from the kit, plus screenshots at the Marketplace's required sizes
- `video\stills\` and `video\recordings\`: clean 1080p and 4K stills and Playwright screen recordings of every key moment, plus a 10 to 20 second loop of the hero background. Don't cut the final video. It will be made separately with Gemini.
- `README.md` hero image and a clean README layout using the same rules

## 11. Done means

- Every surface and asset uses only the fonts, colours, radii, icons and background above.
- Nothing from the banned list is left anywhere.
- All text has been through Unslop.
- `npm run typecheck`, `npm test` and `forge lint` pass. Engine logic is unchanged.
- Deployed to development and checked live on josuetdedeus.atlassian.net. Then deployed to production (approved) and pushed to GitHub.
- `PROJECT_NOTES.md` updated with a short before/after summary and the location of every asset.
- Report back in short bullets: done, where things are, anything I need to do.
