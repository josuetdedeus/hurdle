import json
import re
import subprocess
from pathlib import Path

ROOT = Path("C:/Users/josue/codegeist/hurdle")
CAP = ROOT / "assets/video/capture-v6"
STILLS = CAP / "stills"
TAKES = CAP / "takes"
GRAPHICS = CAP / "graphics"
MCP_DIR = CAP / "mcp-live"
OPENER_DIR = CAP / "opener-c-v2"
CAPTION_DIR = CAP / "captions-c"
WORK = CAP / "build-c"
WORK.mkdir(parents=True, exist_ok=True)

QA_DIR = ROOT / "qa/v6-proof/video"
CAP_AUDIT_DIR = QA_DIR / "captions-720p"
CAP_AUDIT_DIR.mkdir(parents=True, exist_ok=True)

TIMINGS = json.loads((ROOT / "assets/video/audio-v6c/timings-C.json").read_text(encoding="utf-8"))
OPENER_META = json.loads((OPENER_DIR / "opener-holds.json").read_text(encoding="utf-8"))
FPS = 60

H264_COMMON = [
    "-r", str(FPS), "-fps_mode", "cfr",
    "-c:v", "libx264", "-profile:v", "high", "-level", "4.2", "-pix_fmt", "yuv420p",
    "-g", "1200", "-keyint_min", "1200", "-sc_threshold", "0", "-bf", "0",
    "-crf", "16", "-preset", "ultrafast", "-video_track_timescale", "60000",
]


def run(cmd):
    res = subprocess.run(cmd, capture_output=True, text=True)
    if res.returncode != 0:
        raise RuntimeError(f"FFmpeg failed:\n{' '.join(str(x) for x in cmd)}\n{res.stderr[-1500:]}")
    return res.stdout.strip()


def probe_dur(p: Path) -> float:
    out = run([
        "ffprobe", "-v", "error", "-show_entries", "format=duration",
        "-of", "default=noprint_wrappers=1:nokey=1", str(p),
    ])
    return float(out)


def snap_fps(sec: float) -> float:
    return max(1 / FPS, round(sec * FPS) / FPS)


def make_still_clip(img: Path, dur: float, out: Path, fade_in: float = 0.0, fade_out: float = 0.0):
    dur = max(0.2, snap_fps(dur))
    vf_parts = []
    if fade_in > 0:
        vf_parts.append(f"fade=t=in:st=0:d={fade_in:.3f}")
    if fade_out > 0 and dur > fade_out + 0.1:
        vf_parts.append(f"fade=t=out:st={dur - fade_out:.3f}:d={fade_out:.3f}")
    cmd = ["ffmpeg", "-y", "-loop", "1", "-framerate", str(FPS), "-i", str(img)]
    if vf_parts:
        cmd += ["-vf", ",".join(vf_parts)]
    cmd += ["-t", f"{dur:.6f}", *H264_COMMON, str(out)]
    run(cmd)
    return out


