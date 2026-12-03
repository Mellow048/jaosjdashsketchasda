/**
 * STORY COMPILER v2 — continuity-locked storyboards + measured audit.
 *
 * Pure JS (no THREE, no DOM) so the same code runs in the browser (window.StoryCompiler)
 * and in Node (module.exports) for the CLI gate and the agent self-review loop.
 *
 * Why this exists: the v1 renderer treated every beat as an island. Each beat lerped its own
 * camera from->to and its own actors from->to, so the picture CUT at every beat boundary,
 * actors TELEPORTED back to "from", and the only camera move anybody wrote was a slow linear
 * push. This compiler turns a storyboard into CONTINUOUS TRACKS:
 *
 *   - actors:   position/action/expression are continuous in time (a beat that does not
 *               mention an actor simply continues it). Movement is distance-driven, so feet
 *               never slide, and a parked pose can never translate (the engine walks instead).
 *   - camera:   one continuous pose function built from SHOTS. Every shot blends out of the
 *               previous shot's live pose, so the camera MOVES and never cuts. Set changes
 *               travel through a real doorway (through_door) instead of cutting.
 *   - doors:    scheduled from the actual crossing times, so a door is wide open before any
 *               actor or the camera reaches it.
 *   - props:    must be gripped (heldBy), resting on a surface (on), or falling (drop).
 *               Opacity fades are banned.
 *   - captions: one word at a time, no consecutive duplicates, reveal word timed against the
 *               picture (the payoff is framed 0.3-0.6 s before the word lands).
 *
 * The audit does not grade "vibes": it samples every frame and reports measured numbers.
 *
 * Storyboard v2 (see ONE_SHOT_SCHEMA.md):
 *   { version: 2, title, fps, duration, aspect: '9:16',
 *     idea: { premise, world, signature },
 *     sets:  { hall: { room: { size:[w,h,d], wall, floor, ceiling }, props:[{type,at,rot,color,scale,id}], extras: 3 }, ... },
 *     cast:  { principal: { archetype, start:{set,x,z}, forward:[x,y,z] }, ... },
 *     props: [ { id, type, heldBy, hand, on, at, drop:{from,to,at,dur,arc} } ],
 *     beats: [ { start, end, label, set, mood, words, highlight,
 *                camera: { move, subject, size, azimuth, azimuthTo, elevation, elevationTo, fov, fovTo, roll, lead, blend },
 *                actors: [ { id, action, to, from, via, forward, expr, exprAfter, exprAt, actionAfter, actionAt } ],
 *                reveal: { word, subject, lead }, door: { open, close } } ] }
 */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  if (root) root.StoryCompiler = api;
})(typeof window !== 'undefined' ? window : (typeof globalThis !== 'undefined' ? globalThis : null), function () {
  'use strict';

  const DEG = Math.PI / 180;

  // ---------------------------------------------------------------------------
  // MEASURED RULES — every number the audit uses lives here.
  // ---------------------------------------------------------------------------
  const RULES = {
    teleportPerFrame: 0.42,   // u an actor may move between two frames
    parkedSlideSpeed: 0.3,    // u/s above which a "parked" pose is sliding
    stillSpeed: 0.004,        // u/frame below which nothing is moving
    maxStillSeconds: 2.0,     // no frozen picture longer than this
    hookSeconds: 6.0,         // the hook window
    hookGapMin: 0.6,          // fast motivated reframes are welcome; the hook still must change...
    hookGapMax: 2.0,          // ...and at most this often
    maxCuts: 1,               // cuts are bannable; one is tolerated
    cutStep: 5.0,             // camera jump in one frame that counts as a cut
    cutRot: 45,               // degrees in one frame that count as a cut
    cutFov: 14,               // fov jump in one frame that counts as a cut
    linearZoomSeconds: 3.0,   // a flat push this long is a boring linear zoom
    revealLeadMin: 0.3,       // payoff framed this long before the word lands
    revealLeadMax: 0.6,
    doorSwing: 0.8,           // seconds for a door to swing
    doorLead: 0.45,           // door must start opening this long before a crossing
    doorOpenBy: 0.85,         // ...and be this open when the crossing happens
    doorClear: 1.4,           // actor must be this far from the leaf when it starts moving
    doorCloseLag: 1.25,       // flag a manual close scheduled much later than the last crossing
    cameraDoorClear: 2.2,     // a camera looking back through a doorway stays at least this far past it
    cameraDoorMaxY: 5.4,      // ...and below this height, so the lintel never cuts the subject's head
    cameraDoorBlend: 1.2,     // the doorway constraint fades out as the subject reaches the threshold
    whipMaxDeg: 135,          // a whip pan wider than this is disorienting
    headroom: 0.06,           // fraction of frame height kept above the head
    subtitleRoom: 0.24,       // fraction of frame height reserved for the caption
    sideSafe: 0.04,
    walkSpeed: 3.4,           // u/s cruise limit for the walk cycle
    runSpeed: 7.5,
    maxBackView: 0.5,         // seconds of back view tolerated for a framed actor
    maxFlatProfile: 0.5,      // seconds of 90-degree profile tolerated
    minWordSeconds: 0.12,
    minExtras: 1,
    minKitProps: 3,
    actorRadius: 0.45
  };

  const SEVERITY = {
    TELEPORT: 'ban', PARKED_SLIDE: 'ban', CUT: 'ban', STILL_SPAN: 'ban', HOOK_GAP: 'ban',
    LINEAR_ZOOM: 'ban', GHOST_PROP: 'ban', FLOATING_PROP: 'ban', LOOSE_GRIP: 'ban',
    PROP_UNATTENDED: 'ban', CLIP: 'ban', DOOR_LATE: 'ban', DOOR_CLIP: 'ban',
    CAMERA_THROUGH_DOOR: 'ban', CAMERA_CLIP: 'ban', BACK_VIEW: 'ban', FLAT_PROFILE: 'ban',
    HEAD_CROP: 'ban', SUBTITLE_OVER_FACE: 'ban', FACE_FLAT: 'ban', DUPLICATE_WORD: 'ban',
    TEMPLATE_REUSE: 'ban', MISSING_IDEA: 'ban', EMPTY_WORLD: 'ban', REVEAL_LATE: 'ban',
    UNKNOWN_SET: 'ban', UNKNOWN_ACTOR: 'ban', UNKNOWN_PROP: 'ban', OCCLUDED: 'ban', DOOR_BLOCKS_VIEW: 'ban',
    HOOK_TOO_FAST: 'warn', REVEAL_EARLY: 'warn', OVERSPEED: 'warn', OUT_OF_BOUNDS: 'warn',
    WORD_TOO_FAST: 'warn', THIN_WORLD: 'warn', HIGHLIGHT_NOT_FOUND: 'warn', REPEAT_WORD: 'warn',
    SUBJECT_MONOTONY: 'warn', WORD_TIMING_ESTIMATED: 'warn',
    PROP_REACH: 'warn', NO_EXIT: 'warn', DOOR_MANUAL: 'warn', DOOR_CLOSE_LATE: 'warn', WHIP_WIDE: 'warn'
  };

  const LOCOMOTION = { walk: 1, run: 1, walk_hold: 1, swim: 1, jump: 1 };
  const STRIDE = { walk: 1.25, walk_hold: 1.25, run: 2.8, swim: 1.6, jump: 1.0 };
  const GRIP = {
    walk_hold: 1, hang_painting: 1, inspect_magnifier: 1, admire_painting: 1, sit_chair: 1,
    kneel_hostage: 1, pull_rope: 1, hold_prop: 1, hold_watch: 1, stagger_chest: 1,
    tuck_watch: 1, pull_watch: 1, kneel_impact: 1, aim_pistol: 1, crouch_reach: 1,
    hold_painting: 1, inspect_table: 1
  };
  const WALL_MOUNTED = {
    picture: 1, clock: 1, mirror: 1, window: 1, board: 1, screen: 1, arch: 1, sign: 1,
    flag: 1, beach_umbrella: 1, lamppost: 1, antenna: 1, satellite_dish: 1, hoop: 1,
    pillar: 1, tree: 1, statue: 1, bookshelf: 1
  };
  const ARCH_SCALE = { child: 0.76, broad_hero: 1.08, stocky: 0.96 };
  const ARCH_BUILD = { student_boy: 'child', student_girl: 'child', principal: 'broad_hero', police_chief: 'stocky' };
  const FUNCTION_WORDS = {};
  'the a an to of and at in on it is he she they with for his her that this was were be as by or but not you your we i my me do so if from into out up down its their who what when where how him them has have had will can are there here now just one no all then than'.split(' ').forEach(w => { FUNCTION_WORDS[w] = 1; });
  const ACTOR_HEIGHT = 5.75;
  const SIZE_FRAC = { wide: 0.40, full: 0.58, medium: 0.92, close: 1.45 };

  const PRESET_INFO = {
    hallway: { entry: [0, 0, 14], exit: [0, 0, -34], size: [14, 9.5, 48], bounds: { x: [-4.0, 4.0], z: [-33, 13.2] }, floorY: 0, exitOpen: true },
    classroom: { entry: [0, 0, 11], exit: [0, 0, -8.5], size: [24, 11, 22], bounds: { x: [-11, 11], z: [-7.6, 10.2] }, floorY: 0, exitOpen: false },
    beach: { entry: [0, 0, 22], exit: [0, 0, -8], size: [60, 14, 44], bounds: { x: [-28, 28], z: [-20, 20] }, floorY: 0, exitOpen: true },
    underwater: { entry: [0, 0, 25], exit: [0, 0, -25], size: [50, 14, 50], bounds: { x: [-23, 23], z: [-23, 23] }, floorY: 0, exitOpen: true },
    auditorium: { entry: [0, 0, 12], exit: [0, 0, -7.5], size: [28, 12, 24], bounds: { x: [-13, 13], z: [-6.6, 11] }, floorY: 0, exitOpen: false }
  };
  const BUILTIN_INFO = {
    bedroom: { size: [16, 9.5, 14], bounds: { x: [-7, 7], z: [-6, 6] }, floorY: 0 },
    atelier: { size: [18, 9.5, 14], bounds: { x: [-8, 8], z: [-6, 6] }, floorY: 0 },
    street: { size: [30, 14, 26], bounds: { x: [-14, 9], z: [-12, 6] }, floorY: 0.52 },
    childhood_wall: { size: [16, 9.5, 12], bounds: { x: [-7, 7], z: [-5, 5] }, floorY: 0 },
    art_lab: { size: [18, 9.5, 14], bounds: { x: [-8, 8], z: [-6, 6] }, floorY: 0 },
    observatory: { size: [18, 9.5, 14], bounds: { x: [-8, 8], z: [-6, 6] }, floorY: 0 }
  };

  // Camera move vocabulary. Every move is a pose FUNCTION of time; continuity between
  // shots comes from blending out of the previous shot's live pose over `blend` seconds.
  const MOVES = {
    track: { size0: 'full', size1: 'full', az0: 6, az1: 26, el0: 5, el1: 5, fov0: 44, fov1: 44, blend: 0.9, ease: 'inout', arc: 0 },
    orbit: { size0: 'full', size1: 'full', az0: -38, az1: 34, el0: 6, el1: 11, fov0: 44, fov1: 44, blend: 0.9, ease: 'inout', arc: 0 },
    push: { size0: 'full', size1: 'medium', az0: 26, az1: 10, el0: 6, el1: 4, fov0: 46, fov1: 40, blend: 0.8, ease: 'out', arc: 0.14 },
    low_hero: { size0: 'full', size1: 'full', az0: 30, az1: 16, el0: 3, el1: -9, fov0: 42, fov1: 38, blend: 0.9, ease: 'inout', arc: 0.16 },
    snap_zoom: { size0: 'full', size1: 'medium', az0: 18, az1: 14, el0: 5, el1: 4, fov0: 44, fov1: 33, blend: 0.36, ease: 'outExpo', arc: 0 },
    crane: { size0: 'wide', size1: 'full', az0: 22, az1: -10, el0: 26, el1: 9, fov0: 48, fov1: 44, blend: 1.2, ease: 'inout', arc: 0.1 },
    whip: { size0: 'full', size1: 'full', az0: 16, az1: 22, el0: 5, el1: 5, fov0: 44, fov1: 44, blend: 0.42, ease: 'inout', arc: 0 },
    hold: { size0: 'full', size1: 'full', az0: 20, az1: 25, el0: 5, el1: 5, fov0: 44, fov1: 44, blend: 0.7, ease: 'inout', arc: 0 },
    through_door: { size0: 'full', size1: 'full', az0: 14, az1: 18, el0: 5, el1: 5, fov0: 44, fov1: 44, blend: 0, ease: 'inout', arc: 0 },
    fade: { size0: 'full', size1: 'full', az0: 12, az1: 12, el0: 5, el1: 5, fov0: 44, fov1: 44, blend: 0, ease: 'inout', arc: 0 },
    face_closeup: { size0: 'close', size1: 'close', az0: 8, az1: 0, el0: 0, el1: 0, fov0: 42, fov1: 38, blend: 0.12, ease: 'out', arc: 0, headroom: 0.0 },
    pull_back: { size0: 'medium', size1: 'wide', az0: 12, az1: -10, el0: 5, el1: 8, fov0: 38, fov1: 50, blend: 0.5, ease: 'out', arc: 0.1 },
    cut: { size0: 'full', size1: 'full', az0: 16, az1: 16, el0: 5, el1: 5, fov0: 44, fov1: 44, blend: 0, ease: 'linear', arc: 0 },
    linear: { size0: 'full', size1: 'full', az0: 0, az1: 0, el0: 5, el1: 5, fov0: 45, fov1: 45, blend: 0.6, ease: 'linear', arc: 0 }
  };
  const ROTATION = ['orbit', 'low_hero', 'push', 'crane', 'track'];

  // ---------------------------------------------------------------------------
  // small math
  // ---------------------------------------------------------------------------
  const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
  const clamp01 = x => clamp(x, 0, 1);
  const lerp = (a, b, t) => a + (b - a) * t;
  const smooth = (a, b, x) => { const t = clamp01((x - a) / (b - a)); return t * t * (3 - 2 * t); };
  const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
  const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
  const mul = (a, s) => [a[0] * s, a[1] * s, a[2] * s];
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const len = a => Math.hypot(a[0], a[1], a[2]);
  const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
  const norm = a => { const l = len(a); return l > 1e-9 ? [a[0] / l, a[1] / l, a[2] / l] : [0, 0, 1]; };
  const vlerp = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
  const EASE = {
    linear: u => u,
    inout: u => u * u * (3 - 2 * u),
    out: u => 1 - Math.pow(1 - u, 3),
    outExpo: u => (u >= 1 ? 1 : 1 - Math.pow(2, -10 * u)),
    in: u => u * u * u
  };
  const isParked = a => !LOCOMOTION[a];
  const hashStr = s => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };
  const rngFor = seed => { let a = (seed >>> 0) || 1; return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
  const normWord = s => String(s || '').toLowerCase().replace(/[^a-z0-9]/g, '');

  // trapezoid speed profile: ramp up over `a`, cruise, ramp down. Returns distance fraction.
  function trap(u, a) {
    if (a <= 0) return u;
    const vmax = 1 / (1 - a);
    if (u < a) return 0.5 * vmax * u * u / a;
    if (u > 1 - a) { const r = 1 - u; return 1 - 0.5 * vmax * r * r / a; }
    return vmax * (u - a / 2);
  }
  function dTrap(u, a) {
    if (a <= 0) return 1;
    const vmax = 1 / (1 - a);
    if (u < a) return vmax * u / a;
    if (u > 1 - a) return vmax * (1 - u) / a;
    return vmax;
  }
  function slerpDir(a, b, w) {
    if (w <= 0) return [a[0], 0, a[2]];
    if (w >= 1) return [b[0], 0, b[2]];
    const aa = Math.atan2(a[0], a[2]), ab = Math.atan2(b[0], b[2]);
    let d = ab - aa;
    while (d > Math.PI) d -= 2 * Math.PI;
    while (d < -Math.PI) d += 2 * Math.PI;
    const t = aa + d * w;
    return [Math.sin(t), 0, Math.cos(t)];
  }
  function catmull(pts, u) {
    const n = pts.length;
    if (n === 1) return pts[0].slice();
    if (n === 2) return vlerp(pts[0], pts[1], u);
    const f = clamp01(u) * (n - 1);
    const i = Math.min(n - 2, Math.floor(f));
    const t = f - i;
    const p0 = i > 0 ? pts[i - 1] : sub(mul(pts[0], 2), pts[1]);
    const p1 = pts[i], p2 = pts[i + 1];
    const p3 = i + 2 < n ? pts[i + 2] : sub(mul(pts[n - 1], 2), pts[n - 2]);
    const out = [0, 0, 0];
    for (let k = 0; k < 3; k++) {
      out[k] = 0.5 * ((2 * p1[k]) + (-p0[k] + p2[k]) * t + (2 * p0[k] - 5 * p1[k] + 4 * p2[k] - p3[k]) * t * t + (-p0[k] + 3 * p1[k] - 3 * p2[k] + p3[k]) * t * t * t);
    }
    return out;
  }
  function slerpVec(a, b, w) {
    const d = clamp(dot(a, b), -1, 1);
    if (d > 0.9995) return norm(vlerp(a, b, w));
    let axis = cross(a, b);
    if (len(axis) < 1e-4) axis = cross(a, [0, 1, 0]);
    if (len(axis) < 1e-4) axis = [1, 0, 0];
    axis = norm(axis);
    const th = Math.acos(d) * w, c = Math.cos(th), sn = Math.sin(th);
    return norm(add(add(mul(a, c), mul(cross(axis, a), sn)), mul(axis, dot(axis, a) * (1 - c))));
  }
  function parseAspect(a) {
    if (typeof a === 'number' && a > 0) return a;
    if (typeof a === 'string' && a.indexOf(':') > 0) { const p = a.split(':'); return Number(p[0]) / Number(p[1]); }
    return 9 / 16;
  }

  // ---------------------------------------------------------------------------
  // camera math (mirrors THREE.PerspectiveCamera with camera.up set to the rolled up vector)
  // ---------------------------------------------------------------------------
  function aimPose(pos, T, fov, roll, aspect, xNdc, yNdc) {
    const dh = sub(T, pos);
    const tanH = Math.tan(fov * DEG / 2);
    const ph = Math.atan2(dh[1], Math.hypot(dh[0], dh[2]));
    const yh = Math.atan2(dh[0], dh[2]);
    const pitch = ph - Math.atan(yNdc * tanH);
    const yaw = yh + Math.atan(xNdc * tanH * aspect);
    const f = [Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch)];
    return { pos: pos.slice(), look: add(pos, mul(f, 10)), fov, roll: roll || 0 };
  }
  function project(p, cam, aspect) {
    const f = norm(sub(cam.look, cam.pos));
    let r = norm(cross(f, [0, 1, 0]));
    let u = cross(r, f);
    if (cam.roll) {
      const c = Math.cos(cam.roll * DEG), s = Math.sin(cam.roll * DEG);
      const r2 = add(mul(r, c), mul(u, s));
      const u2 = add(mul(u, c), mul(r, -s));
      r = r2; u = u2;
    }
    const d = sub(p, cam.pos);
    const z = dot(d, f);
    if (z <= 0.05) return null;
    const tanH = Math.tan(cam.fov * DEG / 2);
    return { x: dot(d, r) / (z * tanH * aspect), y: dot(d, u) / (z * tanH), depth: z };
  }
  function viewAngleDeg(pos, fwd, camPos) {
    const dx = camPos[0] - pos[0], dz = camPos[2] - pos[2];
    const l = Math.hypot(dx, dz);
    if (l < 1e-6) return 0;
    let a = Math.atan2(dx / l, dz / l) - Math.atan2(fwd[0], fwd[2]);
    while (a > Math.PI) a -= 2 * Math.PI;
    while (a < -Math.PI) a += 2 * Math.PI;
    return a / DEG;
  }
  function viewLabel(pos, fwd, camPos) {
    const deg = viewAngleDeg(pos, fwd, camPos);
    if (deg >= -28 && deg <= 28) return 'front';
    if (deg > 28 && deg <= 128) return 'front-left';
    if (deg < -28 && deg >= -128) return 'front-right';
    if (deg > 128 && deg <= 158) return 'back-left';
    if (deg < -128 && deg >= -158) return 'back-right';
    return 'back';
  }

  let PROP_TABLE = {};
  function setPropTable(t) { PROP_TABLE = t || {}; }

  // ---------------------------------------------------------------------------
  // compile
  // ---------------------------------------------------------------------------
  function compile(spec, options) {
    options = options || {};
    const M = { spec, fixes: [], warnings: [], jumps: [] };
    M.fps = Number(spec.fps) || 24;
    M.aspect = parseAspect(spec.aspect);
    M.hookSeconds = Number(spec.hookSeconds) || RULES.hookSeconds;
    M.propTable = options.propTable || PROP_TABLE;
    M.beats = normalizeBeats(spec);
    M.duration = Number(spec.duration) || M.beats[M.beats.length - 1].end;
    M.totalFrames = Math.max(1, Math.round(M.duration * M.fps));
    buildSets(M);
    buildPortals(M);
    attachHelpers(M);
    buildCast(M);
    buildActors(M);
    buildWords(M);
    buildProps(M);
    buildShots(M);
    buildExtras(M);
    buildDoors(M);
    finishModel(M);
    return M;
  }

  function normalizeBeats(spec) {
    const src = (spec.beats || []).map(b => Object.assign({}, b));
    src.sort((a, b) => Number(a.start) - Number(b.start));
    return src.map((b, i) => {
      const start = Number(b.start) || 0;
      let end = b.end !== undefined ? Number(b.end) : (src[i + 1] ? Number(src[i + 1].start) : start + 2);
      if (!(end > start)) end = start + 0.5;
      return Object.assign(b, { start, end, index: i, set: b.set || b.scene });
    });
  }

  function buildSets(M) {
    const spec = M.spec;
    const src = spec.sets || spec.scenes || {};
    const ids = [];
    const firstBeat = {};
    M.beats.forEach(b => { if (b.set && firstBeat[b.set] === undefined) firstBeat[b.set] = b.index; });
    M.beats.forEach(b => { if (b.set && ids.indexOf(b.set) < 0) ids.push(b.set); });
    Object.keys(src).forEach(id => { if (ids.indexOf(id) < 0) ids.push(id); });
    ids.sort((a, b) => (firstBeat[a] === undefined ? 1e6 : firstBeat[a]) - (firstBeat[b] === undefined ? 1e6 : firstBeat[b]));

    const sets = [];
    let cursorZ = 0, chainOpen = true, prev = null, islandX = 0;
    ids.forEach(id => {
      const s = src[id] || {};
      let kind = 'room', info, preset = null, builtin = null, room = null;
      if (s.room) {
        room = s.room;
        const size = room.size || [16, 9.5, 20];
        info = { size, entry: [0, 0, size[2] / 2], exit: [0, 0, -size[2] / 2], bounds: { x: [-size[0] / 2 + 0.7, size[0] / 2 - 0.7], z: [-size[2] / 2 + 0.7, size[2] / 2 - 0.7] }, floorY: room.floorY || 0, exitOpen: true };
      } else if (s.preset && PRESET_INFO[s.preset]) {
        kind = 'preset'; preset = s.preset; info = JSON.parse(JSON.stringify(PRESET_INFO[s.preset]));
      } else if (BUILTIN_INFO[s.preset] || BUILTIN_INFO[id]) {
        kind = 'builtin'; builtin = s.preset || id; info = JSON.parse(JSON.stringify(BUILTIN_INFO[builtin] || BUILTIN_INFO.bedroom));
      } else {
        room = {};
        const size = [16, 9.5, 20];
        info = { size, entry: [0, 0, size[2] / 2], exit: [0, 0, -size[2] / 2], bounds: { x: [-7.3, 7.3], z: [-9.3, 9.3] }, floorY: 0, exitOpen: true };
        M.warnings.push({ code: 'UNKNOWN_SET', message: `Set "${id}" has no room/preset; using a default room.`, beat: firstBeat[id] });
      }
      const set = {
        id, kind, room, preset, builtin, info, size: info.size, bounds: info.bounds, floorY: info.floorY || 0,
        props: (s.props || []).map(p => Object.assign({}, p)), extras: s.extras, label: s.label || id, fx: s.fx,
        door: s.door, portalIn: null, portalOut: null
      };
      if (kind === 'builtin') {
        islandX += 400;
        set.origin = [islandX, 0, 0];
        set.entryZ = set.origin[2] + info.size[2] / 2;
        set.exitZ = set.origin[2] - info.size[2] / 2;
        chainOpen = false; prev = null;
      } else {
        const entryZ = cursorZ;
        set.origin = [0, 0, entryZ - info.entry[2]];
        set.entryZ = entryZ;
        set.exitZ = set.origin[2] + info.exit[2];
        if (prev && chainOpen && prev.kind !== 'builtin') set.portalIn = { x: 0, z: entryZ, from: prev.id, to: id };
        cursorZ = set.exitZ;
        chainOpen = info.exitOpen !== false;
        if (!chainOpen) M.warnings.push({ code: 'NO_EXIT', message: `Preset "${id}" has no exit; the next set change will be a cut.`, beat: firstBeat[id] });
        prev = set;
      }
      set.zMin = Math.min(set.entryZ, set.exitZ);
      set.zMax = Math.max(set.entryZ, set.exitZ);
      sets.push(set);
    });
    M.sets = sets;
    M.setsById = {};
    sets.forEach(s => { M.setsById[s.id] = s; });
    M.beats.forEach(b => { if (!M.setsById[b.set]) { M.warnings.push({ code: 'UNKNOWN_SET', beat: b.index, message: `Beat ${b.index} names unknown set "${b.set}".` }); b.set = sets[0].id; } });
  }

  function buildPortals(M) {
    M.portals = [];
    M.sets.forEach(s => {
      if (!s.portalIn) return;
      const a = M.setsById[s.portalIn.from], b = s;
      const leaf = (a.kind === 'room' && b.kind === 'room') ? (b.door !== false) : (b.door === true);
      const width = (b.door && b.door.width) || (a.kind === 'room' && b.kind === 'room' ? 3.4 : 4.6);
      const p = { id: `${a.id}>${b.id}`, x: s.portalIn.x, z: s.portalIn.z, from: a.id, to: b.id, width, leaf, wallWidth: Math.max(a.size[0], b.size[0]) };
      M.portals.push(p);
      a.portalOut = p; b.portalIn = p;
    });
  }

  function resolvePoint(M, p, setHint) {
    const set = M.setsById[setHint] || M.sets[0];
    if (Array.isArray(p)) {
      if (p.length === 2) return [p[0], set ? set.floorY : 0, p[1]];
      return [Number(p[0]) || 0, p[1] !== undefined ? Number(p[1]) : (set ? set.floorY : 0), Number(p[2]) || 0];
    }
    if (p && typeof p === 'object') {
      const s = M.setsById[p.set || setHint] || set;
      return [s.origin[0] + (Number(p.x) || 0), p.y !== undefined ? Number(p.y) : s.floorY, s.origin[2] + (Number(p.z) || 0)];
    }
    if (typeof p === 'string') {
      const m = /^([A-Za-z0-9_-]+)\s*:\s*\[?\s*(-?[\d.]+)\s*[,\s]\s*(-?[\d.]+)\s*\]?$/.exec(p);
      if (m && M.setsById[m[1]]) return resolvePoint(M, { set: m[1], x: Number(m[2]), z: Number(m[3]) }, setHint);
    }
    return [0, set ? set.floorY : 0, 0];
  }

  // props are authored in set-local coordinates
  function localPoint(set, at) {
    if (at && typeof at === 'object' && !Array.isArray(at)) return [set.origin[0] + (Number(at.x) || 0), at.y !== undefined ? Number(at.y) : set.floorY, set.origin[2] + (Number(at.z) || 0)];
    if (Array.isArray(at) && at.length === 2) return [set.origin[0] + (Number(at[0]) || 0), set.floorY, set.origin[2] + (Number(at[1]) || 0)];
    return [set.origin[0] + (Number(at[0]) || 0), at[1] !== undefined ? Number(at[1]) : set.floorY, set.origin[2] + (Number(at[2]) || 0)];
  }

  function buildCast(M) {
    M.cast = {};
    const cs = M.spec.cast || {};
    Object.keys(cs).forEach(id => { M.cast[id] = Object.assign({ id }, cs[id]); });
  }

  function buildPath(M, P0, P1, via) {
    const pts = [P0].concat(via || [], [P1]);
    const out = [pts[0]];
    for (let i = 0; i < pts.length - 1; i++) {
      const a = out[out.length - 1], b = pts[i + 1];
      const crossings = M.portals.filter(p => (a[2] - p.z) * (b[2] - p.z) < 0)
        .sort((p, q) => Math.abs(a[2] - p.z) - Math.abs(b[2] - q.z));
      crossings.forEach(p => {
        const tt = (p.z - a[2]) / (b[2] - a[2]);
        const x = lerp(a[0], b[0], tt), y = lerp(a[1], b[1], tt);
        if (Math.abs(x - p.x) > p.width / 2 - 0.6) {
          const s = Math.sign(a[2] - p.z) || 1;
          out.push([p.x, y, p.z + s * 1.3]);
          out.push([p.x, y, p.z - s * 1.3]);
        }
      });
      out.push(b);
    }
    return out;
  }
  function cumLengths(path) {
    const cum = [0];
    for (let i = 1; i < path.length; i++) cum.push(cum[i - 1] + dist(path[i - 1], path[i]));
    return cum;
  }
  function pointAlong(seg, d) {
    const n = seg.path.length;
    if (n === 1) return seg.path[0].slice();
    let i = 0;
    while (i < n - 2 && d > seg.cum[i + 1]) i++;
    const l = seg.cum[i + 1] - seg.cum[i];
    const t = l > 1e-9 ? clamp01((d - seg.cum[i]) / l) : 0;
    return vlerp(seg.path[i], seg.path[i + 1], t);
  }

  function buildActors(M) {
    const actors = {}, order = [];
    const get = (id, archetype) => {
      if (!actors[id]) {
        const c = M.cast[id] || {};
        const arch = archetype || c.archetype || 'ref_guy';
        actors[id] = { id, archetype: arch, segments: [], isExtra: false, start: null, visibility: c.visibility || null, visibleFrom: c.visibleFrom, visibleUntil: c.visibleUntil, startFwd: norm([(c.forward || [0, 0, 1])[0], 0, (c.forward || [0, 0, 1])[2]]), height: ACTOR_HEIGHT * (ARCH_SCALE[c.build || ARCH_BUILD[arch]] || 1) };
        order.push(id);
      }
      return actors[id];
    };
    const pathSamples = [];
    M.beats.forEach((beat, bi) => {
      const list = (beat.actors || []).map(e => Object.assign({}, e));
      const counts = {};
      list.forEach(e => { if (!e.id) { const k = e.archetype || 'ref_guy'; counts[k] = (counts[k] || 0) + 1; e.id = k + (counts[k] > 1 ? '#' + counts[k] : ''); } });
      const seen = {};
      list.forEach(e => {
        if (seen[e.id]) { M.warnings.push({ code: 'UNKNOWN_ACTOR', beat: bi, message: `Actor "${e.id}" is listed twice in beat ${bi}.` }); return; }
        seen[e.id] = true;
        const a = get(e.id, e.archetype);
        const prev = a.segments[a.segments.length - 1];
        const c = M.cast[e.id] || {};
        let P0 = prev ? prev.P1 : (e.from !== undefined ? resolvePoint(M, e.from, beat.set) : (c.start !== undefined ? resolvePoint(M, c.start, beat.set) : [0, 0, 0]));
        const jump = prev ? dist(prev.P1, P0) : 0;
        if (jump > 0.05) M.jumps.push({ id: e.id, beat: bi, time: beat.start, dist: Number(jump.toFixed(3)) });
        const P1 = e.to !== undefined ? resolvePoint(M, e.to, beat.set) : P0;
        const via = (e.via || []).map(v => resolvePoint(M, v, beat.set));
        const path = buildPath(M, P0, P1, via);
        const cum = cumLengths(path);
        const total = cum[cum.length - 1];
        const dur = beat.end - beat.start;
        const fwd1 = e.forward ? norm([e.forward[0], 0, e.forward[2]]) : null;
        const seg = {
          t0: beat.start, t1: beat.end, beat: bi, P0, P1, path, cum, len: total,
          ramp: Math.min(0.45, 0.3 / Math.max(0.2, dur)),
          action: e.action || (prev ? prev.actionEnd : 'idle'),
          actionAfter: e.actionAfter, actionAt: e.actionAt !== undefined ? e.actionAt : beat.start,
          blendDur: e.blendDur || 0.32,
          expr: e.expr || (prev ? prev.exprEnd : 'neutral'),
          exprAfter: e.exprAfter, exprAt: e.exprAt !== undefined ? e.exprAt : beat.start,
          fwd0: prev ? prev.fwdEnd : a.startFwd, fwd1,
          mouth: e.mouth, coatWatch: Boolean(e.coatWatch), coatHole: Boolean(e.coatHole),
          fireAt: e.fireAt, declared: Boolean(e.action), jump, dist0: 0
        };
        seg.actionEnd = seg.actionAfter || seg.action;
        seg.exprEnd = seg.exprAfter || seg.expr;
        seg.fwdEnd = (total > 0.05 && !fwd1) ? norm(sub(path[path.length - 1], path[Math.max(0, path.length - 2)])) : (fwd1 || seg.fwd0);
        if (e.arriveAt !== undefined && Number(e.arriveAt) > beat.start + 0.05 && Number(e.arriveAt) < beat.end - 0.05) {
          const at = Number(e.arriveAt);
          const A = Object.assign({}, seg, { t1: at, ramp: Math.min(0.45, 0.3 / Math.max(0.2, at - beat.start)), actionAfter: null, actionAt: at });
          const B = Object.assign({}, seg, { t0: at, P0: P1, path: [P1, P1], cum: [0, 0], len: 0, ramp: 0.2, action: e.actionAfter || seg.action, actionAfter: null, actionAt: at, fwd0: seg.fwdEnd, fwdEnd: fwd1 || seg.fwdEnd });
          A.actionEnd = A.action;
          if (e.exprAfter && e.exprAt !== undefined && Number(e.exprAt) < at) {
            A.exprAfter = e.exprAfter; A.exprAt = Number(e.exprAt); A.exprEnd = e.exprAfter;
            B.expr = e.exprAfter; B.exprEnd = e.exprAfter; B.exprAfter = null;
          } else {
            B.exprAfter = e.exprAfter; B.exprAt = e.exprAt !== undefined ? Number(e.exprAt) : at; B.exprEnd = B.exprAfter || B.expr;
          }
          a.segments.push(A, B);
        } else a.segments.push(seg);
        for (let i = 1; i < path.length; i++) {
          const l = dist(path[i - 1], path[i]);
          const n = Math.max(1, Math.ceil(l / 0.5));
          for (let k = 0; k <= n; k++) pathSamples.push({ set: M.setAt(vlerp(path[i - 1], path[i], k / n)).id, p: vlerp(path[i - 1], path[i], k / n) });
        }
      });
      order.forEach(id => {
        if (seen[id]) return;
        const a = actors[id];
        const prev = a.segments[a.segments.length - 1];
        if (!prev || prev.t1 > beat.start + 1e-6) return;
        a.segments.push({
          t0: beat.start, t1: beat.end, beat: bi, P0: prev.P1, P1: prev.P1, path: [prev.P1, prev.P1], cum: [0, 0], len: 0, ramp: 0.2,
          action: prev.actionEnd, actionAfter: null, actionAt: beat.start, blendDur: 0.32,
          expr: prev.exprEnd, exprAfter: null, exprAt: beat.start, fwd0: prev.fwdEnd, fwd1: null, fwdEnd: prev.fwdEnd,
          mouth: prev.mouth, coatWatch: prev.coatWatch, coatHole: prev.coatHole, fireAt: undefined, declared: false, jump: 0, dist0: 0
        });
      });
    });
    order.forEach(id => finalizeActor(actors[id]));
    M.actors = actors;
    M.actorOrder = order;
    M.castPaths = pathSamples;
  }

  function finalizeActor(a) {
    let acc = 0;
    a.segments.forEach(seg => {
      seg.dist0 = acc; acc += seg.len;
      const dur = Math.max(1e-6, seg.t1 - seg.t0);
      const vmax = seg.len > 0 ? seg.len / (dur * (1 - seg.ramp)) : 0;
      const moves = seg.len > 0.35 && vmax > 0.3;
      const declared = seg.action || 'idle';
      let loco = vmax > RULES.walkSpeed ? 'run' : 'walk';
      if (declared === 'walk_hold' || declared === 'hold_painting' || declared === 'swim' || declared === 'run' || declared === 'jump') loco = declared;
      seg.loco = loco;
      seg.vmax = vmax;
      const spans = [];
      const push = (t0, t1, action, clock, blendDur) => { if (t1 - t0 > 0.02) spans.push({ t0, t1, action, clock, blendDur: blendDur || 0.3 }); };
      if (!moves) {
        push(seg.t0, seg.t1, declared, 'time', seg.blendDur);
      } else {
        const us = clamp(seg.ramp * 0.3 / vmax, 0, 0.45);
        const m0 = seg.t0 + us * dur, m1 = seg.t1 - us * dur;
        push(seg.t0, m0, isParked(declared) ? declared : 'idle', 'time', 0.2);
        push(m0, m1, loco, 'dist', 0.28);
        const endAct = isParked(declared) ? declared : loco;
        push(m1, seg.t1, endAct, isParked(endAct) ? 'time' : 'dist', 0.3);
      }
      if (seg.actionAfter) {
        const at = clamp(seg.actionAt, seg.t0, seg.t1);
        const next = [];
        spans.forEach(sp => {
          if (sp.t1 <= at) { next.push(sp); return; }
          if (sp.t0 < at) { const a1 = Object.assign({}, sp, { t1: at }); next.push(a1); }
          next.push({ t0: at, t1: sp.t1, action: seg.actionAfter, clock: 'time', blendDur: seg.blendDur });
        });
        spans.length = 0; spans.push.apply(spans, next);
      }
      if (!spans.length) spans.push({ t0: seg.t0, t1: seg.t1, action: declared, clock: 'time', blendDur: 0.3 });
      spans.forEach((sp, i) => {
        sp.prev = i > 0 ? spans[i - 1].action : (a.segments.length > 0 ? (a._lastAction || 'idle') : 'idle');
        sp.prevClock = isParked(sp.prev) ? 'time' : 'dist';
      });
      if (spans.length) a._lastAction = spans[spans.length - 1].action;
      seg.spans = spans;
      // expression spans
      const ex = [];
      if (seg.exprAfter) {
        const at = clamp(seg.exprAt, seg.t0, seg.t1);
        ex.push({ t0: seg.t0, t1: at, expr: seg.expr }, { t0: at, t1: seg.t1, expr: seg.exprAfter });
      } else ex.push({ t0: seg.t0, t1: seg.t1, expr: seg.expr });
      seg.exprSpans = ex;
    });
  }

  function spanAt(spans, t) {
    let s = spans[0];
    for (let i = 0; i < spans.length; i++) { if (t >= spans[i].t0) s = spans[i]; else break; }
    return s;
  }

  function actorVisible(M, id, t) {
    const a = M.actors[id];
    if (!a) return false;
    if (Array.isArray(a.visibility)) return a.visibility.some(v => t >= Number(v.from !== undefined ? v.from : v.start || 0) && t < Number(v.to !== undefined ? v.to : v.end === undefined ? M.duration : v.end));
    return t >= Number(a.visibleFrom || 0) && t < (a.visibleUntil === undefined ? M.duration + 1 : Number(a.visibleUntil));
  }

  function actorState(M, id, t) {
    const a = M.actors[id];
    if (!a || !a.segments.length) return null;
    let seg = a.segments[0];
    for (let i = 0; i < a.segments.length; i++) { if (t >= a.segments[i].t0) seg = a.segments[i]; else break; }
    const dur = Math.max(1e-6, seg.t1 - seg.t0);
    const u = clamp01((t - seg.t0) / dur);
    const d = trap(u, seg.ramp) * seg.len;
    const pos = pointAlong(seg, d);
    const speed = seg.len > 0 ? (seg.len / dur) * dTrap(u, seg.ramp) : 0;
    let fwd = seg.fwd0 || [0, 0, 1];
    if (seg.len > 0.05) {
      const dir = norm(sub(pointAlong(seg, Math.min(seg.len, d + 0.6)), pointAlong(seg, Math.max(0, d - 0.6))));
      fwd = slerpDir(fwd, dir, smooth(seg.t0, seg.t0 + 0.3, t));
    }
    if (seg.fwd1) fwd = slerpDir(fwd, seg.fwd1, seg.len > 0.05 ? smooth(seg.t1 - 0.45, seg.t1, t) : smooth(seg.t0, seg.t0 + 0.45, t));
    const travelled = seg.dist0 + d;
    const sp = spanAt(seg.spans, t);
    let action = sp.action, prevAction = sp.prev, w = smooth(sp.t0, sp.t0 + sp.blendDur, t);
    let time = sp.clock === 'dist' ? travelled / (STRIDE[action] || 1.25) : t;
    let prevTime = sp.prevClock === 'dist' ? travelled / (STRIDE[prevAction] || 1.25) : t;
    let autoFixed = false;
    if (speed > RULES.parkedSlideSpeed && isParked(action)) {
      prevAction = action; prevTime = t;
      action = speed > RULES.walkSpeed ? 'run' : 'walk';
      time = travelled / STRIDE[action];
      w = smooth(0.2, 0.7, speed);
      autoFixed = true;
    }
    const declared = (seg.actionAfter && t >= seg.actionAt) ? seg.actionAfter : seg.action;
    const ex = spanAt(seg.exprSpans, t);
    return {
      id, pos, fwd, speed, dist: travelled, action, prevAction, blendWeight: w, time, prevTime, expr: ex.expr, visible: actorVisible(M, id, t),
      autoFixed, declared, seg, beat: seg.beat, mouth: seg.mouth, coatWatch: seg.coatWatch, coatHole: seg.coatHole
    };
  }

  function buildExtras(M) {
    const spec = M.spec;
    const ARCH = ['student_boy', 'student_girl', 'ref_guy', 'vendor', 'aunt', 'uncle', 'girlfriend', 'expert', 'detective'];
    const ACTIVE = ['cheer', 'point_desk', 'inspect_table', 'hands_up', 'pull_rope'];
    const extras = [];
    M.sets.forEach(set => {
      if (set.kind === 'builtin') return;
      const raw = set.extras !== undefined ? set.extras : (spec.extras !== undefined ? spec.extras : 2);
      const list = Array.isArray(raw) ? raw : null;
      const want = list ? list.length : Number(raw);
      if (!(want > 0)) return;
      const pool = Array.isArray(set.extraActions) && set.extraActions.length ? set.extraActions : ACTIVE;
      const mood = set.extraMood || 'happy';
      const rng = rngFor(hashStr(set.id) + 17);
      const b = set.bounds;
      const depth = set.zMax - set.zMin;
      const avoid = M.castPaths.filter(p => p.set === set.id).concat(M.cameraPaths.filter(p => p.set === set.id));
      for (let i = 0; i < want; i++) {
        const ex = list ? (list[i] || {}) : {};
        let placed = null;
        if (ex.x !== undefined && ex.z !== undefined) placed = [set.origin[0] + Number(ex.x), set.floorY, set.origin[2] + Number(ex.z)];
        else for (let tries = 0; tries < 14 && !placed; tries++) {
          const side = (i + tries) % 2 === 0 ? -1 : 1;
          const x = side * lerp(Math.max(1.6, b.x[1] * 0.5), Math.max(2.0, b.x[1] * 0.92), rng());
          const z = set.zMin + 2 + (depth - 4) * clamp01((i + 0.5 + (rng() - 0.5) * 0.6) / want);
          const p = [x, set.floorY, z];
          if (avoid.every(q => dist(p, q.p) > 2.4) && !propBlocks(M, p, 1.0)) placed = p;
        }
        if (!placed) continue;
        const mode = ex.mode || (ex.action ? 'still' : (rng() < 0.55 ? 'patrol' : 'active'));
        const id = ex.id || `extra_${set.id}_${i}`;
        const archetype = ex.archetype || ARCH[Math.floor(rng() * ARCH.length)];
        const expr = ex.expr || mood;
        const fwd = ex.forward ? norm([ex.forward[0], 0, ex.forward[2]]) : norm([-Math.sign(placed[0]), 0, 0.4]);
        const a = { id, archetype, isExtra: true, set: set.id, mode, visibility: ex.visibility || null, visibleFrom: ex.visibleFrom, visibleUntil: ex.visibleUntil, segments: [], height: ACTOR_HEIGHT * (ARCH_SCALE[ARCH_BUILD[archetype]] || 1), start: placed, startFwd: fwd };
        if (mode === 'patrol') {
          const dz = (rng() < 0.5 ? -1 : 1) * lerp(2.5, 4.5, rng());
          const other = [placed[0], set.floorY, clamp(placed[2] + dz, set.zMin + 1.5, set.zMax - 1.5)];
          let t = 0, from = placed, to = other, k = 0;
          while (t < M.duration) {
            const l = dist(from, to);
            const d = Math.max(0.6, l / 1.5);
            const act = ex.action || pool[(i + k) % pool.length];
            const seg = makeSeg(M, t, Math.min(M.duration, t + d), from, to, 'walk', expr);
            a.segments.push(seg);
            const rest = 0.9;
            if (t + d + rest < M.duration) a.segments.push(makeSeg(M, t + d, t + d + rest, to, to, act, expr));
            t += d + rest; const tmp = from; from = to; to = tmp; k++;
          }
        } else {
          a.segments.push(makeSeg(M, 0, M.duration, placed, placed, ex.action || pool[(i + Math.floor(rng() * 3)) % pool.length], expr));
        }
        finalizeActor(a);
        extras.push(a);
        M.actors[id] = a;
      }
    });
    M.extras = extras;
  }
  function makeSeg(M, t0, t1, P0, P1, action, expr) {
    const path = buildPath(M, P0, P1, []);
    const cum = cumLengths(path);
    const total = cum[cum.length - 1];
    const dir = total > 0.05 ? norm(sub(P1, P0)) : norm([-Math.sign(P0[0]), 0, 0.4]);
    return {
      t0, t1, beat: -1, P0, P1, path, cum, len: total, ramp: Math.min(0.45, 0.3 / Math.max(0.2, t1 - t0)),
      action, actionAfter: null, actionAt: t0, blendDur: 0.3, expr, exprAfter: null, exprAt: t0,
      fwd0: dir, fwd1: null, fwdEnd: dir, mouth: 'closed', coatWatch: false, coatHole: false, declared: true, jump: 0, dist0: 0,
      actionEnd: action, exprEnd: expr
    };
  }

  function buildWords(M) {
    const words = [];
    M.beats.forEach((beat, bi) => {
      let ws = beat.words;
      if (!Array.isArray(ws) || !ws.length) ws = String(beat.narration || beat.text || '').split(/\s+/).filter(Boolean);
      const dur = beat.end - beat.start;
      let timings;
      if (Array.isArray(beat.wordTimings) && beat.wordTimings.length) {
        timings = beat.wordTimings.map(w => ({ word: w.word, start: Number(w.start), end: w.end !== undefined ? Number(w.end) : undefined }));
      } else {
        const lead = Math.min(0.12, dur * 0.06), tail = Math.min(0.1, dur * 0.05);
        const usable = Math.max(0.2, dur - lead - tail);
        const wts = ws.map(w => Math.max(2, normWord(w).length) + 2);
        const total = wts.reduce((a, b) => a + b, 0) || 1;
        let acc = 0;
        timings = ws.map((w, i) => {
          const s = beat.start + lead + usable * acc / total; acc += wts[i];
          return { word: w, start: s, end: beat.start + lead + usable * acc / total };
        });
      }
      for (let i = 0; i < timings.length; i++) if (timings[i].end === undefined) timings[i].end = i + 1 < timings.length ? timings[i + 1].start : beat.end;
      const hl = beat.highlight || (beat.reveal && beat.reveal.word);
      let heroIdx = -1;
      if (hl) {
        heroIdx = timings.findIndex(w => normWord(w.word) === normWord(hl));
        if (heroIdx < 0) M.warnings.push({ code: 'HIGHLIGHT_NOT_FOUND', beat: bi, message: `Highlight "${hl}" is not one of the words in beat ${bi}.` });
      }
      timings.forEach((w, i) => words.push({ word: w.word, start: w.start, end: w.end, beat: bi, index: i, hero: i === heroIdx }));
      beat.wordList = timings;
      beat.heroIdx = heroIdx;
      beat.revealTime = heroIdx >= 0 ? timings[heroIdx].start : null;
    });
    M.words = words;
  }

  function propInfo(M, type) {
    const info = M.propTable[type];
    if (info) return { hx: info.size[0], hz: info.size[1], h: info.size[2], solid: info.solid !== false };
    return { hx: 0.6, hz: 0.6, h: 1.2, solid: true, unknown: true };
  }
  function propBlocks(M, p, r) {
    const list = M.staticProps || [];
    for (let i = 0; i < list.length; i++) {
      const q = list[i];
      if (!q.solid) continue;
      if (p[1] > q.pos[1] + q.h + 0.1) continue;
      if (Math.abs(p[0] - q.pos[0]) < q.hx + r && Math.abs(p[2] - q.pos[2]) < q.hz + r) return q;
    }
    return null;
  }

  function buildProps(M) {
    const statics = [];
    M.sets.forEach(set => {
      const byId = {};
      set.props.forEach((p, i) => {
        const info = propInfo(M, p.type);
        const id = p.id || `${set.id}.${p.type}${i}`;
        const rot = Number(p.rot) || 0;
        const swap = Math.abs(Math.sin(rot * DEG)) > 0.7;
        const sc = Number(p.scale) || 1;
        let y = p.at && p.at[1] !== undefined ? Number(p.at[1]) : 0;
        const q = { id, type: p.type, set: set.id, pos: null, rot, color: p.color, scale: sc, hx: (swap ? info.hz : info.hx) * sc, hz: (swap ? info.hx : info.hz) * sc, h: info.h * sc, solid: info.solid, unknown: info.unknown, wall: Boolean(WALL_MOUNTED[p.type]), on: p.on };
        if (p.at) q.pos = localPoint(set, p.at);
        else q.pos = [set.origin[0], set.floorY, (set.zMin + set.zMax) / 2];
        if (p.on) {
          const base = byId[p.on] || statics.find(s => s.id === p.on);
          if (base) { q.pos = [base.pos[0] + (Number(p.offset && p.offset[0]) || 0), base.pos[1] + base.h, base.pos[2] + (Number(p.offset && p.offset[1]) || 0)]; q.onId = base.id; }
          else M.warnings.push({ code: 'UNKNOWN_PROP', message: `Prop "${id}" rests on unknown prop "${p.on}".` });
        }
        if (q.unknown) M.warnings.push({ code: 'UNKNOWN_PROP', message: `Unknown prop type "${p.type}" in set "${set.id}".` });
        byId[id] = q;
        statics.push(q);
      });
    });
    M.staticProps = statics;
    M.propById = id => statics.find(s => s.id === id);

    // dynamic props: gripped, resting or falling. Fades are banned.
    const dyn = {};
    const addEntry = (p, start, beat) => {
      if (!p || !p.id) return;
      const d = dyn[p.id] || (dyn[p.id] = { id: p.id, type: p.type, color: p.color, scale: p.scale, entries: [] });
      const e = { start, beat, heldBy: p.heldBy, hand: p.hand || 'L', on: p.on, at: p.at, drop: p.drop, fade: p.fade, opacity: p.opacity, free: p.free };
      if (p.drop) {
        e.drop = Object.assign({}, p.drop);
        e.drop.from = resolvePoint(M, p.drop.from, M.beats[beat] ? M.beats[beat].set : undefined);
        e.drop.to = resolvePoint(M, p.drop.to, M.beats[beat] ? M.beats[beat].set : undefined);
        e.drop.at = p.drop.at !== undefined ? p.drop.at : start;
        e.drop.dur = p.drop.dur || 0.6;
        e.drop.arc = p.drop.arc !== undefined ? p.drop.arc : 1.2;
      }
      if (p.at) e.at = resolvePoint(M, p.at, M.beats[beat] ? M.beats[beat].set : undefined);
      if (p.on) {
        const base = M.propById(p.on);
        if (base) { e.rest = [base.pos[0] + (Number(p.offset && p.offset[0]) || 0), base.pos[1] + base.h, base.pos[2] + (Number(p.offset && p.offset[1]) || 0)]; e.onId = base.id; }
        else if (p.on === 'floor') e.rest = e.at || [0, 0, 0];
        else M.warnings.push({ code: 'UNKNOWN_PROP', beat, message: `Prop "${p.id}" rests on unknown prop "${p.on}".` });
      }
      d.entries.push(e);
    };
    (M.spec.props || []).forEach(p => addEntry(p, 0, 0));
    M.beats.forEach((beat, bi) => (beat.props || []).forEach(p => addEntry(p, beat.start, bi)));
    Object.keys(dyn).forEach(id => dyn[id].entries.sort((a, b) => a.start - b.start));
    M.dynProps = dyn;
  }

  function dynPropState(M, id, t) {
    const d = M.dynProps[id];
    if (!d || !d.entries.length) return null;
    let e = d.entries[0];
    for (let i = 0; i < d.entries.length; i++) { if (t >= d.entries[i].start) e = d.entries[i]; else break; }
    if (e.drop) {
      // A scheduled drop is still held until its contact time. Without this guard, selecting the
      // drop entry at the start of the beat teleports the prop to its launch point early.
      if (t < e.drop.at && e.heldBy) return { mode: 'held', holder: e.heldBy, hand: e.hand, entry: e };
      const u = clamp01((t - e.drop.at) / Math.max(0.05, e.drop.dur));
      const p = vlerp(e.drop.from, e.drop.to, u);
      p[1] += e.drop.arc * 4 * u * (1 - u);
      return { mode: u < 1 ? 'drop' : 'rest', pos: p, entry: e, landed: u >= 1 };
    }
    if (e.heldBy) return { mode: 'held', holder: e.heldBy, hand: e.hand, entry: e };
    if (e.rest || e.at) return { mode: 'rest', pos: (e.rest || e.at).slice(), entry: e };
    return { mode: 'free', entry: e };
  }

  // ---------------------------------------------------------------------------
  // camera
  // ---------------------------------------------------------------------------
  function resolveSubject(M, ref, beat) {
    if (ref && typeof ref === 'object' && ref.kind) return ref;
    if (Array.isArray(ref) || (ref && typeof ref === 'object')) return { kind: 'point', pos: resolvePoint(M, ref, beat.set), h: ref.h || 3.2, fwd: [0, 0, 1], ref };
    if (typeof ref === 'string') {
      if (ref.indexOf('face:') === 0 && M.actors[ref.slice(5)]) return { kind: 'face', id: ref.slice(5), h: M.actors[ref.slice(5)].height * 0.9, ref };
      if (M.actors[ref]) return { kind: 'actor', id: ref, h: M.actors[ref].height, ref };
      if (ref.indexOf('prop:') === 0) { const p = M.propById(ref.slice(5)); if (p) return { kind: 'point', pos: [p.pos[0], p.pos[1] + p.h, p.pos[2]], h: Math.max(1.2, p.h), fwd: [0, 0, 1], ref }; }
      const set = M.setsById[ref];
      if (set) return { kind: 'point', pos: [set.origin[0], set.floorY, (set.zMin + set.zMax) / 2], h: 3.2, fwd: [0, 0, 1], ref };
    }
    return { kind: 'point', pos: [0, 0, 0], h: 3.2, fwd: [0, 0, 1], ref: null };
  }
  function subjectState(M, subj, t) {
    if (subj.kind === 'actor' || subj.kind === 'face') {
      const st = actorState(M, subj.id, t);
      if (st) {
        const h = M.actors[subj.id] ? M.actors[subj.id].height : subj.h;
        return subj.kind === 'face'
          ? { pos: [st.pos[0], st.pos[1] + h * 0.35, st.pos[2]], fwd: st.fwd, h: subj.h }
          : { pos: st.pos, fwd: st.fwd, h: subj.h };
      }
    }
    return { pos: subj.pos, fwd: subj.fwd || [0, 0, 1], h: subj.h || 3.2 };
  }
  function pickSubject(M, beat) {
    if (beat.focus && M.actors[beat.focus]) return beat.focus;
    const list = beat.actors || [];
    let best = null, bestLen = 0;
    list.forEach(e => {
      const id = e.id || e.archetype;
      const a = M.actors[id];
      if (!a) return;
      const seg = a.segments.find(s => s.beat === beat.index);
      const l = seg ? seg.len : 0;
      if (l > bestLen) { bestLen = l; best = id; }
    });
    if (best) return best;
    if (list.length) return list[0].id || list[0].archetype;
    return beat.set;
  }
  function subjectMoves(M, id, beat) {
    const a = M.actors[id];
    if (!a) return false;
    const seg = a.segments.find(s => s.beat === beat.index);
    return Boolean(seg && seg.len > 1.2);
  }

  function normalizeShot(M, beat, spec) {
    const base = MOVES[spec.move] || MOVES.track;
    const s = Object.assign({}, base, spec);
    s.move = MOVES[spec.move] ? spec.move : 'track';
    s.subjectRef = spec.subject;
    s.subject = resolveSubject(M, spec.subject, beat);
    const num = (v, d) => (v !== undefined && v !== null && !Number.isNaN(Number(v)) ? Number(v) : d);
    s.az0 = num(spec.azimuth, num(spec.az0, base.az0));
    s.az1 = num(spec.azimuthTo, spec.azimuth !== undefined ? s.az0 : num(spec.az1, base.az1));
    s.el0 = num(spec.elevation, num(spec.el0, base.el0));
    s.el1 = num(spec.elevationTo, spec.elevation !== undefined ? s.el0 : num(spec.el1, base.el1));
    s.fov0 = num(spec.fov, num(spec.fov0, base.fov0));
    s.fov1 = num(spec.fovTo, spec.fov !== undefined ? s.fov0 : num(spec.fov1, base.fov1));
    s.roll = Number(spec.roll) || 0;
    s.lead = Number(spec.lead) || 0;
    s.headroom = spec.headroom !== undefined ? Number(spec.headroom) : (base.headroom !== undefined ? base.headroom : (s.subject.kind === 'face' ? 0.0 : RULES.headroom));
    s.allowBackView = Boolean(spec.allowBackView);
    s.allowWideWhip = Boolean(spec.allowWideWhip);
    s.transitionDuration = clamp(num(spec.transitionDuration, 0.72), 0.2, 1.5);
    s.blend = spec.blend !== undefined ? Number(spec.blend) : base.blend;
    s.ease = spec.ease || base.ease;
    s.arc = spec.arc !== undefined ? Number(spec.arc) : base.arc;
    s.size0 = spec.size || base.size0;
    s.size1 = spec.sizeTo || spec.size || base.size1;
    s.dur = spec.dur; s.at = spec.at;
    if (spec.from || spec.to) {
      s.move = 'linear';
      s.v1 = {
        from: resolvePoint(M, spec.from || spec.to, beat.set), to: resolvePoint(M, spec.to || spec.from, beat.set),
        lookFrom: resolvePoint(M, spec.lookFrom || spec.lookTo || [0, 3.6, 0], beat.set), lookTo: resolvePoint(M, spec.lookTo || spec.lookFrom || [0, 3.6, 0], beat.set),
        fovFrom: spec.fovFrom !== undefined ? spec.fovFrom : 45, fovTo: spec.fovTo !== undefined ? spec.fovTo : (spec.fovFrom !== undefined ? spec.fovFrom : 45),
        roll: Number(spec.roll) || 0
      };
      s.blend = spec.blend !== undefined ? Number(spec.blend) : 0.6;
      s.ease = 'linear';
    }
    return s;
  }

  function planShot(M, beat, bi, prevShot, variant, carry) {
    const prevBeat = bi > 0 ? M.beats[bi - 1] : null;
    const portal = prevBeat && prevBeat.set !== beat.set ? M.portalBetween(prevBeat.set, beat.set) : null;
    const subject = carry ? carry.subjectRef : pickSubject(M, beat);
    const moving = M.actors[subject] ? subjectMoves(M, subject, beat) : false;
    const prevSubject = prevShot ? prevShot.subjectRef : null;
    let move;
    if (portal) move = 'through_door';
    else if (variant > 0) {
      const last = prevShot ? prevShot.move : (carry ? carry.move : null);
      const opts = ROTATION.filter(m => m !== last);
      move = opts[(variant - 1) % opts.length];
    } else if (prevShot && prevSubject && prevSubject !== subject && M.actors[subject] && M.actors[prevSubject] && M.actors[subject].segments.length && M.actors[prevSubject].segments.length && dist(M.actors[subject].segments[0].P0, M.actors[prevSubject].segments[0].P0) > 3) move = 'whip';
    else if (moving) move = 'track';
    else move = ROTATION[bi % ROTATION.length];
    const spec = Object.assign({ move, subject }, MOVES[move]);
    if (move === 'through_door' && M.actors[subject]) { spec.az0 = 14; spec.az1 = 18; }
    return normalizeShot(M, beat, spec);
  }

  function buildShots(M) {
    const shots = [];
    let prev = null;
    M.beats.forEach((beat, bi) => {
      const dur = beat.end - beat.start;
      const inHook = beat.start < M.hookSeconds;
      const maxLen = inHook ? RULES.hookGapMax : 2.6;
      const specs = Array.isArray(beat.camera) ? beat.camera : [beat.camera || 'auto'];
      let parts = specs.map((sp, i) => {
        if (sp && sp !== 'auto' && typeof sp === 'object') return normalizeShot(M, beat, sp);
        return planShot(M, beat, bi, prev, i, null);
      });
      const autoSpec = specs.length === 1 && (!specs[0] || specs[0] === 'auto');
      if (parts.length === 1 && autoSpec && dur > maxLen + 0.25 && parts[0].move !== 'through_door') {
        const n = Math.max(2, Math.round(dur / (inHook ? 1.7 : 2.2)));
        const first = parts[0];
        parts = [first];
        for (let i = 1; i < n; i++) parts.push(planShot(M, beat, bi, prev, i, first));
      }
      // time assignment
      let t = beat.start;
      parts.forEach((p, i) => {
        if (p.at !== undefined) p.t0 = beat.start + p.at;
        else p.t0 = t;
        if (i === parts.length - 1) p.t1 = beat.end;
        else if (p.dur) p.t1 = p.t0 + p.dur;
        else {
          const remaining = parts.slice(i).filter(q => !q.dur && q.at === undefined).length;
          p.t1 = p.t0 + Math.max(0.3, beat.end - p.t0) / remaining;
        }
        t = p.t1;
      });
      // reveal scheduling: the payoff is framed `lead` seconds before the word lands
      if (beat.revealTime !== null && parts.length) {
        const tw = beat.revealTime;
        const want = (beat.reveal && beat.reveal.lead !== undefined) ? Number(beat.reveal.lead) : (M.spec.revealLead !== undefined ? Number(M.spec.revealLead) : 0.45);
        const lead = clamp(want, RULES.revealLeadMin, RULES.revealLeadMax);
        const te = tw - lead;
        const rsubj = (beat.reveal && beat.reveal.subject) || parts[parts.length - 1].subjectRef;
        beat.revealSubject = rsubj;
        const rover = (beat.reveal && beat.reveal.camera) || {};
        const doorPart = parts.find(p => p.move === 'through_door');
        const trim = (limit) => {
          const out = [];
          parts.forEach(p => { if (p.t0 >= limit - 1e-6) return; p.t1 = Math.min(p.t1, limit); if (p.t1 - p.t0 > 0.05) out.push(p); });
          parts = out;
        };
        if (doorPart) {
          if (te - beat.start >= 0.7) {
            trim(te);
            const last = parts[parts.length - 1];
            if (beat.end - te >= 0.5) parts.push(normalizeShot(M, beat, Object.assign({ move: 'hold', subject: rsubj, t0: te, t1: beat.end, azimuth: last.az1, azimuthTo: last.az1 + 4, elevation: last.el1, fov: last.fov1, size: last.size1, headroom: last.headroom }, MOVES.hold)));
          } else M.warnings.push({ code: 'REVEAL_LATE', beat: bi, message: `Reveal word in beat ${bi} lands too early for the door move; move the word later.` });
        } else {
          const snapDur = clamp(Number(rover.duration) || 0.36, 0.3, 0.9);
          const ts = te - snapDur;
          if (ts - beat.start >= 0.3) {
            trim(ts);
            const snap = normalizeShot(M, beat, Object.assign({ move: 'snap_zoom', subject: rsubj, t0: ts, t1: te, dur: snapDur, blend: snapDur }, MOVES.snap_zoom, rover));
            parts.push(snap);
            if (beat.end - te >= 0.5) parts.push(normalizeShot(M, beat, Object.assign({ move: 'hold', subject: rsubj, t0: te, t1: beat.end, azimuth: snap.az1, azimuthTo: snap.az1 + 4, elevation: snap.el1, fov: snap.fov1, size: snap.size1, headroom: snap.headroom }, MOVES.hold)));
          } else M.warnings.push({ code: 'REVEAL_LATE', beat: bi, message: `Reveal word in beat ${bi} lands too early for a snap zoom; move the word later.` });
        }
        beat.revealLead = lead;
      }
      parts.forEach(p => {
        p.beat = bi; p.set = beat.set;
        if (p.move === 'through_door') {
          const pb = bi > 0 ? M.beats[bi - 1].set : null;
          p.portal = pb ? M.portalBetween(pb, beat.set) : null;
          if (!p.portal) p.move = 'cut';
        }
        if (!(p.move === 'snap_zoom' && p.blend > p.t1 - p.t0)) p.blend = Math.min(p.blend, Math.max(0.05, p.t1 - p.t0));
        shots.push(p);
        prev = p;
      });
    });
    M.shots = shots;
    // a whip pan must land exactly where the next shot starts, or the hand-off reads as a cut
    for (let i = 0; i < M.shots.length - 1; i++) {
      const w = M.shots[i], nx = M.shots[i + 1];
      if (w.move !== 'whip' || !w.subject || !nx.subject || nx.move === 'cut') continue;
      if ((w.subject.id || 'point') !== (nx.subject.id || 'point')) continue;
      w.az1 = nx.az0; w.el1 = nx.el0; w.fov1 = nx.fov0; w.size1 = nx.size0;
    }
    // where the camera will be (so extras never stand in its way)
    M.cameraPaths = [];
    for (let t = 0; t <= M.duration; t += 0.25) { const c = cameraPose(M, t).pos; M.cameraPaths.push({ set: M.setAt(c).id, p: c }); }
  }

  function clampToSet(M, pos, set) {
    const b = set.bounds, pad = 0.9;
    return [
      clamp(pos[0], set.origin[0] + b.x[0] - 0.5 + pad * 0.5, set.origin[0] + b.x[1] + 0.5 - pad * 0.5),
      clamp(pos[1], set.floorY + 0.6, (set.size[1] || 9.5) - 0.8),
      clamp(pos[2], set.zMin + pad, set.zMax - pad)
    ];
  }

  // Keep the subject visible through a real doorway when camera and subject are in different sets:
  // the camera is placed on the line subject -> door centre, on its own side of the wall.
  function sightThroughPortal(M, pos, S, want) {
    const sSet = M.setAt(S.pos), cSet = M.setAt(pos);
    if (!sSet || !cSet || sSet === cSet) return null;
    const portal = M.portalBetween(sSet.id, cSet.id);
    if (!portal) return null;
    const dx = portal.x - S.pos[0], dz = portal.z - S.pos[2];
    const along = Math.hypot(dx, dz);
    if (along < 1e-4) return null;
    const t = Math.max(RULES.cameraDoorClear, want - along);
    const onAxis = [portal.x + dx / along * t, Math.min(pos[1], RULES.cameraDoorMaxY), portal.z + dz / along * t];
    return vlerp(pos, onAxis, smooth(0, RULES.cameraDoorBlend, along));
  }

  // Is the straight line a->b cut by a wall (outside a doorway), a closed leaf, or a solid prop?
  function sightBlocked(M, a, b, t) {
    for (let i = 0; i < M.portals.length; i++) {
      const p = M.portals[i];
      const da = a[2] - p.z, db = b[2] - p.z;
      if (da * db >= 0) continue;
      const k = da / (da - db);
      const x = lerp(a[0], b[0], k), y = lerp(a[1], b[1], k);
      if (Math.abs(x - p.x) > p.width / 2 - 0.3 || y > (p.height || 7.4) - 0.25 || y < -0.05) return { kind: 'wall', portal: p.id };
      if (t !== undefined && M.doorOpen(p.id, t) < RULES.doorOpenBy) return { kind: 'door', portal: p.id };
    }
    const L = dist(a, b), n = Math.max(2, Math.ceil(L / 0.35));
    for (let i = 1; i < n; i++) {
      const q = vlerp(a, b, i / n);
      const hit = propBlocks(M, q, 0.05);
      if (hit) return { kind: 'prop', prop: hit.id, type: hit.type };
    }
    return null;
  }

  function shotTarget(M, shot, t, baseOnly) {
    if (shot.v1) {
      const u = EASE.linear(clamp01((t - shot.t0) / Math.max(1e-6, shot.t1 - shot.t0)));
      const v = shot.v1;
      return { pos: vlerp(v.from, v.to, u), look: vlerp(v.lookFrom, v.lookTo, u), fov: lerp(v.fovFrom, v.fovTo, u), roll: v.roll };
    }
    const u = clamp01((t - shot.t0) / Math.max(1e-6, shot.t1 - shot.t0));
    const e = EASE[shot.ease](u);
    const S = subjectState(M, shot.subject, t);
    const az = lerp(shot.az0, shot.az1, e), el = lerp(shot.el0, shot.el1, e);
    let fov = lerp(shot.fov0, shot.fov1, e);
    const frac = lerp(SIZE_FRAC[shot.size0] || 0.58, SIZE_FRAC[shot.size1] || 0.58, e);
    const tanH = Math.tan(fov * DEG / 2);
    let d = S.h / (frac * 2 * tanH);
    const want = d;
    const fa = Math.atan2(S.fwd[0], S.fwd[2]);
    const th = fa + az * DEG, elr = el * DEG;
    const C = [S.pos[0], S.pos[1] + S.h * 0.5, S.pos[2]];
    let pos = [C[0] + Math.cos(elr) * Math.sin(th) * d, C[1] + Math.sin(elr) * d, C[2] + Math.cos(elr) * Math.cos(th) * d];
    // The camera may only leave its set through a through_door move: its "home" is the set it
    // starts the shot in (the destination set for door moves and cuts).
    if (!shot._home) {
      const idx = M.shots.indexOf(shot);
      if ((shot.move === 'through_door' || shot.move === 'cut' || shot.move === 'fade') && shot.set && M.setsById[shot.set]) shot._home = M.setsById[shot.set];
      else if (idx > 0) shot._home = M.setAt(poseInShot(M, idx - 1, shot.t0).pos);
      else shot._home = M.setAt(S.pos);
    }
    const set = shot._home;
    if (!shot.free && set && set.kind !== 'builtin') {
      pos = clampToSet(M, pos, set);
      // furniture: never stand in it, and never let it sit between the lens and the subject
      const head = [S.pos[0], S.pos[1] + S.h * 0.93, S.pos[2]], chest = [S.pos[0], S.pos[1] + S.h * 0.6, S.pos[2]];
      for (let i = 0; i < 14; i++) {
        let bad = propBlocks(M, pos, 0.6);
        if (!bad) {
          const a = sightBlocked(M, pos, head, t), b = sightBlocked(M, pos, chest, t);
          bad = (a && a.kind === 'prop') ? a : ((b && b.kind === 'prop') ? b : null);
        }
        if (!bad) break;
        if (Math.abs(pos[0] - set.origin[0]) < 0.35) { pos[1] = Math.min((set.size[1] || 9.5) - 0.8, pos[1] + 0.6); continue; }
        pos[0] = set.origin[0] + (pos[0] - set.origin[0]) * 0.86;
      }
      const dAct = Math.max(0.5, dist(pos, C));
      if (dAct < want - 1e-6) {
        const need = 2 * Math.atan(S.h / (frac * 2 * dAct)) / DEG;
        fov = clamp(Math.max(fov, need), 18, 62);
      }
    }
    const seen = sightThroughPortal(M, pos, S, want);
    if (seen) {
      pos = seen;
      const dAct = Math.max(0.5, dist(pos, C));
      if (dAct < want - 1e-6) {
        const need = 2 * Math.atan(S.h / (frac * 2 * dAct)) / DEG;
        fov = clamp(Math.max(fov, need), 18, 62);
      }
    }
    if (pos[1] < (set ? set.floorY : 0) + 0.5) pos[1] = (set ? set.floorY : 0) + 0.5;
    const pose = aimPose(pos, [S.pos[0], S.pos[1] + S.h, S.pos[2]], fov, shot.roll, M.aspect, shot.lead, 1 - 2 * shot.headroom);
    if (shot.move === 'through_door' && shot.portal && !baseOnly) {
      if (!shot._p0) {
        // a dolly path planned once: where the camera starts, the doorway, and where it ends
        const idx = M.shots.indexOf(shot);
        shot._p0 = idx > 0 ? poseInShot(M, idx - 1, shot.t0) : pose;
        shot._end = shotTarget(M, shot, shot.t1, true);
      }
      const p = shot.portal;
      const P0 = shot._p0.pos, E = shot._end.pos, L0 = shot._p0.look;
      const A = M.setsById[p.from], B = M.setsById[p.to];
      const dirZ = A && B ? (Math.sign(B.origin[2] - A.origin[2]) || -1) : -1;
      const doorY = clamp(P0[1], 3.2, 5.2);
      const wOff = clamp((P0[2] - p.z) * -dirZ, 0.5, 1.7);
      const W = [p.x, doorY, p.z - dirZ * wOff], D = [p.x, doorY, p.z + dirZ * 1.3];
      const posPath = catmull([P0, W, D, E], EASE.inout(u));
      const fov = lerp(shot._p0.fov, shot._end.fov, e);
      const roll = lerp(shot._p0.roll || 0, shot._end.roll, e);
      const aim = aimPose(posPath, [S.pos[0], S.pos[1] + S.h, S.pos[2]], fov, roll, M.aspect, shot.lead, 1 - 2 * shot.headroom);
      pose.pos = posPath;
      pose.fov = fov;
      pose.roll = roll;
      pose.look = vlerp(L0, aim.look, smooth(0, 0.45, u));
    }
    return pose;
  }

  // A blended path can still cut through furniture, or pass behind it: slide the lens clear of
  // whatever is in the way (shortest way out of its footprint) instead of filming the prop.
  function clearBlended(M, pose, shot, t) {
    const set = shot._home || M.setAt(pose.pos);
    if (!set || set.kind === 'builtin') return;
    const S = shot.subject ? subjectState(M, shot.subject, t) : null;
    const head = S ? [S.pos[0], S.pos[1] + S.h * 0.93, S.pos[2]] : null, chest = S ? [S.pos[0], S.pos[1] + S.h * 0.6, S.pos[2]] : null;
    for (let i = 0; i < 10; i++) {
      let hit = propBlocks(M, pose.pos, 0.6);
      if (!hit && head) {
        const a = sightBlocked(M, pose.pos, head, t), b = sightBlocked(M, pose.pos, chest, t);
        const q = (a && a.kind === 'prop') ? a : ((b && b.kind === 'prop') ? b : null);
        if (q) hit = M.propById(q.prop);
      }
      if (!hit) break;
      const dx = pose.pos[0] - hit.pos[0], dz = pose.pos[2] - hit.pos[2];
      const ex = hit.hx + 0.65 - Math.abs(dx), ez = hit.hz + 0.65 - Math.abs(dz);
      if (ex < ez) pose.pos[0] += (dx >= 0 ? 1 : -1) * (ex + 0.02);
      else pose.pos[2] += (dz >= 0 ? 1 : -1) * (ez + 0.02);
    }
  }

  function mixPose(a, b, w, arc) {
    const chord = sub(b.pos, a.pos);
    let pos = vlerp(a.pos, b.pos, w);
    if (arc) {
      const side = norm(cross(chord, [0, 1, 0]));
      const l = len(chord);
      if (l > 1e-6) pos = add(pos, mul(side, Math.sin(Math.PI * w) * arc * l));
    }
    // the look target is blended as a DIRECTION, so a whip pan turns at a bounded angular speed
    const dir = slerpVec(norm(sub(a.look, a.pos)), norm(sub(b.look, b.pos)), w);
    return { pos, look: add(pos, mul(dir, 10)), fov: lerp(a.fov, b.fov, w), roll: lerp(a.roll || 0, b.roll || 0, w) };
  }

  function transitionAlpha(M, t) {
    let alpha = 0;
    (M.shots || []).forEach(shot => {
      if (shot.move !== 'fade') return;
      const d = Math.min(shot.transitionDuration || 0.72, shot.t1 - shot.t0);
      const p = clamp01((t - shot.t0) / Math.max(0.2, d));
      const a = p < 0.5 ? smooth(0, 0.5, p) : 1 - smooth(0.5, 1, p);
      alpha = Math.max(alpha, a);
    });
    return alpha;
  }

  function poseInShot(M, k, t) {
    const shot = M.shots[k];
    if (shot.move === 'fade' && k > 0) {
      const d = Math.min(shot.transitionDuration || 0.72, shot.t1 - shot.t0);
      return t < shot.t0 + d * 0.5 ? poseInShot(M, k - 1, t) : shotTarget(M, shot, t);
    }
    const tgt = shotTarget(M, shot, t);
    if (k === 0 || shot.move === 'cut' || shot.move === 'fade' || shot.blend <= 0) return tgt;
    const defaultEase = shot.move === 'snap_zoom' ? 'outExpo' : 'inout';
    const w = (EASE[shot.ease] || EASE[defaultEase])(clamp01((t - shot.t0) / shot.blend));
    if (w >= 1) return tgt;
    const pose = mixPose(poseInShot(M, k - 1, t), tgt, w, shot.arc);
    clearBlended(M, pose, shot, t);
    // the shot's own subject never leaves the frame through the top, even mid-move
    if (shot.subject && shot.subject.kind === 'actor') {
      const S = subjectState(M, shot.subject, t);
      const pr = project([S.pos[0], S.pos[1] + S.h, S.pos[2]], pose, M.aspect);
      if (pr && pr.y > 0.97 && Math.abs(pr.x) < 1.1) {
        const f = norm(sub(pose.look, pose.pos));
        const tanH = Math.tan(pose.fov * DEG / 2);
        const pitch = Math.asin(clamp(f[1], -1, 1)) + Math.atan((pr.y - 0.97) * tanH);
        const yaw = Math.atan2(f[0], f[2]);
        pose.look = add(pose.pos, [Math.sin(yaw) * Math.cos(pitch) * 10, Math.sin(pitch) * 10, Math.cos(yaw) * Math.cos(pitch) * 10]);
      }
    }
    return pose;
  }
  function cameraPose(M, t) {
    let k = 0;
    for (let i = 0; i < M.shots.length; i++) { if (t >= M.shots[i].t0) k = i; else break; }
    return poseInShot(M, k, t);
  }
  function shotAt(M, t) {
    let k = 0;
    for (let i = 0; i < M.shots.length; i++) { if (t >= M.shots[i].t0) k = i; else break; }
    return M.shots[k];
  }

  // ---------------------------------------------------------------------------
  // doors: scheduled from real crossing times
  // ---------------------------------------------------------------------------
  function buildDoors(M) {
    const doors = {};
    M.portals.forEach(p => { if (p.leaf) doors[p.id] = { id: p.id, portal: p, events: [] }; });
    M.beats.forEach((beat, bi) => {
      const d = beat.door || beat.doors;
      if (!d) return;
      (Array.isArray(d) ? d : [d]).forEach(e => {
        const pb = bi > 0 ? M.beats[bi - 1].set : null;
        const pid = e.id || (pb && M.portalBetween(pb, beat.set) ? M.portalBetween(pb, beat.set).id : null);
        if (!pid || !doors[pid]) return;
        const open = e.openAt !== undefined ? Number(e.openAt) : (e.open !== undefined ? beat.start + Number(e.open) : beat.start);
        const close = e.closeAt !== undefined ? Number(e.closeAt) : (e.close !== undefined ? beat.start + Number(e.close) : null);
        doors[pid].events.push({ open, close, manual: true });
      });
    });
    const doorCrossings = M.crossings();
    Object.keys(doors).forEach(pid => {
      const d = doors[pid];
      const list = doorCrossings.filter(c => c.portal === pid);
      if (!list.length) return;
      const minT = Math.min.apply(null, list.map(c => c.time));
      const maxT = Math.max.apply(null, list.map(c => c.time));
      if (d.events.some(e => e.manual)) { d.auto = { open: minT - 1.0, close: maxT + 0.9 }; return; }
      d.events.push({ open: Math.max(0, minT - 1.0), close: maxT + 0.9, manual: false });
    });
    M.doors = doors;
  }

  function doorOpen(M, id, t) {
    const d = M.doors ? M.doors[id] : null;
    if (!d) return 1;
    let v = 0;
    d.events.forEach(ev => {
      let o = smooth(ev.open, ev.open + RULES.doorSwing, t);
      if (ev.close !== null && ev.close !== undefined) o *= 1 - smooth(ev.close, ev.close + RULES.doorSwing, t);
      v = Math.max(v, o);
    });
    return v;
  }

  function crossings(M) {
    if (M._cross) return M._cross;
    const out = [];
    const N = Math.max(1, Math.round(M.duration * M.fps));
    const dt = 1 / M.fps;
    const test = (getPos, kind, id) => {
      let prev = getPos(0);
      for (let f = 1; f <= N; f++) {
        const t = Math.min(M.duration, f * dt);
        const p = getPos(t);
        M.portals.forEach(portal => {
          if ((prev[2] - portal.z) * (p[2] - portal.z) < 0) {
            const tt = (portal.z - prev[2]) / (p[2] - prev[2]);
            const x = lerp(prev[0], p[0], tt);
            if (Math.abs(x - portal.x) < portal.width / 2 + 0.4) out.push({ portal: portal.id, time: t - dt * (1 - tt), kind, id });
          }
        });
        prev = p;
      }
    };
    M.actorOrder.forEach(id => { if (M.actors[id].segments.length) test(t => actorState(M, id, t).pos, 'actor', id); });
    test(t => cameraPose(M, t).pos, 'camera', 'camera');
    M._cross = out;
    return out;
  }

  // ---------------------------------------------------------------------------
  // finish: helpers the renderer and the audit share
  // ---------------------------------------------------------------------------
  function attachHelpers(M) {
    M.setAt = pos => {
      let best = M.sets[0], bd = 1e9;
      M.sets.forEach(s => {
        const dz = pos[2] < s.zMin ? s.zMin - pos[2] : (pos[2] > s.zMax ? pos[2] - s.zMax : 0);
        const dx = Math.max(0, Math.abs(pos[0] - s.origin[0]) - s.size[0] / 2);
        const d = dz + dx;
        if (d < bd) { bd = d; best = s; }
      });
      return best;
    };
    M.portalBetween = (a, b) => {
      const direct = M.portals.find(p => p.from === a && p.to === b);
      if (direct) return direct;
      const reverse = M.portals.find(p => p.from === b && p.to === a);
      return reverse ? Object.assign({}, reverse, { from: a, to: b, reverse: !reverse.reverse }) : null;
    };
    M.beatAt = t => {
      let b = M.beats[0];
      for (let i = 0; i < M.beats.length; i++) { if (t >= M.beats[i].start) b = M.beats[i]; else break; }
      return b;
    };
    M.wordAt = t => {
      let w = null;
      for (let i = 0; i < M.words.length; i++) { if (t >= M.words[i].start) w = M.words[i]; else break; }
      return w;
    };
    M.actorState = (id, t) => actorState(M, id, t);
    M.actorVisible = (id, t) => actorVisible(M, id, t);
    M.transitionAlpha = t => transitionAlpha(M, t);
    M.cameraPose = t => cameraPose(M, t);
    M.shotAt = t => shotAt(M, t);
    M.doorOpen = (id, t) => doorOpen(M, id, t);
    M.dynPropState = (id, t) => dynPropState(M, id, t);
    M.crossings = () => crossings(M);
    M.project = (p, cam) => project(p, cam, M.aspect);
  }

  function finishModel(M) {
    const firstReveal = M.beats.find(b => b.revealTime !== null);
    M.splashAt = M.spec.splashAt !== undefined ? Number(M.spec.splashAt) : (firstReveal ? Math.max(0, firstReveal.revealTime - 0.22) : null);
    M.colorProgress = t => (M.splashAt === null ? 1 : (t >= M.splashAt + 0.22 ? smooth(M.splashAt + 0.22, M.splashAt + 0.6, t) : 0));
    M.moodAt = t => M.beatAt(t).mood || 'neutral';
    // auto-reaction: the framed face must change on the reveal
    M.beats.forEach((beat, bi) => {
      if (beat.revealTime === null) return;
      const shot = M.shots.filter(s => s.beat === bi && s.t1 <= beat.revealTime + 1e-6).pop() || M.shots.find(s => s.beat === bi);
      const who = (beat.revealSubject && M.actors[beat.revealSubject]) ? beat.revealSubject : (shot && shot.subject && (shot.subject.kind === 'actor' || shot.subject.kind === 'face') ? shot.subject.id : null);
      if (!who) return;
      const a = M.actors[who];
      const seg = a.segments.find(s => s.beat === bi && s.t0 <= beat.revealTime + 1e-6 && s.t1 >= beat.revealTime - 1e-6);
      if (!seg || !M.actorVisible(who, beat.revealTime)) return;
      const tw = beat.revealTime;
      const reacts = seg.exprSpans.some(x => x.expr !== 'neutral' && Math.abs(x.t0 - tw) <= 0.7) || seg.exprSpans.some(x => x.expr !== 'neutral' && x.t0 <= tw && x.t1 >= tw);
      if (reacts) return;
      const mood = beat.mood || 'neutral';
      const expr = mood === 'positive' ? 'happy' : (mood === 'sadness' ? 'sad' : 'shock');
      const at = Math.max(seg.t0, tw - 0.2);
      seg.exprAfter = expr; seg.exprAt = at; seg.exprEnd = expr;
      seg.exprSpans = [{ t0: seg.t0, t1: at, expr: seg.expr }, { t0: at, t1: seg.t1, expr }];
      M.fixes.push({ code: 'FACE_FLAT', beat: bi, time: tw, message: `No face reaction on the reveal in beat ${bi}; engine set "${expr}" on ${a.id}.` });
    });
  }

  // ---------------------------------------------------------------------------
  // audit — sample every frame, report measured numbers
  // ---------------------------------------------------------------------------
  function audit(M, options) {
    options = options || {};
    const V = [];
    const viol = (code, o) => V.push(Object.assign({ code, severity: SEVERITY[code] || 'warn', beat: -1, time: -1, message: '', measured: null, fixed: false }, o));
    const fps = M.fps, N = Math.max(1, Math.round(M.duration * fps)), dt = 1 / fps;
    const spec = M.spec;
    const castIds = M.actorOrder.filter(id => !M.actors[id].isExtra);

    // ---- idea / world
    if (!spec.idea || !spec.idea.premise || !spec.idea.signature) viol('MISSING_IDEA', { message: 'Storyboard has no idea block (premise + world + signature). This is what stops template reuse.' });
    const customRooms = M.sets.filter(s => s.kind === 'room' && s.room && Object.keys(s.room).length > 0);
    if (!customRooms.length) viol('TEMPLATE_REUSE', { message: 'No custom room set: every set is a preset. Build the world with sets.<id>.room + props.' });
    const kitTypes = {};
    M.staticProps.forEach(p => { kitTypes[p.type] = 1; });
    if (Object.keys(kitTypes).length < RULES.minKitProps) viol('THIN_WORLD', { message: `Only ${Object.keys(kitTypes).length} distinct prop types in the world (want ${RULES.minKitProps}+).` });
    M.warnings.forEach(w => viol(w.code, { beat: w.beat, message: w.message }));

    // ---- semantic camera coverage: movement around the same actor is not automatically a new story image
    const actorFocus = new Map();
    let totalShotTime = 0;
    M.shots.forEach(shot => {
      const dur = Math.max(0, shot.t1 - shot.t0);
      totalShotTime += dur;
      if (!shot.subject || (shot.subject.kind !== 'actor' && shot.subject.kind !== 'face')) return;
      const id = shot.subject.id;
      const row = actorFocus.get(id) || { duration: 0, shots: 0 };
      row.duration += dur;
      row.shots++;
      actorFocus.set(id, row);
    });
    const dominantFocus = Array.from(actorFocus.entries()).sort((a, b) => b[1].duration - a[1].duration)[0];
    if (dominantFocus && M.beats.length >= 4 && M.sets.length >= 2 && M.shots.length >= 8 && totalShotTime > 0) {
      const [id, row] = dominantFocus;
      const share = row.duration / totalShotTime;
      if (share >= 0.62) {
        viol('SUBJECT_MONOTONY', {
          message: `Camera focus stays on actor "${id}" for ${(share * 100).toFixed(0)}% of the runtime (${row.shots}/${M.shots.length} shots). Orbits, pushes, and angle changes around the same person are not new story coverage; when the narration names other events, objects, places, or people, plan visible evidence for those too.`,
          measured: { id, seconds: row.duration, share, shots: row.shots, totalShots: M.shots.length }
        });
      }
    }

    const estimatedTimingBeats = M.beats.filter(beat =>
      (Array.isArray(beat.words) && beat.words.length > 0 || beat.narration || beat.text) &&
      !(Array.isArray(beat.wordTimings) && beat.wordTimings.length > 0)
    );
    if (estimatedTimingBeats.length) {
      const labels = estimatedTimingBeats.map(beat => beat.index).join(', ');
      viol('WORD_TIMING_ESTIMATED', {
        message: `Beat(s) ${labels} lack exact wordTimings; captions are distributed from beat duration and cannot be called audio-synchronized.`,
        measured: { beats: estimatedTimingBeats.map(beat => beat.index) }
      });
    }

    // ---- captions
    const seenWord = {};
    const allowedRepeats = new Set((spec.allowRepeatedWords || []).map(normWord));
    for (let i = 0; i < M.words.length; i++) {
      const w = M.words[i], n = normWord(w.word);
      if (i > 0 && normWord(M.words[i - 1].word) === n) viol('DUPLICATE_WORD', { beat: w.beat, time: w.start, message: `Caption shows "${w.word}" twice in a row.`, measured: { word: w.word } });
      else if (seenWord[n] && !FUNCTION_WORDS[n] && !allowedRepeats.has(n)) viol('REPEAT_WORD', { beat: w.beat, time: w.start, message: `Caption word "${w.word}" already appeared at ${seenWord[n].toFixed(2)}s.`, measured: { word: w.word, first: seenWord[n] } });
      seenWord[n] = w.start;
      if (w.end - w.start < RULES.minWordSeconds) viol('WORD_TOO_FAST', { beat: w.beat, time: w.start, message: `Caption word "${w.word}" is on screen for ${(w.end - w.start).toFixed(3)}s.`, measured: { seconds: w.end - w.start } });
    }

    // ---- frame sampling
    let prevCam = null, cuts = 0, maxStep = 0, maxStepInfo = null;
    let stillStart = -1, stillMax = 0, stillAt = -1;
    const prevActor = {};
    const back = {}, flat = {}, crop = {}, face = {}, slide = {}, occ = {};
    const events = [0];
    const camSamples = [];
    let firstMotion = -1;
    for (let f = 0; f <= N; f++) {
      const t = Math.min(M.duration - 1e-6, f * dt);
      const cam = M.cameraPose(t);
      camSamples.push(cam);
      const camSet = M.setAt(cam.pos);
      let motion = false;
      if (prevCam) {
        const step = dist(cam.pos, prevCam.pos);
        const fa = norm(sub(cam.look, cam.pos)), fb = norm(sub(prevCam.look, prevCam.pos));
        const rot = Math.acos(clamp(dot(fa, fb), -1, 1)) / DEG;
        const fovStep = Math.abs(cam.fov - prevCam.fov);
        if (step > RULES.stillSpeed || rot > 0.02 || fovStep > 0.01) { motion = true; if (firstMotion < 0) firstMotion = t; }
        const maskedCut = M.transitionAlpha(t) > 0.9 || M.transitionAlpha(Math.max(0, t - dt)) > 0.9;
        if (!maskedCut && (step > RULES.cutStep || rot > RULES.cutRot || fovStep > RULES.cutFov)) {
          cuts++;
          viol('CUT', { time: t, beat: M.beatAt(t).index, message: `Camera cut at ${t.toFixed(2)}s (jump ${step.toFixed(2)}u, ${rot.toFixed(1)} deg, fov ${fovStep.toFixed(1)}).`, measured: { step, rot, fovStep } });
        }
        const sh = M.shotAt(t);
        if (sh && Math.abs(sh.t0 - t) < dt * 0.5) events.push(t);
      }
      const shotNow = M.shotAt(t);
      // Intentional fade/blackout transitions can briefly cross walls; do not treat concealed frames as a visual defect.
      if (M.transitionAlpha(t) <= 0.1 && shotNow && shotNow.subject && (!(shotNow.subject.kind === 'actor' || shotNow.subject.kind === 'face') || M.actorVisible(shotNow.subject.id, t))) {
        const S = subjectState(M, shotNow.subject, t);
        if (S) {
          const head = [S.pos[0], S.pos[1] + S.h * 0.95, S.pos[2]];
          const chest = [S.pos[0], S.pos[1] + S.h * 0.6, S.pos[2]];
          const side = norm(cross(sub(head, cam.pos), [0, 1, 0]));
          const rays = [head, chest, add(chest, mul(side, 0.7)), add(chest, mul(side, -0.7))];
          let bad = null;
          for (let i = 0; i < rays.length && !bad; i++) bad = sightBlocked(M, cam.pos, rays[i], t);
          if (bad) {
            const key = `${shotNow.t0}|${shotNow.subject.id || 'point'}`;
            const cur = occ[key] || (occ[key] = { t0: t, t1: t, n: 0, beat: shotNow.beat, bad, subj: shotNow.subject.id || 'The reveal point' });
            cur.t1 = t; cur.n += dt;
          }
        }
      }
      castIds.forEach(id => {
        const st = M.actorState(id, t);
        if (!st) return;
        const p = prevActor[id];
        if (p) {
          const step = dist(st.pos, p.pos);
          if (step > maxStep) { maxStep = step; maxStepInfo = { id, time: t, from: p.pos, to: st.pos }; }
          if (step > RULES.teleportPerFrame) viol('TELEPORT', { time: t, beat: st.beat, message: `${id} jumps ${step.toFixed(2)}u in one frame at ${t.toFixed(2)}s (limit ${RULES.teleportPerFrame}u).`, measured: { id, step, from: p.pos, to: st.pos } });
          if (step > RULES.stillSpeed) motion = true;
          if (st.action !== p.action || st.expr !== p.expr) { motion = true; events.push(t); }
          if (st.blendWeight > 0.001 && st.blendWeight < 0.999) motion = true;
          if (st.speed > RULES.parkedSlideSpeed && isParked(st.declared)) {
            const k = `${id}|${st.beat}`;
            const cur = slide[k] || (slide[k] = { id, beat: st.beat, declared: st.declared, t0: t, t1: t, speed: 0 });
            cur.t1 = t; cur.speed = Math.max(cur.speed, st.speed);
          }
        }
        prevActor[id] = st;
        // view + framing
        const headTop = [st.pos[0], st.pos[1] + M.actors[id].height, st.pos[2]];
        const headC = [st.pos[0], st.pos[1] + M.actors[id].height * 0.93, st.pos[2]];
        const ph = project(headTop, cam, M.aspect), pc = project(headC, cam, M.aspect), pf = project(st.pos, cam, M.aspect);
        if (!pc || !ph || !M.actorVisible(id, t) || M.transitionAlpha(t) > 0.1) return;
        // an actor behind a wall or furniture is not "framed": only judge what the camera can see
        if (sightBlocked(M, cam.pos, headC, t)) return;
        const framed = Math.abs(pc.x) <= 1 - 2 * RULES.sideSafe && pc.y <= 0.98 && pc.y >= -1 + 2 * RULES.subtitleRoom;
        if (framed) {
          const deg = viewAngleDeg(st.pos, st.fwd, cam.pos);
          const shotAllowsBack = Boolean((M.shotAt(t) && M.shotAt(t).allowBackView) || M.transitionAlpha(t) > 0.1);
          if (!shotAllowsBack && Math.abs(deg) > 128) { back[id] = back[id] || { t0: t, t1: t, n: 0 }; back[id].t1 = t; back[id].n += dt; }
          if (!shotAllowsBack && Math.abs(deg) >= 78 && Math.abs(deg) <= 102) { flat[id] = flat[id] || { t0: t, t1: t, n: 0 }; flat[id].t1 = t; flat[id].n += dt; }
          if (pc.y < -1 + 2 * RULES.subtitleRoom + 0.04) face[id] = face[id] || { t0: t, t1: t };
          if (face[id]) face[id].t1 = t;
        }
        const focus = shotNow && (shotNow.subject.kind === 'actor' || shotNow.subject.kind === 'face') ? shotNow.subject.id : null;
        // A close-up may intentionally crop background cast; only police headroom for its named subject.
        // Point/group shots still evaluate every visible actor, so ensemble framing stays strict.
        if ((!focus || focus === id) && Math.abs(pc.x) < 0.96 && ph.y > 0.985) { crop[id] = crop[id] || { t0: t, t1: t, n: 0 }; crop[id].t1 = t; crop[id].n += dt; }
      });
      Object.keys(M.doors).forEach(pid => { if (f > 0 && Math.abs(M.doorOpen(pid, t) - M.doorOpen(pid, t - dt)) > 0.002) { motion = true; events.push(t); } });
      if (!motion) { if (stillStart < 0) stillStart = t; }
      else {
        if (stillStart >= 0 && t - stillStart > stillMax) { stillMax = t - stillStart; stillAt = stillStart; }
        stillStart = -1;
      }
      prevCam = cam;
    }
    Object.keys(occ).forEach(k => {
      const o = occ[k];
      if (o.n < 0.2) return;
      const what = o.bad.kind === 'prop' ? `${o.bad.type} "${o.bad.prop}"` : (o.bad.kind === 'door' ? `the closed door ${o.bad.portal}` : `the wall beside door ${o.bad.portal}`);
      viol(o.bad.kind === 'door' ? 'DOOR_BLOCKS_VIEW' : 'OCCLUDED', { time: o.t0, beat: o.beat, message: `${o.subj} is hidden from the camera by ${what} (${o.t0.toFixed(2)}-${o.t1.toFixed(2)}s).`, measured: o });
    });
    M.shots.filter(sh => sh.move === 'whip' && !sh.allowBackView && !sh.allowWideWhip).forEach(sh => {
      const a = M.cameraPose(sh.t0 + 1e-4), b = M.cameraPose(sh.t1 - 1e-4);
      const fa = norm(sub(a.look, a.pos)), fb = norm(sub(b.look, b.pos));
      const rot = Math.acos(clamp(dot(fa, fb), -1, 1)) / DEG;
      if (rot > RULES.whipMaxDeg) viol('WHIP_WIDE', { time: sh.t0, beat: sh.beat, message: `Whip pan turns ${rot.toFixed(0)} deg (limit ${RULES.whipMaxDeg}); re-stage so the reveal sits nearer the subject, or use an orbit.`, measured: { deg: rot } });
    });
    Object.keys(slide).forEach(k => { const v = slide[k]; viol('PARKED_SLIDE', { time: v.t0, beat: v.beat, fixed: true, message: `${v.id} is declared "${v.declared}" while moving up to ${v.speed.toFixed(2)}u/s (${v.t0.toFixed(2)}-${v.t1.toFixed(2)}s); engine walks instead.`, measured: { id: v.id, declared: v.declared, speed: v.speed, from: v.t0, to: v.t1 } }); });
    if (stillStart >= 0 && M.duration - stillStart > stillMax) { stillMax = M.duration - stillStart; stillAt = stillStart; }
    if (stillMax > RULES.maxStillSeconds) viol('STILL_SPAN', { time: stillAt, beat: M.beatAt(stillAt).index, message: `Picture is frozen for ${stillMax.toFixed(2)}s from ${stillAt.toFixed(2)}s (limit ${RULES.maxStillSeconds}s).`, measured: { seconds: stillMax, start: stillAt } });
    if (cuts > RULES.maxCuts) viol('CUT', { message: `${cuts} cuts in the short (limit ${RULES.maxCuts}). The camera must move, not cut.`, measured: { cuts } });
    else if (cuts === 1) viol('CUT', { severity: 'warn', message: '1 cut used (allowed, but a move would carry retention better).', measured: { cuts } });

    Object.keys(back).forEach(id => { const b = back[id]; if (b.n > RULES.maxBackView) viol('BACK_VIEW', { time: b.t0, beat: M.beatAt(b.t0).index, message: `${id} is framed from behind for ${b.n.toFixed(2)}s (${b.t0.toFixed(2)}-${b.t1.toFixed(2)}s). Front or 3/4 front only.`, measured: { id, seconds: b.n } }); });
    Object.keys(flat).forEach(id => { const b = flat[id]; if (b.n > RULES.maxFlatProfile) viol('FLAT_PROFILE', { time: b.t0, beat: M.beatAt(b.t0).index, message: `${id} sits in a flat 90-degree profile for ${b.n.toFixed(2)}s (${b.t0.toFixed(2)}-${b.t1.toFixed(2)}s).`, measured: { id, seconds: b.n } }); });
    Object.keys(crop).forEach(id => { const b = crop[id]; if (b.n < 0.25) return; viol('HEAD_CROP', { time: b.t0, beat: M.beatAt(b.t0).index, message: `${id}'s head is cropped by the frame (${b.t0.toFixed(2)}-${b.t1.toFixed(2)}s).`, measured: { id, from: b.t0, to: b.t1 } }); });
    Object.keys(face).forEach(id => { const b = face[id]; viol('SUBTITLE_OVER_FACE', { time: b.t0, beat: M.beatAt(b.t0).index, message: `${id}'s face sits in the caption zone (${b.t0.toFixed(2)}-${b.t1.toFixed(2)}s).`, measured: { id, from: b.t0, to: b.t1 } }); });

    // ---- hook rhythm
    const hookEnd = Math.min(M.hookSeconds, M.duration);
    const rawEvents = events.filter(e => e <= hookEnd + 1e-6).sort((a, b) => a - b);
    const hev = [];
    rawEvents.forEach(e => { if (!hev.length || e - hev[hev.length - 1] >= 0.6) hev.push(e); });
    for (let i = 1; i < hev.length; i++) {
      const gap = hev[i] - hev[i - 1];
      if (gap > RULES.hookGapMax + 1e-6) viol('HOOK_GAP', { time: hev[i - 1], beat: M.beatAt(hev[i - 1]).index, message: `Hook goes ${gap.toFixed(2)}s without a change (${hev[i - 1].toFixed(2)}-${hev[i].toFixed(2)}s); limit ${RULES.hookGapMax}s.`, measured: { gap, from: hev[i - 1], to: hev[i] } });
      else if (gap < RULES.hookGapMin - 1e-6) viol('HOOK_TOO_FAST', { time: hev[i - 1], message: `Hook changes after only ${gap.toFixed(2)}s (${hev[i - 1].toFixed(2)}-${hev[i].toFixed(2)}s); keep ${RULES.hookGapMin}-${RULES.hookGapMax}s.`, measured: { gap } });
    }
    if (firstMotion < 0 || firstMotion > 0.5) viol('HOOK_GAP', { time: 0, message: `Nothing moves until ${firstMotion < 0 ? 'the end' : firstMotion.toFixed(2) + 's'}; the first frame must already be in motion.`, measured: { firstMotion } });

    // ---- linear zoom windows
    const win = Math.round(RULES.linearZoomSeconds * fps);
    let lastFlag = -1e9;
    for (let f0 = 0; f0 + win < camSamples.length; f0 += Math.round(fps * 0.5)) {
      const a = camSamples[f0], b = camSamples[f0 + win];
      const chord = sub(b.pos, a.pos);
      const L = len(chord);
      if (L < 1.2) continue;
      let pathLen = 0, speedSum = 0, speedSq = 0;
      for (let k = f0 + 1; k <= f0 + win; k++) { const s = dist(camSamples[k].pos, camSamples[k - 1].pos); pathLen += s; speedSum += s; speedSq += s * s; }
      const mean = speedSum / win;
      const cv = mean > 1e-9 ? Math.sqrt(Math.max(0, speedSq / win - mean * mean)) / mean : 0;
      const viewDir = norm(sub(vlerp(a.look, b.look, 0.5), vlerp(a.pos, b.pos, 0.5)));
      const lateral = Math.sqrt(Math.max(0, pathLen * pathLen - Math.pow(dot(chord, viewDir), 2)));
      const fovDelta = Math.abs(b.fov - a.fov);
      const yawA = Math.atan2(a.look[0] - a.pos[0], a.look[2] - a.pos[2]), yawB = Math.atan2(b.look[0] - b.pos[0], b.look[2] - b.pos[2]);
      let yaw = Math.abs(yawB - yawA); if (yaw > Math.PI) yaw = 2 * Math.PI - yaw;
      if (lateral / pathLen < 0.16 && yaw / DEG < 14 && fovDelta < 6 && cv < 0.35) {
        const t = f0 * dt;
        if (t - lastFlag < 2.0) continue;
        lastFlag = t;
        viol('LINEAR_ZOOM', { time: t, beat: M.beatAt(t).index, message: `Flat linear push from ${t.toFixed(2)}s to ${(t + RULES.linearZoomSeconds).toFixed(2)}s (${L.toFixed(2)}u dolly, ${(lateral / pathLen * 100).toFixed(0)}% parallax, ${(yaw / DEG).toFixed(0)} deg arc). Use orbit / low hero / snap zoom / angle change.`, measured: { dolly: L, parallax: lateral / pathLen, yawDeg: yaw / DEG, fovDelta, speedCv: cv } });
      }
    }

    M.shots.forEach(sh => {
      const dur = sh.t1 - sh.t0;
      if (dur < 2.2 || sh.move === 'through_door' || sh.move === 'fade' || sh.move === 'cut') return;
      const a = M.cameraPose(sh.t0 + 0.05), b = M.cameraPose(sh.t1 - 0.05);
      const fa = norm(sub(a.look, a.pos)), fb = norm(sub(b.look, b.pos));
      const rotation = Math.acos(clamp(dot(fa, fb), -1, 1)) / DEG;
      if (dist(a.pos, b.pos) < 0.85 && rotation < 8 && Math.abs(a.fov - b.fov) < 3)
        viol('CAMERA_STATIC', { severity: 'warn', time: sh.t0, beat: sh.beat, message: `Shot holds nearly the same camera position and angle for ${dur.toFixed(1)}s; add a motivated move or cutaway.`, measured: { duration: dur, move: sh.move } });
    });

    // ---- overspeed, bounds, clipping, doors
    M.actorOrder.forEach(id => {
      const a = M.actors[id];
      if (a.isExtra) return;
      a.segments.forEach(seg => {
        if (seg.vmax > (seg.loco === 'run' ? RULES.runSpeed : RULES.walkSpeed) + 0.05) viol('OVERSPEED', { time: seg.t0, beat: seg.beat, message: `${id} covers ${seg.len.toFixed(2)}u in ${(seg.t1 - seg.t0).toFixed(2)}s (${seg.vmax.toFixed(2)}u/s) — too fast for "${seg.loco}".`, measured: { id, speed: seg.vmax, len: seg.len } });
        for (let i = 1; i < seg.path.length; i++) {
          const p0 = seg.path[i - 1], p1 = seg.path[i];
          const l = dist(p0, p1), n = Math.max(1, Math.ceil(l / 0.3));
          for (let k = 0; k <= n; k++) {
            const p = vlerp(p0, p1, k / n);
            const set = M.setAt(p);
            const b = set.bounds;
            const nearPortal = M.portals.some(po => Math.abs(p[2] - po.z) < 2.6 && Math.abs(p[0] - po.x) < po.width / 2 + 0.4);
            if (!nearPortal && (p[0] < set.origin[0] + b.x[0] - 0.4 || p[0] > set.origin[0] + b.x[1] + 0.4 || p[2] < set.zMin - 0.4 || p[2] > set.zMax + 0.4)) {
              viol('OUT_OF_BOUNDS', { time: seg.t0, beat: seg.beat, severity: set.kind === 'builtin' ? 'warn' : 'ban', message: `${id} leaves set "${set.id}" at [${p[0].toFixed(1)}, ${p[2].toFixed(1)}].`, measured: { id, pos: p } });
              k = n + 1; i = seg.path.length;
            }
            const hit = propBlocks(M, p, RULES.actorRadius);
            if (hit) {
              viol('CLIP', { time: seg.t0, beat: seg.beat, message: `${id} walks through ${hit.type} "${hit.id}" at [${p[0].toFixed(1)}, ${p[2].toFixed(1)}].`, measured: { id, prop: hit.id, pos: p } });
              k = n + 1; i = seg.path.length;
            }
          }
        }
      });
    });
    for (let f = 0; f <= N; f += 2) {
      const t = Math.min(M.duration - 1e-6, f * dt);
      const cam = camSamples[f];
      const hit = propBlocks(M, cam.pos, 0.35);
      if (hit && cam.pos[1] < hit.pos[1] + hit.h + 0.3) { viol('CAMERA_CLIP', { time: t, beat: M.beatAt(t).index, message: `Camera passes through ${hit.type} "${hit.id}" at ${t.toFixed(2)}s.`, measured: { prop: hit.id } }); break; }
    }
    const doorCrossings = M.crossings();
    doorCrossings.forEach(c => {
      const d = M.doors[c.portal];
      if (!d) return;
      const open = M.doorOpen(c.portal, c.time);
      const ev = d.events.filter(e => e.open <= c.time).sort((a, b) => b.open - a.open)[0];
      if (open < RULES.doorOpenBy) viol(c.kind === 'camera' ? 'CAMERA_THROUGH_DOOR' : 'DOOR_LATE', { time: c.time, beat: M.beatAt(c.time).index, message: `${c.kind === 'camera' ? 'Camera' : c.id} reaches door ${c.portal} at ${c.time.toFixed(2)}s while it is only ${(open * 100).toFixed(0)}% open.`, measured: { open, time: c.time } });
      else if (ev && c.time - ev.open < RULES.doorLead) viol('DOOR_LATE', { time: c.time, beat: M.beatAt(c.time).index, message: `Door ${c.portal} starts opening only ${(c.time - ev.open).toFixed(2)}s before ${c.id} reaches it.`, measured: { lead: c.time - ev.open } });
      if (ev && c.kind === 'actor') {
        const st = M.actorState(c.id, ev.open);
        const po = d.portal;
        // Reaching for a knob is intentional contact choreography, not a collision. Keep the
        // clearance ban for walking/running actors, but don't reject a staged reach_door action.
        if (st && st.action !== 'reach_door' && Math.abs(st.pos[2] - po.z) < RULES.doorClear && Math.abs(st.pos[0] - po.x) < po.width) viol('DOOR_CLIP', { time: ev.open, beat: M.beatAt(ev.open).index, message: `Door ${c.portal} starts swinging while ${c.id} is ${Math.abs(st.pos[2] - po.z).toFixed(2)}u from it.`, measured: { distance: Math.abs(st.pos[2] - po.z) } });
      }
    });
    // A manual leaf swing scheduled long after everyone left can read as a distant, unrelated
    // character action. Compare it with the final actor OR camera crossing, not just beat timing.
    Object.entries(M.doors).forEach(([pid, door]) => {
      const lastCrossing = doorCrossings.filter(c => c.portal === pid).reduce((latest, c) => Math.max(latest, c.time), -Infinity);
      if (!Number.isFinite(lastCrossing)) return;
      door.events.forEach(ev => {
        if (!ev.manual || ev.close === null || ev.close === undefined) return;
        const lag = ev.close - lastCrossing;
        if (lag > RULES.doorCloseLag) viol('DOOR_CLOSE_LATE', {
          time: ev.close, beat: M.beatAt(ev.close).index,
          message: `Door ${pid} starts closing ${lag.toFixed(2)}s after the final crossing at ${lastCrossing.toFixed(2)}s; the distant swing may read as unrelated.`,
          measured: { portal: pid, close: ev.close, lastCrossing, lag }
        });
      });
    });

    // ---- props
    M.staticProps.forEach(p => {
      if (p.pos[1] > (M.setsById[p.set] ? M.setsById[p.set].floorY : 0) + 0.12 && !p.wall && !p.on) viol('FLOATING_PROP', { time: 0, message: `Prop "${p.id}" (${p.type}) floats at y=${p.pos[1].toFixed(2)} with nothing under it.`, measured: { id: p.id, y: p.pos[1] } });
    });
    Object.keys(M.dynProps).forEach(id => {
      const d = M.dynProps[id];
      const info = propInfo(M, d.type);
      if (info.unknown) viol('UNKNOWN_PROP', { message: `Unknown prop type "${d.type}" on prop "${id}".` });
      let prev = null;
      d.entries.forEach((e, i) => {
        if (e.fade !== undefined || e.opacity !== undefined) viol('GHOST_PROP', { time: e.start, beat: e.beat, message: `Prop "${id}" uses an opacity fade. Props are gripped, resting or falling — never faded.`, measured: { id } });
        const mode = e.drop ? 'drop' : (e.heldBy ? 'held' : (e.rest || e.at ? 'rest' : 'free'));
        if (mode === 'free') viol('FLOATING_PROP', { time: e.start, beat: e.beat, message: `Prop "${id}" has no heldBy / on / drop: it would float.`, measured: { id } });
        if (mode === 'held') {
          const a = M.actors[e.heldBy];
          if (!a) viol('UNKNOWN_ACTOR', { time: e.start, beat: e.beat, message: `Prop "${id}" is held by unknown actor "${e.heldBy}".` });
          else {
            const st = M.actorState(e.heldBy, e.start + 0.01);
            if (st && !GRIP[st.action] && !(st.action === 'walk' && a.segments.some(s => s.action === 'walk_hold'))) viol('LOOSE_GRIP', { time: e.start, beat: e.beat, message: `Prop "${id}" is held by ${e.heldBy} during "${st.action}", which has an open hand. Use a gripping action.`, measured: { id, action: st.action } });
          }
        }
        if (mode === 'rest' && e.rest && !e.on && e.rest[1] > (M.setsById[M.beatAt(e.start).set] || { floorY: 0 }).floorY + 0.12) viol('FLOATING_PROP', { time: e.start, beat: e.beat, message: `Prop "${id}" rests in mid-air at y=${e.rest[1].toFixed(2)}.`, measured: { id, y: e.rest[1] } });
        if (prev && prev.mode === 'held' && mode === 'rest' && e.rest) {
          const st = M.actorState(prev.holder, e.start);
          if (st) {
            const d2 = Math.hypot(st.pos[0] - e.rest[0], st.pos[2] - e.rest[2]);
            if (d2 > 1.8) viol('PROP_UNATTENDED', { time: e.start, beat: e.beat, message: `Prop "${id}" goes from ${prev.holder}'s hand to a surface ${d2.toFixed(2)}u away with nobody near it.`, measured: { id, distance: d2 } });
          }
        }
        e.mode = mode;
        prev = e;
      });
    });

    // ---- reveal lead + faces
    M.beats.forEach((beat, bi) => {
      if (beat.revealTime === null) return;
      const tw = beat.revealTime;
      const shot = M.shots.filter(s => s.beat === bi && s.t1 <= tw + 1e-6).pop() || M.shots.find(s => s.beat === bi);
      if (!shot) return;
      const subj = shot.subject;
      let framedSince = null;
      for (let f = Math.max(0, Math.round((tw - 4) * fps)); f <= Math.round(tw * fps); f++) {
        const t = Math.min(M.duration - 1e-6, f * dt);
        const cam = camSamples[Math.min(f, camSamples.length - 1)];
        const S = subjectState(M, subj, t);
        const focusPoint = subj.kind === 'face' ? [S.pos[0], S.pos[1] + S.h * 0.5, S.pos[2]] : [S.pos[0], S.pos[1] + S.h * 0.93, S.pos[2]];
        const pc = project(focusPoint, cam, M.aspect);
        const ok = pc && Math.abs(pc.x) <= 1 - 2 * RULES.sideSafe && pc.y <= 0.98 && pc.y >= -1 + 2 * RULES.subtitleRoom;
        if (ok) { if (framedSince === null) framedSince = t; } else framedSince = null;
      }
      const lead = framedSince === null ? -1 : tw - framedSince;
      const punch = M.shots.filter(s => s.t1 <= tw + 1e-6 && s.t1 > tw - 2.5 && (s.move === 'snap_zoom' || s.move === 'through_door' || s.move === 'whip')).pop();
      const punchLead = punch ? tw - punch.t1 : null;
      const word = (M.words.find(w => w.beat === bi && w.hero) || {}).word || '';
      if (lead < RULES.revealLeadMin) viol('REVEAL_LATE', { time: tw, beat: bi, message: `Payoff is framed only ${lead < 0 ? 'not at all' : lead.toFixed(2) + 's'} before "${word}" lands (want ${RULES.revealLeadMin}-${RULES.revealLeadMax}s).`, measured: { lead, punchLead } });
      else if (punchLead === null || punchLead > RULES.revealLeadMax + 0.05 || punchLead < RULES.revealLeadMin - 0.05) viol('REVEAL_EARLY', { time: tw, beat: bi, message: `Payoff has been framed for ${lead.toFixed(2)}s before "${word}" and the last punch-in lands ${punchLead === null ? 'nowhere' : punchLead.toFixed(2) + 's'} before it; punch it in ${RULES.revealLeadMin}-${RULES.revealLeadMax}s before.`, measured: { lead, punchLead } });
      if (subj.kind === 'actor' || subj.kind === 'face') {
        const a = M.actors[subj.id];
        const seg = a.segments.find(s => s.beat === bi && s.t0 <= tw + 1e-6 && s.t1 >= tw - 1e-6);
        const reacts = seg && seg.exprSpans.some(x => x.expr !== 'neutral' && x.t1 > tw - 0.4 && x.t0 < tw + 0.6);
        if (!reacts) viol('FACE_FLAT', { time: tw, beat: bi, message: `${subj.id}'s face does not react to the reveal in beat ${bi}.`, measured: { id: subj.id } });
      }
    });
    M.fixes.forEach(fx => viol(fx.code, { beat: fx.beat, time: fx.time, fixed: true, severity: 'warn', message: fx.message }));

    // ---- living world
    const setsSeen = {};
    camSamples.forEach((cam, f) => { const s = M.setAt(cam.pos); (setsSeen[s.id] = setsSeen[s.id] || []).push(f); });
    Object.keys(setsSeen).forEach(sid => {
      const set = M.setsById[sid];
      if (set.kind === 'builtin' || (set.room && set.room.exterior === true)) return;
      const mid = setsSeen[sid][Math.floor(setsSeen[sid].length / 2)] * dt;
      const alive = M.extras.filter(x => x.set === sid && M.actorVisible(x.id, mid) && x.segments.some(s => s.t0 <= mid && s.t1 > mid && (!isParked(s.action) || s.action !== 'idle')));
      const castPresent = M.actorOrder.some(id => !M.actors[id].isExtra && M.actorVisible(id, mid) && M.setAt(M.actorState(id, mid).pos).id === sid);
      const dressing = new Set(M.staticProps.filter(p => p.set === sid).map(p => p.type)).size;
      if (alive.length < RULES.minExtras && !castPresent && dressing < 3) viol('EMPTY_WORLD', { time: mid, beat: M.beatAt(mid).index, message: `Set "${sid}" has nobody in the background doing anything (want ${RULES.minExtras}+ extras; set extras: n).`, measured: { set: sid, extras: alive.length } });
    });

    // ---- dedupe + sort
    const uniq = [];
    const key = v => `${v.code}|${v.beat}|${v.time.toFixed ? v.time.toFixed(2) : v.time}|${v.message}`;
    V.forEach(v => { if (!uniq.some(u => key(u) === key(v))) uniq.push(v); });
    uniq.sort((a, b) => (a.time < 0 ? -1 : a.time) - (b.time < 0 ? -1 : b.time));
    const bans = uniq.filter(v => v.severity === 'ban' && !v.fixed);
    const warns = uniq.filter(v => v.severity === 'warn' || v.fixed);
    const score = Math.max(0, 100 - bans.length * 12 - warns.length * 3);
    return {
      ok: bans.length === 0, score, cuts, maxActorStep: maxStep, maxActorStepInfo: maxStepInfo,
      stillMax, hookEvents: hev, violations: uniq, counts: { ban: bans.length, warn: warns.length },
      summary: { beats: M.beats.length, shots: M.shots.length, actors: castIds.length, extras: M.extras.length, sets: M.sets.length, portals: M.portals.length, words: M.words.length, duration: M.duration, fps }
    };
  }

  function plan(M) {
    const lines = [];
    M.beats.forEach((beat, bi) => {
      const shots = M.shots.filter(s => s.beat === bi);
      shots.forEach(s => {
        const subj = (s.subject.kind === 'actor' || s.subject.kind === 'face') ? `${s.subject.kind === 'face' ? 'face:' : ''}${s.subject.id}` : 'point';
        lines.push(`${s.t0.toFixed(2).padStart(6)}-${s.t1.toFixed(2).padEnd(6)} beat ${String(bi).padStart(2)}  ${s.move.padEnd(13)} ${subj.padEnd(12)} az ${s.az0}->${s.az1}  el ${s.el0}->${s.el1}  fov ${s.fov0}->${s.fov1}  blend ${s.blend.toFixed(2)}s`);
      });
    });
    return lines;
  }

  function formatReport(rep) {
    const out = [];
    out.push(`score ${rep.score}/100  ${rep.ok ? 'PASS' : 'FAIL'}  (${rep.counts.ban} banned, ${rep.counts.warn} warnings)`);
    out.push(`beats ${rep.summary.beats}  shots ${rep.summary.shots}  cast ${rep.summary.actors}  extras ${rep.summary.extras}  sets ${rep.summary.sets}  doors ${rep.summary.portals}  words ${rep.summary.words}`);
    out.push(`cuts ${rep.cuts}  max actor step ${rep.maxActorStep.toFixed(3)}u/frame  longest still ${rep.stillMax.toFixed(2)}s`);
    rep.violations.forEach(v => {
      const tag = v.fixed ? 'FIXED' : v.severity.toUpperCase();
      out.push(`[${tag}] ${v.code}${v.time >= 0 ? ' @' + v.time.toFixed(2) + 's' : ''}${v.beat >= 0 ? ' beat ' + v.beat : ''}: ${v.message}`);
    });
    return out.join('\n');
  }

  return { RULES, SEVERITY, MOVES, SIZE_FRAC, STRIDE, GRIP, PRESET_INFO, BUILTIN_INFO, compile, audit, plan, formatReport, setPropTable, project, viewLabel, viewAngleDeg, aimPose };
});
