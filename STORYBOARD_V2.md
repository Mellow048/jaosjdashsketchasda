# Storyboard v2 — one declarative spec, audited before it renders

`"version": 2` storyboards are compiled by `js/story_compiler.js` into continuous tracks
(camera, actors, doors, props, captions) and rendered by `js/story_director.js` from **one spec**.
Actor motion and camera handoffs remain continuous by default; an authored `fade` or motivated
`cut` is allowed when the story needs it (the current audit permits at most one cut). Before anything renders, the compiled model is measured
frame by frame and refused when it breaks a continuity rule. “One-shot” means one complete JSON
spec/load, not one unbroken camera take. For the agent's prompt-to-storyboard planning method, see
`AGENT_STORYTELLING_PLAYBOOK.md`.

Legacy storyboards (no `version`) still use the v1 per-beat renderer — see `ONE_SHOT_SCHEMA.md`.

---

## 1. The loop an agent must follow

Use `AGENT_STORYTELLING_PLAYBOOK.md` to plan the story contract, geography, beat intent, and camera jobs before encoding the spec.

```bash
# 1. write storyboards/<name>.json  (start from storyboards/hallway_door.json)
# 2. measure it — no browser needed
node scripts/audit_storyboard.mjs storyboards/<name>.json --plan
# 3. fix every [BAN] (and the [WARN]s worth fixing), re-run until it says PASS
# 4. render sample frames and LOOK at them
node playwright_export_example.mjs --aspect=9:16 --storyboard=storyboards/<name>.json --chunk=0 --chunks=6 --outDir=./frames_out
# or, in a page: Engine.loadStoryboard(spec) then Engine.selfReview() and read the contact sheet
```

`Engine.loadStoryboard(spec)` **refuses** a v2 storyboard that has a banned violation. That is the
point: a broken short never reaches a viewer. `npm run audit` runs the same audit over every
storyboard in the repo and is a required CI check.

---

## 2. Coordinates and sets

* Every position is **set-local**: `x` across the room, `y` up, `z` along it. `+z` is the entry
  side, `-z` the exit side. Sets are chained along `-z` in the order the beats first use them, and
  two neighbouring room sets are joined by a doorway at `x = 0`.
* A point is `[x, z]`, `[x, y, z]` or `{ "set": "hall", "x": 0, "z": 12 }`.

```json
"sets": {
  "hall": {
    "label": "Hallway",
    "room": { "size": [13, 9.5, 34], "wall": "#3e628c", "floor": "#3b4d63", "ceiling": "#2c3c52", "sunbeam": false },
    "extras": [ { "archetype": "student_boy", "x": 3.9, "z": 10.5, "mode": "patrol", "expr": "happy" } ],
    "extraActions": ["inspect_magnifier", "point_desk"],
    "props": [ { "type": "locker", "at": [-5.85, 0, -14] }, { "type": "clock", "at": [0, 0, 16.7], "rot": 180 } ]
  },
  "room": { "label": "Classroom", "room": { "size": [24, 9.5, 22] }, "extras": 2, "door": { "width": 3.4, "leafColor": "#8a6f5a" } }
}
```

| key | meaning |
|---|---|
| `room` | custom room: `size [w, h, d]`, `wall` / `floor` / `ceiling` colours, `sunbeam` (default off) |
| `preset` | one of `hallway classroom beach underwater auditorium` (no door leaf) |
| *(neither)* | a built-in engine scene: `bedroom atelier street childhood_wall art_lab observatory` (islands: no door) |
| `props` | static furniture, set-local `at`, plus `rot` (deg), `scale`, `color`, `id`; stack with `{ "on": "<propId>", "offset": [dx, dz] }` |
| `extras` | background actors: a count (random placement, kept clear of cast and camera paths) or a list of `{ archetype, x, z, forward, mode, action, expr }` |
| `extraActions` / `extraMood` | what random extras do / how they feel |
| `door` | `false` = open archway between two rooms, `true` = force a leaf, or `{ width, leafColor }` |
| `fx` | `none`, `ocean_waves`, `underwater` |

At least one set must be a custom `room`, and the world needs 3+ distinct prop types — a short made
only of presets reads as a template.

**Prop types** (footprint is solid unless noted): `desk chair table round_table bed hospital_bed sofa
bench shelf locker cabinet counter wardrobe fridge stove sink toilet bathtub piano safe display_case
vending server_rack podium stage plant floor_lamp rug picture clock mirror window board screen sign
pillar arch stairs ladder tree bush rock fence car lamppost cone mailbox phone_booth dumpster barrier
boat tent campfire gravestone fountain statue buoy beach_umbrella towel surfboard ball flag market_stall
cart well antenna satellite_dish solar_panel tripod spotlight speaker mic_stand easel crate barrel
box_stack gurney laptop books papers briefcase bag bottle cup tray trophy cash key phone letter
clipboard box camera globe telescope microscope weights hoop drum guitar`.