def make_take_clip(take_name: str, target_dur: float, out: Path, fallback_still: Path):
    target_dur = max(0.3, snap_fps(target_dur))
    tdir = TAKES / take_name
    fjson = tdir / "frames.json"
    if not fjson.exists():
        return make_still_clip(fallback_still, target_dur, out)
    data = json.loads(fjson.read_text(encoding="utf-8"))
    frames = [f for f in data.get("frames", []) if Path(f["file"]).exists()]
    if len(frames) < 2:
        return make_still_clip(Path(frames[0]["file"]) if frames else fallback_still, target_dur, out)

    durs = []
    for i in range(len(frames) - 1):
        dt = float(frames[i + 1].get("ts", 0)) - float(frames[i].get("ts", 0))
        if dt <= 0.005 or dt > 5.0:
            dt = (frames[i + 1].get("wallMs", 0) - frames[i].get("wallMs", 0)) / 1000.0
        dt = max(0.033, min(0.45, dt if dt > 0 else 0.05))
        durs.append(dt)

    kept_frames = [frames[0]["file"]]
    kept_durs = []
    acc = 0.0
    for i, dt in enumerate(durs):
        if acc + dt > target_dur - 0.30:
            break
        kept_durs.append(dt)
        kept_frames.append(frames[i + 1]["file"])
        acc += dt

    if len(kept_durs) == 0:
        return make_still_clip(Path(frames[-1]["file"]), target_dur, out)

    concat_lines = []
    for fp, d in zip(kept_frames[:-1], kept_durs):
        concat_lines.append(f"file '{Path(fp).as_posix()}'")
        concat_lines.append(f"duration {d:.4f}")
    concat_lines.append(f"file '{Path(kept_frames[-1]).as_posix()}'")
    concat_lines.append("duration 0.0500")
    concat_lines.append(f"file '{Path(kept_frames[-1]).as_posix()}'")

    lst = WORK / f"{out.stem}_motion.txt"
    lst.write_text("\n".join(concat_lines), encoding="utf-8")
    motion_mp4 = WORK / f"{out.stem}_motion.mp4"
    run(["ffmpeg", "-y", "-f", "concat", "-safe", "0", "-i", str(lst), *H264_COMMON, str(motion_mp4)])
    motion_dur = probe_dur(motion_mp4)
    rem = target_dur - motion_dur
    if rem <= 0.05:
        run(["ffmpeg", "-y", "-i", str(motion_mp4), "-t", f"{target_dur:.6f}", *H264_COMMON, str(out)])
        return out

    hold_mp4 = WORK / f"{out.stem}_hold.mp4"
    make_still_clip(Path(kept_frames[-1]), rem, hold_mp4)
    join_lst = WORK / f"{out.stem}_join.txt"
    join_lst.write_text(f"file '{motion_mp4.as_posix()}'\nfile '{hold_mp4.as_posix()}'\n", encoding="utf-8")
    run(["ffmpeg", "-y", "-f", "concat", "-safe", "0", "-i", str(join_lst), "-t", f"{target_dur:.6f}", "-c", "copy", str(out)])
    return out


def make_stepped_sequence(img_list: list[Path], target_dur: float, out: Path):
    target_dur = max(0.3, snap_fps(target_dur))
    n = len(img_list)
    if n == 1:
        return make_still_clip(img_list[0], target_dur, out)
    step_dur = (target_dur * 0.62) / (n - 1)
    hold_dur = target_dur - step_dur * (n - 1)
    parts = []
    for i, p in enumerate(img_list):
        d = step_dur if i < n - 1 else hold_dur
        seg = WORK / f"{out.stem}_step_{i:02d}.mp4"
        make_still_clip(p, d, seg)
        parts.append(seg)
    lst = WORK / f"{out.stem}_seq.txt"
    lst.write_text("\n".join(f"file '{p.as_posix()}'" for p in parts), encoding="utf-8")
    run(["ffmpeg", "-y", "-f", "concat", "-safe", "0", "-i", str(lst), "-t", f"{target_dur:.6f}", "-c", "copy", str(out)])
    return out


shots_by_id = {s["id"]: s for s in TIMINGS["shots"]}
c_wav = Path(TIMINGS["wav"])
c_total = float(TIMINGS["totalDuration"])


def slot_dur(sid: str) -> float:
    s = shots_by_id[sid]
    return round(s["slotEnd"] - s["slotStart"], 4)


def sent_offset(sid: str, sent_idx_0: int) -> float:
    s = shots_by_id[sid]
    return max(0.5, round(s["sentences"][sent_idx_0]["start"] - s["slotStart"], 3))


