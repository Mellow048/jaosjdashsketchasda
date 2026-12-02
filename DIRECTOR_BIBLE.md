# Procedural 2.5D Sketch Engine — Director's Bible & Quality Rules

This document is the authoritative production guide for any AI agent or human creator producing YouTube Shorts / Reels / documentary explainers with the **Procedural 2.5D Sketch Engine**. Follow every rule below strictly so every generated short matches or exceeds top-tier retention standards (Zack D. Films / Zelva style).

---

## 1. HARD BANS (Zero Tolerance)

1. **BAN Boring Slow Linear Zooms (Retention Killers)**
   - **NEVER** let a camera sit on a flat slow `lerp` zoom-in or zoom-out across a 3–6 second beat.
   - **INSTEAD**: Use purposeful documentary camera language — orbital parallax sweeps, low-angle hero push-ins, crisp angle cuts between wide two-shots and tight macro reveals, dramatic snap-zooms on plot twists, and motion-matched tracking shots that follow character momentum.

2. **BAN Floating / Ghost Objects (The "Who Is Holding It?" Rule)**
   - **NEVER** animate a prop hovering, rotating, or sliding in midair by itself (no floating magnifying glasses, no floating coins, no paintings gliding off a table before a hand touches them).
   - **RULE**: Every moving object MUST either:
     - Be physically gripped by an articulated character's 5-finger hand (e.g., `inspect_magnifier`, `trade_coins`, `hold_painting`, `walk_hold`), OR
     - Obey gravity and physical contact (e.g., a newspaper wrap peeling off and fluttering down onto the floor — NEVER instantly vanishing via opacity fade).

3. **BAN Phasing & Clipping**
   - Hands must NEVER phase through the middle of a painting canvas — grip the **outer wooden frame edges** (`gripMode: 1`) with clean depth separation.
   - Paintings must NEVER phase through knees or tables during kneel/lift transitions — lock painting world coordinates 1-to-1 with the character's rise curve.
   - Characters must NEVER walk through closed doors or walls — swing hinged doors **wide outward** BEFORE the character reaches the threshold.
   - Props in scaled scenes (e.g., `1.85x` London street) must be checked in **world coordinates** so characters never spawn inside chalkboards, easels, or furniture.

4. **BAN Static "Believe Me Bro" Mannequins**
   - Narration is the manga; the animation is the studio adapting it.
   - **NEVER** leave a character standing frozen while the narrator describes an action. If the narrator says *"bought it from a street vendor"*, show Uncle actively holding up and inspecting the painting while the Vendor holds out coins and nods. If the narrator says *"experts found the evidence"*, show the Expert leaning forward with a magnifying glass IN HER HAND sweeping across the painting.

5. **BAN Cropped Heads, Flat 90° Side Profiles, & Accidental Black Back-Views**
   - Always frame characters with generous headroom above their hair and room for subtitles below their waist.
   - Favor **Front (`±28°`)** and **3/4 Front (`28°..128°`)** angles. Never force ugly flat 90° side profiles, and verify forward vectors relative to the camera so a walking character never accidentally snaps to `back` view mid-stride.

6. **BAN Generic Unchanging Faces & Duplicate Subtitle Words**
   - Characters must react emotionally to story twists (`:O` shock on discovering `"Picasso"` or `$25,000,000`, warm smiles on happy memories, tears on sad beats).
   - Audit `NARRATOR_SCRIPT` word arrays so no word is ever duplicated on screen.


7. **BAN Static Hooks & >2-Second Still Frames**
   - Every opening hook and still-frame beat MUST cut to a fresh camera angle or visual subject **at least every 2.0 seconds** so retention never drops.
8. **1-Word Kinetic Subtitles Only**
   - Render captions **1 spoken word at a time** (bold uppercase, crisp dark outline, pop animation, hero-word gold highlight) updated cleanly via `textContent` so subtitles change on every beat and never glitch.
9. **Minecraft-Shader Realistic Lighting + Skybox (Keeping Hand-Drawn Sketch Style)**
   - Combine 12-FPS boiling-line graphite strokes with `MeshStandardMaterial` paper-textured occluders, `PCFSoftShadowMap` directional sunlight, `HemisphereLight` sky bounce, volumetric golden sunbeams, and a procedural golden-hour 3D skybox dome.