---

## 3. Cast and beats

```json
"cast": {
  "principal": { "archetype": "principal", "start": { "set": "hall", "x": 0, "z": 12 }, "forward": [0, 0, -1] },
  "shooter":   { "archetype": "shooter",   "start": { "set": "room", "x": -0.6, "z": -6 }, "forward": [0.258, 0, 0.966] }
},
"beats": [
  { "start": 0, "end": 2, "set": "hall", "label": "Hallway Walk", "mood": "neutral",
    "words": ["THE", "PRINCIPAL", "WALKS"],
    "actors": [ { "id": "principal", "action": "walk", "to": { "set": "hall", "x": 0, "z": 6.3 } } ] },
  { "start": 10, "end": 14, "set": "room", "mood": "fear",
    "words": ["AND", "THEN", "HE", "FINDS", "A", "SHOOTER"], "highlight": "SHOOTER",
    "camera": [ { "move": "track", "subject": "principal", "azimuth": 0, "size": "medium", "dur": 1.7 },
                { "move": "whip",  "subject": "shooter", "size": "full" } ],
    "reveal": { "word": "SHOOTER", "lead": 0.45, "camera": { "size": "full", "sizeTo": "medium", "azimuth": 30, "azimuthTo": 26, "fov": 44, "fovTo": 34 } },
    "actors": [ { "id": "principal", "action": "walk", "to": { "set": "room", "x": 0.9, "z": 8.6 }, "arriveAt": 11.5, "actionAfter": "hands_up", "exprAfter": "shock", "exprAt": 11.2 },
                { "id": "shooter", "action": "aim_pistol", "expr": "angry_vein" } ] }
]
```

**Cast**: `archetype`, optional `build` (`child`, `broad_hero`, `stocky`), `start`, `forward [x, z]`.
An actor that is not mentioned in a beat simply keeps doing what it was doing, where it was.

**Beat**: `start`, `end`, `set`, `label`, `mood` (`neutral sadness fear positive`), captions
(`words`, or `narration` / `text`, or exact `wordTimings`), `highlight` (the hero word),
`camera`, `reveal`, `focus` (default subject), `actors`, `props`, `door`, `fx`, `speedLines`,
`flashAt`, `impactAt` / `impactScreen`, `broll` / `brollLabel`, `speaker`, `valuation` / `valuationFrom` / `valuationTo`.
`impactAt` is an absolute time in seconds and `impactScreen` is normalized `[x, y]` (default `[0.52, 0.44]`); `broll` selects the existing rendered cutaway overlay for that beat, while `"scene"` or omission keeps the main scene visible.

`wordTimings` is `[ { "word", "start", "end" } ]` in **absolute seconds**: use it to pin the
captions to a recorded voice track. The hero word's `start` is also the reveal time, so keep it
where the voice says it. A caption stays on screen until the next word starts.

**Beat actor**: `id`, `action`, `to` (and `from`, `via`), `arriveAt` + `actionAfter` / `actionAt`
(walk, then do something on arrival), `expr` / `exprAfter` / `exprAt`, `forward`, `blendDur`,
`mouth`, `fireAt`. A "parked" action (`hands_up`, `kneel_hostage`, `aim_pistol`, …) on a moving
path is a violation: walk first, then act. Moving character poses and animated expressions redraw at the storyboard FPS; the graphite boil remains intentionally 12 FPS.

**Dynamic props** (`beats[].props` or top-level `props`) are gripped, resting or falling — never
faded: `{ "id", "type", "heldBy", "hand": "L" | "R" }`, `{ "id", "type", "on": "<propId>" | "floor", "at" }`,
`{ "id", "type", "drop": { "from", "to", "at", "dur", "arc" } }`. A held prop needs a gripping action.

**Doors** open and close automatically around real crossings. Override with
`"door": [{ "openAt": 5.2, "closeAt": 9.0 }]` (absolute) or `{ "open": 0.4, "close": 3 }` (beat-relative).

**Colour splash**: the film starts in graphite and turns to colour 0.22 s before the first hero
word. Override with top-level `"splashAt": <seconds>`.

---

## 4. Camera

```json
"camera": { "move": "orbit", "subject": "principal", "azimuth": -30, "azimuthTo": 30, "elevation": 6, "elevationTo": 11, "size": "full", "sizeTo": "medium", "fov": 44, "fovTo": 38, "blend": 0.9 }
```

