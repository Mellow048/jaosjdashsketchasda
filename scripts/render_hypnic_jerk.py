#!/usr/bin/env python3
"""Render the hypnic-jerk storyboard through the repository's existing sketch engine.

Usage: .venv/bin/python scripts/render_hypnic_jerk.py
Requires npm dependencies, a Playwright Chromium install, and requirements-video.txt.
"""
from __future__ import annotations
import json
import subprocess
from pathlib import Path

import imageio_ffmpeg

ROOT = Path(__file__).resolve().parent.parent
STORYBOARD = ROOT / "storyboards/hypnic_jerk.json"
AUDIO = ROOT / "audio/hypnic-jerk-narration.mp3"
OUT = ROOT / "output/hypnic-jerk.mp4"
FRAMES = ROOT / "frames_out/hypnic-jerk"


def main() -> None:
    storyboard = json.loads(STORYBOARD.read_text())
    if not AUDIO.exists():
        raise FileNotFoundError(AUDIO)
    FRAMES.mkdir(parents=True, exist_ok=True)

    capture = [
        "node", str(ROOT / "playwright_export_example.mjs"),
        f"--storyboard={STORYBOARD.relative_to(ROOT)}",
        f"--outDir={FRAMES.relative_to(ROOT)}",
        "--width=720", "--height=1280",
    ]
    subprocess.run(capture, cwd=ROOT, check=True)

    ffmpeg = imageio_ffmpeg.get_ffmpeg_exe()
    OUT.parent.mkdir(parents=True, exist_ok=True)
    encode = [
        ffmpeg, "-y", "-loglevel", "error",
        "-framerate", str(storyboard["fps"]),
        "-i", str(FRAMES / "frame_%05d.png"),
        "-i", str(AUDIO),
        "-map", "0:v:0", "-map", "1:a:0",
        "-frames:v", str(round(storyboard["fps"] * storyboard["duration"])),
        "-c:v", "libx264", "-preset", "medium", "-crf", "18",
        "-pix_fmt", "yuv420p", "-c:a", "aac", "-b:a", "192k",
        "-t", f"{storyboard['duration']:.4f}", "-movflags", "+faststart",
        str(OUT),
    ]
    subprocess.run(encode, check=True)
    print(f"Wrote {OUT}")


if __name__ == "__main__":
    try:
        main()
    except subprocess.CalledProcessError as exc:
        raise SystemExit(
            "Hypnic-jerk frame capture failed. Install the matching Playwright Chromium "
            "with `npx playwright install chromium`, then rerun this script."
        ) from None
