import asyncio
import json
import re
import subprocess
from pathlib import Path
import edge_tts

ROOT = Path("C:/Users/josue/codegeist/hurdle")
OUT_DIR = ROOT / "assets/video/audio-v6c"
SENT_DIR = OUT_DIR / "sentences"
SENT_DIR.mkdir(parents=True, exist_ok=True)

VOICE = "en-GB-SoniaNeural"
RATE = "-3%"
SENTENCE_GAP_S = 0.25
SHOT_GAP_S = 0.80
SAMPLE_RATE = 48000

# Exact Version C script approved by Josue, with pre-planned <= 50-char single-line caption splits at natural breaks.
# Each sentence entry: (spoken_tts_text, [caption_chunk_1, caption_chunk_2, ...])
SHOTS = [
    {
        "id": "opener-c",
        "title": "Why disconnected deal tools cost billions",
        "sentences": [
            (
                "Big acquisitions can lose billions when the numbers behind them change.",
                ["Big acquisitions can lose billions", "when the numbers behind them change."],
            ),
            (
                "Teladoc wrote down thirteen point four billion dollars after buying Livongo.",
                ["Teladoc wrote down $13.4 billion", "after buying Livongo."],
            ),
            (
                "HP wrote down eight point eight billion dollars on Autonomy.",
                ["HP wrote down $8.8 billion on Autonomy."],
            ),
            (
                "Yet in many deal teams the diligence work and the deal model still don't talk to each other.",
                ["Yet in many deal teams, the diligence work", "and the deal model still don't talk to each other."],
            ),
        ],
    },
    {
        "id": "shot-01",
        "title": "The Problem and Who Has It",
        "sentences": [
            ("Checks before a deal are called due diligence.", ["Checks before a deal are called due diligence."]),
            ("In corporate development they live in Jira.", ["In corporate development they live in Jira."]),
            ("Committee memos live in Confluence.", ["Committee memos live in Confluence."]),
            ("Deal models live in spreadsheets.", ["Deal models live in spreadsheets."]),
            ("Nothing links them.", ["Nothing links them."]),
            (
                "Corporate development and integration teams already plan diligence work in Jira and Confluence.",
                [
                    "Corporate development and integration teams",
                    "already plan diligence work",
                    "in Jira and Confluence.",
                ],
            ),
            (
                "If a check fails the model often stays the same until approval.",
                ["If a check fails, the model often", "stays the same until approval."],
            ),
        ],
    },
    {
        "id": "shot-02",
        "title": "A Real Public Acquisition Case",
        "sentences": [
            ("Hurdle puts the deal model inside Jira.", ["Hurdle puts the deal model inside Jira."]),
            (
                "Here is an illustrative case built from public filings for Broadcom and VMware.",
                ["Here is an illustrative case", "built from public filings for Broadcom and VMware."],
            ),
            (
                "First Hurdle checks whether future cash flows are worth more than the price paid.",
                ["First, Hurdle checks whether future cash flows", "are worth more than the price paid."],
            ),
            ("This is called net present value.", ["This is called net present value."]),
            (
                "Next it checks whether the return beats the minimum the committee requires.",
                ["Next, it checks whether the return beats", "the minimum the committee requires."],
            ),
            ("This is called the hurdle rate.", ["This is called the hurdle rate."]),
            (
                "Then Hurdle runs the deal five thousand times with different assumptions.",
                ["Then Hurdle runs the deal 5,000 times", "with different assumptions."],
            ),
            ("This is called a Monte Carlo simulation.", ["This is called a Monte Carlo simulation."]),
            ("It shows how often the deal clears.", ["It shows how often the deal clears."]),
        ],
    },
    {
        "id": "shot-03",
        "title": "Flagging a Diligence Ticket Updates the Math",
        "sentences": [
            (
                "Every part of the model links to live Jira tickets.",
                ["Every part of the model", "links to live Jira tickets."],
            ),
            (
                "Say the team flags a problem during due diligence.",
                ["Say the team flags a problem during due diligence."],
            ),
            (
                "Hurdle widens the range for that part of the model.",
                ["Hurdle widens the range", "for that part of the model."],
            ),
            ("Then it reruns all five thousand scenarios.", ["Then it reruns all 5,000 scenarios."]),
            (
                "It tracks the average of the worst five percent of outcomes.",
                ["It tracks the average of the worst 5% of outcomes."],
            ),
            ("This is called conditional value at risk.", ["This is called conditional value at risk."]),
            (
                "If the downside breaks the committee limit the deal flips to Blocked on its own.",
                ["If the downside breaks the committee limit,", "the deal flips to Blocked on its own."],
            ),
        ],
    },
    {
        "id": "shot-04",
        "title": "Jira Stops the Blocked Approval",
        "sentences": [
            (
                "Now someone tries to approve a blocked deal in Jira anyway.",
                ["Now someone tries to approve", "a blocked deal in Jira anyway."],
            ),
            (
                "Hurdle catches the move to Done with no admin setup.",
                ["Hurdle catches the move to Done", "with no admin setup."],
            ),
            ("It sends the ticket back to its previous status.", ["It sends the ticket back to its previous status."]),
            ("It also leaves a comment with the exact reason.", ["It also leaves a comment with the exact reason."]),
            ("Teams can also add a workflow validator.", ["Teams can also add a workflow validator."]),
            ("It stops the click before it happens.", ["It stops the click before it happens."]),
        ],
    },
    {
        "id": "shot-05",
        "title": "Live Rovo Deal Assistant and Forge MCP",
        "sentences": [
            ("Reviewers can ask how to rescue a deal.", ["Reviewers can ask how to rescue a deal."]),
            ("They click Ask Hurdle in Rovo.", ["They click Ask Hurdle in Rovo."]),
            (
                "The assistant gets its numbers straight from the calculation engine.",
                ["The assistant gets its numbers", "straight from the calculation engine."],
            ),
            (
                "It cites the exact thresholds the deal must meet and the saved check number.",
                ["It cites the exact thresholds the deal must meet", "and the saved check number."],
            ),
            (
                "The same nine tools also work with outside AI tools.",
                ["The same nine tools also work", "with outside AI tools."],
            ),
            (
                "They connect through Atlassian's standard link for AI tools.",
                ["They connect through Atlassian's", "standard link for AI tools."],
            ),
            ("This is called the Model Context Protocol.", ["This is called the Model Context Protocol."]),
        ],
    },
    {
        "id": "shot-06",
        "title": "Spreadsheet Import in 10 Seconds",
        "sentences": [
            ("Adding a real deal takes ten seconds.", ["Adding a real deal takes ten seconds."]),
            (
                "Attach an Excel or CSV model to any Jira ticket.",
                ["Attach an Excel or CSV model to any Jira ticket."],
            ),
            ("Check the cells Hurdle found on screen.", ["Check the cells Hurdle found on screen."]),
            ("Then save.", ["Then save."]),
            (
                "You can also import a Confluence table or start from a guided form.",
                ["You can also import a Confluence table", "or start from a guided form."],
            ),
        ],
    },
    {
        "id": "shot-07",
        "title": "Historical Check and Timeline Replay",
        "sentences": [
            ("Hurdle also includes a historical check.", ["Hurdle also includes a historical check."]),
            ("This is called a backtest.", ["This is called a backtest."]),
            (
                "It replays twelve public deals using only what was known on announcement day.",
                ["It replays twelve public deals using only", "what was known on announcement day."],
            ),
            (
                "Then it compares its verdict with what happened next.",
                ["Then it compares its verdict", "with what happened next."],
            ),
            ("It blocked all four deals that later failed.", ["It blocked all four deals that later failed."]),
            (
                "It wrongly blocked one of the four that worked.",
                ["It wrongly blocked one of the four that worked."],
            ),
            ("That was Cisco and Splunk.", ["That was Cisco and Splunk."]),
            (
                "Timeline Replay steps through the real public dates.",
                ["Timeline Replay steps through", "the real public dates."],
            ),
            ("The gate changes as each event happens.", ["The gate changes as each event happens."]),
        ],
    },
    {
        "id": "shot-08",
        "title": "Keeping Deals Honest After Approval",
        "sentences": [
            (
                "After approval Hurdle writes a clean decision record in Confluence.",
                ["After approval, Hurdle writes a clean", "decision record in Confluence."],
            ),
            (
                "It also tracks promised synergies against delivered results in Jira.",
                ["It also tracks promised synergies", "against delivered results in Jira."],
            ),
        ],
    },
    {
        "id": "shot-09",
        "title": "Credibility and Close",
        "sentences": [
            ("Every demo deal comes from public filings.", ["Every demo deal comes from public filings."]),
            (
                "Default benchmarks come from NYU Stern industry data.",
                ["Default benchmarks come from", "NYU Stern industry data."],
            ),
            (
                "Every calculation stays inside your Atlassian site.",
                ["Every calculation stays inside", "your Atlassian site."],
            ),
            ("No data leaves it.", ["No data leaves it."]),
            (
                "Hurdle stops deals in Jira when the numbers say no.",
                ["Hurdle stops deals in Jira", "when the numbers say no."],
            ),
        ],
    },
]

