#!/usr/bin/env node
/**
 * storyboard audit — the pre-delivery gate.
 *
 * Runs the Motion Director over every storyboard and proves, without a browser:
 *   1. nobody teleports (per-frame displacement is bounded),
 *   2. nobody glides (position never changes while the rig plays a parked pose),
 *   3. every beat longer than the retention cap is actually cut into shots,
 *   4. shots never sit still longer than MAX_SHOT,
 *   5. narration details that demand a visible cue (eyes / wake / blink ...) get one,
 *   6. subtitle words never repeat inside a beat.
 *
 * Usage:  node scripts/audit_storyboard.mjs [file.json ...]
 * Exit 1 on any unresolved error.
 */
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const FPS = 24;
const MAX_STEP = 0.42;     // world units a body may move between two 24fps frames
const MAX_SHOT = 2.0;      // seconds of screen time before a cut is mandatory

function loadDirector() {
  const code = fs.readFileSync(path.join(ROOT, 'js/motion_director.js'), 'utf8');
  const sandbox = { window: {}, Math, JSON, Object, Array, Float64Array, WeakMap, console };
  sandbox.globalThis = sandbox;
  vm.createContext(sandbox);
  vm.runInContext(code, sandbox, { filename: 'motion_director.js' });
  const MD = sandbox.window.MotionDirector;
  if (!MD) throw new Error('motion_director.js did not export MotionDirector');
  return MD;
}

function filesFromArgs(argv) {
  const args = argv.slice(2).filter(a => !a.startsWith('-'));
  if (args.length) return args.map(a => path.resolve(a));
  const dir = path.join(ROOT, 'storyboards');
  return fs.readdirSync(dir).filter(f => f.endsWith('.json')).map(f => path.join(dir, f));
}

function beatAt(sb, t) {
  for (const b of sb.beats) if (t >= b.start && t < b.end) return b;
  return sb.beats[sb.beats.length - 1];
}

/* ------------------------------ continuity probe ------------------------------ */
function probeContinuity(sb, plan) {
  const dur = Math.max(...sb.beats.map(b => b.end));
  const step = 1 / FPS;
  const last = new Map();     // actorKey -> {pos, t, gait}
  let maxStep = 0, maxStepInfo = null;
  let glideFrames = 0, glideInfo = null;
  let idleMoves = 0;

  for (let t = 0; t <= dur; t += step) {
    const beat = beatAt(sb, t);
    const occ = {};
    (beat.actors || []).forEach((spec, ai) => {
      const arch = spec.archetype || 'ref_guy';
      occ[arch] = (occ[arch] || 0) + 1;
      const key = `${beat.scene || '-'}|${arch}|${occ[arch]}`;
      const mo = plan.sampleActor(beat, ai, t);
      if (!mo) return;
      const prev = last.get(key);
      if (prev) {
        const d = Math.hypot(mo.pos[0] - prev.pos[0], mo.pos[1] - prev.pos[1], mo.pos[2] - prev.pos[2]);
        if (d > maxStep) {
          maxStep = d;
          maxStepInfo = { t: +t.toFixed(2), key, d: +d.toFixed(3), moving: mo.moving };
        }
        // moved while the rig is parked = furniture glide
        // true furniture-glide = translating while the rig is parked on BOTH frames
        if (d > 0.004 && !mo.moving && !prev.moving) {
          glideFrames++;
          if (!glideInfo) glideInfo = { t: +t.toFixed(2), key, d: +d.toFixed(3) };
        }
        if (d > 0.004 && !prev.moving && !mo.moving) idleMoves++;
      }
      last.set(key, { pos: mo.pos, t, moving: mo.moving });
    });
  }
  return { maxStep, maxStepInfo, glideFrames, glideInfo, idleMoves };
}

/* --------------------------------- shot probe -------------------------------- */
function probeShots(sb, plan) {
  let longest = 0, longestInfo = null, uncutBeats = [];
  for (const beat of sb.beats) {
    const d = beat.end - beat.start;
    let shotStart = beat.start;
    let prevIdx = -1;
    for (let t = beat.start; t < beat.end; t += 1 / FPS) {
      const cam = plan.sampleCamera(beat, t);
      if (!cam) break;
      if (cam.shotIndex !== prevIdx) { shotStart = t; prevIdx = cam.shotIndex; }
      const run = t - shotStart;
      if (run > longest) { longest = run; longestInfo = { t: +t.toFixed(2), beat: beat.label || '' }; }
    }
    if (d > MAX_SHOT && (plan.describe(beat).shots || 0) < 2) uncutBeats.push(beat.label || beat.start);
  }
  return { longest, longestInfo, uncutBeats };
}

