# Render the current narrated short

A deterministic CPU render path is included for the checked-in **The Watch That Stopped a Bullet** narration/storyboard. It deliberately reads the actual word timestamps in `audio/timings.json` and beat boundaries in `storyboards/watch_stopped_bullet.json`; scene cuts and one-word captions are therefore keyed to this narration, not estimated from equal-length chunks.

## Re-render locally

```bash
python3 -m venv .venv
.venv/bin/pip install -r requirements-video.txt
.venv/bin/python scripts/render_watch_short.py
```

Output: `output/watch-stopped-bullet.mp4` (720 × 1280, 24 fps, H.264 + AAC).

The render is self-contained and does not fetch images, fonts, or a browser at render time. It is a custom illustrated CPU render path for this specific existing short—not a visual validation of the Three.js preview or a general replacement for `window.Engine`. It stages the watch pickup, walk, ambush, chest hit, watch reveal, inspection, and valuation as continuous on-screen actions and keeps the word captions tied to the checked-in TTS timing data.
