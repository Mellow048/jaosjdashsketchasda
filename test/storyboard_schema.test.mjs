import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { STORYBOARD_CATALOG, validateStoryboard } from '../js/storyboard_schema.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const valid = {
  title: 'Test short', fps: 24, duration: 2, aspect: '9:16',
  scenes: { hallway: { preset: 'hallway' } },
  beats: [{ start: 0, end: 2, scene: 'hallway', actors: [], words: ['A', 'test'] }]
};

test('accepts well-formed declarative storyboards', () => {
  const result = validateStoryboard(valid);
  assert.deepEqual(result.errors, []);
  assert.equal(result.summary.totalFrames, 48);
});

test('rejects overlapping beats and undeclared scene ids', () => {
  const spec = structuredClone(valid);
  spec.beats = [
    { start: 0, end: 1.2, scene: 'hallway' },
    { start: 1, end: 2, scene: 'hallway' },
    { start: 2, end: 2.1, scene: 'mars' }
  ];
  const result = validateStoryboard(spec);
  assert.ok(result.errors.some(error => error.includes('overlaps')));
  assert.ok(result.errors.some(error => error.includes('not declared')));
});

test('validates actor vectors, camera values, and spoken word timings', () => {
  const spec = structuredClone(valid);
  spec.beats[0].actors = [{ from: [0, 0], to: [0, 0, 1] }];
  spec.beats[0].camera = { from: [0, 1, 2], fovTo: Number.NaN };
  spec.beats[0].wordTimings = [{ word: 'Hi', start: '0', end: 0.3 }];
  const result = validateStoryboard(spec);
  assert.ok(result.errors.some(error => error.includes('.actors[0].from')));
  assert.ok(result.errors.some(error => error.includes('.camera.fovTo')));
  assert.ok(result.errors.some(error => error.includes('wordTimings[0]')));
});

test('rejects typos in actor actions, archetypes, and expressions', () => {
  const spec = structuredClone(valid);
  spec.beats[0].actors = [{ archetype: 'principle', action: 'walks', expr: 'surprised' }];
  const result = validateStoryboard(spec);
  assert.ok(result.errors.some(error => error.includes('unknown character archetype')));
  assert.ok(result.errors.some(error => error.includes('unknown action')));
  assert.ok(result.errors.some(error => error.includes('unknown expression')));
});

test('accepts timed performance cues and rejects unordered cue timelines', () => {
  const spec = structuredClone(valid);
  spec.beats[0].actors = [{
    archetype: 'ref_guy',
    performance: [
      { at: 0, position: [0, 0, 0], action: 'sleep', expr: 'sleepy', eyeState: 'sleepy' },
      { at: 1, position: [0, 0, 0], action: 'wake', expr: 'neutral', eyeState: 'blink', blendDuration: 0.2 }
    ]
  }];
  assert.deepEqual(validateStoryboard(spec).errors, []);
  spec.beats[0].actors[0].performance[1].at = 0;
  assert.ok(validateStoryboard(spec).errors.some(error => error.includes('strictly increasing')));
});

test('storyboard actor catalog matches the actual character rig', () => {
  const source = fs.readFileSync(path.join(root, 'js/character_25d.js'), 'utf8');
  const archetypeBlock = source.match(/const HumanArchetypes = \{([\s\S]*?)\n  \};/)?.[1];
  const animationStart = source.indexOf('const HumanAnimations = {');
  const characterStart = source.indexOf('class Character25D', animationStart);
  assert.ok(archetypeBlock, 'HumanArchetypes definition exists');
  assert.ok(animationStart >= 0 && characterStart > animationStart, 'HumanAnimations definition exists');
  const actionBlock = source.slice(animationStart, characterStart);
  const archetypes = [...archetypeBlock.matchAll(/^    ([A-Za-z_$][\w$]*):\s*\{/gm)].map(match => match[1]).sort();
  const actions = [...actionBlock.matchAll(/^    ([A-Za-z_$][\w$]*)\(/gm)].map(match => match[1]).sort();
  assert.deepEqual([...STORYBOARD_CATALOG.archetypes].sort(), archetypes);
  assert.deepEqual([...STORYBOARD_CATALOG.actions].sort(), actions);
});

test('repository storyboards pass preflight validation', () => {
  for (const file of ['example_zelva_storyboard.json', 'storyboards/watch_stopped_bullet.json', 'storyboards/waking_with_barely_open_eyes.json', 'storyboards/hypnic_jerk.json']) {
    const spec = JSON.parse(fs.readFileSync(path.join(root, file), 'utf8'));
    const result = validateStoryboard(spec);
    assert.deepEqual(result.errors, [], `${file}: ${result.errors.join('; ')}`);
  }
});
