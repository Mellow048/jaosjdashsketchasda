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

## Hypnic-jerk short — existing sketch-engine style

The hypnic-jerk storyboard now targets the repository's existing Three.js + pencil-boiling renderer and the established bedroom scene; it does not use the standalone Pillow illustration approach. Its beat-level performance cues and camera moves are in `storyboards/hypnic_jerk.json`.

To render it, install Node dependencies, a compatible Playwright Chromium (`npx playwright install chromium`), and the Python video dependencies above, then run:

```bash
.venv/bin/python scripts/render_hypnic_jerk.py
```

The script captures the existing engine at each storyboard frame and muxes the provided narration into `output/hypnic-jerk.mp4`. This export was not possible in the current sandbox because the Playwright Chromium executable is not installed here; the earlier standalone MP4 was removed rather than left as the wrong visual style.
