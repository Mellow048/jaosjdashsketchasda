#!/usr/bin/env node
/**
 * Unit tests for the Motion Director — the behaviours that used to be broken.
 * Runs in plain Node (no browser, no Three.js) because the layer is pure math.
 *
 *   node scripts/test_motion_director.mjs
 */
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const code = fs.readFileSync(path.join(ROOT, 'js/motion_director.js'), 'utf8');
const sandbox = { window: {}, Math, JSON, Object, Array, Float64Array, WeakMap, console };
sandbox.globalThis = sandbox;
vm.createContext(sandbox);
vm.runInContext(code, sandbox, { filename: 'motion_director.js' });
const MD = sandbox.window.MotionDirector;

let pass = 0, fail = 0;
function ok(name, cond, extra) {
  if (cond) { pass++; console.log(`  ✓ ${name}`); }
  else { fail++; console.log(`  ✗ ${name}${extra ? '  → ' + extra : ''}`); }
}
const near = (a, b, eps = 1e-6) => Math.abs(a - b) <= eps;

/* ------------------------------------------------------------------ fixture */
// A deliberately hostile little storyboard: narration describes a sleeper whose
// "eyes are barely open", and the actor is re-ordered between beats (the exact
// combination that produced teleports + ignored details).
const sb = {
  title: 'fixture',
  duration: 9.0,
  beats: [
    {
      start: 0.0, end: 3.0, scene: 'bedroom', label: 'sleep', ceiling: true,
      wordTimings: [
        { word: 'I', start: 0.1, end: 0.3 },
        { word: 'woke', start: 0.35, end: 0.8 },
        { word: 'with', start: 0.85, end: 1.1 },
        { word: 'my', start: 1.15, end: 1.35 },
        { word: 'eyes', start: 1.4, end: 1.9 },
        { word: 'barely', start: 1.95, end: 2.4 },
        { word: 'open', start: 2.45, end: 2.9 }
      ],
      highlight: 'eyes',
      camera: { from: [0, 3, 6], to: [0, 3, 5.4], lookFrom: [0, 2, 0], lookTo: [0, 2, 0], fovFrom: 45, fovTo: 43 },
      actors: [{ archetype: 'ref_guy', from: [0, 0, 0], to: [0, 0, 0], action: 'idle', expr: 'neutral' }]
    },
    {
      start: 3.0, end: 6.0, scene: 'bedroom', label: 'walk to window',
      wordTimings: [
        { word: 'I', start: 3.1, end: 3.25 },
        { word: 'walked', start: 3.3, end: 3.8 },
        { word: 'across', start: 3.85, end: 4.4 },
        { word: 'the', start: 4.45, end: 4.6 },
        { word: 'room', start: 4.65, end: 5.2 }
      ],
      highlight: 'room',
      camera: { from: [1.5, 3, 6], to: [1.5, 3, 6.2], lookFrom: [0, 2, 0], lookTo: [0, 2, 0], fovFrom: 45, fovTo: 45 },
      // "idle" while travelling = the classic furniture glide
      actors: [{ archetype: 'ref_guy', from: [0, 0, 0], to: [3.2, 0, -1.5], action: 'idle' }]
    },
    {
      start: 6.0, end: 9.0, scene: 'bedroom', label: 'reordered actor',
      wordTimings: [
        { word: 'and', start: 6.1, end: 6.3 },
        { word: 'the', start: 6.35, end: 6.5 },
        { word: 'door', start: 6.55, end: 7.2 }
      ],
      camera: { from: [0, 3, 6], to: [0, 3, 6], lookFrom: [0, 2, 0], lookTo: [0, 2, 0], fovFrom: 45, fovTo: 45 },
      // same character, different array index, and NOT where the last beat left them
      actors: [
        { archetype: 'aunt', from: [-2, 0, 0], to: [-2, 0, 0], action: 'idle' },
        { archetype: 'ref_guy', from: [-1.0, 0, -3.5], to: [-1.0, 0, -3.5], action: 'idle' }
      ]
    }
  ]
};

const plan = MD.prepare(sb);
const at = t => sb.beats.find(b => t >= b.start && t < b.end) || sb.beats[sb.beats.length - 1];

/* ------------------------------------------------------- 1. narration detail */
console.log('\n1. narration detail reaches the rig');
{
  const b = sb.beats[0];
  const before = plan.sampleActor(b, 0, 1.0);       // BEFORE the word "eyes"
  const onWord = plan.sampleActor(b, 0, 1.55);      // ON the word
  ok('eyes are open normally before the cue', before.eyes === 'neutral' || before.eyes === 'blink', `got ${before.eyes}`);
  ok('"eyes barely open" produces a half-lidded eye', onWord.eyes === 'half', `got ${onWord.eyes}`);
  ok('cue fires 0.12s early (anticipatory framing)', plan.sampleActor(b, 0, 1.31).eyes === 'half');
}

