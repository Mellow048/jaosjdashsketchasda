# One-Shot Declarative Storyboard API (`window.Engine.loadStoryboard`)

Any AI agent can now **one-shot** both Zack D. Films-style explainers and Zelva-style multi-actor action Shorts without modifying engine JS—just pass one JSON spec to `window.Engine.loadStoryboard(spec)` or run:

```bash
node playwright_export_example.mjs --aspect=9:16 --storyboard=example_zelva_storyboard.json --audio=narration.mp3
```

## Available Built-In Catalog
- **Scene Presets (`scenes.<id>.preset`)**: `hallway`, `classroom`, `beach`, `underwater`, `auditorium`, plus full custom scenes (`bedroom`, `atelier`, `street`, `childhood_wall`, `art_lab`, `observatory`).
- **Actor Pool (`beats[].actors[]`)**: Unlimited (20+ simultaneous actors).
- **Archetypes (`archetype`)**: `ref_guy`, `detective`, `artist`, `aunt`, `aunt_young`, `uncle`, `vendor`, `expert`, `principal` (`broad_hero`), `student_boy` (`child`), `student_girl` (`child`), `police_chief` (`stocky`), `girlfriend`.
- **Actions (`action`)**: `idle`, `walk`, `run`, `jump`, `crouch_reach`, `hold_painting`, `walk_hold`, `point_desk`, `hang_painting`, `inspect_magnifier`, `trade_coins`, `admire_painting`, `hands_up`, `sit_chair`, `kneel_hostage`, `swim`, `pull_rope`, `cheer`, `hold_prop`.
- **Expressions (`expr`)**: `neutral`, `happy` (flowers), `sad` (falling tears), `shock` (`:O` + shock lines), `angry_vein` (`#` vein), `angry_steam` (ear steam).
- **Environmental FX (`fx`)**: `none`, `ocean_waves`, `underwater`.

## Motion & Detail Channels (handled by `js/motion_director.js`)

Per **beat**:
- `camera` — `from/to/lookFrom/lookTo/fovFrom/fovTo`. Beats over 1.9s are
  auto-cut into purposeful shots; no slow zooms.
- `shots[]` — optional manual cut list: `{ at: seconds, camera: {...} }`.
- `highlight` — the hero word; gets an anticipatory cut (−0.35s) and a 3.2° fov punch.

Per **actor**:
- `from` / `to` — walks are generated automatically; distance-locked gait, no
  gliding, no teleporting, corrected across beats and actor re-ordering.
- `eyes` — `neutral | blink | wide | squint | half | closed`, or an array of
  `{ at, state }`. Narration keywords (`eyes`, `wake`, `asleep`, `blink`,
  `squint`, …) also trigger cues automatically, 0.12s before the word.
- `speaks` — `true` to lip-sync to `wordTimings` (narration is voice-over, so the
  default is a closed mouth).

Identity is `scene | archetype | occurrence` — re-ordering `actors` never moves a
character. Run `npm test` and `npm run audit` before shipping.
