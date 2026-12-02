# Framework audit & first reliability pass

## What is here

This repository is a hand-built, browser-first 2.5D explainer renderer rather than a conventional reusable animation framework. `index.html` owns both the preview stage and the director controls; it loads the runtime as classic scripts that publish globals on `window`.

- `js/math_utils.js` — deterministic helpers and procedural noise.
- `js/sketch_env.js` — sketch-line geometry, procedural textures, lights, and scene construction.
- `js/character_25d.js` — the reusable character rig, expression, action, and pose logic (the largest module at about 1,575 lines).
- `js/broll_sampler.js` — procedural canvas-based cutaway imagery.
- `js/camera_rig.js` — camera framing and movement.
- `js/engine.js` — both the 34-second default story and the general frame loop, DOM/HUD integration, custom storyboard evaluation, and public `window.Engine` API (about 1,200 lines).
- `playwright_export_example.mjs` — headless browser frame capture; `scripts/` — storyboard and narration generation.

The core visual approach is promising: the scene is rendered with Three.js, while canvas textures and repeated line passes create the pencil/paint treatment. The practical weakness was not simply that the art needed more detail: the local preview/export contract was fragile, storyboards had no preflight checks, and the existing “check” command did not actually check every JS module.

## Concrete changes in this pass

1. **Made preview rendering independent of public CDNs.** Three.js and the Inter variable font are pinned npm dependencies loaded locally. This preserves the original typography without requiring CDN/font network access when previewing or exporting.
2. **Added a shared storyboard preflight validator.** `js/storyboard_schema.mjs` checks required metadata, FPS/duration, beat bounds and overlap, declared scene IDs, actor vectors, camera values, word timing shape/order, and known archetype/action/expression IDs; it flags timeline gaps and unsupported presets as warnings. Its public catalog is regression-tested against the actual character rig so the accepted IDs do not silently drift. `scripts/validate_storyboard.mjs` provides a useful CLI, and both existing example storyboards are validated in tests.
3. **Made direct engine loading defensive.** `Engine.loadStoryboard()` now rejects invalid timing, overlaps, and missing scenes before replacing the current story. `seekToFrame()` handles non-finite and out-of-range frame numbers by clamping to the valid timeline.
4. **Added beat-relative actor performance cues.** `actors[].performance[]` lets a storyboard author time position, action, eye state, expression, mouth, and action blend duration within a beat. Cue state persists until the next keyframe; `elapsed` carries an action's phase across a shot cut. The rig now has a real horizontal sleep pose, a continuous lie-to-rise wake animation, and a half-lidded `sleepy` eye state. `storyboards/waking_with_barely_open_eyes.json` demonstrates the exact sort of detail that the old action-only API could not describe.
5. **Reworked the frame exporter’s production contract.** It now preflights storyboard JSON before launching Chromium, validates frame/chunk arguments, waits for the runtime, removes wall-clock CSS transitions from captures, detects browser exceptions, writes a per-range render manifest (including a storyboard SHA-256), guarantees browser cleanup, and can optionally encode a complete MP4 with FFmpeg using argument-safe process invocation.
6. **Fixed the JavaScript syntax-check gap.** The former shell command expanded several paths after `node --check`; Node checked only the first script. The new check runner explicitly checks every JS module and the exporter/validator. Automated Node tests cover schema failures, cue timing, catalog drift, and all three repository storyboards.

## Known limitations / next high-value work

- I could not do a real Chromium screenshot/render verification in this environment: the Playwright browser download host is unreachable here, and no system Chromium/Firefox binary is installed. Syntax checks, Node tests, the CLI validator, and exporter help/preflight paths do run successfully; the final GPU/WebGL appearance still needs a browser run.
- `engine.js` mixes the story director, renderer state, UI controls, subtitle timing, and custom storyboard evaluator. Next, separate story evaluation from rendering and DOM updates, then add a deterministic frame-level test harness.
- The custom beat renderer silently chooses the first beat for timeline gaps and shares mutable global actor/scene state. A later improvement should define explicit gap policy, storyboard replacement/reset behavior, and actor-pool lifecycle, with scene-boundary regression renders.
- Actor actions/archetypes are free-form strings at the JSON boundary. A generated catalog/API should become the source of truth for editor UI, docs, and validation to catch typos before rendering.
- Quality claims in the director documents are aspirations, not validated invariants yet. Visual regression checks should cover face/headroom, subtitle-safe regions, prop contact, and shot changes before calling an output production-ready.

## Local verification

- `npm run check` — passes; checks 9 JavaScript files.
- `npm test` — passes; 7 tests.
- `npm run validate:storyboards` — all three supplied storyboard JSON files pass.
- Full browser export — not verified here because the Chromium download is blocked in this environment.
- **Immediate video request:** rendered `output/watch-stopped-bullet.mp4` from the repository's actual TTS and word timings with a new CPU-illustrated short render path (`scripts/render_watch_short.py`). It was encoded as 720×1280 H.264/AAC, 24 fps, 29.141s; selected output frames were inspected. This proves the narrated deliverable exists, but it is a separate, bespoke 2D render—not proof that the existing Three.js framework now meets the requested reference quality. See `VIDEO_RENDER.md` for how to regenerate it.