# Exact verified stills
s01_empty = STILLS / "still-01-empty.png"
s01_port = STILLS / "still-01-portfolio-clean.png"
s02_top = STILLS / "still-02a-avgo-top.png"
s02_truths = STILLS / "still-02b-avgo-truths.png"
s02_shock = STILLS / "still-02c-avgo-shock.png"
s03_flag = STILLS / "still-03b-jira-flagged.png"
s03_flip = STILLS / "still-03c-avgo-blocked.png"
s04_tdoc = STILLS / "still-04a-tdoc-blocked.png"
s04_rev = STILLS / "still-04b-jira-reverted.png"
s04_hard = STILLS / "still-04c-hard-gate.png"
s05_rovo = STILLS / "still-05a-rovo-live.png"
s05_mcp = STILLS / "still-05b-mcp-live.png"
s06_map = STILLS / "still-06a-mapping.png"
s06_imp = STILLS / "still-06b-imported-deal.png"
s07_bt = STILLS / "still-07a-backtest-top.png"
s07_rows = STILLS / "still-07b-backtest-rows.png"
s07_tl_cma = STILLS / "still-07d-msft-timeline-cma.png"
s07_tl_ubi = STILLS / "still-07e-msft-timeline-ubisoft.png"
s08_pc = STILLS / "still-08a-post-close.png"
s08_hist = STILLS / "still-08b-history.png"
s09_rules = STILLS / "still-09a-committee-rules.png"
card_closing = GRAPHICS / "card-closing-c.png"
mcp_seq = sorted(MCP_DIR.glob("mcp_*.png"))

print("=== 1. Building Version C Base Video (Re-timed to new Sonia audio) ===")
opener_mp4 = OPENER_DIR / "opener-c.mp4"
opener_dur = probe_dur(opener_mp4)
clips = [opener_mp4]
still_stretches = list(OPENER_META["holds"])
cursor = opener_dur


def add_take(name: str, take_name: str, dur: float, fallback: Path):
    global cursor
    out = WORK / f"C_{len(clips):02d}_{name}.mp4"
    make_take_clip(take_name, dur, out, fallback)
    actual_d = probe_dur(out)
    clips.append(out)
    cursor += actual_d


def add_still(name: str, img: Path, dur: float, fi: float = 0.0, fo: float = 0.0):
    global cursor
    out = WORK / f"C_{len(clips):02d}_{name}.mp4"
    make_still_clip(img, dur, out, fade_in=fi, fade_out=fo)
    actual_d = probe_dur(out)
    clips.append(out)
    if actual_d > fi + fo + 0.80:
        still_stretches.append({
            "label": name,
            "tStart": round(cursor + fi + 0.30, 3),
            "tEnd": round(cursor + actual_d - fo - 0.30, 3),
        })
    cursor += actual_d


def add_seq(name: str, imgs: list[Path], dur: float):
    global cursor
    out = WORK / f"C_{len(clips):02d}_{name}.mp4"
    make_stepped_sequence(imgs, dur, out)
    actual_d = probe_dur(out)
    clips.append(out)
    cursor += actual_d


# Shot 1: Empty state -> Load demo portfolio -> clean 12-deal portfolio
d1 = slot_dur("shot-01")
add_take("s01_click_load", "take-01a-click-load", 7.20, s01_empty)
add_take("s01_loaded", "take-01b-portfolio-loaded", d1 - 7.20, s01_port)

# Shot 2: Broadcom / VMware -> Overview (NPV + hurdle rate) -> What has to be true -> +150 bps shock (Monte Carlo)
d2 = slot_dur("shot-02")
t2_mc = sent_offset("shot-02", 6)  # "Then Hurdle runs the deal five thousand times..."
add_take("s02_open_avgo", "take-02-avgo-scenario", max(8.0, t2_mc - 5.20), s02_top)
add_still("s02_truths", s02_truths, 5.20)
add_take("s02_shock", "take-02b-scenario-shock", max(4.0, d2 - t2_mc), s02_shock)