* `subject`: a cast id, a point `{ "set", "x", "z", "h" }`, `"prop:<id>"`, or a set id.
* `azimuth` is measured from the subject's facing: `0` = straight in front, `±30` = 3/4 front,
  `±90` = profile (banned over 0.5 s), `180` = behind (banned over 0.5 s). `elevation` is degrees
  above the subject's centre (negative = low hero angle).
* `size` = how much of the frame height the subject fills: `wide 0.40`, `full 0.58`, `medium 0.92`,
  `close 1.45`. `fov` is the vertical field of view.
* `azimuthTo` / `elevationTo` / `sizeTo` / `fovTo` are the values at the end of the shot; `blend`
  is how long the camera takes to arrive from the previous shot's live pose (that is what makes
  the film one take); `dur` / `at` place a shot inside a beat when `camera` is a list.
* `headroom` (default `0.06`) is the fraction of the frame height kept above the subject's head.
  Raise it when a taller actor stands behind the subject; the `hold` that follows a reveal keeps
  the reveal's value. `ease` overrides the move's easing (`inout`, `out`, `outExpo`, `in`,
  `linear`).
* `reveal.camera` may override `size` / `fov` freely — a snap zoom does not have to push in: a
  fast pull-back to `wide` is a reveal too (it is how `surprise_party.json` shows the whole room).
* `camera: "auto"` (or omitted) lets the planner choose; a beat longer than 2.6 s is split into
  several moves.

| move | what it does |
|---|---|
| `track` | follows a moving subject, drifting 6°→26° |
| `orbit` | arcs −38°→34° around the subject |
| `push` | dollies in from full to medium on a slight arc |
| `low_hero` | drops below eye level, 3°→−9° |
| `crane` | starts high (26°) and comes down to a full shot |
| `whip` | fast pan to another subject; lands exactly where the next shot starts |
| `snap_zoom` | punch-in (full → medium, fov 44 → 33); scheduled to end 0.3–0.6 s before the hero word |
| `hold` | slow 4° drift on the framed subject |
| `through_door` | the camera travels through the doorway into the next set (automatic on a set change) |
| `cut` | the only cut; the audit allows one per short |
| `linear` | `from` / `to` / `lookFrom` / `lookTo` / `fovFrom` / `fovTo` (v1-style path) |

The camera stays inside its set and out of furniture, and when it looks back through a doorway it
is placed on the subject→door line so the wall and lintel never hide the subject.

---

## 5. What the audit measures (`scripts/audit_storyboard.mjs`)

Every frame is sampled: camera step and rotation, actor steps, sight lines from the lens to the
subject, projected head position, view angle of every framed actor, door state at crossings.

**Banned** (the storyboard is refused):

| code | meaning | usual fix |
|---|---|---|
| `MISSING_IDEA` | no `idea.premise` + `idea.signature` | write the idea block |
| `TEMPLATE_REUSE` | no custom room set, or a signature reused by another storyboard | build a real room |
| `EMPTY_WORLD` | at a sampled time, a room set has fewer than the required extras, no cast actor present, and fewer than 3 dressing props | add motivated extras, put an actor in the set, or furnish it; do not add arbitrary background activity just to silence the gate |
| `CUT` | more than one cut, or a jump > 5 u / 45° / 14° fov in a frame | use a move; let a whip land on the next shot |
| `TELEPORT` | an actor moves > 0.42 u in one frame | give the walk enough time |
| `PARKED_SLIDE` | a parked pose is sliding | walk first, then act (`arriveAt` + `actionAfter`) |
| `STILL_SPAN` | nothing moves for more than 2 s | add motion or a new move |
| `HOOK_GAP` | more than 2 s without a change in the first 6 s, or nothing moving in the first 0.5 s | shorter shots in the hook |
| `LINEAR_ZOOM` | a flat push longer than 3 s | orbit, crane, snap zoom |
| `BACK_VIEW` / `FLAT_PROFILE` | a framed actor is seen from behind (>128°) or in profile (78–102°) for more than 0.5 s | change the camera azimuth or the actor's `forward` |
| `HEAD_CROP` / `SUBTITLE_OVER_FACE` | head cut by the frame for 0.25 s+, or face in the caption zone | bigger `size`, more headroom |
| `OCCLUDED` / `DOOR_BLOCKS_VIEW` | the subject is hidden by furniture, a wall or a closed door for 0.2 s+ | move the prop or the action; let the door open earlier |
| `CAMERA_CLIP` / `CAMERA_THROUGH_DOOR` | the lens passes through a prop, or through a door that is not open | move the prop, change the azimuth |
| `CLIP` | an actor's path crosses furniture or a wall | move the prop or the path |
| `DOOR_LATE` / `DOOR_CLIP` | a door is not open in time, or swings into an actor | `door.openAt` earlier |
| `DOOR_CLOSE_LATE` | a manually scheduled door starts closing more than 1.25 s after the last cast/camera crossing, making the distant leaf swing read as unrelated | time `door.closeAt` shortly after the last crossing; include the camera crossing, not only the actors |
| `GHOST_PROP` / `FLOATING_PROP` / `LOOSE_GRIP` / `PROP_UNATTENDED` | a prop fades, floats, is held by an open hand, or is left in mid-air | grip it, rest it, or drop it |
| `FACE_FLAT` | the framed face does not react to the reveal | `expr` / `exprAfter` on the reveal |
| `DUPLICATE_WORD` | the same caption word twice in a row | fix the narration |
| `REVEAL_LATE` | the payoff is not framed 0.3–0.6 s before the hero word | move the word later or the shot earlier |
| `UNKNOWN_SET` / `UNKNOWN_ACTOR` / `UNKNOWN_PROP` | a name that does not exist | check the catalog |