---

10. **BAN Teleports & Furniture Glides (measured, not eyeballed)**
   - A character may never change position between two 24fps frames by more than
     **0.42u**, and may never translate while the rig plays a parked pose.
   - Every `from → to` travel is walked with a distance-locked gait cycle. All of
     this is enforced by `js/motion_director.js`; see `MOTION_SYSTEM.md`.
11. **BAN Shots Longer Than 2.0s**
   - Every beat longer than 1.9s is cut into multiple framings (establishing →
     tight insert → low reverse), with the cut pulled 0.35s ahead of the hero word.
   - `npm run audit` fails the build on any uncut beat or static push.

## 2. WHAT WORKS BEST (Creator Preferences & Signature Style)

- **12-FPS Boiling Line Graphite Aesthetic**: Warm `#f4f4f0` paper, multi-pass graphite strokes, deterministic 12-FPS vertex jitter, and hidden-line removal (opaque paper-textured depth occluders — zero X-ray wireframe bleed).
- **Organic Paint-Drop Color Splash**: Start negative/mystery hooks in moody monochrome graphite, then drop a falling paint droplet that splashes into **watercolor-textured** color on the exact reveal word (keeping the sketchy, wiggly hand-drawn linework intact — never flat/bland vector fills).
- **Distinct Character Silhouettes (Male & Female)**:
  - Female characters (`gender: 'female'`) MUST look unmistakably female (tapered oval jawline, arched brows, winged eyelashes, soft lips, tailored hairstyles like `silver_bob`, `shoulder_brown`, `ponytail`, narrower shoulders, tapered waist, optional A-line skirt) — never a reskinned male rig.
  - Male archetypes support distinct silhouettes (`ref_guy` groomed beard + striped shirt + emerald jacket, `uncle` bald 1940s suit, `vendor` British flat cap + tweed jacket).
- **Reusable Expression Templates with Built-In Anime/Sketch VFX** (`window.Engine.setExpression(id)`):
  - `neutral`: Expressive baseline with live lip-sync and periodic blinking.
  - `happy`: Curved joyful eyes, bright grin, and **minimal floating pastel flowers & sparkles**.
  - `sad`: Drooping inner brows, glistening eyes, quivering frown, and **animated falling blue teardrops**.
  - `shock`: Wide eyes with pinprick pupils, bold **`:O`** open mouth, **radial comic shock lines**, and sweat drop.
  - `angry_vein`: Furrowed V-brows, red face blush, gritted teeth, and **pulsing anime `#` anger vein** on the temple.
  - `angry_steam`: Deep red flushed face, fierce glare, and **twin animated steam puffs** blowing out from both ears.
- **100% Deterministic Headless Playwright Export**:
  - Every visual change, boiling frame, expression VFX, and physics motion MUST be a pure function of `(frameNumber / fps)` via `window.Engine.seekToFrame(n)` with zero external `.png`/`.gltf` dependencies.

---

### The gate is executable, not aspirational

```bash
npm test        # motion-director unit tests
npm run audit   # continuity / cuts / detail coverage for every storyboard
```

Both run in CI as the `Motion & Retention Gate`; no render chunk starts until
they pass. If a human says "the narrator describes something the video skipped",
the fix is a new rule inside `js/motion_director.js`, not a hand-patched scene.

## 3. PRE-DELIVERY SELF-AUDIT CHECKLIST

Before shipping any short built on this framework, verify:
- [ ] Every scene has active character motion matching the narration beat.
- [ ] Zero floating props (every tool, coin, and painting is physically held or obeys gravity).
- [ ] Zero boring slow zooms (every shot uses purposeful framing, parallax, or crisp cuts).
- [ ] Heads are never cropped off the top of the viewport; subtitles never collide with faces.
- [ ] Female and male characters use distinct gender-appropriate anatomy and hairstyles.
- [ ] Shocking / emotional beats trigger the matching expression template (`shock`, `happy`, `sad`, `angry_vein`, `angry_steam`).
- [ ] All 6 JS modules pass `node --check` and the bundled HTML passes validation cleanly.