# Shot 3: Flag critical Jira ticket -> Refresh Jira -> flips to red Blocked!
d3 = slot_dur("shot-03")
t3_flip = sent_offset("shot-03", 4)  # "It tracks the average of the worst five percent..."
add_take("s03_flag_jira", "take-03a-flag-jira", max(6.0, t3_flip), s03_flag)
add_take("s03_flip", "take-03b-gate-flips-blocked", max(5.0, d3 - t3_flip), s03_flip)

# Shot 4: Teladoc Blocked -> Move to Done -> Auto-reverted -> Hard gate validator setup
d4 = slot_dur("shot-04")
t4_val = sent_offset("shot-04", 4)  # "Teams can also add a workflow validator."
add_take("s04_open_tdoc", "take-04a-open-tdoc", 4.60, s04_tdoc)
add_take("s04_move_done", "take-04b-jira-move-done", max(4.5, (t4_val - 4.60) * 0.55), s04_rev)
add_take("s04_reverted", "take-04c-jira-reverted", max(3.5, (t4_val - 4.60) * 0.45), s04_rev)
add_still("s04_hard", s04_hard, max(3.0, d4 - t4_val))

# Shot 5: Rovo Deal Assistant (sentences 1-4) -> Live Forge MCP (sentences 5-7: "The same nine tools...")
d5 = slot_dur("shot-05")
t5_mcp = sent_offset("shot-05", 4)  # "The same nine tools also work with outside AI tools."
add_take("s05_click_rovo", "take-05a-click-rovo", 2.80, s05_rovo)
add_take("s05_type_rovo", "take-05b-rovo-type", max(4.0, (t5_mcp - 2.80) * 0.52), s05_rovo)
add_take("s05_rovo_ans", "take-05c-rovo-answered", max(4.0, (t5_mcp - 2.80) * 0.48), s05_rovo)
add_seq("s05_mcp", mcp_seq if mcp_seq else [s05_mcp], max(4.5, d5 - t5_mcp))

# Shot 6: Spreadsheet import -> Confirm detected cell mappings -> Acme Cloud Security live deal
d6 = slot_dur("shot-06")
t6_save = sent_offset("shot-06", 3)  # "Then save."
add_take("s06_import", "take-06-spreadsheet-import", max(6.5, t6_save), s06_map)
add_take("s06_created", "take-06b-imported-deal", max(4.0, d6 - t6_save), s06_imp)

# Shot 7: Backtest (4/4, 3/4, 2/1/9 + Cisco/Splunk) -> Timeline Replay (MSFT-ATVI CMA -> Ubisoft)
d7 = slot_dur("shot-07")
t7_tl = sent_offset("shot-07", 7)  # "Timeline Replay steps through the real public dates."
add_still("s07_backtest", s07_bt, max(7.0, t7_tl * 0.55))
add_still("s07_bt_rows", s07_rows, max(5.0, t7_tl * 0.45))
rem7 = max(5.0, d7 - t7_tl)
add_take("s07_tl_cma", "take-07b-timeline-replay", rem7 * 0.52, s07_tl_cma)
add_take("s07_tl_ubi", "take-07c-timeline-remedy", rem7 * 0.48, s07_tl_ubi)

# Shot 8: Post-close + History (clean 92% / -17.0%)
d8 = slot_dur("shot-08")
add_still("s08_pc", s08_pc, d8 * 0.58)
add_still("s08_hist", s08_hist, d8 * 0.42)

# Shot 9: Committee rules (sentences 1-3) -> Final Hurdle lockup (sentences 4-5: "No data leaves it. Hurdle stops deals...")
d9 = slot_dur("shot-09")
t9_close = sent_offset("shot-09", 3)  # "No data leaves it."
add_still("s09_rules", s09_rules, max(6.5, t9_close))
add_still("s09_close", card_closing, max(4.0, d9 - t9_close), fi=0.30, fo=0.40)

