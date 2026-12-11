# Hurdle brand

Identity: **Signal**. Mark: **Bar** (one bar on two posts). Full guide: `Hurdle-Brand-Identity.pdf`.

## Logo
- The mark sits on a 100-unit grid. Bar: x 8 to 92, y 18 to 38. Posts: x 18 to 35 and 65 to 82, y 45 to 82. There's a 7-unit gap between bar and posts, and the corner radius is 28% of each shape's short side.
- Lockup: the bar's top lines up with the tops of the letters, and the posts stand on the baseline. The wordmark is outlined Inter Tight 800 at -0.045em tracking. Always use the files in `svg/`. Never retype the wordmark.
- Clear space: the bar's height on every side. Minimum size is 16 px for the mark alone and 80 px wide for the lockup.
- Deep on light backgrounds, Mist or white on dark. Never use lime on light backgrounds, and never recolour, stretch or add effects.

## Colour
```css
--hurdle-mist:   #F3F5EE; /* pages, light surfaces */
--hurdle-lime:   #C6F24E; /* "cleared" fills only, never text on light */
--hurdle-leaf:   #5E9E2E; /* charts, secondary accents */
--hurdle-forest: #1F4D1A; /* primary brand, buttons, app icon */
--hurdle-moss:   #26301F; /* dark surfaces */
--hurdle-deep:   #0F2410; /* text and mark on light */
```
Contrast: Deep on Mist 14.9:1, Forest on Mist 9.0:1, Deep on Lime 12.7:1.

Inside Jira and Confluence, use Atlassian Design System tokens for the app chrome. Gate states: Cleared uses Forest and Lime, At risk uses ADS warning tokens, Blocked uses ADS danger tokens.

## Type
- Headlines and wordmark: Inter Tight 800, tracking -0.045em
- Text and UI: Geist 400/500/600
- Numbers: Geist Mono, tabular figures

All fonts are under the SIL Open Font License and available on npm as `@fontsource/inter-tight`, `@fontsource/geist-sans` and `@fontsource/geist-mono`.

## Imagery and voice
- Imagery: blurred light streaks in one green family, with thin crosshair marks in the corners. Product UI shows up as proof, never as the hero.
- Voice: short, specific and calm. Say what changed and why: "Blocked. The FX hedge review was flagged." No hype, no exclamation marks, no emoji.

## Files
- `svg/`: the mark, lockup and wordmark in Deep, Forest, Mist, black and white, plus the app icon in dark and light.
- `png/`: the app icon from 16 to 1024 px, the mark at 64, 256 and 1024 px, and the lockup at 1600 px wide.
- `hurdle-favicon.ico`: 16, 32 and 48 px.
- `social/`: Devpost cover (1500x1000), LinkedIn banner (1128x191) and avatar (400x400), X header (1500x500).

This is not a legal clearance. "Hurdle" is a common word, so run a trademark search before registering it.