# Sanity-check every single caption chunk is strictly <= 50 characters and single-line!
for shot in SHOTS:
    for spoken, chunks in shot["sentences"]:
        for ch in chunks:
            assert "\n" not in ch, f"Multi-line caption found: {ch!r}"
            assert len(ch) <= 50, f"Caption exceeds 50 chars ({len(ch)}): {ch!r}"


def run(cmd):
    res = subprocess.run(cmd, capture_output=True, text=True)
    if res.returncode != 0:
        raise RuntimeError(f"Command failed: {' '.join(str(x) for x in cmd)}\n{res.stderr}")
    return res.stdout.strip()


def probe_duration(path: Path) -> float:
    out = run([
        "ffprobe", "-v", "error", "-show_entries", "format=duration",
        "-of", "default=noprint_wrappers=1:nokey=1", str(path),
    ])
    return float(out)


def make_silence(path: Path, dur: float):
    run([
        "ffmpeg", "-y", "-f", "lavfi",
        "-i", f"anullsrc=channel_layout=mono:sample_rate={SAMPLE_RATE}",
        "-t", f"{dur:.3f}", "-c:a", "pcm_s16le", str(path),
    ])


def fmt_srt_time(sec: float) -> str:
    ms = int(round(sec * 1000))
    h = ms // 3600000
    ms %= 3600000
    m = ms // 60000
    ms %= 60000
    s = ms // 1000
    ms %= 1000
    return f"{h:02d}:{m:02d}:{s:02d},{ms:03d}"


