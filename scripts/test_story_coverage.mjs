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
console.log('Story coverage regression passed: varied targets and timed captions pass; subject monotony and estimated timing warn.');
