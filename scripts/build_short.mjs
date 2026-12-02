#!/usr/bin/env node
/**
 * build_short — turns an authored short (narration clips + visual plan) into a
 * deterministic engine storyboard.
 *
 * Beat timing comes from the REAL audio length of each clip (MP3 frame headers,
 * no ffmpeg needed), so captions and picture can never drift from the voice.
 * Word timings are distributed inside each beat — beats are one sentence long,
 * so the residual error is a few frames, not seconds.
 *
 *   node scripts/build_short.mjs shorts/struck_seven_times.json
 */
import fs from 'node:fs';
import path from 'node:path';

const RATES = [44100, 48000, 32000];
const BITRATE = {
  1: [0, 32, 40, 48, 56, 64, 80, 96, 112, 128, 160, 192, 224, 256, 320],
  2: [0, 8, 16, 24, 32, 40, 48, 56, 64, 80, 96, 112, 128, 144, 160]
};

/** Exact duration of an MP3 by walking its frame headers (CBR or VBR). */
export function mp3Duration(file) {
  const b = fs.readFileSync(file);
  let o = 0;
  if (b.slice(0, 3).toString() === 'ID3') {
    const sz = ((b[6] & 0x7f) << 21) | ((b[7] & 0x7f) << 14) | ((b[8] & 0x7f) << 7) | (b[9] & 0x7f);
    o = 10 + sz;
  }
  let seconds = 0, frames = 0;
  while (o + 4 <= b.length) {
    if (b[o] !== 0xff || (b[o + 1] & 0xe0) !== 0xe0) { o++; continue; }
    const ver = (b[o + 1] >> 3) & 3;
    const layer = (b[o + 1] >> 1) & 3;
    if (ver === 1 || layer !== 1) { o++; continue; }         // only MPEG1/2 Layer III
    const bri = (b[o + 2] >> 4) & 0xf;
    const sri = (b[o + 2] >> 2) & 3;
    const pad = (b[o + 2] >> 1) & 1;
    const br = (ver === 3 ? BITRATE[1] : BITRATE[2])[bri] * 1000;
    const sr = RATES[sri];
    if (!br || !sr) { o++; continue; }
    const spf = ver === 3 ? 1152 : 576;
    const flen = Math.floor((spf / 8 * br) / sr) + pad;
    if (flen < 24) { o++; continue; }
    seconds += spf / sr;
    frames++;
    o += flen;
  }
  if (!frames) throw new Error(`Not a readable MP3: ${file}`);
  return seconds;
}

/** Distribute words across a clip: longer words and punctuation pauses take longer. */
function wordTimings(text, start, dur) {
  const words = text.trim().split(/\s+/);
  const lead = 0.06, tail = 0.12;
  const span = Math.max(0.4, dur - lead - tail);
  const weights = words.map(w => {
    let k = w.length + 1;
    if (/[,;:]$/.test(w)) k += 1.2;
    if (/[.!?]$/.test(w)) k += 2.2;
    return k;
  });
  const total = weights.reduce((a, b) => a + b, 0);
  let cursor = start + lead;
  return words.map((w, i) => {
    const d = (weights[i] / total) * span;
    const entry = { word: w, start: +cursor.toFixed(3), end: +(cursor + d).toFixed(3) };
    cursor += d;
    return entry;
  });
}

const src = process.argv[2];
if (!src) { console.error('usage: node scripts/build_short.mjs <short.json>'); process.exit(1); }
const spec = JSON.parse(fs.readFileSync(src, 'utf8'));
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');

let cursor = 0;
let words = 0;
const beats = spec.beats.map((b, i) => {
  const audioPath = path.resolve(root, b.audio);
  const dur = mp3Duration(audioPath);
  const start = +cursor.toFixed(3);
  const end = +(cursor + dur).toFixed(3);
  cursor = end;

  const out = {
    start, end,
    scene: b.scene,
    label: b.label,
    highlight: b.highlight,
    mood: b.mood || 'neutral',
    wordTimings: wordTimings(b.text, start, dur),
    camera: b.camera
  };
  words += out.wordTimings.length;

  if (b.colorProgress !== undefined) out.colorProgress = b.colorProgress;
  if (b.speedLines) out.speedLines = true;
  if (b.showScenePainting !== undefined) out.showScenePainting = Boolean(b.showScenePainting);
  if (b.fx) out.fx = b.fx;
  if (b.fx) out.fx = b.fx;

  // relative cue times -> absolute (audio length is only known here)
  const rel = (k, prop) => { if (b[k] !== undefined) out[prop] = +(start + b[k]).toFixed(3); };
  rel('flashAtRel', 'flashAt');
  rel('splashStartRel', 'splashStart');
  rel('muzzleAtRel', 'muzzleAt');
  rel('bulletImpactAtRel', 'bulletImpactAt');
  if (b.valuationTo !== undefined) { out.valuationFrom = b.valuationFrom || 0; out.valuationTo = b.valuationTo; }

  out.actors = (b.actors || []).map(a => {
    const c = JSON.parse(JSON.stringify(a));
    if (c.actionAtRel !== undefined) { c.actionAt = +(start + c.actionAtRel).toFixed(3); delete c.actionAtRel; }
    if (c.exprAtRel !== undefined) { c.exprAt = +(start + c.exprAtRel).toFixed(3); delete c.exprAtRel; }
    if (c.actionAtRel !== undefined) delete c.actionAtRel;
    if (c.speaks === undefined) c.speaks = false;
    return c;
  });
  return out;
});

const totalDuration = +cursor.toFixed(3);
const sb = {
  title: spec.title,
  fps: spec.fps || 24,
  duration: totalDuration,
  aspect: spec.aspect || '9:16',
  scenes: spec.scenes || {},
  beats
};

const outPath = path.resolve(root, 'storyboards', `${spec.id}.json`);
fs.writeFileSync(outPath, JSON.stringify(sb, null, 2) + '\n');

console.log(`✔ ${path.relative(root, outPath)}`);
console.log(`  beats ${beats.length} · words ${words} · duration ${totalDuration}s · frames ${Math.round(totalDuration * sb.fps)}`);
beats.forEach((b, i) => {
  const d = (b.end - b.start).toFixed(2);
  console.log(`  ${String(i + 1).padStart(2)}. ${d}s  ${String(b.scene).padEnd(10)} ${b.label}`);
});
