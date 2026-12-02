/**
 * Dependency-free validation for declarative storyboard files.
 * Kept separate from the browser engine so storyboards can be preflighted in CI.
 */
const BUILTIN_SCENES = new Set([
  'bedroom', 'atelier', 'street', 'childhood_wall', 'art_lab', 'observatory',
  'hallway', 'classroom', 'beach', 'underwater', 'auditorium', 'stage', 'ocean', 'deep'
]);
const PRESETS = new Set(['hallway', 'classroom', 'beach', 'underwater', 'auditorium', 'stage']);
const EXISTING_SCENE_PRESETS = new Set(['bedroom', 'atelier', 'street', 'childhood_wall', 'art_lab', 'observatory']);
export const STORYBOARD_CATALOG = Object.freeze({
  moods: Object.freeze(['neutral', 'sadness', 'fear', 'positive']),
  fx: Object.freeze(['none', 'ocean_waves', 'underwater']),
  archetypes: Object.freeze(['ref_guy', 'detective', 'artist', 'aunt', 'aunt_young', 'uncle', 'vendor', 'expert', 'principal', 'student_boy', 'student_girl', 'police_chief', 'girlfriend', 'shooter']),
  actions: Object.freeze(['idle', 'sleep', 'wake', 'lie_down', 'walk', 'walk_hold', 'hang_painting', 'inspect_magnifier', 'trade_coins', 'admire_painting', 'hands_up', 'sit_chair', 'kneel_hostage', 'swim', 'pull_rope', 'cheer', 'hold_prop', 'hold_watch', 'stagger_chest', 'tuck_watch', 'pull_watch', 'kneel_impact', 'aim_pistol', 'run', 'jump', 'crouch_reach', 'hold_painting', 'point_desk', 'inspect_table']),
  expressions: Object.freeze(['neutral', 'sleepy', 'happy', 'sad', 'shock', 'angry_vein', 'angry_steam']),
  eyeStates: Object.freeze(['neutral', 'sleepy', 'wide', 'squint', 'blink'])
});
const MOODS = new Set(STORYBOARD_CATALOG.moods);
const FX = new Set(STORYBOARD_CATALOG.fx);
const ARCHETYPES = new Set(STORYBOARD_CATALOG.archetypes);
const ACTIONS = new Set(STORYBOARD_CATALOG.actions);
const EXPRESSIONS = new Set(STORYBOARD_CATALOG.expressions);
const EYE_STATES = new Set(STORYBOARD_CATALOG.eyeStates);

function isFiniteNumber(value) {
  return typeof value === 'number' && Number.isFinite(value);
}

function isVector3(value) {
  return Array.isArray(value) && value.length === 3 && value.every(isFiniteNumber);
}

