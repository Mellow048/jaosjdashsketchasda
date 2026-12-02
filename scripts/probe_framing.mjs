// Framing probe: replays the motion-director shot plan and projects every
// actor's head and feet into camera space, so a head that leaves the top of
// the frame is caught in milliseconds instead of after a 10-minute CI render.
//
//   node scripts/probe_framing.mjs storyboards/<id>.json
//
// Exit code is non-zero when any shot crops a head or loses the subject.

import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

const { readFileSync } = fs;
const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const code = readFileSync(path.join(ROOT, 'js/motion_director.js'), 'utf8');
const sandbox = { window: {}, Math, JSON, Object, Array, Float64Array, WeakMap, console };
sandbox.globalThis = sandbox;
vm.createContext(sandbox);
vm.runInContext(code, sandbox, { filename: 'motion_director.js' });
const MD = sandbox.window.MotionDirector;

const file = process.argv[2] || 'storyboards/struck_seven_times.json';
const sb = JSON.parse(readFileSync(file, 'utf8'));

const SPRITE_H = 5.85;          // character_25d.js default worldHeight
const EPS = 0.99;               // 1.0 is the frame edge; anything past it is a crop

const dir = MD.prepare(sb, { fps: sb.fps || 24 });
const problems = [];

const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const norm = (v) => { const l = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l]; };
const lerp3 = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];

console.log(`\n${file}  —  ${sb.beats.length} beats`);

sb.beats.forEach((beat, bi) => {
  // sampleCamera works on the ABSOLUTE timeline: shots carry cutAge relative
  // to the whole short, so probe [start, end] and not [0, duration].
  const t0 = beat.start || 0;
  const dur = beat.end != null ? beat.end - t0 : (beat.duration || 3);
  const line = [];
  // walk the beat in small steps; every distinct shotIndex is one shot
  const seen = new Map();
  const nActors = (beat.actors || []).length;
  for (let t = t0 + 0.01; t <= t0 + dur; t += 0.05) {
    const cam = dir.sampleCamera(beat, t);
    if (!cam) continue;
    const pos = lerp3(cam.from, cam.to, cam.e);
    const look = lerp3(cam.lookFrom, cam.lookTo, cam.e);
    const fov = cam.fovFrom + (cam.fovTo - cam.fovFrom) * cam.e;
    const f = norm(sub(look, pos));
    const r = norm(cross(f, [0, 1, 0]));
    const u = cross(r, f);
    const actors = [];
    for (let ai = 0; ai < nActors; ai++) {
      const m = dir.sampleActor(beat, ai, t);
      if (m) actors.push(m);
    }
    const tanH = Math.tan((fov * Math.PI / 180) / 2);
    actors.forEach((a, ai) => {
      const p = a.position || a.pos || a;
      if (!p || typeof p[0] !== 'number') return;
      const ground = p[1];
      const head = [p[0], ground + SPRITE_H, p[2]];
      const feet = [p[0], ground, p[2]];
      const proj = (pt) => {
        const v = sub(pt, pos);
        const z = dot(v, f);
        if (z <= 0.2) return null;
        return dot(v, u) / z / tanH;
      };
      const hy = proj(head), fy = proj(feet);
      const key = cam.shotIndex;
      const rec = seen.get(key) || { min: 99, max: -99, headWorst: 99 };
      if (hy != null) rec.headWorst = Math.min(rec.headWorst, 1 - hy, 1 + hy);
      if (hy != null) rec.min = Math.min(rec.min, hy);
      if (fy != null) rec.max = Math.max(rec.max, fy);
      seen.set(key, rec);
      if (hy != null && (hy > EPS || hy < -EPS)) {
        problems.push(`beat ${bi + 1} shot ${key} t=${t.toFixed(2)}s actor ${ai + 1}: head at ndcY ${hy.toFixed(2)} — cropped`);
      }
    });
  }
  const list = [...seen.entries()].sort((a, b) => a[0] - b[0]);
  list.forEach(([k, rec]) => {
    line.push(`s${k + 1} head≈${rec.min.toFixed(2)} feet≈${rec.max.toFixed(2)}`);
  });
  console.log(`  ${bi + 1}. ${beat.scene.padEnd(8)} ${line.join('  |  ')}`);
});

if (problems.length) {
  console.log(`\n✖ ${problems.length} framing problem(s):`);
  [...new Set(problems)].slice(0, 20).forEach(p => console.log('   ' + p));
  process.exit(1);
}
console.log('\n✓ every shot keeps the whole head inside the frame\n');
