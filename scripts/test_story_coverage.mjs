#!/usr/bin/env node
// Regression test: camera motion around one actor must not hide subject monotony.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { ROOT, loadCompiler, readJson } from './load_engine.mjs';

const compiler = loadCompiler();
const fixturePath = path.join(ROOT, 'storyboards', 'surprise_party.json');
const varied = readJson(fixturePath);
const variedReport = compiler.audit(compiler.compile(varied));
assert.equal(variedReport.violations.some(v => v.code === 'SUBJECT_MONOTONY'), false,
  'the existing varied coverage example should not trigger the warning');

const repetitive = JSON.parse(fs.readFileSync(fixturePath, 'utf8'));
for (const beat of repetitive.beats) {
  if (Array.isArray(beat.camera)) {
    beat.camera = beat.camera.map(shot => ({ ...shot, subject: 'mia' }));
  } else if (beat.camera && typeof beat.camera === 'object') {
    beat.camera = { ...beat.camera, subject: 'mia' };
  }
  if (beat.reveal) beat.reveal = { ...beat.reveal, subject: 'mia' };
}
const repetitiveReport = compiler.audit(compiler.compile(repetitive));
assert.equal(repetitiveReport.violations.some(v => v.code === 'SUBJECT_MONOTONY'), true,
  'the same storyboard focused on Mia in every shot should trigger a review warning');

const estimatedWords = JSON.parse(fs.readFileSync(fixturePath, 'utf8'));
for (const beat of estimatedWords.beats) delete beat.wordTimings;
const estimatedReport = compiler.audit(compiler.compile(estimatedWords));
assert.equal(estimatedReport.violations.some(v => v.code === 'WORD_TIMING_ESTIMATED'), true,
  'caption strings without exact word timings should not be described as audio synchronized');

const timed = readJson(path.join(ROOT, 'storyboards', 'watch_stopped_bullet.json'));
const timedReport = compiler.audit(compiler.compile(timed));
assert.equal(timedReport.violations.some(v => v.code === 'WORD_TIMING_ESTIMATED'), false,
  'beats with explicit word timings should not be marked as estimated');

// Regression for the TestRun #2 pursuit: world-space order alone is insufficient, so check
// that the chaser stays behind AND both heads remain distinct/in-frame at narration cues.
const pursuit = readJson(path.join(ROOT, 'storyboards', 'vault_trap.json'));
const pursuitModel = compiler.compile(pursuit);
assert.equal(compiler.audit(pursuitModel).ok, true,
  'the corrected pursuit should remain technically valid');
const firstPortal = 'lobby>vault_hall';
const firstPortalCrossings = pursuitModel.crossings().filter(c => c.portal === firstPortal);
const firstPortalLastCrossing = Math.max(...firstPortalCrossings.map(c => c.time));
const firstPortalClose = pursuitModel.doors[firstPortal].events.find(e => e.close !== null).close;
assert.ok(firstPortalClose - firstPortalLastCrossing <= 1.25,
  'the lobby door should close shortly after the camera and cast clear it');
const lateDoor = structuredClone(pursuit);
lateDoor.beats[2].door[0].closeAt = 13.0;
const lateDoorReport = compiler.audit(compiler.compile(lateDoor));
assert.ok(lateDoorReport.violations.some(v => v.code === 'DOOR_CLOSE_LATE'),
  'a door scheduled to close long after the final crossing should trigger a review warning');
for (const time of [7.58, 8.55, 10.085, 11.62, 12.185]) {
  const suspect = pursuitModel.actorState('detective', time);
  const guard = pursuitModel.actorState('guard', time);
  assert.ok(suspect.pos[2] < guard.pos[2],
    `the suspect must stay farther down the corridor than the guard at ${time}s`);
  const camera = pursuitModel.cameraPose(time);
  const head = state => compiler.project(
    [state.pos[0], state.pos[1] + pursuitModel.actors[state.id].height, state.pos[2]],
    camera, pursuitModel.aspect
  );
  const suspectHead = head(suspect), guardHead = head(guard);
  assert.ok(suspectHead && guardHead, `both actors must be in front of the camera at ${time}s`);
  for (const [id, point] of [['detective', suspectHead], ['guard', guardHead]]) {
    assert.ok(Math.abs(point.x) < 1.05, `${id}'s head leaves the horizontal frame at ${time}s`);
    assert.ok(point.y > -0.5 && point.y < 0.9, `${id}'s head is cropped at ${time}s`);
  }
  const screenGap = Math.hypot(suspectHead.x - guardHead.x, suspectHead.y - guardHead.y);
  assert.ok(screenGap > 0.3,
    `the chase reads as one overlapping silhouette at ${time}s (projected gap ${screenGap.toFixed(2)})`);
}

// TestRun #3's consequential bottle must stay in the nurse's hand until its scheduled impact,
// then fall continuously and remain at its floor position in every later beat.
const prescription = readJson(path.join(ROOT, 'storyboards', 'wrong_prescription.json'));
const prescriptionModel = compiler.compile(prescription);
const bottleHeld = prescriptionModel.dynPropState('rx_bottle', 15.5);
assert.equal(bottleHeld.mode, 'held', 'the prescription bottle stays held before the swat');
assert.equal(bottleHeld.holder, 'nurse');
const bottleFalling = prescriptionModel.dynPropState('rx_bottle', 16.0);
assert.equal(bottleFalling.mode, 'drop', 'the bottle enters the fall only at the scheduled impact');
const bottleLanded = prescriptionModel.dynPropState('rx_bottle', 16.5);
assert.equal(bottleLanded.mode, 'rest', 'the bottle settles after the fall');
assert.equal(bottleLanded.pos[1], 0, 'the bottle remains on the floor');
assert.equal(JSON.stringify(bottleLanded.pos),
  JSON.stringify(prescriptionModel.dynPropState('rx_bottle', 21.5).pos),
  'the bottle persists at the same floor position through the ending');
assert.equal(prescription.beats.flatMap(b => b.actors || []).some(a => a.action === 'cheer'), false,
  'a medication near-miss must not turn into an unexplained group cheer');
assert.equal(compiler.audit(prescriptionModel).ok, true,
  'the corrected Wrong Prescription storyboard should pass its geometric/continuity audit');

console.log('Story coverage regression passed: varied targets/timed captions, pursuit order/frame separation, and held→falling→resting prop continuity are checked.');