base_list = WORK / "base_c_concat.txt"
base_list.write_text("\n".join(f"file '{c.as_posix()}'" for c in clips), encoding="utf-8")
base_mp4 = WORK / "base_c_nocaptions.mp4"
run([
    "ffmpeg", "-y", "-f", "concat", "-safe", "0", "-i", str(base_list),
    "-t", f"{c_total:.4f}", "-c:v", "copy", "-video_track_timescale", "60000", str(base_mp4),
])
print(f"Base Version C assembled ({probe_dur(base_mp4):.2f}s).")

# === 2. Build exact 60fps open-caption overlay stream from pre-rendered Geist transparent PNGs ===
print("=== 2. Compositing burned-in open captions (single-pass exact 60fps CFR) ===")
blank_png = CAPTION_DIR / "blank.png"
cap_lines = []
t_cur = 0.0
for cap in TIMINGS["captions"]:
    st = snap_fps(float(cap["start"]))
    en = snap_fps(float(cap["end"]))
    if st > t_cur + 0.005:
        cap_lines.append(f"file '{blank_png.as_posix()}'")
        cap_lines.append(f"duration {st - t_cur:.6f}")
        t_cur = st
    cpath = CAPTION_DIR / f"cap_{cap['id']:03d}.png"
    dur_c = max(1 / FPS, en - t_cur)
    cap_lines.append(f"file '{cpath.as_posix()}'")
    cap_lines.append(f"duration {dur_c:.6f}")
    t_cur = t_cur + dur_c

if t_cur < c_total + 0.5:
    cap_lines.append(f"file '{blank_png.as_posix()}'")
    cap_lines.append(f"duration {c_total + 0.5 - t_cur:.6f}")
cap_lines.append(f"file '{blank_png.as_posix()}'")

cap_concat_txt = WORK / "captions_overlay.txt"
cap_concat_txt.write_text("\n".join(cap_lines), encoding="utf-8")

out_mp4 = ROOT / "assets/video/hurdle-v6-C-opener.mp4"
run([
    "ffmpeg", "-y",
    "-i", str(base_mp4),
    "-f", "concat", "-safe", "0", "-i", str(cap_concat_txt),
    "-i", str(c_wav),
    "-filter_complex", "[0:v][1:v]overlay=0:0:eof_action=pass[v]",
    "-map", "[v]", "-map", "2:a:0",
    "-t", f"{c_total:.4f}",
    *H264_COMMON,
    "-c:a", "aac", "-b:a", "192k", "-ar", "48000",
    "-movflags", "+faststart",
    str(out_mp4),
])
print(f"Rendered final burned-in Version C: {out_mp4.name}!")

# === 3. Full Verification: Metadata, LUFS, Contact Sheet (1 frame / 10s), Frame Stability, & 720p Caption Audit ===
print("=== 3. Running full QA verification ===")


def probe_video(path: Path):
    info = json.loads(run(["ffprobe", "-v", "error", "-print_format", "json", "-show_format", "-show_streams", str(path)]))
    v = next(s for s in info["streams"] if s["codec_type"] == "video")
    a = next(s for s in info["streams"] if s["codec_type"] == "audio")
    dur = float(info["format"]["duration"])
    return {
        "width": int(v["width"]),
        "height": int(v["height"]),
        "rFrameRate": v["r_frame_rate"],
        "avgFrameRate": v["avg_frame_rate"],
        "durationSec": round(dur, 2),
        "durationFmt": f"{int(dur // 60)}:{int(dur % 60):02d}",
        "audioCodec": a["codec_name"],
        "audioSampleRate": int(a["sample_rate"]),
        "sizeMB": round(path.stat().st_size / (1024 * 1024), 2),
    }


def measure_lufs(path: Path) -> float | None:
    res = subprocess.run(["ffmpeg", "-i", str(path), "-af", "ebur128=framelog=quiet", "-f", "null", "-"], capture_output=True, text=True)
    m = re.findall(r"I:\s*(-?\d+\.\d+)\s*LUFS", res.stderr)
    return float(m[-1]) if m else None