def write_srt(entries, path: Path):
    lines = []
    for idx, e in enumerate(entries, 1):
        lines.append(str(idx))
        lines.append(f"{fmt_srt_time(e['start'])} --> {fmt_srt_time(e['end'])}")
        lines.append(e["text"])
        lines.append("")
    path.write_text("\n".join(lines), encoding="utf-8")


def norm_word(w: str) -> str:
    return re.sub(r"[^a-z0-9]", "", w.lower())


def align_chunks_to_words(chunks: list[str], words: list[dict], wav_dur: float, trim_lead: float) -> list[dict]:
    """Align 1..N caption chunks to exact edge-tts WordBoundary timings (with clean proportional fallback)."""
    if len(chunks) == 1:
        return [{"text": chunks[0], "localStart": 0.0, "localEnd": round(wav_dur, 3)}]

    # Map spoken words from edge-tts (shifted by trim_lead)
    shifted = []
    for w in words:
        st = max(0.0, w["offsetSec"] - trim_lead)
        en = min(wav_dur, max(st + 0.05, w["offsetSec"] + w["durSec"] - trim_lead))
        shifted.append({"w": norm_word(w["text"]), "start": st, "end": en})

    # Find exact word-boundary start for each subsequent chunk
    boundaries = [0.0]
    search_idx = 0
    matched_all = True

    for ci in range(1, len(chunks)):
        c_words = [norm_word(t) for t in chunks[ci].split() if norm_word(t)]
        # Look for first 2 words (or 1 word) of chunk[ci] after search_idx
        found_idx = None
        if len(c_words) >= 2:
            for k in range(search_idx, len(shifted) - 1):
                if shifted[k]["w"] == c_words[0] and shifted[k + 1]["w"] == c_words[1]:
                    found_idx = k
                    break
        if found_idx is None and c_words:
            for k in range(search_idx, len(shifted)):
                if shifted[k]["w"] == c_words[0]:
                    found_idx = k
                    break
        if found_idx is not None:
            boundaries.append(round(shifted[found_idx]["start"], 3))
            search_idx = found_idx + 1
        else:
            matched_all = False
            break

    if not matched_all or len(boundaries) != len(chunks):
        # Fallback: proportional to character count
        total_chars = sum(len(c) for c in chunks)
        boundaries = [0.0]
        acc = 0.0
        for c in chunks[:-1]:
            acc += wav_dur * (len(c) / total_chars)
            boundaries.append(round(acc, 3))

    boundaries.append(round(wav_dur, 3))
    out = []
    for i, ch in enumerate(chunks):
        st = boundaries[i]
        en = max(st + 0.15, boundaries[i + 1])
        out.append({"text": ch, "localStart": round(st, 3), "localEnd": round(min(wav_dur, en), 3)})
    return out