/** @returns {{ errors: string[], warnings: string[], summary: object|null }} */
export function validateStoryboard(spec, { requireFullCoverage = true } = {}) {
  const errors = [];
  const warnings = [];
  const fail = (path, message) => errors.push(`${path}: ${message}`);
  if (!spec || typeof spec !== 'object' || Array.isArray(spec)) {
    return { errors: ['storyboard: expected a JSON object'], warnings, summary: null };
  }
  if (typeof spec.title !== 'string' || !spec.title.trim()) fail('title', 'must be a non-empty string');
  if (!isFiniteNumber(spec.fps) || spec.fps <= 0 || spec.fps > 120) fail('fps', 'must be a number in the range (0, 120]');
  if (!isFiniteNumber(spec.duration) || spec.duration <= 0) fail('duration', 'must be a positive finite number');
  if (typeof spec.aspect === 'string' && !['9:16', '16:9', '1:1'].includes(spec.aspect)) {
    warnings.push(`aspect: ${spec.aspect} is non-standard; exporter falls back to portrait unless it is 16:9`);
  }
  if (!Array.isArray(spec.beats) || spec.beats.length === 0) {
    fail('beats', 'must be a non-empty array');
    return { errors, warnings, summary: null };
  }

  if (spec.scenes !== undefined && (!spec.scenes || typeof spec.scenes !== 'object' || Array.isArray(spec.scenes))) {
    fail('scenes', 'must be an object keyed by scene ID');
    return { errors, warnings, summary: null };
  }
  const declaredScenes = new Set(Object.keys(spec.scenes || {}));
  for (const [id, scene] of Object.entries(spec.scenes || {})) {
    if (!id.trim()) fail('scenes', 'scene IDs cannot be empty');
    if (!scene || typeof scene !== 'object' || Array.isArray(scene)) {
      fail(`scenes.${id}`, 'must be an object');
      continue;
    }
    if (scene.preset && !PRESETS.has(scene.preset) && !(id === scene.preset && EXISTING_SCENE_PRESETS.has(id))) {
      warnings.push(`scenes.${id}.preset: unknown preset "${scene.preset}"; dynamic scenes fall back to the auditorium preset`);
    }
    if (scene.fx && !FX.has(scene.fx)) warnings.push(`scenes.${id}.fx: unsupported effect "${scene.fx}"`);
  }

  let previousEnd = 0;
  let previousWordStart = -Infinity;
  let maxActors = 0;
  for (const [index, beat] of spec.beats.entries()) {
    const p = `beats[${index}]`;
    if (!beat || typeof beat !== 'object' || Array.isArray(beat)) {
      fail(p, 'must be an object');
      continue;
    }
    if (!isFiniteNumber(beat.start) || !isFiniteNumber(beat.end) || beat.start < 0 || beat.end <= beat.start) {
      fail(p, 'start and end must be finite numbers with 0 <= start < end');
      continue;
    }
    if (isFiniteNumber(spec.duration) && beat.end > spec.duration + 1e-6) fail(p, `ends at ${beat.end}s beyond duration ${spec.duration}s`);
    if (index === 0 && beat.start > 1e-6) warnings.push(`${p}: storyboard begins with a ${beat.start.toFixed(3)}s blank interval`);
    if (index > 0 && beat.start < previousEnd - 1e-6) fail(p, `overlaps the preceding beat (previous end ${previousEnd}s)`);
    if (requireFullCoverage && index > 0 && beat.start > previousEnd + 1e-6) warnings.push(`${p}: ${ (beat.start - previousEnd).toFixed(3) }s gap after preceding beat`);
    previousEnd = beat.end;

    if (beat.scene && !declaredScenes.has(beat.scene) && !BUILTIN_SCENES.has(beat.scene)) {
      fail(`${p}.scene`, `"${beat.scene}" is not declared in scenes and is not a built-in scene`);
    }
    if (beat.mood && !MOODS.has(beat.mood)) warnings.push(`${p}.mood: unknown mood "${beat.mood}"`);
    if (beat.fx && !FX.has(beat.fx)) warnings.push(`${p}.fx: unsupported effect "${beat.fx}"`);

    if (beat.camera !== undefined) {
      if (!beat.camera || typeof beat.camera !== 'object' || Array.isArray(beat.camera)) {
        fail(`${p}.camera`, 'must be an object');
      } else {
        for (const key of ['from', 'to', 'lookFrom', 'lookTo']) {
          if (beat.camera[key] !== undefined && !isVector3(beat.camera[key])) fail(`${p}.camera.${key}`, 'must be a 3-number vector');
        }
        for (const key of ['fovFrom', 'fovTo', 'roll', 'shake']) {
          if (beat.camera[key] !== undefined && !isFiniteNumber(beat.camera[key])) fail(`${p}.camera.${key}`, 'must be finite');
        }
      }
    }
    if (beat.actors !== undefined && !Array.isArray(beat.actors)) fail(`${p}.actors`, 'must be an array');
    const actors = Array.isArray(beat.actors) ? beat.actors : [];
    maxActors = Math.max(maxActors, actors.length);
    actors.forEach((actor, actorIndex) => {
      const ap = `${p}.actors[${actorIndex}]`;
      if (!actor || typeof actor !== 'object' || Array.isArray(actor)) {
        fail(ap, 'must be an object');
        return;
      }
      for (const key of ['from', 'to', 'forward']) {
        if (actor[key] !== undefined && !isVector3(actor[key])) fail(`${ap}.${key}`, 'must be a 3-number vector');
      }
      if (actor.archetype && !ARCHETYPES.has(actor.archetype)) fail(`${ap}.archetype`, `unknown character archetype "${actor.archetype}"`);
      for (const key of ['action', 'actionAfter', 'prevAction']) {
        if (actor[key] && !ACTIONS.has(actor[key])) fail(`${ap}.${key}`, `unknown action "${actor[key]}"`);
      }
      for (const key of ['expr', 'exprAfter']) {
        if (actor[key] && !EXPRESSIONS.has(actor[key])) fail(`${ap}.${key}`, `unknown expression "${actor[key]}"`);
      }
      if (actor.eyeState && !EYE_STATES.has(actor.eyeState)) fail(`${ap}.eyeState`, `unknown eye state "${actor.eyeState}"`);
      if (actor.performance !== undefined && !Array.isArray(actor.performance)) {
        fail(`${ap}.performance`, 'must be an ordered array of in-beat action cues');
      } else if (Array.isArray(actor.performance)) {
        let previousAt = -Infinity;
        actor.performance.forEach((cue, cueIndex) => {
          const cp = `${ap}.performance[${cueIndex}]`;
          if (!cue || typeof cue !== 'object' || Array.isArray(cue)) {
            fail(cp, 'must be an object');
            return;
          }
          if (!isFiniteNumber(cue.at) || cue.at < 0 || cue.at > beat.end - beat.start) fail(`${cp}.at`, 'must be a finite beat-relative time within the beat');
          if (cue.at <= previousAt) fail(`${cp}.at`, 'cue times must be strictly increasing');
          if (isFiniteNumber(cue.at)) previousAt = cue.at;
          if (cue.position !== undefined && !isVector3(cue.position)) fail(`${cp}.position`, 'must be a 3-number vector');
          if (cue.action && !ACTIONS.has(cue.action)) fail(`${cp}.action`, `unknown action "${cue.action}"`);
          if (cue.expr && !EXPRESSIONS.has(cue.expr)) fail(`${cp}.expr`, `unknown expression "${cue.expr}"`);
          if (cue.eyeState && !EYE_STATES.has(cue.eyeState)) fail(`${cp}.eyeState`, `unknown eye state "${cue.eyeState}"`);
          if (cue.blendDuration !== undefined && (!isFiniteNumber(cue.blendDuration) || cue.blendDuration < 0)) fail(`${cp}.blendDuration`, 'must be a non-negative finite number');
          if (cue.elapsed !== undefined && (!isFiniteNumber(cue.elapsed) || cue.elapsed < 0)) fail(`${cp}.elapsed`, 'must be a non-negative finite number');
        });
      }
    });

    if (beat.wordTimings !== undefined && !Array.isArray(beat.wordTimings)) fail(`${p}.wordTimings`, 'must be an array');
    if (Array.isArray(beat.wordTimings)) {
      beat.wordTimings.forEach((timing, wordIndex) => {
        const wp = `${p}.wordTimings[${wordIndex}]`;
        if (!timing || typeof timing.word !== 'string' || !timing.word.trim() || !isFiniteNumber(timing.start) || !isFiniteNumber(timing.end) || timing.end < timing.start) {
          fail(wp, 'requires a non-empty word and finite start/end with end >= start');
          return;
        }
        // Word intervals can intentionally begin just before a visual cut. Keep their order deterministic.
        if (timing.start < previousWordStart - 1e-6) fail(wp, 'word timings must be globally ordered by start time');
        previousWordStart = timing.start;
      });
    }
    if (beat.words !== undefined && (!Array.isArray(beat.words) || beat.words.some(word => typeof word !== 'string'))) {
      fail(`${p}.words`, 'must be an array of strings');
    }
  }
  if (isFiniteNumber(spec.duration)) {
    const lastEnd = spec.beats.filter(b => b && isFiniteNumber(b.end)).at(-1)?.end ?? 0;
    if (lastEnd < spec.duration - 1e-6) warnings.push(`beats: final ${ (spec.duration - lastEnd).toFixed(3) }s has no beat`);
  }
  if (maxActors > 12) warnings.push(`actors: peak of ${maxActors} actors may be expensive to render`);

  const summary = isFiniteNumber(spec.fps) && isFiniteNumber(spec.duration)
    ? { title: spec.title, fps: spec.fps, duration: spec.duration, totalFrames: Math.round(spec.fps * spec.duration), beats: spec.beats.length, peakActors: maxActors }
    : null;
  return { errors, warnings, summary };
}
