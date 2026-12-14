# Hurdle video brief (v6, production v3.4.0)

Make **three versions** of the demo video from the final production build on `one-atlas-zqwo.atlassian.net`. Josué will pick one for the Devpost video field; the other two go in the write-up as extra links.

Read `assets/video/SCRIPT_V4.md` first. Josué approved its lines and the Sonia voice. He disliked the v4 video because it shook, slowly zoomed, and the text was too small to read.

## Step 1: Script update (stop here once for approval)

Keep every SCRIPT_V4 line that is still true, word for word. Change only what the product has made outdated, and add what is new:
- "eight tools" is now nine.
- Add one short shot (about 20 seconds) on the **Backtest** tab and **Timeline Replay**: 12 public deals, what Hurdle said on announcement day using only what was known then, and what happened next. Say the honest result plainly: it blocked all 4 deals that later failed, and wrongly blocked 1 of the 4 that worked (Cisco / Splunk). Explain simple words first, then the name.
- Make sure every number spoken matches production v3.4.0 exactly.

Write `assets/video/SCRIPT_V6.md`: the full script, the per-shot timing, and a list of every changed or added line next to the old one. Then **stop and show me only the changed and added lines**. Continue after approval.

## Rules for all three versions

**Stable picture**
- No zooms, push-ins, pans, Ken Burns or scaling on any shot. Every frame is locked still.
- Screen footage at exact 1:1 pixels. Movement only comes from what happens in the app: clicks, typing, the curve reshaping, the gate flipping.
- Hard cuts or 300 ms crossfades only.
- After rendering, compare the first and last frames of every still stretch and confirm they're pixel-identical apart from the UI change. Report the check.

**Readable**
- Record in a browser window 1440 px wide with Jira's full-screen mode on, so Hurdle fills the frame. Output at 1920x1080, 60 fps constant frame rate.
- Check legibility by watching the export at 720p. Any key number that can't be read at 720p needs a separate still close-up crop (no zooming).

**Voice and pacing**
- Sonia (en-GB-SoniaNeural). Generate one sentence at a time and join with about 0.35 s between sentences and 0.9 s between shots, plus a short pause before key numbers and terms.
- The action on screen happens on the matching words, never before.
- Plain words first, then the professional name, then the explanation.
- Loudness normalised to about -16 LUFS. Any music must be royalty-free and quiet under the voice, or use none.

**Content**
- Real footage of the real production app only. No fake UI, no mockups of screens that don't exist.
- No third-party logos or brand artwork (Devpost rules). Company names appear only as the app shows them.
- Create a clean demo state before recording (Reset demo, then Load the demo portfolio), and leave it clean afterwards.
- Produce an English subtitle file (`.srt`) for YouTube.

## Version A: Polished walkthrough

The current format, rebuilt properly: the SCRIPT_V6 shots as stable framed captures of the live app, with the Signal lower-third pills and short title cards between sections (Inter Tight, one line, soft fade, no sliding). Calm, clean, professional.
File: `assets/video/hurdle-v6-A-walkthrough.mp4`.

## Version B: Live run-through

A real screen recording of someone using Hurdle, with SCRIPT_V6 voiced over it. Use the visible cursor and deliberate, unhurried clicks. Show these moments live, in one continuous take each where possible:
- loading the demo
- opening a deal
- running a scenario so the curve reshapes
- flagging a Jira ticket so the gate flips to Blocked
- moving a blocked ticket to Done and watching it come back with Hurdle's comment
- asking Rovo what it would take to clear a deal
- a real MCP client calling a Hurdle tool
- importing a spreadsheet
- stepping through Timeline Replay

Trim dead waiting time with clean cuts, never with speed-ups that look jumpy.
File: `assets/video/hurdle-v6-B-live.mp4`.

## Version C: Motion-graphics opener plus live

A 15 to 25 second motion-graphics opening that explains the problem simply: three disconnected pieces (Jira tickets, a Confluence memo, a spreadsheet model), a diligence finding that never reaches the model, and two or three real write-downs with their sources on screen (Teladoc / Livongo, HP / Autonomy). Use simple shapes in the Hurdle brand palette and type, with no logos and no AI-generated images of real people or companies. Then cut to the Version B live footage for the rest.
File: `assets/video/hurdle-v6-C-opener.mp4`.

## Length

Each version between 2:40 and 3:30. Devpost allows up to 5 minutes, but shorter and clearer wins.

## When you finish

Send: the three file paths, each video's length, a contact sheet per version (one frame every 10 seconds), the frame-stability check results, and the subtitle files. Don't upload anything to YouTube.