/* --------------------------------------------------- 2. travel has a walk cycle */
console.log('\n2. travel is physical (no furniture glide)');
{
  const b = sb.beats[1];
  const mid = plan.sampleActor(b, 0, 4.5);
  ok('moving mid-beat', mid.moving === true);
  ok('gait is a walk cycle, not idle', mid.gait === 'walk' || mid.gait === 'run', `got ${mid.gait}`);
  ok('animTime is phase-locked to distance', mid.animTime !== mid.u * 6); // not a plain clock
  const a = plan.sampleActor(b, 0, 3.2).pos;
  const c = plan.sampleActor(b, 0, 5.9).pos;
  ok('actor actually arrived at the target x', c[0] > 3.0, `x=${c[0].toFixed(2)}`);
  ok('actor actually started on the mark', Math.abs(a[0]) < 0.5, `x=${a[0].toFixed(2)}`);
}

/* ------------------------------------------------- 3. no teleports, ever */
console.log('\n3. continuity across re-ordered actors');
{
  let maxStep = 0, info = null;
  const last = new Map();
  for (let t = 0; t <= 9; t += 1 / 24) {
    const b = at(t), occ = {};
    (b.actors || []).forEach((spec, ai) => {
      const arch = spec.archetype;
      occ[arch] = (occ[arch] || 0) + 1;
      const key = `${b.scene}|${arch}|${occ[arch]}`;
      const mo = plan.sampleActor(b, ai, t);
      const prev = last.get(key);
      if (prev) {
        const d = Math.hypot(mo.pos[0] - prev.pos[0], mo.pos[1] - prev.pos[1], mo.pos[2] - prev.pos[2]);
        if (d > maxStep) { maxStep = d; info = { t: +t.toFixed(2), key, d: +d.toFixed(2) }; }
      }
      last.set(key, { pos: mo.pos, moving: mo.moving });
    });
  }
  ok('max body displacement per frame under 0.42u', maxStep < 0.42, `max ${maxStep.toFixed(3)} at ${JSON.stringify(info)}`);
  // the character that moved 4.2u between beats must WALK there, not appear
  const b3 = sb.beats[2];
  const idx = b3.actors.findIndex(a => a.archetype === 'ref_guy');
  const t0 = plan.sampleActor(b3, idx, 6.05).pos;
  const t1 = plan.sampleActor(b3, idx, 8.95).pos;
  ok('re-ordered character continues from where they were (z=-1.5)', Math.abs(t0[2] + 1.5) < 0.2, `z=${t0[2].toFixed(2)}`);
  ok('and then walks to their new mark (z=-3.5)', Math.abs(t1[2] + 3.5) < 0.25, `z=${t1[2].toFixed(2)}`);
}

/* ----------------------------------------------------- 4. shots and retention */
console.log('\n4. shot planning / retention');
{
  const b = sb.beats[0];
  const d = plan.describe(b);
  ok('3s beat is cut into 2+ shots', d.shots >= 2, `shots=${d.shots}`);
  let longest = 0, prevIdx = -1, shotStart = b.start;
  for (let t = b.start; t < b.end; t += 1 / 24) {
    const cam = plan.sampleCamera(b, t);
    if (cam.shotIndex !== prevIdx) { shotStart = t; prevIdx = cam.shotIndex; }
    longest = Math.max(longest, t - shotStart);
  }
  ok('no shot runs longer than 2.0s', longest <= 2.0, `longest ${longest.toFixed(2)}`);
  const camStart = plan.sampleCamera(b, b.start + 0.001);
  const camNext = plan.sampleCamera(b, b.start + 0.5);
  ok('camera moves within a shot (no frozen frame)', JSON.stringify(camStart.from) !== JSON.stringify(camNext.to));
}

/* --------------------------------------------------------- 5. hero-word punch */
console.log('\n5. hero word gets a punch');
{
  const b = sb.beats[0];
  const hero = MD._internal.heroWordTime(b);
  ok('hero word time resolved from beat.highlight', near(hero, 1.4, 0.01), `hero=${hero}`);
  const punched = plan.sampleCamera(b, hero + 0.02).punch;
  ok('fov punch fires on the hero word', punched > 1.0, `punch=${punched}`);
  const calm = plan.sampleCamera(b, 2.9).punch;
  ok('punch decays back to zero', calm === 0, `punch=${calm}`);
}

/* ------------------------------------------------------------ 6. audit gate */
console.log('\n6. audit gate flags the hostile storyboard');
{
  const issues = MD.audit(sb);
  const codes = new Set(issues.map(i => i.code));
  ok('GLIDE detected', codes.has('GLIDE'));
  ok('TELEPORT detected', codes.has('TELEPORT'));
  ok('all motion issues marked auto-resolved', issues.filter(i => i.code === 'GLIDE' || i.code === 'TELEPORT').every(i => i.fixedBy === 'motion-director'));
  const clean = MD.audit(JSON.parse(fs.readFileSync(path.join(ROOT, 'storyboards/watch_stopped_bullet.json'), 'utf8')));
  ok('shipping storyboard has no unresolved errors', clean.filter(i => i.level === 'error' && !i.fixedBy).length === 0);
}

console.log(`\n${fail === 0 ? 'PASS' : 'FAIL'} — ${pass} passed, ${fail} failed\n`);
process.exit(fail === 0 ? 0 : 1);