async def synth_sentence_with_words(text: str, mp3_path: Path):
    comm = edge_tts.Communicate(text, voice=VOICE, rate=RATE, boundary="WordBoundary")
    words = []
    with open(mp3_path, "wb") as f:
        async for chunk in comm.stream():
            if chunk["type"] == "audio":
                f.write(chunk["data"])
            elif chunk["type"] == "WordBoundary":
                words.append({
                    "text": chunk["text"],
                    "offsetSec": chunk["offset"] / 1e7,
                    "durSec": chunk["duration"] / 1e7,
                })
    return words


async def main():
    sil_sent = OUT_DIR / "sil_sent.wav"
    sil_shot = OUT_DIR / "sil_shot.wav"
    sil_lead = OUT_DIR / "sil_lead.wav"
    sil_tail = OUT_DIR / "sil_tail.wav"
    make_silence(sil_sent, SENTENCE_GAP_S)
    make_silence(sil_shot, SHOT_GAP_S)
    make_silence(sil_lead, 0.45)
    make_silence(sil_tail, 1.20)

    shot_meta = {}
    for shot in SHOTS:
        sid = shot["id"]
        sent_items = []
        concat_parts = []
        t_local = 0.0

        for i, (spoken, chunks) in enumerate(shot["sentences"]):
            mp3_path = SENT_DIR / f"{sid}_s{i+1:02d}.mp3"
            wav_raw = SENT_DIR / f"{sid}_s{i+1:02d}_raw.wav"
            wav_path = SENT_DIR / f"{sid}_s{i+1:02d}.wav"

            words = await synth_sentence_with_words(spoken, mp3_path)
            # First convert raw to measure leading silence trimmed so word timestamps stay millisecond-exact
            run(["ffmpeg", "-y", "-i", str(mp3_path), "-ar", str(SAMPLE_RATE), "-ac", "1", "-c:a", "pcm_s16le", str(wav_raw)])
            raw_dur = probe_duration(wav_raw)
            # Trim only leading/trailing silence cleanly
            run([
                "ffmpeg", "-y", "-i", str(wav_raw),
                "-af", "silenceremove=start_periods=1:start_silence=0.04:start_threshold=-48dB",
                "-c:a", "pcm_s16le", str(SENT_DIR / f"{sid}_s{i+1:02d}_lead.wav"),
            ])
            lead_dur = probe_duration(SENT_DIR / f"{sid}_s{i+1:02d}_lead.wav")
            trim_lead = max(0.0, raw_dur - lead_dur)

            run([
                "ffmpeg", "-y", "-i", str(SENT_DIR / f"{sid}_s{i+1:02d}_lead.wav"),
                "-af", "areverse,silenceremove=start_periods=1:start_silence=0.05:start_threshold=-48dB,areverse",
                "-c:a", "pcm_s16le", str(wav_path),
            ])
            dur = probe_duration(wav_path)
            aligned_captions = align_chunks_to_words(chunks, words, dur, trim_lead)

            sent_items.append({
                "index": i + 1,
                "text": spoken,
                "wav": str(wav_path),
                "localStart": round(t_local, 3),
                "localEnd": round(t_local + dur, 3),
                "duration": round(dur, 3),
                "wordCount": len(words),
                "captions": [
                    {
                        "text": c["text"],
                        "localStart": round(t_local + c["localStart"], 3),
                        "localEnd": round(t_local + c["localEnd"], 3),
                    }
                    for c in aligned_captions
                ],
            })
            concat_parts.append(wav_path)
            t_local += dur
            if i < len(shot["sentences"]) - 1:
                concat_parts.append(sil_sent)
                t_local += SENTENCE_GAP_S

        shot_wav = OUT_DIR / f"{sid}.wav"
        list_file = OUT_DIR / f"{sid}_concat.txt"
        list_file.write_text("\n".join(f"file '{p.as_posix()}'" for p in concat_parts), encoding="utf-8")
        run(["ffmpeg", "-y", "-f", "concat", "-safe", "0", "-i", str(list_file), "-c:a", "pcm_s16le", str(shot_wav)])
        actual_dur = probe_duration(shot_wav)
        shot_meta[sid] = {
            "id": sid,
            "title": shot["title"],
            "wav": str(shot_wav),
            "duration": round(actual_dur, 3),
            "sentences": sent_items,
        }
        print(f"Synthesized {sid}: {actual_dur:.2f}s ({len(sent_items)} sentences)")

    shot_ids = ["opener-c"] + [f"shot-{i:02d}" for i in range(1, 10)]
    parts = [sil_lead]
    cursor = 0.45
    timeline = []
    captions_all = []

    for idx, sid in enumerate(shot_ids):
        sm = shot_meta[sid]
        shot_start = cursor
        for s in sm["sentences"]:
            for cap in s["captions"]:
                captions_all.append({
                    "id": len(captions_all) + 1,
                    "shotId": sid,
                    "start": round(shot_start + cap["localStart"], 3),
                    "end": round(shot_start + cap["localEnd"], 3),
                    "text": cap["text"],
                    "chars": len(cap["text"]),
                })
        parts.append(Path(sm["wav"]))
        cursor += sm["duration"]
        shot_end = cursor
        gap_after = SHOT_GAP_S if idx < len(shot_ids) - 1 else 1.20
        timeline.append({
            "id": sid,
            "title": sm["title"],
            "audioStart": round(shot_start, 3),
            "audioEnd": round(shot_end, 3),
            "slotStart": round(0.0 if idx == 0 else shot_start - 0.30, 3),
            "slotEnd": round(shot_end + (gap_after - 0.30 if idx < len(shot_ids) - 1 else gap_after), 3),
            "speechDuration": sm["duration"],
            "sentences": [
                {
                    "text": s["text"],
                    "start": round(shot_start + s["localStart"], 3),
                    "end": round(shot_start + s["localEnd"], 3),
                }
                for s in sm["sentences"]
            ],
        })
        if idx < len(shot_ids) - 1:
            parts.append(sil_shot)
            cursor += SHOT_GAP_S
        else:
            parts.append(sil_tail)
            cursor += 1.20

    raw_wav = OUT_DIR / "master-C-raw.wav"
    norm_wav = OUT_DIR / "master-C.wav"
    list_file = OUT_DIR / "master-C_concat.txt"
    list_file.write_text("\n".join(f"file '{p.as_posix()}'" for p in parts), encoding="utf-8")
    run(["ffmpeg", "-y", "-f", "concat", "-safe", "0", "-i", str(list_file), "-c:a", "pcm_s16le", str(raw_wav)])

    # Normalize loudness cleanly to -16 LUFS stereo 48kHz
    run([
        "ffmpeg", "-y", "-i", str(raw_wav),
        "-af", "loudnorm=I=-16:TP=-1.5:LRA=11",
        "-ar", str(SAMPLE_RATE), "-ac", "2", "-c:a", "pcm_s16le", str(norm_wav),
    ])
    total_dur = probe_duration(norm_wav)
    timeline[-1]["slotEnd"] = round(total_dur, 3)

    write_srt(captions_all, ROOT / "assets/video/hurdle-v6-C-opener.srt")

    out_json = {
        "voice": VOICE,
        "rate": RATE,
        "sentenceGapSec": SENTENCE_GAP_S,
        "shotGapSec": SHOT_GAP_S,
        "loudnessTargetLufs": -16,
        "wav": str(norm_wav),
        "totalDuration": round(total_dur, 3),
        "totalDurationFmt": f"{int(total_dur // 60)}:{int(total_dur % 60):02d}",
        "captionCount": len(captions_all),
        "maxCaptionChars": max(c["chars"] for c in captions_all),
        "shots": timeline,
        "captions": captions_all,
    }
    (OUT_DIR / "timings-C.json").write_text(json.dumps(out_json, indent=2), encoding="utf-8")
    print(f"Master C: {total_dur:.2f}s ({out_json['totalDurationFmt']}) | {len(captions_all)} one-line captions (max {out_json['maxCaptionChars']} chars)!")


if __name__ == "__main__":
    asyncio.run(main())