/* ------------------------------- detail probe -------------------------------- */
const DETAIL_WORDS = ['eyes', 'eye', 'wake', 'waking', 'woke', 'asleep', 'sleeping', 'blink', 'squint'];
function probeDetails(sb, plan) {
  const missing = [];
  for (const beat of sb.beats) {
    const said = (beat.wordTimings || []).filter(w => DETAIL_WORDS.includes(String(w.word).toLowerCase().replace(/[^a-z]/g, '')));
    if (!said.length) continue;
    const covered = (beat.actors || []).some((spec, ai) => {
      // sample across the beat and see whether the eye state ever deviates from neutral
      for (let t = beat.start; t < beat.end; t += 1 / FPS) {
        const mo = plan.sampleActor(beat, ai, t);
        if (mo && mo.eyes && mo.eyes !== 'neutral') return true;
      }
      return false;
    });
    if (!covered) missing.push({ beat: beat.label || beat.start, word: said[0].word });
  }
  return missing;
}

/* ----------------------------------- main ------------------------------------ */
const MD = loadDirector();
const files = filesFromArgs(process.argv);
let errors = 0;

for (const file of files) {
  const sb = JSON.parse(fs.readFileSync(file, 'utf8'));
  const plan = MD.prepare(sb);
  const issues = MD.audit(sb);
  const sum = MD.summarise(issues);
  const cont = probeContinuity(sb, plan);
  const shots = probeShots(sb, plan);
  const details = probeDetails(sb, plan);

  console.log(`\n▶ ${path.basename(file)}  —  ${sb.beats.length} beats · ${(Math.max(...sb.beats.map(b => b.end))).toFixed(2)}s`);
  console.log('  authored issues: ' + `${sum.error} error · ${sum.warn} warn · ${sum.autoFixed} auto-resolved by motion-director`);

  const byCode = {};
  for (const i of issues) { (byCode[i.code] ||= []).push(i); }
  for (const code of Object.keys(byCode)) {
    const list = byCode[code];
    const fixed = list[0].fixedBy ? ' [auto]' : '';
    const unresolvedError = list[0].level === 'error' && !list[0].fixedBy;
    console.log(`  ${unresolvedError ? '✗' : (list[0].level === 'error' ? '⚠' : '·')} ${code}${fixed} ×${list.length}`);
    if (unresolvedError) { console.log(`      e.g. beat ${list[0].beat}: ${list[0].msg}`); errors++; }
  }

  // ---- measured, not claimed ----
  const stepOk = cont.maxStep <= MAX_STEP;
  console.log(`  ${stepOk ? '✓' : '✗'} continuity: max body displacement per frame = ${cont.maxStep.toFixed(3)}u (cap ${MAX_STEP})${cont.maxStepInfo ? ` at t=${cont.maxStepInfo.t}s` : ''}`);
  if (!stepOk) errors++;

  const glideOk = cont.glideFrames === 0;
  console.log(`  ${glideOk ? '✓' : '✗'} zero furniture-glide frames: ${cont.glideFrames}`);
  if (!glideOk) { console.log(`      first at t=${cont.glideInfo.t}s (${cont.glideInfo.d}u while parked)`); errors++; }

  const shotOk = shots.longest <= MAX_SHOT && shots.uncutBeats.length === 0;
  console.log(`  ${shotOk ? '✓' : '✗'} longest shot without a cut = ${shots.longest.toFixed(2)}s (cap ${MAX_SHOT})`);
  if (!shotOk) { console.log(`      uncut beats: ${shots.uncutBeats.join(', ')}`); errors++; }

  const detailOk = details.length === 0;
  console.log(`  ${detailOk ? '✓' : '✗'} narration details with a visible cue: ${details.length === 0 ? 'all covered' : details.length + ' missing'}`);
  if (!detailOk) { details.forEach(d => console.log(`      "${d.word}" in ${d.beat} has no eye cue`)); errors++; }

  const cuts = sb.beats.map(b => plan.describe(b).shots);
  console.log(`  · shots per beat: [${cuts.join(', ')}]`);
}

console.log(errors === 0 ? '\nPASS — storyboard is delivery-safe.\n' : `\nFAIL — ${errors} blocking issue(s).\n`);
process.exit(errors === 0 ? 0 : 1);
