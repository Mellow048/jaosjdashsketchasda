/**
 * MOTION DIRECTOR — the framework layer that makes narration, blocking and camera
 * agree with each other.
 *
 * It exists because the engine used to:
 *   1. lerp an actor's world position across a beat while the actor kept an `idle`
 *      pose  ->  characters GLIDED from A to B like furniture on wheels,
 *   2. drop the actor at the new beat's `from` even if they were somewhere else
 *      -> characters TELEPORTED,
 *   3. run one long smoothstep push per beat (~2.8s)  ->  the "boring slow zoom"
 *      the Director's Bible explicitly bans,
 *   4. hardcode `eyeState`/`mouthState`  ->  narration details such as
 *      "eyes barely open" could never reach the rig.
 *
 * Everything here is a pure function of (storyboard, time), so the Playwright
 * export stays 100% deterministic: no state, no clocks, no randomness.
 *
 * API
 *   const plan = MotionDirector.prepare(storyboardSpec);
 *   plan.sampleActor(beat, actorIndex, t) -> { pos, forward, gait, animTime, eyes, mouth, moving, speed }
 *   plan.sampleCamera(beat, t)            -> { from,to,lookFrom,lookTo,fovFrom,fovTo,e,cutAge,shotIndex }
 *   MotionDirector.audit(storyboardSpec)  -> [issues]  (the pre-delivery gate)
 */
