# Motion Director — the narration ⇄ picture contract

`js/motion_director.js` is the layer that stops the engine from producing the two
failures that made previous passes read as slop:

| Failure | What it looked like | Where it came from |
|---|---|---|
| **Furniture glide** | "It just goes point A to B without motion to go to point B." | `renderCustomStoryboardFrame` lerped `actor.from → actor.to` over the beat while the rig kept playing `idle`. |
| **Teleport** | A character vanishes from one side of the set and reappears on the other. | The engine dropped the actor at the new beat's `from`, and actors were identified by **array index**, so re-ordering the `actors` list moved a person. |
| **Slow-zoom wall** | 2.8s push on one framing — retention death. | One `smoothstep` camera move per beat, no cuts. |
| **Ignored narration** | Narrator says "eyes barely open", the face never changes. | `eyeState` was hard-coded to `shock ? 'wide' : 'neutral'`. |

All four are now fixed **at the framework level**, so every existing storyboard
improves without being re-authored.

---

## 1. Locomotion — characters travel, they do not slide

`MotionDirector.prepare(sb)` walks the storyboard once and builds one continuous
**track per character**, then `sampleActor(beat, ai, t)` is a pure lookup.

* Identity is `scene | archetype | occurrence` — **never** the array index.
* If a beat's `from` is not where the character actually ended up, a
  **corrective walk** is inserted at the start of the beat (capped at
  `catchUpMin × 4`). Nothing ever snaps.
* Travel window = `max(beat length, distance / maxRun)`. A character that cannot
  physically reach a mark in the time available **arrives late and finishes the
  walk into the next beat** instead of teleporting.
* The gait phase is advanced by **distance travelled**, not by wall-clock
  (`phase += clamp(speed/stride, minCycle, maxCycle) · dt`), so feet never skate.
  The rig receives `animTime = phase / 6.4` — exactly the clock
  `HumanAnimations.walk()` expects.
* `gait` flips `walk → run` above `runPeak`.
* A locomotion pose with no ground travel is parked (`walk` in place → `idle`).
* Authored special poses (`hands_up`, `aim_pistol`, `hold_watch`, …) keep their
  pose **and still travel** — the director only overrides parked/idle rigs.

## 2. Shots — hard cuts instead of slow zooms

`sampleCamera(beat, t)` subdivides any beat longer than `maxShot` (1.9s) into
shots, cycling three framings derived from the authored `beat.camera`:
`0` establishing push → `1` tight insert on the subject → `2` low reverse angle
with lateral parallax. Cuts are **hard** (no interpolation across the boundary),
re-boil the linework, and whip-roll for one frame.

Two retention devices ride on top:

* **Anticipation:** the nearest cut is pulled to `highlightWord − 0.35s`, so the
  new framing lands *before* the narrator says the word (Zelva's 0.5s lead rule).
* **Hero-word punch:** `fov` snaps in 3.2° on the highlight word and decays over
  0.2s.

Everything is a function of `t` — `seekToFrame(n)` remains pixel-identical.

## 3. Detail cues — narration drives the face

`eyeState` is no longer hard-coded. `sampleActor(...).eyes` resolves, in order:

1. `actor.eyes` — a string, or `[{ at: 1.2, state: 'half' }]` (seconds into the beat);
2. **narration keywords** — `eyes / wake / waking / asleep / blink / squint …`
   fire **0.12s before** the spoken word;
3. deterministic idle blinks every ~3.3s so a held close-up is never dead;
4. `wide` on `shock`.

The rig supports `neutral / blink / wide / squint / half / closed`; `half` and
`closed` draw a heavy-lidded eye (this is the "eyes barely open" beat that used
to be impossible to play).

**Lip-sync is opt-in.** Narration is voice-over, so actors keep their mouths shut
unless the storyboard marks `speaks: true`; then the mouth follows
`wordTimings` visemes instead of a 7Hz toggle.

---

## 4. The gate (why this cannot regress)

```bash
npm test     # 21 unit tests on the layer
npm run audit   # every storyboards/*.json
```

`scripts/audit_storyboard.mjs` measures the render, not the intention:

```
✓ continuity: max body displacement per frame = 0.350u (cap 0.42)
✓ zero furniture-glide frames: 0
✓ longest shot without a cut = 1.83s (cap 2)
✓ narration details with a visible cue: all covered
```

Before this layer, the same storyboard measured:

```
max per-frame displacement 4.75u   ·   furniture-glide frames: 52
```

It exits non-zero on any unresolved error and is wired into CI as the
`Motion & Retention Gate` job, which every render chunk depends on — a slop
render cannot reach the stitcher.

Audit codes: `TELEPORT`, `GLIDE`, `WALK_IN_PLACE`, `OVERSPEED`, `DEAD_BEAT`,
`SLOW_ZOOM`, `NO_CUTS`, `CUTS_AUTO`, `EYE_CUE_AUTO`, `DUP_WORD`, `DEAD_AIR`,
`NO_WORD_TIMINGS`. Issues the director resolves automatically are tagged
`[auto]`; anything untagged blocks delivery.

## 5. Framing — no cropped heads, no dives into the set

Shots used to be framed by hand, and a hand-written camera can point at the
floor, sit inside a desk, or slice the top of a head off — all of which
survived two CI renders before anyone noticed.

Two rules now hold:

* **Variety comes from the lens, never from a new position.** Shot 1 of every
  beat is the authored push, shot 2 is the same camera point on a 0.78x lens
  (an insert can only *remove* what is in the way, so it can never end up
  inside a prop), shot 3 is a 7-degree counter-angle at the same radius.
* **The aim is solved, not guessed.** `fitLookY()` Newton-solves the look
  height so the top of the 5.85u sprite lands at ~70% of the frame, and
  single-actor beats ease the look target along the actor's own path so a
  walking character can never slide out of frame.

```
npm run probe                 # 150 ms: projects every head/feet into camera space
npm run probe -- <storyboard>
```

`scripts/probe_framing.mjs` exits non-zero if any shot pushes a head past the
frame edge, so this class of bug fails locally instead of after a 10-minute
render.

## 6. Authoring reference

```jsonc
{
  "start": 4.0, "end": 7.0,
  "camera": { "from": [...], "to": [...], "lookFrom": [...], "lookTo": [...],
              "fovFrom": 45, "fovTo": 42 },

  // optional: take manual control of the cut list (otherwise auto-planned)
  "shots": [
    { "at": 0.0, "camera": { "from": [2,1.2,4], "to": [1.4,1.4,3.4], "lookFrom": [0,2,0] } },
    { "at": 1.4, "camera": { "from": [0.4,2.6,1.2], "to": [0.5,2.5,1.0], "lookFrom": [0,2.4,0], "fovFrom": 34, "fovTo": 32 } }
  ],

  "actors": [{
    "archetype": "ref_guy",
    "from": [0,0,0], "to": [3.2,0,-1.5],   // travel is walked automatically
    "action": "idle",                        // becomes walk/run while moving
    "eyes": "half",                          // or [{ "at": 1.2, "state": "wide" }]
    "speaks": false
  }]
}
```

Rules of thumb:
* Let the director walk people; only set `from`/`to` to marks you actually want
  them to reach.
* Never re-order `actors` to "fix" a render — identity is per character now.
* Put the word you want the audience to feel in `highlight`; that is where the
  punch and the anticipatory cut land.