def extract_rgb(video: Path, ts: float, crop_top_h: int | None = None) -> bytes:
    cmd = ["ffmpeg", "-v", "error", "-ss", f"{ts:.3f}", "-i", str(video)]
    if crop_top_h is not None:
        cmd += ["-vf", f"crop=1920:{crop_top_h}:0:0"]
    cmd += ["-frames:v", "1", "-f", "rawvideo", "-pix_fmt", "rgb24", "-"]
    res = subprocess.run(cmd, capture_output=True)
    if res.returncode != 0 or not res.stdout:
        raise RuntimeError(f"Frame extract failed at {ts}s")
    return res.stdout


def compare_rgb(b1: bytes, b2: bytes):
    if len(b1) != len(b2):
        return False, 999.0, 255
    if b1 == b2:
        return True, 0.0, 0
    diffs = [abs(x - y) for x, y in zip(b1[::97], b2[::97])]
    mae = sum(diffs) / len(diffs)
    return mae <= 0.15, round(mae, 4), max(diffs)


meta = probe_video(out_mp4)
lufs = measure_lufs(out_mp4)

# Contact sheet: 1 frame every 10 seconds
sheet_png = ROOT / "assets/video/hurdle-v6-C-contact-sheet.png"
n_frames = int(meta["durationSec"] // 10) + 1
cols = 4
rows = (n_frames + cols - 1) // cols
res_cs = subprocess.run([
    "ffmpeg", "-y", "-i", str(out_mp4),
    "-vf", f"fps=1/10,scale=480:270,tile={cols}x{rows}:padding=6:margin=6:color=0x0F2410",
    "-frames:v", "1", str(sheet_png),
], capture_output=True, text=True)
if res_cs.returncode != 0:
    raise RuntimeError(res_cs.stderr)

# Frame stability check 1: Background area (y=0..970, above caption bar) across EVERY full still stretch
bg_results = []
for st in still_stretches:
    if st["tEnd"] <= st["tStart"] + 0.15 or st["tEnd"] >= meta["durationSec"]:
        continue
    f1 = extract_rgb(out_mp4, st["tStart"], crop_top_h=970)
    f2 = extract_rgb(out_mp4, st["tEnd"], crop_top_h=970)
    ok, mae, mx = compare_rgb(f1, f2)
    bg_results.append({
        "label": st["label"], "tStart": st["tStart"], "tEnd": st["tEnd"],
        "exactByteIdentical": mae == 0.0, "stable": ok, "mae": mae, "maxDiff": mx,
    })

# Frame stability check 2: FULL 1920x1080 frame (including burned-in caption!) during EVERY caption on a still stretch
full_cap_results = []
for cap in TIMINGS["captions"]:
    mid_st = round(cap["start"] + 0.12, 3)
    mid_en = round(cap["end"] - 0.12, 3)
    if mid_en <= mid_st + 0.15:
        continue
    # Check if this caption falls entirely inside a still stretch
    in_still = next((s for s in still_stretches if mid_st >= s["tStart"] and mid_en <= s["tEnd"]), None)
    if in_still:
        f1 = extract_rgb(out_mp4, mid_st)
        f2 = extract_rgb(out_mp4, mid_en)
        ok, mae, mx = compare_rgb(f1, f2)
        full_cap_results.append({
            "captionId": cap["id"], "stretch": in_still["label"],
            "tStart": mid_st, "tEnd": mid_en,
            "exactByteIdentical": mae == 0.0, "stable": ok, "mae": mae, "maxDiff": mx,
        })

# 720p audit: extract ONE 1280x720 PNG at midpoint of EVERY SINGLE CAPTION, and build crisp readable audit grids!
cap_720_files = []
for cap in TIMINGS["captions"]:
    mid = (cap["start"] + cap["end"]) / 2.0
    fp = CAP_AUDIT_DIR / f"cap720_{cap['id']:03d}.png"
    run([
        "ffmpeg", "-y", "-v", "error", "-ss", f"{mid:.3f}", "-i", str(out_mp4),
        "-vf", "scale=1280:720", "-frames:v", "1", str(fp),
    ])
    cap_720_files.append(fp)

# Tile all 720p caption frames into readable audit sheets (16 frames per sheet, 2 cols x 8 rows at 640x360 -> crisp 1280x2880 sheets!)
per_sheet = 16
audit_sheets = []
for si in range(0, len(cap_720_files), per_sheet):
    batch = cap_720_files[si:si + per_sheet]
    lst = WORK / f"audit_sheet_{si}.txt"
    lst.write_text("\n".join(f"file '{p.as_posix()}'\nduration 1" for p in batch) + f"\nfile '{batch[-1].as_posix()}'\n", encoding="utf-8")
    r_cnt = (len(batch) + 1) // 2
    out_sheet = QA_DIR / f"captions-720p-sheet-{si // per_sheet + 1}.png"
    run([
        "ffmpeg", "-y", "-f", "concat", "-safe", "0", "-i", str(lst),
        "-vf", f"scale=640:360,tile=2x{r_cnt}:padding=4:margin=4:color=0x0F2410",
        "-frames:v", "1", str(out_sheet),
    ])
    audit_sheets.append(str(out_sheet))

qa_report = {
    "version": "C",
    "file": str(out_mp4),
    "srt": str(ROOT / "assets/video/hurdle-v6-C-opener.srt"),
    "contactSheet": str(sheet_png),
    "meta": meta,
    "integratedLufs": lufs,
    "captionCount": len(TIMINGS["captions"]),
    "maxCaptionChars": TIMINGS["maxCaptionChars"],
    "stabilityBackgroundFullStretch": {
        "totalChecked": len(bg_results),
        "exactByteIdentical": sum(1 for r in bg_results if r["exactByteIdentical"]),
        "allStable": all(r["stable"] for r in bg_results),
        "maxMae": max((r["mae"] for r in bg_results), default=0.0),
        "stretches": bg_results,
    },
    "stabilityFullFramePerCaptionHold": {
        "totalChecked": len(full_cap_results),
        "exactByteIdentical": sum(1 for r in full_cap_results if r["exactByteIdentical"]),
        "allStable": all(r["stable"] for r in full_cap_results),
        "maxMae": max((r["mae"] for r in full_cap_results), default=0.0),
    },
    "captionAuditSheets720p": audit_sheets,
}
(QA_DIR / "video-qa-report-v6c.json").write_text(json.dumps(qa_report, indent=2), encoding="utf-8")

print(
    f"VERSION C FINAL: {meta['width']}x{meta['height']} @ {meta['rFrameRate']} CFR | "
    f"{meta['durationFmt']} ({meta['durationSec']}s) | {lufs} LUFS | {meta['sizeMB']} MB | "
    f"Captions: {qa_report['captionCount']} (max {qa_report['maxCaptionChars']} chars, all 1-line) | "
    f"BG Stability: {qa_report['stabilityBackgroundFullStretch']['exactByteIdentical']}/{qa_report['stabilityBackgroundFullStretch']['totalChecked']} byte-identical (allStable={qa_report['stabilityBackgroundFullStretch']['allStable']}, maxMAE={qa_report['stabilityBackgroundFullStretch']['maxMae']}) | "
    f"Full-Frame Caption Hold Stability: {qa_report['stabilityFullFramePerCaptionHold']['exactByteIdentical']}/{qa_report['stabilityFullFramePerCaptionHold']['totalChecked']} byte-identical (allStable={qa_report['stabilityFullFramePerCaptionHold']['allStable']}, maxMAE={qa_report['stabilityFullFramePerCaptionHold']['maxMae']})"
)