(function (root, factory) {
  var api = factory();
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (root) root.MotionDirector = api;
})(typeof window !== 'undefined' ? window : (typeof globalThis !== 'undefined' ? globalThis : this), function () {
  'use strict';

  var DEFAULTS = {
    stride: 2.2,        // world units per full gait cycle (2 steps)
    minCycle: 0.42,     // cycles / second floor (prevents zombie slow-motion)
    maxCycle: 1.55,     // cycles / second ceiling
    maxWalk: 2.6,       // u/s
    maxRun: 5.6,        // u/s — used to stretch a travel window instead of teleporting
    runPeak: 3.1,       // peak speed that flips walk -> run
    catchUpMin: 0.30,   // shortest corrective walk
    maxShot: 1.90,      // every shot must cut before this (retention rule)
    minShot: 0.80,
    cutLead: 0.35,      // anticipation: cut this long BEFORE the hero word
    blinkEvery: 3.3,
    blinkDur: 0.14,
    punchFov: 3.2,      // impact punch on hero words
    punchDur: 0.20
  };

  /* ------------------------------------------------------------------ vec */
  function lerp(a, b, t) { return a + (b - a) * t; }
  function clamp(x, a, b) { return x < a ? a : (x > b ? b : x); }
  function smooth(u) { u = clamp(u, 0, 1); return u * u * (3 - 2 * u); }
  function lerp3(a, b, t) { return [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)]; }
  function sub(a, b) { return [a[0] - b[0], a[1] - b[1], a[2] - b[2]]; }
  function add(a, b) { return [a[0] + b[0], a[1] + b[1], a[2] + b[2]]; }
  function scale(a, s) { return [a[0] * s, a[1] * s, a[2] * s]; }
  function len(a) { return Math.sqrt(a[0] * a[0] + a[1] * a[1] + a[2] * a[2]); }
  function dot(a, b) { return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; }
  function dist(a, b) { return len(sub(a, b)); }
  function norm(a) { var l = len(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; }
  function mix(a, b, t) { return [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)]; }
  function assign(dst, src) { for (var k in src) if (Object.prototype.hasOwnProperty.call(src, k)) dst[k] = src[k]; return dst; }

  var LOCOMOTION = { walk: 1, run: 1, walk_hold: 1, walk_carry: 1, walk_talk: 1, run_hold: 1 };

  /* --------------------------------------------------------------- moves */
  // A move is a physical translation whose gait phase is advanced by DISTANCE,
  // not by wall-clock, so the feet never skate on the floor.
  function makeMove(t0, t1, a, b, cfgPhase, fw) {
    var dur = Math.max(0.05, cfgPhase.dur || (t1 - t0));
    var d = dist(a, b);
    var N = 32;
    var tab = new Float64Array(N + 1);
    var ph = cfgPhase.phase;
    var step = dur / N;
    for (var k = 0; k <= N; k++) {
      tab[k] = ph;
      var u = (k + 0.5) / N;
      var speed = d * 6 * u * (1 - u) / dur;          // d/du of smoothstep = 6u(1-u)
      ph += clamp(speed / cfgPhase.cfg.stride, cfgPhase.cfg.minCycle, cfgPhase.cfg.maxCycle) * step;
    }
    var peak = d * 1.5 / dur;
    return {
      t0: t0, t1: t0 + dur, a: a, b: b, d: d, dur: dur, peak: peak,
      tab: tab, N: N, phaseEnd: ph,
      gait: peak > cfgPhase.cfg.runPeak ? 'run' : 'walk',
      dir: d > 1e-4 ? norm(sub(b, a)) : (fw || [0, 0, 1])
    };
  }

  function sampleTrack(track, t) {
    var mv = track.moves, i, m = null;
    for (i = 0; i < mv.length; i++) {
      if (t >= mv[i].t0 && t <= mv[i].t1) { m = mv[i]; break; }
    }
    if (!m) {
      var last = null;
      for (i = 0; i < mv.length; i++) if (mv[i].t1 <= t) last = mv[i];
      if (!last) return { pos: (mv.length ? mv[0].a : track.home).slice(), gait: 'idle', phase: 0, moving: false, dir: track.fwd, moveAge: 99 };
      return { pos: last.b.slice(), gait: 'idle', phase: last.phaseEnd, moving: false, dir: track.fwd, moveAge: 99, sinceStop: t - last.t1 };
    }
    var u = clamp((t - m.t0) / m.dur, 0, 1);
    var e = smooth(u);
    var f = u * m.N, k = Math.min(m.N - 1, Math.floor(f)), fr = f - k;
    var phase = m.tab[k] + (m.tab[k + 1] - m.tab[k]) * fr;
    return {
      pos: lerp3(m.a, m.b, e), gait: m.gait, phase: phase, moving: true, u: u, moveAge: t - m.t0, sinceStop: 0,
      speed: m.peak * 6 * u * (1 - u) / 1.5, dir: m.dir
    };
  }

  /* ---------------------------------------------------------------- cues */
  // Narration keywords that REQUIRE a visible detail. This is the mechanism that
  // stops "the narrator says it, the video ignores it".
  var EYE_KEYWORDS = {
    eyes: 'half', eye: 'half', waking: 'half', wakes: 'half', woke: 'half', wake: 'half',
    asleep: 'closed', sleeping: 'closed', slept: 'closed', unconscious: 'closed',
    blink: 'blink', blinked: 'blink', blinking: 'blink',
    squint: 'squint', squinted: 'squint', glare: 'squint', staring: 'wide', stare: 'wide'
  };

  function wordKey(w) { return String(w || '').toLowerCase().replace(/[^a-z]/g, ''); }

  function buildCues(beat, spec, cfg, seedIndex) {
    var eyes = [];
    if (typeof spec.eyes === 'string') eyes.push({ t: beat.start, state: spec.eyes });
    else if (Array.isArray(spec.eyes)) {
      spec.eyes.forEach(function (e) { eyes.push({ t: beat.start + (e.at || 0), state: e.state }); });
    }
    // narration-driven detail: fire 0.12s BEFORE the word (anticipatory framing)
    var timedWords = beat.wordTimings || [];
    for (var i = 0; i < timedWords.length; i++) {
      var k = wordKey(timedWords[i].word);
      if (EYE_KEYWORDS[k]) eyes.push({ t: timedWords[i].start - 0.12, state: EYE_KEYWORDS[k] });
    }
    for (var j = 0; j < timedWords.length; j++) {
      if (wordKey(timedWords[j].word) === 'blink') eyes.push({ t: timedWords[j].start - 0.12, state: 'blink', dur: cfg.blinkDur });
    }
    eyes.sort(function (a, b) { return a.t - b.t; });

    // deterministic idle blinks so a held close-up never looks dead
    var blinks = [];
    var off = 0.9 + ((seedIndex * 0.37 + beat.start * 0.61) % 1.1);
    for (var t = beat.start + off; t < beat.end; t += cfg.blinkEvery) {
      blinks.push({ t: t, state: 'blink', dur: cfg.blinkDur });
    }
    eyes = eyes.concat(blinks).sort(function (a, b) { return a.t - b.t; });

    // mouth driven by the actual spoken words (true lip-sync, not a 7Hz toggle)
    var mouth = [];
    var VIS = ['talk', 'open', 'talk', 'o', 'talk', 'open'];
    for (var m = 0; m < timedWords.length; m++) {
      var w = timedWords[m];
      mouth.push({ t: w.start, state: VIS[m % VIS.length], dur: Math.max(0.07, w.end - w.start) });
    }
    return { eyes: eyes, mouth: mouth };
  }

  function sampleCueList(list, t, fallback) {
    var state = fallback;
    for (var i = 0; i < list.length; i++) {
      var c = list[i];
      if (t < c.t) break;
      if (c.dur) { if (t < c.t + c.dur) return c.state; }
      else state = c.state;
    }
    return state;
  }

  function activeWord(beat, t) {
    var w = beat.wordTimings || [];
    for (var i = 0; i < w.length; i++) if (t >= w[i].start && t < w[i].end) return { word: w[i], index: i };
    return null;
  }

  function heroWordTime(beat) {
    if (!beat.highlight) return null;
    var want = wordKey(beat.highlight);
    var w = beat.wordTimings || [];
    for (var i = 0; i < w.length; i++) {
      var k = wordKey(w[i].word);
      if (k === want || k.indexOf(want) === 0 || want.indexOf(k) === 0) return w[i].start;
    }
    return null;
  }

  /* --------------------------------------------------------------- shots */
  // Turns ONE declared camera move into 1..N hard-cut shots. This is what kills
  // the banned "slow linear zoom": every beat longer than maxShot is cut into
  // purposeful, differently-framed shots with a snap-in ease.
  function subjectPoint(beat) {
    var acc = [0, 0, 0], n = 0;
    (beat.actors || []).forEach(function (a) {
      var p = a.to || a.from; if (!p) return;
      acc = add(acc, p); n++;
    });
    if (!n) return null;
    var c = scale(acc, 1 / n);
    return [c[0], c[1] + 2.9, c[2]];   // chest height, not feet
  }

  // Move a look target's HEIGHT until the subject's head lands at `fill` of
  // the frame, solved against the real projection (4 Newton steps converge).
  // Vertical-only, so a follow-camera keeps the authored horizontal framing.
  function fitLookY(cam, look, fovDeg, headPt, fill) {
    var half = Math.tan(fovDeg * Math.PI / 180 / 2);
    var ly = look[1];
    for (var i = 0; i < 4; i++) {
      var p = [look[0], ly, look[2]];
      var f = norm(sub(p, cam));
      var up = [0, 1, 0];
      var u = norm(sub(up, scale(f, dot(up, f))));
      var v = sub(headPt, cam);
      var z = dot(v, f);
      if (z < 0.25) return ly;
      var ndc = dot(v, u) / z / half;
      ly += (ndc - fill) * z * half * 0.9;
    }
    return ly;
  }

  // TR = [from, to] of the only actor in the beat. The camera then LOCKS onto
  // the subject horizontally instead of trusting a hand-written look target,
  // which is what used to let a walking character slide out of frame.
  function frameShot(k, total, A, B, LA, LB, fA, fB, S, TR) {
    var t0 = k / total, t1 = (k + 1) / total;
    var base0 = lerp3(A, B, t0), base1 = lerp3(A, B, t1);
    var look0 = lerp3(LA, LB, t0), look1 = lerp3(LA, LB, t1);
    var fov0 = lerp(fA, fB, t0), fov1 = lerp(fA, fB, t1);
    if (TR) {
      var e0 = t0 * t0 * (3 - 2 * t0), e1 = t1 * t1 * (3 - 2 * t1);
      look0 = [lerp(TR[0][0], TR[1][0], e0), look0[1], lerp(TR[0][2], TR[1][2], e0)];
      look1 = [lerp(TR[0][0], TR[1][0], e1), look1[1], lerp(TR[0][2], TR[1][2], e1)];
    }
    if (!S) return { from: base0, to: base1, lookFrom: look0, lookTo: look1, fovFrom: fov0, fovTo: fov1 };

    // Shot variety without new geometry risk: change the LENS, not the
    // position. A narrower fov seen from the identical camera point can only
    // remove what is in the way, so an insert never lands inside a desk or a
    // wall. Each endpoint is then re-aimed so the head sits at `fill`.
    var mid = lerp3(base0, base1, 0.5);
    var radius = Math.max(2.6, dist(mid, S));
    var variant = total === 1 ? 0 : (k % 3);

    function aim(cam, look, fovDeg, fill) {
      var headPt = [look[0], S[1] + 2.95, look[2]];
      return [look[0], fitLookY(cam, look, fovDeg, headPt, fill), look[2]];
    }

    if (variant === 0) {                       // authored push, head-safe aim
      return {
        from: base0, to: base1, fovFrom: fov0, fovTo: fov1,
        lookFrom: aim(base0, look0, fov0, 0.70), lookTo: aim(base1, look1, fov1, 0.70)
      };
    }
    if (variant === 1) {                       // medium insert, same point
      var f1a = fov0 * 0.78, f1b = fov1 * 0.78;
      return {
        from: base0, to: base1, fovFrom: f1a, fovTo: f1b,
        lookFrom: aim(base0, look0, f1a, 0.66), lookTo: aim(base1, look1, f1b, 0.66)
      };
    }
    // counter-angle: a gentle 7deg orbit at the same radius
    var flat = Math.hypot(mid[0] - S[0], mid[2] - S[2]) || 1;
    var azim = Math.atan2(mid[0] - S[0], mid[2] - S[2]);
    var elev = Math.atan2(mid[1] - S[1], flat);
    var az = azim - 0.12;
    var el = clamp(elev - 0.06, -0.05, 0.85);
    var cam = [
      S[0] + Math.sin(az) * Math.cos(el) * radius,
      S[1] + Math.sin(el) * radius,
      S[2] + Math.cos(az) * Math.cos(el) * radius
    ];
    var f2a = fov1 * 0.88, f2b = fov1 * 0.92;
    return {
      from: cam, to: cam, fovFrom: f2a, fovTo: f2b,
      lookFrom: aim(cam, look0, f2a, 0.68), lookTo: aim(cam, look1, f2b, 0.68)
    };
  }

  function buildShots(beat, cfg) {
    var D = Math.max(0.05, beat.end - beat.start);
    var cam = beat.camera || {};
    var A = cam.from || [0, 4.2, 8], B = cam.to || A.slice();
    var LA = cam.lookFrom || [0, 3.8, 0], LB = cam.lookTo || LA.slice();
    var fA = cam.fovFrom != null ? cam.fovFrom : (cam.fovTo != null ? cam.fovTo : 45);
    var fB = cam.fovTo != null ? cam.fovTo : fA;
    var S = subjectPoint(beat);
    var TR = (beat.actors && beat.actors.length === 1 && beat.actors[0].from && beat.actors[0].to)
      ? [beat.actors[0].from, beat.actors[0].to] : null;

    if (Array.isArray(beat.shots) && beat.shots.length) {
      var shots = beat.shots.map(function (s, i, arr) {
        var t0 = s.at != null ? beat.start + s.at : beat.start + (D * i) / arr.length;
        var t1 = i + 1 < arr.length
          ? (arr[i + 1].at != null ? beat.start + arr[i + 1].at : beat.start + (D * (i + 1)) / arr.length)
          : beat.end;
        var c = s.camera || {};
        return {
          start: t0, end: t1,
          from: c.from || A, to: c.to || c.from || A,
          lookFrom: c.lookFrom || LA, lookTo: c.lookTo || c.lookFrom || LA,
          fovFrom: c.fovFrom != null ? c.fovFrom : fA,
          fovTo: c.fovTo != null ? c.fovTo : c.fovFrom || fA,
          roll: c.roll || 0, snap: true
        };
      });
      return { shots: shots, authored: true, cut: shots.length > 1 };
    }

    var n = D <= cfg.maxShot ? 1 : Math.ceil(D / 1.7);
    var cuts = [];
    for (var k = 1; k < n; k++) cuts.push(beat.start + (D * k) / n);

    // anticipation: pull the nearest cut 0.35s ahead of the hero word
    var hero = heroWordTime(beat);
    if (hero != null && cuts.length) {
      var target = hero - cfg.cutLead;
      if (target > beat.start + cfg.minShot && target < beat.end - cfg.minShot) {
        var best = 0, bd = 1e9;
        for (var c = 0; c < cuts.length; c++) {
          var dd = Math.abs(cuts[c] - target);
          if (dd < bd) { bd = dd; best = c; }
        }
        cuts[best] = target;
      }
    }
    cuts.sort(function (a, b) { return a - b; });
    var bounds = [beat.start].concat(cuts, [beat.end]);
    // normalise: repeatedly split the longest segment so no shot outlives the cap
    for (var g = 0; g < 10; g++) {
      var wi = -1, wl = 0;
      for (var q = 0; q < bounds.length - 1; q++) {
        var L = bounds[q + 1] - bounds[q];
        if (L > wl) { wl = L; wi = q; }
      }
      if (wl <= cfg.maxShot) break;
      bounds.splice(wi + 1, 0, (bounds[wi] + bounds[wi + 1]) / 2);
    }
    var out = [];
    for (var i = 0; i < bounds.length - 1; i++) {
      var fr = frameShot(i, bounds.length - 1, A, B, LA, LB, fA, fB, S, TR);
      fr.start = bounds[i]; fr.end = bounds[i + 1]; fr.snap = true;
      out.push(fr);
    }
    return { shots: out, authored: false, cut: out.length > 1 };
  }

  /* ------------------------------------------------------------- prepare */
  function prepare(sb, opts) {
    var cfg = assign(assign({}, DEFAULTS), opts || {});
    var beats = (sb && sb.beats) || [];
    var trackMap = new WeakMap();
    var shotMap = new WeakMap();
    var cueMap = new WeakMap();
    var slotMap = new WeakMap();
    var carry = Object.create(null);
    var slotCounter = Object.create(null);
    var nextSlot = 0;

    beats.forEach(function (beat, bi) {
      var tracks = [];
      var cues = [];
      var occ = Object.create(null);
      var slots = [];
      (beat.actors || []).forEach(function (spec, ai) {
        var arch = spec.archetype || 'ref_guy';
        occ[arch] = (occ[arch] || 0) + 1;
        var key = (beat.scene || '-') + '|' + arch + '|' + occ[arch];
        slots[ai] = slotCounter[key] = (slotCounter[key] === undefined ? nextSlot++ : slotCounter[key]);
        var prev = carry[key] || null;
        var declaredFrom = (spec.from || [0, 0, 0]).slice();
        var declaredTo = (spec.to || declaredFrom).slice();
        var fw = spec.forward ? norm(spec.forward) : (prev ? prev.forward : [0, 0, 1]);
        var moves = [];
        var phase = prev ? prev.phase : 0;
        var pos = prev ? prev.pos : declaredFrom;

        // (A) corrective walk when the previous beat left the actor somewhere else
        if (prev) {
          var gap = dist(pos, declaredFrom);
          if (gap > 0.006) {
            var needA = Math.max(cfg.catchUpMin * 0.8, Math.min(cfg.catchUpMin * 4, gap / cfg.maxRun));
            var m1 = makeMove(beat.start, beat.start + needA, pos, declaredFrom, { phase: phase, cfg: cfg }, fw);
            moves.push(m1); phase = m1.phaseEnd;
          }
        }
        // (B) the authored travel — stretched, never teleported
        var fromPos = moves.length ? declaredFrom : pos;
        var travel = dist(fromPos, declaredTo);
        if (travel > 0.05) {
          var t0 = moves.length ? moves[moves.length - 1].t1 : beat.start;
          var win = Math.max(beat.end - t0, travel / cfg.maxRun, 0.12);
          var m2 = makeMove(t0, t0 + win, fromPos, declaredTo, { phase: phase, cfg: cfg }, fw);
          moves.push(m2); phase = m2.phaseEnd;
        }

        var track = { moves: moves, fwd: fw, home: pos.slice(), phaseEnd: phase };
        var endState = sampleTrack(track, beat.end);
        carry[key] = { pos: endState.pos, forward: fw, phase: phase };
        tracks[ai] = track;
        cues[ai] = buildCues(beat, spec, cfg, ai);
      });
      trackMap.set(beat, tracks);
      cueMap.set(beat, cues);
      slotMap.set(beat, slots);
      shotMap.set(beat, buildShots(beat, cfg));
    });

    function sampleActor(beat, ai, t) {
      var tracks = trackMap.get(beat);
      var track = tracks && tracks[ai];
      if (!track) return null;
      var st = sampleTrack(track, t);
      var cue = (cueMap.get(beat) || [])[ai] || { eyes: [], mouth: [] };
      var word = activeWord(beat, t);
      var mouth = word ? sampleCueList(cue.mouth, t, 'closed') : 'closed';
      return {
        pos: st.pos,
        forward: st.moving ? st.dir : track.fwd,
        gait: st.gait,
        moving: st.moving,
        speed: st.speed || 0,
        moveAge: st.moveAge || 0,
        sinceStop: st.sinceStop === undefined ? 99 : st.sinceStop,
        u: st.u || 0,
        // feed the rig a phase-locked clock: HumanAnimations.walk() uses t*6.4
        animTime: st.phase / 6.4,
        phase: st.phase,
        eyes: sampleCueList(cue.eyes, t, 'neutral'),
        mouth: mouth,
        wordIndex: word ? word.index : -1
      };
    }

    function sampleCamera(beat, t) {
      var plan = shotMap.get(beat);
      if (!plan) return null;
      var shots = plan.shots, s = shots[shots.length - 1], idx = shots.length - 1;
      for (var i = 0; i < shots.length; i++) {
        if (t >= shots[i].start && t < shots[i].end) { s = shots[i]; idx = i; break; }
      }
      var u = clamp((t - s.start) / Math.max(0.04, s.end - s.start), 0, 1);
      var e = 1 - Math.pow(1 - u, 2.6);      // snap in, then settle (never a slow linear zoom)
      var cutAge = t - s.start;
      var sys = s.snap ? 0 : 0;
      // impact punch on the hero word
      var hero = heroWordTime(beat);
      var punch = 0;
      if (hero != null) {
        var age = t - hero;
        if (age >= 0 && age < cfg.punchDur) punch = cfg.punchFov * (1 - age / cfg.punchDur);
      }
      return {
        from: s.from, to: s.to, lookFrom: s.lookFrom, lookTo: s.lookTo,
        fovFrom: s.fovFrom, fovTo: s.fovTo, roll: s.roll || 0,
        e: e, u: u, cutAge: cutAge, isCutStart: cutAge < 0.09,
        shotIndex: idx, shotCount: shots.length, punch: punch, sys: sys
      };
    }

    return {
      sampleActor: sampleActor,
      sampleCamera: sampleCamera,
      // stable pool slot per character so the rig is not rebuilt on every re-order
      slotFor: function (beat, ai) { var sl = slotMap.get(beat); return sl ? sl[ai] : ai; },
      config: cfg,
      // exported for the audit + HUD
      _tracks: trackMap, _cues: cueMap, _shots: shotMap,
      describe: function (beat) {
        var p = shotMap.get(beat);
        return { shots: p ? p.shots.length : 0, authored: p ? p.authored : false };
      }
    };
  }

  /* --------------------------------------------------------------- audit */
  function audit(sb, opts) {
    var cfg = assign(assign({}, DEFAULTS), opts || {});
    var issues = [];
    var beats = (sb && sb.beats) || [];
    var lastEnd = Object.create(null);

    function push(level, code, bi, msg, fixedBy) {
      issues.push({ level: level, code: code, beat: bi, msg: msg, fixedBy: fixedBy || null });
    }

    beats.forEach(function (beat, bi) {
      var D = Math.max(0.05, beat.end - beat.start);
      var words = beat.wordTimings || [];
      var plan = null;
      try { plan = buildShots(beat, cfg); } catch (e) { plan = null; }

      /* --- camera: retention rules --- */
      var cam = beat.camera || {};
      var A = cam.from || [0, 0, 0], B = cam.to || A;
      var camMove = dist(A, B) + Math.abs((cam.fovTo || 45) - (cam.fovFrom || 45)) * 0.08;
      if (D > 2.0 && camMove < 1.0 && (!plan || plan.shots.length < 2)) {
        push('error', 'SLOW_ZOOM', bi, 'Beat is ' + D.toFixed(2) + 's with a near-static push (banned slow zoom).');
      }
      if (D > cfg.maxShot) {
        if (plan && plan.shots.length > 1) {
          push('info', 'CUTS_AUTO', bi, D.toFixed(2) + 's beat auto-cut into ' + plan.shots.length + ' shots.', 'motion-director');
        } else {
          push('warn', 'NO_CUTS', bi, D.toFixed(2) + 's beat with a single shot.');
        }
      }

      /* --- actors: motion honesty --- */
      var occA = Object.create(null);
      (beat.actors || []).forEach(function (spec, ai) {
        var archA = spec.archetype || 'ref_guy';
        occA[archA] = (occA[archA] || 0) + 1;
        var key = (beat.scene || '-') + '|' + archA + '|' + occA[archA];
        var from = spec.from || [0, 0, 0], to = spec.to || from;
        var travel = dist(from, to);
        var act = spec.action || 'idle';
        var isLoco = !!LOCOMOTION[act];

        if (lastEnd[key]) {
          var jump = dist(lastEnd[key], from);
          if (jump > 0.35) {
            push('error', 'TELEPORT', bi,
              (spec.archetype || 'actor#' + ai) + ' is ' + jump.toFixed(2) + 'u away from where the previous beat left them (A->B snap).',
              'motion-director');
          }
        }
        if (travel > 0.25 && !isLoco) {
          push('error', 'GLIDE', bi,
            (spec.archetype || 'actor#' + ai) + ' travels ' + travel.toFixed(2) + 'u with action "' + act + '" (no walk cycle => furniture glide).',
            'motion-director');
        }
        if (isLoco && travel < 0.2) {
          push('warn', 'WALK_IN_PLACE', bi, (spec.archetype || 'actor#' + ai) + ' plays "' + act + '" but never leaves the spot.', 'motion-director');
        }
        if (travel > 0.25) {
          var peak = travel * 1.5 / D;
          if (peak > cfg.maxWalk * 2.2) push('warn', 'OVERSPEED', bi, 'Travel needs ' + peak.toFixed(1) + 'u/s (cap ' + cfg.maxRun + ').');
        }

        /* --- narration detail coverage --- */
        var eyeCue = typeof spec.eyes !== 'undefined';
        var kwHit = words.filter(function (w) { return !!EYE_KEYWORDS[wordKey(w.word)]; });
        if (kwHit.length && !eyeCue) {
          push('info', 'EYE_CUE_AUTO', bi,
            'Narration says "' + kwHit[0].word + '" -> auto eye cue "' + EYE_KEYWORDS[wordKey(kwHit[0].word)] + '".',
            'motion-director');
        }
        lastEnd[key] = to;
      });

      /* --- dead beat (mannequin) --- */
      var anyAction = (beat.actors || []).some(function (a) {
        return (a.action || 'idle') !== 'idle' || !!a.actionAfter || !!a.prevAction;
      });
      var anyMove = (beat.actors || []).some(function (a) { return dist(a.from || [0, 0, 0], a.to || a.from || [0, 0, 0]) > 0.2; });
      if (!anyAction && !anyMove && D > 1.4 && words.length >= 3) {
        push('error', 'DEAD_BEAT', bi, D.toFixed(2) + 's of narration with every actor parked on "idle" (banned static mannequin).');
      }

      /* --- subtitle hygiene --- */
      var STOP = { the: 1, a: 1, an: 1, of: 1, to: 1, and: 1, in: 1, it: 1, was: 1, is: 1, his: 1, her: 1, he: 1, she: 1, that: 1, for: 1,
        my: 1, me: 1, i: 1, we: 1, our: 1, you: 1, your: 1, they: 1, them: 1, their: 1, this: 1, these: 1, those: 1,
        on: 1, at: 1, by: 1, with: 1, from: 1, as: 1, but: 1, or: 1, not: 1, no: 1, so: 1, if: 1, then: 1, there: 1, here: 1, up: 1, out: 1 };
      var seen = Object.create(null);
      words.forEach(function (w) {
        var k = String(w.word || '').toLowerCase();
        if (!k) return;
        if (seen[k]) {
          var isStop = !!STOP[k.replace(/[^a-z]/g, '')];
          push(isStop ? 'warn' : 'error', 'DUP_WORD', bi,
            'Subtitle word "' + w.word + '" repeats inside one beat' + (isStop ? ' (grammar word — acceptable).' : ' — hero words must never repeat.'));
        }
        seen[k] = 1;
      });
      if (!words.length) push('warn', 'NO_WORD_TIMINGS', bi, 'Beat has no wordTimings: lip-sync and 1-word captions fall back to guessing.');

      var span = words.length ? (words[words.length - 1].end - words[0].start) : 0;
      if (words.length && span < D * 0.45) {
        push('warn', 'DEAD_AIR', bi, 'Narration covers only ' + Math.round((span / D) * 100) + '% of the beat (silent gap).');
      }
    });

    return issues;
  }

  function summarise(issues) {
    var s = { error: 0, warn: 0, info: 0, autoFixed: 0 };
    issues.forEach(function (i) {
      s[i.level] = (s[i.level] || 0) + 1;
      if (i.fixedBy) s.autoFixed++;
    });
    return s;
  }

  return {
    DEFAULTS: DEFAULTS,
    prepare: prepare,
    audit: audit,
    summarise: summarise,
    // exposed for unit tests / tooling
    _internal: {
      makeMove: makeMove, sampleTrack: sampleTrack, buildShots: buildShots,
      buildCues: buildCues, heroWordTime: heroWordTime, subjectPoint: subjectPoint
    }
  };
});