**Warnings**: `HOOK_TOO_FAST` (hook changes faster than every 1.3 s), `REVEAL_EARLY`, `OVERSPEED`,
`OUT_OF_BOUNDS` (built-in sets only), `WORD_TOO_FAST`, `THIN_WORLD` (fewer than 3 prop types),
`HIGHLIGHT_NOT_FOUND`, `REPEAT_WORD`, `SUBJECT_MONOTONY` (one actor is the camera subject for at least 62% of a multi-beat/multi-set storyboard; different moves on the same target are not automatically new visual coverage), `WORD_TIMING_ESTIMATED` (one or more captioned beats lack exact `wordTimings` and use estimated spacing), `NO_EXIT` (a preset with no door: the next set change is a
cut), `WHIP_WIDE` (a whip wider than 135°), plus `[FIXED]` notes for things the compiler repaired
(e.g. it set a reaction face).

```bash
node scripts/audit_storyboard.mjs storyboards/hallway_door.json [--plan] [--json]
node scripts/audit_storyboard.mjs --all          # every storyboards/*.json + example_zelva_storyboard.json
node scripts/audit_storyboard.mjs --all --v1     # also gate legacy v1 specs (migration)
```

Exit code 1 when a gated storyboard has a ban or does not compile. Legacy v1 specs are audited for
information only. A storyboard that throws is always a failure — never a silent pass.

---

## 6. Engine API

| call | result |
|---|---|
| `Engine.loadStoryboard(spec, { strict })` | v2: compile → audit → refuse on bans (unless `strict: false`) → render. v1: legacy renderer. Returns `true` / `false`; `Engine.lastError` holds the report of a refusal |
| `Engine.auditStoryboard(spec)` | the measured report (score, violations, plan) without rendering |
| `Engine.getAudit()` | the report of the last load |
| `Engine.selfReview({ step, maxFrames, width, columns, images })` | `{ audit, frames, findings, sheet }` — renders sample frames, measures the live picture (headroom, view label, caption zone, idle actors) and returns a contact sheet (`sheet` is a data URL) to look at |
| `Engine.getStage()` | `{ camera, scene, renderer, config, storyDirector }` |
| `Engine.resetToDefaultStory()` | dispose the storyboard and put the built-in stage back exactly as it was |

`selfReview()` findings are per-frame live checks: `HEAD_CROP`, `SUBTITLE_OVER_FACE`, `BACK_VIEW`,
`IDLE_ON_SCREEN`. They are the last line of defence — the audit works on the plan, the review on
the pixels. In the plan audit, a named `actor`/`face` shot checks headroom for its focus actor;
point/group shots still check every visible cast member. A `reach_door` action is intentional
hand-to-handle contact (not a body collision), and fade transitions ignore transient occlusion. Animated doors
turn a visible lever before the leaf swings, so a `reach_door` beat reads as handle contact.

---

## 7. Worked example

`storyboards/hallway_door.json` — 17 s, six beats, hall → classroom: the principal walks the hall
(track, low hero, orbit), the camera goes through the door and looks back at him (`through_door`),
he steps in with his hands up, a whip lands on the shooter, a snap zoom hits the word `SHOOTER`,
then a two-shot and a snap zoom on the hostage. It scores 100/100 with no cuts.

`storyboards/surprise_party.json` — 12.2 s, five beats, front yard → entry hall → waiting room:
a moving rear approach establishes the flowered yard and facade, a side-angle insert holds Mia and
the front-door handle together, and a fade carries us indoors. Mia reaches the second door; the
camera scouts the quiet room and its hidden friends, then returns to her before the ensemble reveal.
The group owns “EVERYONE SHOUTS”; a snap lands on Mia's shocked face with `SURPRISE`, followed by
an unobstructed wide group reaction. The storyboard scores 100/100 with no bans or warnings and
no cuts. Its voice track is `audio/surprise_party.mp3`; captions use `wordTimings`.
