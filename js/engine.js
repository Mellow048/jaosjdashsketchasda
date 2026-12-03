/**
 * MODULE 5: FULL 34-SECOND 5-SCENE STORYBOARD DIRECTOR (Replicating 75ebd315.mp4 on Procedural Sketch Engine)
 * - Scene 1 (0.0–4.0s):   Aunt's Bedroom — Aunt & Nephew -> pans to sewing machine (Monochrome Graphite)
 * - Scene 2 (4.0–10.5s):  Sewing Machine Room — Nephew walks, kneels, pulls painting, lifts it ->
 *                         "It was a painting." triggers Falling Paint-Drop + Organic Watercolor COLOR SPLASH!
 * - Scene 3 (10.5–17.0s): WWII London Street — Uncle & London Street Vendor trading painting for coins!
 * - Scene 4 (17.0–22.0s): Signature Macro ("Picasso") -> Nephew opens Purple Doorway & exits with painting!
 * - Scene 5 (22.0–34.0s): Art Restoration Lab — Flip Calendar (2011->2019), Magnifying Glass, Expert + Nephew,
 *                         and soaring $0 -> $25,000,000 valuation counter!
 * - ZERO duplicate subtitle words; 100% deterministic Playwright `window.Engine.seekToFrame(n)`!
 */
(function (global) {
  'use strict';

  const { applyBoilingLine, applyMoodAndColor, createShaderSkybox, buildSceneRegistry, buildPresetSet } = global.SketchEnv;
  const { smoothstep, lerp, SimplexNoise2D, createRNG } = global.SketchMath;
  const StoryCompiler = global.StoryCompiler;
  const StoryDirector = global.StoryDirector;

  let scene, camera, renderer;
  let skyboxDome = null, sunLight = null, hemiLight = null;
  let sceneRegistry = null;
  let character = null;
  let secondaryChar = null;
  let bgChar = null;
  let actorPool = []; // Dynamic N-actor pool for one-shot JSON storyboards (20+ actors!)
  let customStoryboard = null; // 3rd Living Background Character (pedestrian / lab curator) // 2nd Reusable Human (Aunt in Scene 1, London Vendor in Scene 3, Art Expert in Scene 5!)
  let broll = null;
  let cameraRig = null;
  let storyDirector = null; // v2 continuity director (one continuous take for JSON storyboards)
  let storyEnv = null;
  let lastAudit = null;
  let defaultCaption = null; // title + subtitle of the built-in story, restored by resetToDefaultStory()
  let fxCanvas = null;
  let fxCtx = null;
  const splashNoise = new SimplexNoise2D(8821);

  let ready = false;
  let isPlaying = true;
  let rafId = null;
  let lastTimestamp = 0;

  // Clean, zero-duplicate narration script faithfully adapting 75ebd315.mp4!
  const NARRATOR_SCRIPT = [
    { start: 0.0,  end: 1.5,  scene: 'bedroom',        words: ['As', 'she', 'was', 'dying,'], mood: 'neutral', action: 'idle', expr: 'sad' },
    { start: 1.5,  end: 2.8,  scene: 'bedroom',        words: ['she', 'told', 'her', 'nephew'], mood: 'neutral', action: 'idle', expr: 'sad' },
    { start: 2.8,  end: 4.0,  scene: 'bedroom',        words: ['to', 'look', 'under', 'her', 'sewing', 'machine.'], mood: 'neutral', action: 'idle', expr: 'neutral' },
    { start: 4.0,  end: 5.6,  scene: 'atelier',        words: ['And', 'when', 'he', 'did,'], mood: 'neutral', action: 'walk', expr: 'neutral' },
    { start: 5.6,  end: 7.4,  scene: 'atelier',        words: ['he', 'found', 'something', 'wrapped', 'in', 'old', 'newspaper.'], mood: 'neutral', action: 'crouch_reach', expr: 'neutral' },
    { start: 7.4,  end: 9.0,  scene: 'atelier',        words: ['It', 'was', 'a', 'painting.'], highlight: 'painting.', mood: 'positive', action: 'hold_painting', expr: 'shock' },
    { start: 9.0,  end: 10.5, scene: 'atelier',        words: ['According', 'to', 'his', 'family,'], mood: 'positive', action: 'hold_painting', expr: 'happy' },
    { start: 10.5, end: 13.0, scene: 'street',         words: ['his', 'uncle', 'bought', 'it', 'during', 'World', 'War', 'II'], mood: 'positive', action: 'admire_painting', expr: 'happy' },
    { start: 13.0, end: 14.8, scene: 'street',         words: ['from', 'a', 'street', 'vendor', 'in', 'London'], mood: 'positive', action: 'admire_painting', expr: 'happy' },
    { start: 14.8, end: 16.5, scene: 'street',         words: ['for', 'just', 'a', 'few', 'dollars.'], mood: 'positive', action: 'admire_painting', expr: 'happy' },
    { start: 16.5, end: 19.2, scene: 'childhood_wall', words: ['He', 'remembered', 'it', 'from', 'childhood', 'with', 'his', 'aunt...'], mood: 'positive', action: 'idle', expr: 'happy' },
    { start: 19.2, end: 21.4, scene: 'atelier',        words: ['but', 'this', 'time,', 'he', 'noticed', 'a', 'signature.'], highlight: 'signature.', mood: 'positive', action: 'hold_painting', expr: 'shock' },
    { start: 21.4, end: 23.5, scene: 'atelier',        words: ['So', 'he', 'took', 'the', 'painting', 'to', 'find', 'out', 'if', 'it', 'was', 'real.'], mood: 'positive', action: 'walk_hold', expr: 'neutral' },
    { start: 23.5, end: 26.5, scene: 'art_lab',        words: ['And', 'after', 'years', 'of', 'testing,'], mood: 'positive', action: 'idle', expr: 'neutral' },
    { start: 26.5, end: 29.0, scene: 'art_lab',        words: ['experts', 'found', 'the', 'evidence.'], mood: 'positive', action: 'idle', expr: 'shock' },
    { start: 29.0, end: 31.2, scene: 'art_lab',        words: ['It', 'might', 'actually', 'be', 'a', 'Picasso'], highlight: 'Picasso', mood: 'positive', action: 'idle', expr: 'shock' },
    { start: 31.2, end: 34.0, scene: 'art_lab',        words: ['worth', '$25,000,000!'], highlight: '$25,000,000!', mood: 'positive', action: 'idle', expr: 'shock' }
  ];

  const BG_COLORS = {
    neutral: new THREE.Color('#f4f4f0'),
    sadness: new THREE.Color('#dce4ee'),
    fear:    new THREE.Color('#d2d0ca'),
    positive: new THREE.Color('#e8f2f7')
  };
  const _bgTmp = new THREE.Color();

  const config = {
    fps: 24,
    duration: 34, // Full 34-second adaptation (816 frames @ 24fps)!
    totalFrames: 816,
    currentFrame: 0,
    currentTime: 0,
    playbackSpeed: 1.0,
    boilFps: 12,
    sceneMode: 'auto', // 'auto' | 'bedroom' | 'atelier' | 'street' | 'art_lab' | 'observatory'
    moodMode: 'auto',
    angleMode: 'story',
    actionMode: 'auto',
    expressionMode: 'auto',
    archetype: 'ref_guy',
    activeSceneId: 'bedroom',
    autoLipSync: true,
    manualMouth: 'closed',
    manualEye: 'neutral',
    brollMode: 'scene',
    aspectMode: 'wide',
    shakeIntensity: 1.0,
    headless: false,
    title: 'The $25,000,000 Hidden Picasso',
    visemeTimeline: ['closed', 'talk', 'open', 'talk', 'o', 'talk', 'closed', 'talk', 'open', 'closed']
  };

  let lastBoilFrame = -1;
  let lastCalYear = -1;

  function resizeRenderer() {
    const stage = document.getElementById('viewport-frame');
    if (!stage || !renderer || !camera) return;
    const rect = stage.getBoundingClientRect();
    const w = Math.max(200, Math.floor(rect.width));
    const h = Math.max(200, Math.floor(rect.height));
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h, false);
    if (fxCanvas) { fxCanvas.width = w; fxCanvas.height = h; }
  }

  function activateScene(sceneId) {
    if (!sceneRegistry || !sceneRegistry[sceneId]) return;
    const prev = config.activeSceneId;
    config.activeSceneId = sceneId;

    Object.keys(sceneRegistry).forEach(key => {
      sceneRegistry[key].root.visible = (key === sceneId);
    });

    const active = sceneRegistry[sceneId];
    const subEl = document.getElementById('caption-subtitle');
    if (subEl) subEl.textContent = `${active.label} · 12-FPS Boiling Line`;
    if (prev !== sceneId) lastBoilFrame = -1;
  }

  function resolveStoryBeat(time) {
    const t = time % config.duration;
    let beat = NARRATOR_SCRIPT[0];
    for (let i = 0; i < NARRATOR_SCRIPT.length; i++) {
      if (t >= NARRATOR_SCRIPT[i].start && t < NARRATOR_SCRIPT[i].end) {
        beat = NARRATOR_SCRIPT[i];
        break;
      }
    }

    let prevAction = beat.action;
    let action = beat.action;
    let blendWeight = 1.0;

    if (config.actionMode !== 'auto') {
      prevAction = config.actionMode;
      action = config.actionMode;
    } else if (t >= 5.35 && t < 5.85) {
      prevAction = 'walk'; action = 'crouch_reach'; blendWeight = smoothstep(5.35, 5.85, t);
    } else if (t >= 7.15 && t < 7.65) {
      prevAction = 'crouch_reach'; action = 'hold_painting'; blendWeight = smoothstep(7.15, 7.65, t);
    } else if (t >= 21.2 && t < 21.6) {
      prevAction = 'hold_painting'; action = 'walk_hold'; blendWeight = smoothstep(21.2, 21.6, t);
    }

    // Monochrome Graphite from 0.0s..8.22s -> Paint Drop falls at 8.0s, impacts on "painting." at 8.22s -> Color Splash!
    const autoColorProgress = t >= 8.22 ? smoothstep(8.22, 9.1, t) : 0.0;
    const beatFrac = (t - beat.start) / Math.max(0.01, beat.end - beat.start);
    const activeWordIdx = Math.min(beat.words.length - 1, Math.floor(beatFrac * beat.words.length));

    return {
      beat, prevAction, action, blendWeight, activeWordIdx,
      autoColorProgress,
      splashAge: t >= 8.0 ? (t - 8.0) : -1,
      valuation: t >= 29.8 ? Math.round(smoothstep(29.8, 33.2, t) * 25000000) : 0
    };
  }

  function updateStoryBlocking(sceneId, t, activeMeta) {
    secondaryChar.mesh.visible = false;
    secondaryChar.storyExpr = 'neutral';
    if (bgChar) { bgChar.mesh.visible = false; bgChar.storyExpr = 'neutral'; }
    character.setArchetype(config.archetype);

    if (sceneId === 'bedroom') {
      character.setPlacement(0.4, 0, -1.5, new THREE.Vector3(-0.6, 0, 0.8));
      secondaryChar.mesh.visible = true;
      secondaryChar.setArchetype('aunt');
      secondaryChar.setPlacement(-3.2, -0.35, -3.7, new THREE.Vector3(0.75, 0, 0.65));
      secondaryChar.storyAction = 'point_desk';
      secondaryChar.storyExpr = 'sad';
    } else if (sceneId === 'atelier') {
      const pGroup = activeMeta.paintingGroup;
      const door = activeMeta.doorPivot;
      const news = activeMeta.newspaperWrap;
      if (door) door.rotation.y = 0;

      if (t < 16.5) {
        const st = Math.max(0, t - 4.0);
        if (st < 1.6) {
          const p = smoothstep(0, 1.6, st);
          character.setPlacement(lerp(-3.8, 0.15, p), 0, lerp(3.1, 2.55, p), new THREE.Vector3(0.85, 0, 0.52));
          if (pGroup) { pGroup.position.set(1.45, 0.95, 1.85); pGroup.rotation.set(-Math.PI / 2, 0, 0.08); }
          if (news) { news.visible = true; news.position.set(1.45, 1.03, 1.85); news.rotation.set(-Math.PI / 2, 0, 0.08); }
        } else if (st < 2.15) {
          character.setPlacement(0.15, 0, 2.55, new THREE.Vector3(0.82, 0, 0.57));
          if (pGroup) { pGroup.position.set(1.45, 0.95, 1.85); pGroup.rotation.set(-Math.PI / 2, 0, 0.08); }
          if (news) { news.visible = true; news.position.set(1.45, 1.03, 1.85); news.rotation.set(-Math.PI / 2, 0, 0.08); }
        } else if (st < 3.15) {
          // Newspaper PHYSICALLY peels off, tumbles under gravity, and lands on the floor (y = 0.04)!
          const p = smoothstep(2.15, 3.15, st);
          character.setPlacement(0.15, 0, 2.55, new THREE.Vector3(0.76, 0, 0.65));
          if (pGroup) {
            pGroup.position.set(lerp(1.45, 1.15, p), lerp(0.95, 1.25, p), lerp(1.85, 2.85, p));
            pGroup.rotation.set(lerp(-Math.PI / 2, -0.85, p), 0, lerp(0.08, 0, p));
          }
          if (news) {
            news.visible = true;
            const g = p * p;
            news.position.set(lerp(1.45, 2.35, p), lerp(1.03, 0.04, g), lerp(1.85, 2.45, p));
            news.rotation.set(-Math.PI / 2 + Math.sin(p * Math.PI) * 0.55, p * 0.65, 0.08 + p * 0.45);
          }
        } else {
          const lift = smoothstep(3.15, 3.65, st);
          const charX = lerp(0.15, 0.05, lift);
          character.setPlacement(charX, 0, 2.55, new THREE.Vector3(0.0, 0, 1.0));
          if (pGroup) {
            pGroup.position.set(lerp(1.15, charX, lift), lerp(1.25, 3.72, lift), lerp(2.85, 2.77, lift));
            pGroup.rotation.set(lerp(-0.85, -0.02, lift), 0, 0);
          }
          if (news) { news.visible = true; news.position.set(2.35, 0.04, 2.45); news.rotation.set(-Math.PI / 2, 0.65, 0.53); }
        }
      } else {
        const st = Math.max(0, t - 19.2);
        if (news) { news.visible = true; news.position.set(2.35, 0.04, 2.45); news.rotation.set(-Math.PI / 2, 0.65, 0.53); }
        if (st < 2.2) {
          character.setPlacement(0.05, 0, 2.55, new THREE.Vector3(0.0, 0, 1.0));
          if (pGroup) { pGroup.position.set(0.05, 3.72, 2.77); pGroup.rotation.set(-0.02, 0, 0); }
        } else {
          if (door) door.rotation.y = smoothstep(2.05, 2.85, st) * 1.55;
          const walkOut = smoothstep(2.2, 4.3, st);
          const cx = lerp(0.05, 4.75, walkOut);
          const cz = lerp(2.55, 1.15, walkOut);
          character.setPlacement(cx, 0, cz, new THREE.Vector3(0.85, 0, 0.52));
          const stepBob = Math.sin(t * 12.8) * 0.04;
          if (pGroup) {
            pGroup.position.set(cx + 0.08, 3.55 + stepBob, cz + 0.34);
            pGroup.rotation.set(-0.02, 0.18, 0);
          }
        }
      }
      if (pGroup && activeMeta.focusPoint) activeMeta.focusPoint.copy(pGroup.position);
    } else if (sceneId === 'street') {
      character.setArchetype('uncle');
      character.setPlacement(-6.4, 0.52, -4.2, new THREE.Vector3(-0.62, 0, 0.78));
      if (activeMeta.unclePainting) {
        const lift = Math.sin(t * 1.8) * 0.04;
        const sway = Math.sin(t * 2.2) * 0.03;
        activeMeta.unclePainting.position.set(-3.46 + sway, 2.08 + lift, -2.14);
      }
      secondaryChar.mesh.visible = true;
      secondaryChar.setArchetype('vendor');
      secondaryChar.setPlacement(-9.1, 0.52, -4.8, new THREE.Vector3(0.68, 0, 0.73));
      secondaryChar.storyAction = 'trade_coins';
      secondaryChar.storyExpr = 'happy';
      if (bgChar) {
        const st = Math.max(0, t - 10.5);
        bgChar.mesh.visible = true;
        bgChar.setArchetype('detective');
        bgChar.setPlacement(lerp(-14.5, -2.5, st / 6.0), 0.52, -7.8, new THREE.Vector3(1.0, 0, 0.25));
        bgChar.storyAction = 'walk';
      }
    } else if (sceneId === 'childhood_wall') {
      const st = Math.max(0, Math.min(1, (t - 16.5) / 2.7));
      character.setPlacement(-1.8, 0, -1.2, new THREE.Vector3(0.68, 0, 0.73));
      secondaryChar.mesh.visible = true;
      secondaryChar.setArchetype('aunt_young');
      secondaryChar.setPlacement(1.1, 0, -3.55, new THREE.Vector3(-0.35, 0, 0.94));
      secondaryChar.storyAction = 'hang_painting';
      secondaryChar.storyExpr = 'happy';
      if (activeMeta.wallPainting) {
        activeMeta.wallPainting.position.y = lerp(4.9, 6.0, smoothstep(0, 0.75, st));
      }
    } else if (sceneId === 'art_lab') {
      const st = Math.max(0, t - 23.5);
      character.setPlacement(-1.8, 0, -2.3, new THREE.Vector3(0.32, 0, 0.95));
      secondaryChar.mesh.visible = true;
      secondaryChar.setArchetype('expert');
      secondaryChar.setPlacement(1.8, 0, -2.2, new THREE.Vector3(-0.35, 0, 0.94));
      secondaryChar.storyAction = st < 6.0 ? 'inspect_magnifier' : 'idle';
      secondaryChar.storyExpr = st >= 6.0 ? 'shock' : 'neutral';
      if (bgChar) {
        bgChar.mesh.visible = true;
        bgChar.setArchetype('artist');
        bgChar.setPlacement(-4.6, 0, -4.4, new THREE.Vector3(0.45, 0, 0.89));
        bgChar.storyAction = 'idle';
        bgChar.storyExpr = st >= 6.5 ? 'shock' : 'neutral';
      }

      const yr = st < 4.0 ? 2011 : Math.min(2019, 2011 + Math.floor(((st - 4.0) / 2.0) * 9));
      if (yr !== lastCalYear && activeMeta.drawCalendarYear) {
        activeMeta.drawCalendarYear(yr);
        lastCalYear = yr;
      }
      if (activeMeta.calGroup) {
        const flipPulse = st >= 4.0 && st < 6.0 ? Math.abs(Math.sin((st - 4.0) * 12)) * 0.16 : 0;
        activeMeta.calGroup.rotation.x = -flipPulse;
      }
    }
  }

  let lastSpokenWordKey = '';
  let captionSeq = 0;
  // One word at a time, bold + outlined, spring bounce on EVERY change, gold on the reveal word.
  function renderCaptionWord(word, isHero, valuation) {
    const el = document.getElementById('narrator-subtitles');
    if (el) {
      const text = String(word || '').toUpperCase();
      const key = `${text}|${isHero ? 1 : 0}`;
      if (key !== lastSpokenWordKey) {
        lastSpokenWordKey = key;
        captionSeq++;
        el.textContent = text;
        el.dataset.seq = String(captionSeq);
        el.className = isHero ? 'word-pop word-hero' : 'word-pop';
        void el.offsetWidth;
        el.classList.add('word-pop-active');
      }
    }
    const valEl = document.getElementById('valuation-counter');
    if (valEl) {
      if (valuation > 0 && (customStoryboard || storyDirector || config.activeSceneId === 'art_lab')) {
        valEl.textContent = '$' + valuation.toLocaleString();
        valEl.classList.remove('hidden');
      } else {
        valEl.classList.add('hidden');
      }
    }
  }
  function renderSubtitleOverlay(story) {
    const { beat, activeWordIdx } = story;
    const word = beat.words[activeWordIdx] || '';
    const isHero = Boolean(beat.highlight && word === beat.highlight);
    renderCaptionWord(word, isHero, story.valuation);
  }

  // House-style 2D overlay: 12-FPS boiling graphite border scribble, speed lines, muzzle flash, impact, flash.
  function renderStoryFX(o) {
    if (!fxCtx || !fxCanvas) return;
    const W = fxCanvas.width, H = fxCanvas.height;
    const colorProgress = o.colorProgress, boilFrame = o.boilFrame;
    const scRng = createRNG(7701 + (boilFrame % 4) * 313);
    fxCtx.save();
    fxCtx.strokeStyle = colorProgress > 0.5 ? 'rgba(28, 28, 36, 0.14)' : 'rgba(22, 22, 28, 0.24)';
    fxCtx.lineWidth = 1.4;
    for (let i = 0; i < 28; i++) {
      const side = i % 4;
      const x = side < 2 ? scRng() * W : (side === 2 ? scRng() * 44 : W - scRng() * 44);
      const y = side >= 2 ? scRng() * H : (side === 0 ? scRng() * 60 : H - scRng() * 60);
      const len = 18 + scRng() * 34;
      fxCtx.beginPath();
      fxCtx.moveTo(x, y);
      fxCtx.lineTo(x + (scRng() - 0.5) * len, y + (scRng() - 0.5) * len);
      fxCtx.stroke();
    }
    if (o.speedLines) {
      const cx = W * 0.5, cy = H * 0.45;
      fxCtx.strokeStyle = 'rgba(20, 20, 26, 0.36)';
      fxCtx.lineWidth = 2.2;
      for (let k = 0; k < 26; k++) {
        const ang = (k / 26) * Math.PI * 2 + (boilFrame % 3) * 0.08;
        const r0 = Math.min(W, H) * (0.34 + scRng() * 0.14);
        const r1 = Math.max(W, H) * 0.78;
        fxCtx.beginPath();
        fxCtx.moveTo(cx + Math.cos(ang) * r0, cy + Math.sin(ang) * r0);
        fxCtx.lineTo(cx + Math.cos(ang) * r1, cy + Math.sin(ang) * r1);
        fxCtx.stroke();
      }
    }
    if (o.muzzle) {
      const mAge = o.muzzle.age;
      const mx = W * o.muzzle.x, my = H * o.muzzle.y;
      const mp = mAge / 0.36;
      if (mAge < 0.14) {
        fxCtx.fillStyle = `rgba(255, 224, 110, ${(1 - mAge / 0.14) * 0.92})`;
        fxCtx.strokeStyle = '#18181f'; fxCtx.lineWidth = 2.5;
        fxCtx.beginPath();
        for (let k = 0; k < 12; k++) {
          const a = (k / 12) * Math.PI * 2;
          const rr = k % 2 === 0 ? 78 * (1 - mAge * 2) : 24;
          if (k === 0) fxCtx.moveTo(mx + Math.cos(a) * rr, my + Math.sin(a) * rr);
          else fxCtx.lineTo(mx + Math.cos(a) * rr, my + Math.sin(a) * rr);
        }
        fxCtx.closePath(); fxCtx.fill(); fxCtx.stroke();
      }
      fxCtx.fillStyle = `rgba(220, 220, 226, ${(1 - mp) * 0.55})`;
      for (let c = 0; c < 4; c++) {
        const cr = (18 + c * 10) * (0.6 + mp);
        fxCtx.beginPath();
        fxCtx.arc(mx + c * 16 * mp, my - c * 14 * mp, cr, 0, Math.PI * 2);
        fxCtx.fill();
      }
    }
    if (o.impactAt !== undefined && o.impactAt >= 0 && o.impactAt < 0.34) {
      const ip = o.impactAt / 0.34;
      const ix = W * (o.impactScreen ? o.impactScreen[0] : 0.52), iy = H * (o.impactScreen ? o.impactScreen[1] : 0.44);
      fxCtx.strokeStyle = `rgba(255, 196, 56, ${1 - ip})`;
      fxCtx.lineWidth = 4;
      for (let r = 0; r < 10; r++) {
        const a = (r / 10) * Math.PI * 2 + 0.2;
        const r0 = 14 + ip * 28, r1 = 44 + ip * 92;
        fxCtx.beginPath();
        fxCtx.moveTo(ix + Math.cos(a) * r0, iy + Math.sin(a) * r0);
        fxCtx.lineTo(ix + Math.cos(a) * r1, iy + Math.sin(a) * r1);
        fxCtx.stroke();
      }
    }
    fxCtx.restore();
    if (o.flashAt !== undefined && o.flashAt >= 0 && o.flashAt < 0.22) {
      fxCtx.save();
      fxCtx.fillStyle = `rgba(255, 244, 214, ${((1 - o.flashAt / 0.22) * 0.65).toFixed(3)})`;
      fxCtx.fillRect(0, 0, W, H);
      fxCtx.restore();
    }
    if (o.transitionAlpha > 0) {
      fxCtx.save();
      fxCtx.fillStyle = `rgba(12, 12, 16, ${Math.max(0, Math.min(1, o.transitionAlpha))})`;
      fxCtx.fillRect(0, 0, W, H);
      fxCtx.restore();
    }
  }

  function renderBRollOverlay(subject, label, colorProgress, progress = 0) {
    const wrapper = document.getElementById('broll-cutaway');
    const canvas = document.getElementById('broll-display-canvas');
    const labelEl = document.getElementById('broll-label');
    if (!wrapper || !canvas) return;
    if (!broll || !subject || subject === 'scene') {
      canvas.style.transform = '';
      wrapper.classList.add('hidden');
      return;
    }
    if (broll.currentSubject !== subject) broll.renderSubject(subject, 404 + String(subject).length * 37);
    canvas.width = broll.outputCanvas.width;
    canvas.height = broll.outputCanvas.height;
    const ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(colorProgress >= 0.5 ? broll.colorCanvas : broll.outputCanvas, 0, 0);
    const p = Math.max(0, Math.min(1, Number(progress) || 0));
    canvas.style.transform = `scale(${lerp(1.0, 1.12, p).toFixed(4)})`;
    if (labelEl) labelEl.textContent = label || 'Dynamic Luminance B-Roll';
    wrapper.classList.remove('hidden');
  }

  function setStoryBackground(mood, colorProgress) {
    const baseBg = BG_COLORS[mood] || BG_COLORS.neutral;
    _bgTmp.copy(baseBg).lerp(BG_COLORS.positive, colorProgress);
    scene.background.copy(_bgTmp);
    if (skyboxDome) { skyboxDome.visible = colorProgress > 0.15; skyboxDome.rotation.y = 0; }
    if (sunLight) {
      sunLight.intensity = lerp(1.05, 1.38, colorProgress);
      sunLight.color.setHex(colorProgress > 0.35 ? 0xffefd0 : 0xf6f4ee);
    }
  }

  function hideActorsFrom(n) {
    for (let i = Math.max(0, n | 0); i < actorPool.length; i++) actorPool[i].mesh.visible = false;
  }

  // Composite of the live frame (WebGL + FX + caption) for the agent's visual self-review.
  function captureFrame(width, caption) {
    const src = renderer.domElement;
    const h = Math.max(2, Math.round(width * src.height / src.width));
    const c = document.createElement('canvas');
    c.width = width; c.height = h;
    const ctx = c.getContext('2d');
    ctx.drawImage(src, 0, 0, width, h);
    if (fxCanvas) ctx.drawImage(fxCanvas, 0, 0, width, h);
    if (caption && caption.word) {
      const size = Math.round(h * 0.05);
      ctx.font = `900 ${size}px Inter, Arial, sans-serif`;
      ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
      ctx.lineJoin = 'round'; ctx.lineWidth = Math.max(3, size * 0.18); ctx.strokeStyle = '#141418';
      const y = Math.round(h * 0.88);
      const text = String(caption.word).toUpperCase();
      ctx.strokeText(text, width / 2, y);
      ctx.fillStyle = caption.hero ? '#ffd54f' : '#ffffff';
      ctx.fillText(text, width / 2, y);
    }
    return c;
  }

  function composeSheet(frames, cols) {
    const items = frames.filter(f => f.canvas);
    if (!items.length) return null;
    const w = items[0].canvas.width, h = items[0].canvas.height, pad = 6, labelH = 22;
    const rows = Math.ceil(items.length / cols);
    const c = document.createElement('canvas');
    c.width = cols * (w + pad) + pad;
    c.height = rows * (h + labelH + pad) + pad;
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#18181b'; ctx.fillRect(0, 0, c.width, c.height);
    ctx.font = '600 13px Inter, Arial, sans-serif'; ctx.textBaseline = 'middle';
    items.forEach((f, i) => {
      const x = pad + (i % cols) * (w + pad), y = pad + Math.floor(i / cols) * (h + labelH + pad);
      const bad = f.metrics.findings.length > 0;
      ctx.drawImage(f.canvas, x, y + labelH, w, h);
      ctx.fillStyle = bad ? '#f87171' : '#a1a1aa';
      ctx.fillText(`${f.t.toFixed(2)}s  ${f.metrics.set}${bad ? '  !' : ''}`, x + 2, y + labelH / 2);
      if (bad) { ctx.strokeStyle = '#ef4444'; ctx.lineWidth = 3; ctx.strokeRect(x, y + labelH, w, h); }
    });
    return c.toDataURL('image/jpeg', 0.86);
  }

  function updateQAPill(report) {
    const el = document.getElementById('hud-qa');
    if (!el) return;
    if (!report) { el.textContent = 'QA —'; el.className = 'telemetry-pill'; el.title = ''; return; }
    el.textContent = report.ok ? `QA ${report.score} PASS` : `QA ${report.score} · ${report.counts.ban} BANNED`;
    el.className = report.ok ? 'telemetry-pill' : 'telemetry-pill accent';
    el.title = report.violations.map(v => `${v.fixed ? 'FIXED' : v.severity.toUpperCase()} ${v.code}: ${v.message}`).join('\n');
  }

  function drawOrganicWatercolorBlob(ctx, cx, cy, baseR, seedOffset, fillRGBA, edgeRGBA) {
    const pts = 64;
    const coords = [];
    for (let i = 0; i < pts; i++) {
      const a = (i / pts) * Math.PI * 2;
      const n1 = splashNoise.noise2D(Math.cos(a) * 1.2 + seedOffset, Math.sin(a) * 1.2 + seedOffset);
      const n2 = splashNoise.noise2D(Math.cos(a) * 2.4 - seedOffset, Math.sin(a) * 2.4 + seedOffset);
      const r = baseR * (1.0 + n1 * 0.26 + n2 * 0.09);
      coords.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]);
    }
    ctx.beginPath();
    for (let i = 0; i < pts; i++) {
      const p0 = coords[i], p1 = coords[(i + 1) % pts];
      const mx = (p0[0] + p1[0]) * 0.5, my = (p0[1] + p1[1]) * 0.5;
      if (i === 0) ctx.moveTo(mx, my);
      else ctx.quadraticCurveTo(p0[0], p0[1], mx, my);
    }
    ctx.quadraticCurveTo(coords[0][0], coords[0][1], (coords[0][0] + coords[1][0]) * 0.5, (coords[0][1] + coords[1][1]) * 0.5);
    ctx.closePath();
    ctx.fillStyle = fillRGBA; ctx.fill();
    ctx.strokeStyle = edgeRGBA; ctx.lineWidth = 2.5; ctx.stroke();
  }

  function renderEmotionFX(mood, colorProgress, splashAge, time, boilFrame, envFx = 'none') {
    if (!fxCtx || !fxCanvas) return;
    const W = fxCanvas.width, H = fxCanvas.height;
    fxCtx.clearRect(0, 0, W, H);

    if (splashAge >= 0 && splashAge < 1.65) {
      const cx = W * 0.5, cy = H * 0.48;
      if (envFx === 'party_confetti') {
        const p = Math.min(1, splashAge / 1.2);
        const maxR = Math.hypot(W, H) * 0.62;
        const colors = ['255, 211, 79', '231, 111, 81', '75, 177, 132', '89, 156, 214', '207, 132, 183'];
        const rng = createRNG(44107);
        for (let i = 0; i < 54; i++) {
          const angle = (i / 54) * Math.PI * 2 + (rng() - 0.5) * 0.16;
          const travel = maxR * p * (0.42 + rng() * 0.7);
          const x = cx + Math.cos(angle) * travel;
          const y = cy + Math.sin(angle) * travel + p * p * H * 0.12;
          const size = 7 + rng() * 13;
          fxCtx.save();
          fxCtx.translate(x, y);
          fxCtx.rotate(angle + p * (i % 2 ? 5 : -5));
          fxCtx.fillStyle = `rgba(${colors[i % colors.length]}, ${(0.9 * (1 - p * 0.55)).toFixed(3)})`;
          if (i % 4 === 0) {
            fxCtx.beginPath(); fxCtx.arc(0, 0, size * 0.48, 0, Math.PI * 2); fxCtx.fill();
          } else { fxCtx.fillRect(-size * 0.5, -size * 0.18, size, size * 0.36); }
          fxCtx.restore();
        }
      } else if (splashAge < 0.22) {
        const dropP = smoothstep(0, 0.22, splashAge);
        const dy = lerp(H * 0.08, cy, dropP * dropP);
        const dropR = lerp(11, 20, dropP);
        fxCtx.save();
        fxCtx.fillStyle = 'rgba(15, 138, 108, 0.92)';
        fxCtx.beginPath();
        fxCtx.moveTo(cx, dy - dropR * 2.1);
        fxCtx.bezierCurveTo(cx + dropR * 1.1, dy - dropR * 0.3, cx + dropR, dy + dropR, cx, dy + dropR);
        fxCtx.bezierCurveTo(cx - dropR, dy + dropR, cx - dropR * 1.1, dy - dropR * 0.3, cx, dy - dropR * 2.1);
        fxCtx.fill(); fxCtx.restore();
      } else {
        const p = (splashAge - 0.22) / 1.43;
        const maxR = Math.hypot(W, H) * 0.68;
        const fade = Math.max(0, 1 - Math.pow(p, 1.35));
        fxCtx.save();
        const pools = [
          { dx: -18, dy: 12, scale: 1.05, seed: 1.2, rgb: '42, 157, 143' },
          { dx: 24,  dy: -16, scale: 0.88, seed: 3.7, rgb: '233, 196, 106' },
          { dx: -8,  dy: -22, scale: 0.74, seed: 6.4, rgb: '231, 111, 81' },
          { dx: 12,  dy: 26,  scale: 0.62, seed: 9.1, rgb: '15, 122, 83' }
        ];
        pools.forEach((pl, idx) => {
          const r = smoothstep(0, 1, Math.min(1, p * (1.25 - idx * 0.1))) * maxR * pl.scale;
          if (r > 4) drawOrganicWatercolorBlob(fxCtx, cx + pl.dx * p * 3, cy + pl.dy * p * 3, r, pl.seed, `rgba(${pl.rgb}, ${(fade * 0.22).toFixed(3)})`, `rgba(${pl.rgb}, ${(fade * 0.55).toFixed(3)})`);
        });
        const rng = createRNG(9921);
        for (let d = 0; d < 32; d++) {
          const ang = rng() * Math.PI * 2, spd = 0.28 + rng() * 0.72;
          const dist = Math.pow(p, 0.65) * maxR * spd;
          const dx = cx + Math.cos(ang) * dist, dy = cy + Math.sin(ang) * dist + p * p * 48;
          const rad = (2.5 + rng() * 6.5) * (1 - p * 0.5);
          fxCtx.fillStyle = `rgba(${pools[d % pools.length].rgb}, ${(fade * 0.78).toFixed(3)})`;
          fxCtx.beginPath(); fxCtx.ellipse(dx, dy, rad * 1.4, rad * 0.85, ang, 0, Math.PI * 2); fxCtx.fill();
        }
        fxCtx.restore();
      }
    }

    if (mood === 'sadness' && colorProgress < 0.5) {
      fxCtx.save(); fxCtx.strokeStyle = 'rgba(55, 75, 102, 0.34)'; fxCtx.lineWidth = 1.3;
      for (let i = 0; i < 65; i++) {
        const x = (((i * 197 + boilFrame * 23) % 1000) / 1000) * (W + 80) - 40;
        const y = (((i * 311 + time * 420) % 1000) / 1000) * (H + 80) - 40;
        fxCtx.beginPath(); fxCtx.moveTo(x, y); fxCtx.lineTo(x - 10, y + 36); fxCtx.stroke();
      }
      fxCtx.restore();
    }

    // Subtle Minecraft-shader golden sunlit bloom glow in Color Splash!
    if (colorProgress > 0.35) {
      fxCtx.save();
      const sunBloom = fxCtx.createRadialGradient(W * 0.78, H * 0.14, 12, W * 0.78, H * 0.14, Math.max(W, H) * 0.58);
      sunBloom.addColorStop(0.0, `rgba(255, 240, 190, ${(0.18 * colorProgress).toFixed(3)})`);
      sunBloom.addColorStop(0.45, `rgba(255, 224, 155, ${(0.07 * colorProgress).toFixed(3)})`);
      sunBloom.addColorStop(1.0, 'rgba(255, 224, 155, 0)');
      fxCtx.fillStyle = sunBloom;
      fxCtx.fillRect(0, 0, W, H);
      fxCtx.restore();
    }

    if (mood === 'fear' && colorProgress < 0.5) {
      fxCtx.save();
      const pulse = 0.40 + Math.sin(time * 6.5) * 0.08;
      const vg = fxCtx.createRadialGradient(W * 0.5, H * 0.5, W * 0.18, W * 0.5, H * 0.5, Math.max(W, H) * 0.72);
      vg.addColorStop(0, 'rgba(20, 20, 24, 0)'); vg.addColorStop(1, `rgba(18, 18, 22, ${pulse.toFixed(3)})`);
      fxCtx.fillStyle = vg; fxCtx.fillRect(0, 0, W, H); fxCtx.restore();
    }

    // Procedural Zelva Ocean Waves & Spray FX (`envFx === 'ocean_waves'`)
    if (envFx === 'ocean_waves') {
      fxCtx.save();
      for (let layer = 0; layer < 3; layer++) {
        const yBase = H * (0.72 + layer * 0.08);
        fxCtx.fillStyle = layer === 0 ? 'rgba(32, 92, 134, 0.42)' : (layer === 1 ? 'rgba(46, 122, 168, 0.52)' : 'rgba(248, 244, 232, 0.38)');
        fxCtx.beginPath();
        fxCtx.moveTo(0, H);
        for (let x = 0; x <= W; x += 24) {
          const waveY = yBase + Math.sin(x * 0.015 + time * (3.2 + layer) + layer * 2.1) * (14 + layer * 5);
          fxCtx.lineTo(x, waveY);
        }
        fxCtx.lineTo(W, H); fxCtx.closePath(); fxCtx.fill();
      }
      fxCtx.restore();
    }

    // Procedural Zelva Underwater Caustics + Rising Bubbles FX (`envFx === 'underwater'`)
    if (envFx === 'underwater') {
      fxCtx.save();
      const uwGrad = fxCtx.createLinearGradient(0, 0, 0, H);
      uwGrad.addColorStop(0, 'rgba(34, 128, 152, 0.34)');
      uwGrad.addColorStop(1, 'rgba(12, 42, 62, 0.52)');
      fxCtx.fillStyle = uwGrad; fxCtx.fillRect(0, 0, W, H);
      // Shimmering sunbeam caustics from surface
      for (let r = 0; r < 5; r++) {
        const rx = W * (0.15 + r * 0.18) + Math.sin(time * 1.4 + r) * 28;
        fxCtx.fillStyle = 'rgba(186, 244, 255, 0.12)';
        fxCtx.beginPath(); fxCtx.moveTo(rx - 22, 0); fxCtx.lineTo(rx + 26, 0); fxCtx.lineTo(rx + 95, H); fxCtx.lineTo(rx - 45, H); fxCtx.closePath(); fxCtx.fill();
      }
      // Rising air bubbles
      fxCtx.strokeStyle = 'rgba(220, 250, 255, 0.72)'; fxCtx.fillStyle = 'rgba(220, 250, 255, 0.22)'; fxCtx.lineWidth = 1.6;
      for (let b = 0; b < 24; b++) {
        const bx = ((b * 137 + Math.sin(time * 2 + b) * 18) % W + W) % W;
        const by = H - (((time * (75 + (b % 5) * 18) + b * 67) % (H + 60)));
        const br = 3 + (b % 4) * 2.5;
        fxCtx.beginPath(); fxCtx.arc(bx, by, br, 0, Math.PI * 2); fxCtx.fill(); fxCtx.stroke();
      }
      fxCtx.restore();
    }
  }

  function resolveLipSyncAtTime(time, story) {
    if (!config.autoLipSync) return { mouth: config.manualMouth, eye: config.manualEye };
    const tl = config.visemeTimeline;
    const step = Math.floor(time * 7.5);
    const mouth = (time % 3.6) > 3.1 ? 'closed' : tl[step % tl.length];
    const blinkCycle = time % 3.1;
    const awe = (story.splashAge >= 0.22 && story.splashAge < 2.2) || story.valuation > 5000000;
    const eye = awe ? 'wide' : ((blinkCycle > 2.95 && blinkCycle < 3.08) ? 'blink' : config.manualEye);
    return { mouth, eye };
  }

  function getPoolActor(idx, archetype) {
    while (actorPool.length <= idx) {
      const a = new global.Character25D({ canvasW: 512, canvasH: 1024, height: 5.75, archetype: archetype || 'ref_guy' });
      a.mesh.visible = false;
      scene.add(a.mesh);
      actorPool.push(a);
    }
    const actor = actorPool[idx];
    if (archetype) actor.setArchetype(archetype);
    return actor;
  }

  function renderCustomStoryboardFrame(time, frameNum) {
    const sb = customStoryboard;
    const wrapped = time % config.duration;
    let beat = sb.beats[0];
    for (let i = 0; i < sb.beats.length; i++) {
      if (wrapped >= sb.beats[i].start && wrapped < sb.beats[i].end) { beat = sb.beats[i]; break; }
    }
    const dur = Math.max(0.01, beat.end - beat.start);
    const p = smoothstep(0, 1, Math.max(0, Math.min(1, (wrapped - beat.start) / dur)));

    const sceneId = beat.scene || Object.keys(sceneRegistry)[0];
    if (sceneId !== config.activeSceneId || !sceneRegistry[sceneId].root.visible) activateScene(sceneId);
    const activeMeta = sceneRegistry[sceneId];
    const subEl = document.getElementById('caption-subtitle');
    if (subEl && beat.label) subEl.textContent = `${beat.label} · 12-FPS Boiling Line`;
    if (activeMeta.unclePainting) activeMeta.unclePainting.visible = Boolean(beat.showScenePainting);
    if (activeMeta.wallPainting) activeMeta.wallPainting.visible = beat.showScenePainting !== false;
    if (activeMeta.paintingGroup) activeMeta.paintingGroup.visible = Boolean(beat.showScenePainting);
    if (activeMeta.newspaperWrap) activeMeta.newspaperWrap.visible = Boolean(beat.showScenePainting);
    if (activeMeta.atelierWatchGroup) {
      const showAw = Boolean(beat.atelierProp === 'watch' || sb.atelierProp === 'watch');
      activeMeta.atelierWatchGroup.visible = showAw && (beat.atelierWatchHideAt === undefined || wrapped < beat.atelierWatchHideAt);
    }
    if (activeMeta.flyingBullet) {
      const bf = beat.bulletFlight;
      if (bf && wrapped >= bf.start && wrapped <= bf.end) {
        const bp = Math.max(0, Math.min(1, (wrapped - bf.start) / Math.max(0.01, bf.end - bf.start)));
        const inv = 1 / 1.85;
        const bx = lerp(bf.from[0], bf.to[0], bp);
        const by = lerp(bf.from[1], bf.to[1], bp);
        const bz = lerp(bf.from[2], bf.to[2], bp);
        activeMeta.flyingBullet.visible = true;
        activeMeta.flyingBullet.position.set(bx * inv, by * inv, bz * inv);
        activeMeta.flyingBullet.lookAt(bf.to[0], bf.to[1], bf.to[2]);
      } else {
        activeMeta.flyingBullet.visible = false;
      }
    }
    if (activeMeta.labWatchGroup && activeMeta.labPainting) {
      const useWatch = Boolean(beat.labProp === 'watch' || sb.labProp === 'watch');
      activeMeta.labWatchGroup.visible = useWatch;
      activeMeta.labPainting.visible = !useWatch;
    }
    if (activeMeta.doorPivot) {
      activeMeta.doorPivot.rotation.y = beat.doorOpen
        ? lerp(beat.doorOpen[0], beat.doorOpen[1], smoothstep(0.08, 0.82, p))
        : 0;
    }

    // Hide default 3 actors & unused pool actors
    character.mesh.visible = false;
    secondaryChar.mesh.visible = false;
    if (bgChar) bgChar.mesh.visible = false;
    actorPool.forEach(a => { a.mesh.visible = false; });

    const splashAge = beat.splashStart !== undefined
      ? (wrapped >= beat.splashStart ? wrapped - beat.splashStart : -1)
      : (beat.splashAge !== undefined ? beat.splashAge : -1);
    const colorProgress = beat.splashStart !== undefined
      ? (splashAge >= 0.22 ? smoothstep(0.22, 0.60, splashAge) : 0.0)
      : (beat.colorProgress !== undefined ? beat.colorProgress : 1.0);
    const mood = beat.mood || 'neutral';
    const baseBg = BG_COLORS[mood] || BG_COLORS.neutral;
    _bgTmp.copy(baseBg).lerp(BG_COLORS.positive, colorProgress);
    scene.background.copy(_bgTmp);
    if (skyboxDome) { skyboxDome.visible = (colorProgress > 0.15); skyboxDome.rotation.y = time * 0.012; }
    if (sunLight) sunLight.intensity = lerp(1.05, 1.38, colorProgress);
    applyMoodAndColor(activeMeta.root, colorProgress, mood);
    if (activeMeta.paintingColorMat) activeMeta.paintingColorMat.opacity = colorProgress;

    if (beat.calendarRange && activeMeta.drawCalendarYear) {
      const yr = Math.round(lerp(beat.calendarRange[0], beat.calendarRange[1], p));
      if (yr !== lastCalYear) { activeMeta.drawCalendarYear(yr); lastCalYear = yr; }
      if (activeMeta.calGroup) activeMeta.calGroup.rotation.x = -Math.abs(Math.sin(p * Math.PI * 6)) * 0.14;
    }

    // Camera interpolation + handheld micro-shake & Dutch roll from declarative beat.camera
    const cam = beat.camera || { from: [0, 4.2, 8], to: [0, 4.2, 6], lookFrom: [0, 3.8, 0], lookTo: [0, 3.8, 0], fovFrom: 45, fovTo: 42 };
    const cf = cam.from || [0, 4.2, 8], ct = cam.to || cf;
    const lf = cam.lookFrom || [0, 3.8, 0], lt = cam.lookTo || lf;
    const shakeAmp = cam.shake !== undefined ? cam.shake : (mood === 'fear' ? 1.5 : 0.65);
    const sX = (Math.sin(time * 2.4) * 0.02 + Math.sin(time * 4.3) * 0.008) * shakeAmp;
    const sY = (Math.cos(time * 2.1) * 0.018 + Math.sin(time * 4.9) * 0.007) * shakeAmp;
    camera.fov = lerp(cam.fovFrom || 45, cam.fovTo || cam.fovFrom || 45, p);
    camera.updateProjectionMatrix();
    camera.position.set(lerp(cf[0], ct[0], p) + sX, lerp(cf[1], ct[1], p) + sY, lerp(cf[2], ct[2], p));
    camera.lookAt(lerp(lf[0], lt[0], p), lerp(lf[1], lt[1], p), lerp(lf[2], lt[2], p));
    if (cam.roll) camera.rotation.z += cam.roll;

    // Spawn & animate ALL N actors in beat.actors!
    const boilFrame = Math.floor(time * config.boilFps);
    const jitterScale = mood === 'fear' ? 2.0 : (mood === 'sadness' ? 0.85 : 1.15);
    const actors = beat.actors || [];
    actors.forEach((spec, idx) => {
      const a = getPoolActor(idx, spec.archetype || 'ref_guy');
      a.mesh.visible = true;
      const af = spec.from || [0, 0, 0], at = spec.to || af;
      const fw = spec.forward || [0, 0, 1];
      a.setPlacement(lerp(af[0], at[0], p), lerp(af[1], at[1], p), lerp(af[2], at[2], p), new THREE.Vector3(fw[0], fw[1], fw[2]));
      const activeExpr = (spec.exprAfter && spec.exprAt !== undefined && wrapped >= spec.exprAt) ? spec.exprAfter : (spec.expr || 'neutral');
      let prevAct = spec.action || 'idle';
      let nextAct = prevAct;
      let blendW = 1.0;
      const bDur = spec.blendDur || 0.36;
      if (spec.actionAfter && spec.actionAt !== undefined) {
        if (wrapped >= spec.actionAt) {
          prevAct = spec.action || 'idle';
          nextAct = spec.actionAfter;
          blendW = smoothstep(spec.actionAt, spec.actionAt + bDur, wrapped);
        }
      } else if (spec.prevAction) {
        prevAct = spec.prevAction;
        nextAct = spec.action || 'idle';
        blendW = smoothstep(beat.start, beat.start + bDur, wrapped);
      }
      a.update(camera, boilFrame, {
        fps: config.fps,
        time,
        beatProgress: p,
        coatWatch: Boolean(spec.coatWatch),
        coatHole: Boolean(spec.coatHole),
        prevAction: prevAct,
        action: nextAct,
        blendWeight: blendW,
        colorProgress,
        mouthState: spec.mouth || ((Math.floor(time * 7) % 2 === 0) ? 'talk' : 'closed'),
        eyeState: activeExpr === 'shock' ? 'wide' : 'neutral',
        expression: activeExpr
      });
    });

    if (boilFrame !== lastBoilFrame || mood === 'fear') { applyBoilingLine(activeMeta.root, boilFrame, jitterScale); lastBoilFrame = boilFrame; }
    renderer.render(scene, camera);

    renderBRollOverlay(beat.broll, beat.brollLabel, colorProgress, p);

    const sceneSpec = (sb.scenes && sb.scenes[sceneId]) || {};
    renderEmotionFX(mood, colorProgress, splashAge, time, boilFrame, beat.fx || sceneSpec.fx || 'none');

    if (fxCtx && fxCanvas) {
      // 12-FPS hand-drawn boiling graphite border scribble effect
      const W = fxCanvas.width, H = fxCanvas.height;
      const scRng = createRNG(7701 + (boilFrame % 4) * 313);
      fxCtx.save();
      fxCtx.strokeStyle = colorProgress > 0.5 ? 'rgba(28, 28, 36, 0.14)' : 'rgba(22, 22, 28, 0.24)';
      fxCtx.lineWidth = 1.4;
      for (let i = 0; i < 28; i++) {
        const side = i % 4;
        const x = side < 2 ? scRng() * W : (side === 2 ? scRng() * 44 : W - scRng() * 44);
        const y = side >= 2 ? scRng() * H : (side === 0 ? scRng() * 60 : H - scRng() * 60);
        const len = 18 + scRng() * 34;
        fxCtx.beginPath();
        fxCtx.moveTo(x, y);
        fxCtx.lineTo(x + (scRng() - 0.5) * len, y + (scRng() - 0.5) * len);
        fxCtx.stroke();
      }
      if (beat.speedLines) {
        const cx = W * 0.5, cy = H * 0.45;
        fxCtx.strokeStyle = 'rgba(20, 20, 26, 0.36)';
        fxCtx.lineWidth = 2.2;
        for (let k = 0; k < 26; k++) {
          const ang = (k / 26) * Math.PI * 2 + (boilFrame % 3) * 0.08;
          const r0 = Math.min(W, H) * (0.34 + scRng() * 0.14);
          const r1 = Math.max(W, H) * 0.78;
          fxCtx.beginPath();
          fxCtx.moveTo(cx + Math.cos(ang) * r0, cy + Math.sin(ang) * r0);
          fxCtx.lineTo(cx + Math.cos(ang) * r1, cy + Math.sin(ang) * r1);
          fxCtx.stroke();
        }
      }
      if (beat.muzzleAt !== undefined) {
        const mAge = wrapped - beat.muzzleAt;
        if (mAge >= 0 && mAge < 0.36) {
          const mp = mAge / 0.36;
          const mx = W * (beat.muzzleScreen ? beat.muzzleScreen[0] : 0.62);
          const my = H * (beat.muzzleScreen ? beat.muzzleScreen[1] : 0.44);
          if (mAge < 0.14) {
            fxCtx.fillStyle = `rgba(255, 224, 110, ${(1 - mAge / 0.14) * 0.92})`;
            fxCtx.strokeStyle = '#18181f'; fxCtx.lineWidth = 2.5;
            fxCtx.beginPath();
            for (let s = 0; s < 12; s++) {
              const a = (s / 12) * Math.PI * 2;
              const rr = s % 2 === 0 ? 78 * (1 - mAge * 2) : 24;
              if (s === 0) fxCtx.moveTo(mx + Math.cos(a) * rr, my + Math.sin(a) * rr);
              else fxCtx.lineTo(mx + Math.cos(a) * rr, my + Math.sin(a) * rr);
            }
            fxCtx.closePath(); fxCtx.fill(); fxCtx.stroke();
          }
          fxCtx.fillStyle = `rgba(220, 220, 226, ${(1 - mp) * 0.55})`;
          for (let c = 0; c < 4; c++) {
            const cr = (18 + c * 10) * (0.6 + mp);
            fxCtx.beginPath();
            fxCtx.arc(mx + c * 16 * mp, my - c * 14 * mp, cr, 0, Math.PI * 2);
            fxCtx.fill();
          }
        }
      }
      if (beat.bulletImpactAt !== undefined) {
        const iAge = wrapped - beat.bulletImpactAt;
        if (iAge >= 0 && iAge < 0.34) {
          const ip = iAge / 0.34;
          const ix = W * 0.52, iy = H * 0.44;
          fxCtx.strokeStyle = `rgba(255, 196, 56, ${1 - ip})`;
          fxCtx.lineWidth = 4;
          for (let r = 0; r < 10; r++) {
            const a = (r / 10) * Math.PI * 2 + 0.2;
            const r0 = 14 + ip * 28, r1 = 44 + ip * 92;
            fxCtx.beginPath();
            fxCtx.moveTo(ix + Math.cos(a) * r0, iy + Math.sin(a) * r0);
            fxCtx.lineTo(ix + Math.cos(a) * r1, iy + Math.sin(a) * r1);
            fxCtx.stroke();
          }
        }
      }
      fxCtx.restore();
    }

    if (beat.flashAt !== undefined && fxCtx && fxCanvas) {
      const fAge = wrapped - beat.flashAt;
      if (fAge >= 0 && fAge < 0.22) {
        const alpha = (1 - fAge / 0.22) * 0.65;
        fxCtx.save();
        fxCtx.fillStyle = `rgba(255, 244, 214, ${alpha.toFixed(3)})`;
        fxCtx.fillRect(0, 0, fxCanvas.width, fxCanvas.height);
        fxCtx.restore();
      }
    }

    let words = beat.words || [];
    let activeWordIdx = 0;
    if (Array.isArray(beat.wordTimings) && beat.wordTimings.length > 0) {
      words = beat.wordTimings.map(w => w.word);
      for (let wi = 0; wi < beat.wordTimings.length; wi++) {
        if (wrapped >= beat.wordTimings[wi].start) activeWordIdx = wi;
      }
    } else if (words.length > 0) {
      activeWordIdx = Math.min(words.length - 1, Math.floor(((wrapped - beat.start) / dur) * words.length));
    }
    const valuation = beat.valuationTo !== undefined
      ? Math.round(lerp(beat.valuationFrom || 0, beat.valuationTo, p))
      : (beat.valuation || 0);
    renderSubtitleOverlay({ beat: { start: beat.start, words, highlight: beat.highlight }, activeWordIdx, valuation });

    const telemetry = { frame: frameNum, time: Number(time.toFixed(4)), boilFrame, sceneId, sceneType: activeMeta.type, mood, action: actors[0] ? (actors[0].action || 'idle') : 'idle', colorProgress, activeView: actors[0] ? getPoolActor(0).getViewLabel() : 'FRONT', shotPhase: beat.label || sceneId };
    updateHUD(telemetry);
    return telemetry;
  }

  function renderFrameAtTime(time, frameNum) {
    if (!ready) return null;
    config.currentTime = time;
    config.currentFrame = frameNum;
    if (storyDirector && storyDirector.model) {
      character.mesh.visible = false;
      secondaryChar.mesh.visible = false;
      if (bgChar) bgChar.mesh.visible = false;
      const brollWrap = document.getElementById('broll-cutaway');
      if (brollWrap) brollWrap.classList.add('hidden');
      const tel = storyDirector.render(time, frameNum);
      renderer.render(scene, camera);
      return tel;
    }
    if (customStoryboard) return renderCustomStoryboardFrame(time, frameNum);

    const wrapped = time % config.duration;
    const story = resolveStoryBeat(wrapped);

    const targetSceneId = config.sceneMode === 'auto' ? story.beat.scene : config.sceneMode;
    const localT = wrapped / config.duration;

    if (targetSceneId !== config.activeSceneId || !sceneRegistry[targetSceneId].root.visible) {
      activateScene(targetSceneId);
    }

    const activeMeta = sceneRegistry[targetSceneId];
    updateStoryBlocking(targetSceneId, wrapped, activeMeta);

    const activeMood = config.moodMode === 'auto' ? story.beat.mood : config.moodMode;
    const colorProgress = config.moodMode === 'auto'
      ? story.autoColorProgress
      : (config.moodMode === 'positive' ? 1.0 : 0.0);

    const baseBg = config.moodMode === 'auto' ? BG_COLORS.neutral : (BG_COLORS[activeMood] || BG_COLORS.neutral);
    _bgTmp.copy(baseBg).lerp(BG_COLORS.positive, colorProgress);
    scene.background.copy(_bgTmp);
    if (skyboxDome && skyboxDome.material) {
      skyboxDome.material.color.setHex(0xffffff);
      skyboxDome.visible = (colorProgress > 0.15 || targetSceneId === 'street' || targetSceneId === 'observatory');
      skyboxDome.rotation.y = time * 0.012;
    }
    if (sunLight) {
      sunLight.intensity = lerp(1.05, 1.38, colorProgress);
      sunLight.color.setHex(colorProgress > 0.35 ? 0xffefd0 : 0xf6f4ee);
    }

    applyMoodAndColor(activeMeta.root, colorProgress, config.moodMode === 'auto' ? 'neutral' : activeMood);
    if (activeMeta.paintingColorMat) activeMeta.paintingColorMat.opacity = colorProgress;

    const shotLabel = cameraRig.update(
      targetSceneId, localT, time,
      activeMeta.focusPoint, character.mesh.position,
      { angleMode: config.angleMode, mood: activeMood, storyTime: wrapped }
    );

    const boilFrame = Math.floor(time * config.boilFps);
    const jitterScale = activeMood === 'fear' ? 2.2 : (activeMood === 'sadness' ? 0.85 : 1.15);

    const expr = resolveLipSyncAtTime(time, story);
    const resolvedExpr = config.expressionMode === 'auto' ? (story.beat.expr || 'neutral') : config.expressionMode;
    const activeView = character.update(camera, boilFrame, {
      fps: config.fps,
      time,
      prevAction: story.prevAction,
      action: story.action,
      blendWeight: story.blendWeight,
      colorProgress,
      mouthState: expr.mouth,
      eyeState: expr.eye,
      expression: resolvedExpr
    });

    if (secondaryChar.mesh.visible) {
      const secExpr = config.expressionMode === 'auto' ? (secondaryChar.storyExpr || 'neutral') : config.expressionMode;
      secondaryChar.update(camera, boilFrame, {
        fps: config.fps,
        time,
        prevAction: secondaryChar.storyAction || 'idle',
        action: secondaryChar.storyAction || 'idle',
        blendWeight: 1.0,
        colorProgress,
        mouthState: expr.mouth === 'talk' ? 'closed' : 'talk',
        eyeState: 'neutral',
        expression: secExpr
      });
    }

    if (bgChar && bgChar.mesh.visible) {
      bgChar.update(camera, boilFrame, {
        fps: config.fps,
        time,
        prevAction: bgChar.storyAction || 'idle',
        action: bgChar.storyAction || 'idle',
        blendWeight: 1.0,
        colorProgress,
        mouthState: 'closed',
        eyeState: 'neutral',
        expression: bgChar.storyExpr || 'neutral'
      });
    }

    if (boilFrame !== lastBoilFrame || activeMood === 'fear') {
      applyBoilingLine(activeMeta.root, boilFrame, jitterScale);
      lastBoilFrame = boilFrame;
    }

    renderer.render(scene, camera);
    renderEmotionFX(activeMood, colorProgress, config.moodMode === 'auto' ? story.splashAge : -1, time, boilFrame);
    renderSubtitleOverlay(story);

    const telemetry = {
      frame: frameNum,
      time: Number(time.toFixed(4)),
      boilFrame,
      sceneId: targetSceneId,
      sceneType: activeMeta.type,
      mood: activeMood,
      action: story.action,
      colorProgress: Number(colorProgress.toFixed(2)),
      activeView,
      mouthState: expr.mouth,
      eyeState: expr.eye,
      shotPhase: shotLabel
    };
    updateHUD(telemetry);
    return telemetry;
  }

  function updateHUD(telemetry) {
    const elFrame = document.getElementById('hud-frame');
    if (!elFrame) return;
    elFrame.textContent = `${telemetry.frame} / ${config.totalFrames}`;
    document.getElementById('hud-view').textContent = telemetry.activeView;
    document.getElementById('hud-boil').textContent = `B#${telemetry.boilFrame}`;
    document.getElementById('hud-env').textContent = telemetry.sceneId.toUpperCase();
    document.getElementById('hud-mood').textContent = telemetry.colorProgress > 0.35 ? 'COLOR SPLASH' : (telemetry.mood === 'neutral' ? 'GRAPHITE' : telemetry.mood.toUpperCase());
    document.getElementById('hud-phase').textContent = telemetry.shotPhase;
    const elMouth = document.getElementById('hud-mouth');
    if (elMouth) elMouth.textContent = telemetry.action.toUpperCase();
    const scrubber = document.getElementById('timeline-scrubber');
    if (scrubber && document.activeElement !== scrubber) scrubber.value = telemetry.frame;
  }

  function updateBRollOverlayVisibility() {
    const brollWrap = document.getElementById('broll-cutaway');
    const brollCanvas = document.getElementById('broll-display-canvas');
    if (!brollWrap || !brollCanvas || !broll) return;
    if (config.brollMode === 'scene') {
      brollWrap.classList.add('hidden');
    } else {
      broll.renderSubject(config.brollMode, 404 + config.brollMode.length * 37);
      brollCanvas.width = broll.outputCanvas.width; brollCanvas.height = broll.outputCanvas.height;
      const bctx = brollCanvas.getContext('2d');
      bctx.clearRect(0, 0, brollCanvas.width, brollCanvas.height);
      bctx.drawImage(config.moodMode === 'positive' ? broll.colorCanvas : broll.outputCanvas, 0, 0);
      brollWrap.classList.remove('hidden');
    }
  }

  function animationLoop(ts) {
    if (!isPlaying) { rafId = null; return; }
    if (!lastTimestamp) lastTimestamp = ts;
    const dt = Math.min(0.1, (ts - lastTimestamp) / 1000) * config.playbackSpeed;
    lastTimestamp = ts;
    const nextTime = (config.currentTime + dt) % config.duration;
    const nextFrame = Math.floor(nextTime * config.fps) % config.totalFrames;
    renderFrameAtTime(nextTime, nextFrame);
    rafId = requestAnimationFrame(animationLoop);
  }

  // v1 storyboards: the original per-beat renderer (scenes + camera from/to). Kept byte-for-byte
  // in behaviour so existing specs and the render workflow keep producing the same frames.
  function loadLegacyStoryboard(spec) {
    if (storyDirector) { storyDirector.dispose(); storyDirector = null; }
    lastAudit = null;
    updateQAPill(null);
    customStoryboard = spec;
    if (spec.fps) config.fps = Number(spec.fps);
    if (spec.duration) config.duration = Number(spec.duration);
    config.totalFrames = Math.max(1, Math.round(config.duration * config.fps));
    if (spec.title) {
      config.title = spec.title;
      const tEl = document.getElementById('caption-title');
      if (tEl) tEl.textContent = spec.title;
    }
    if (spec.brollSubject && broll) broll.renderSubject(spec.brollSubject, 404 + spec.brollSubject.length * 37);
    if (spec.scenes) {
      Object.keys(spec.scenes).forEach(key => {
        if (!sceneRegistry[key]) {
          const preset = spec.scenes[key].preset || 'classroom';
          const built = buildPresetSet(preset);
          built.root.visible = false;
          scene.add(built.root);
          sceneRegistry[key] = built;
        }
      });
    }
    const scrubber = document.getElementById('timeline-scrubber');
    if (scrubber) scrubber.max = config.totalFrames - 1;
    renderFrameAtTime(0, 0);
    return true;
  }

  const Engine = {
    lastError: null,

    init(sceneData = {}) {
      ready = false;
      if (rafId !== null) { cancelAnimationFrame(rafId); rafId = null; }
      if (storyDirector) { storyDirector.dispose(); storyDirector = null; }
      customStoryboard = null;
      lastAudit = null;

      if (sceneData.fps) config.fps = Number(sceneData.fps);
      if (sceneData.duration) config.duration = Number(sceneData.duration);
      if (sceneData.audioLength) config.duration = Number(sceneData.audioLength);
      config.totalFrames = Math.max(1, Math.round(config.duration * config.fps));
      if (sceneData.sceneMode || sceneData.sceneId) config.sceneMode = sceneData.sceneMode || sceneData.sceneId;
      if (sceneData.mood) config.moodMode = sceneData.mood;
      if (sceneData.cameraAngle) config.angleMode = sceneData.cameraAngle;
      if (sceneData.action) config.actionMode = sceneData.action;
      if (sceneData.archetype) config.archetype = sceneData.archetype;
      if (sceneData.playbackSpeed) config.playbackSpeed = Number(sceneData.playbackSpeed);
      if (sceneData.title) config.title = sceneData.title;
      if (sceneData.shakeIntensity !== undefined) config.shakeIntensity = Number(sceneData.shakeIntensity);
      if (sceneData.brollSubject) config.brollMode = sceneData.brollSubject;
      if (sceneData.headless !== undefined) config.headless = Boolean(sceneData.headless);

      const hud = document.getElementById('director-hud');
      if (hud) hud.classList.toggle('hidden', config.headless);

      const captionTitle = document.getElementById('caption-title');
      if (captionTitle) captionTitle.textContent = config.title;

      const scrubber = document.getElementById('timeline-scrubber');
      if (scrubber) { scrubber.max = config.totalFrames - 1; scrubber.value = 0; }

      const container = document.getElementById('canvas-container');
      container.innerHTML = '';
      fxCanvas = document.getElementById('fx-overlay');
      fxCtx = fxCanvas ? fxCanvas.getContext('2d') : null;

      scene = new THREE.Scene();
      scene.background = new THREE.Color('#f4f4f0');
      camera = new THREE.PerspectiveCamera(46, 16 / 9, 0.1, 1000);
      renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      renderer.shadowMap.enabled = true;
      renderer.shadowMap.type = THREE.PCFSoftShadowMap;
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.06;

      // MINECRAFT-SHADER REALISTIC LIGHTING RIG (Soft PCF Shadows + Warm Golden Sun + Cool Sky Bounce + 3D Skybox!)
      skyboxDome = createShaderSkybox();
      scene.add(skyboxDome);

      hemiLight = new THREE.HemisphereLight(0xb8dcff, 0x8d7e6e, 0.85);
      hemiLight.position.set(0, 30, 0);
      scene.add(hemiLight);

      sunLight = new THREE.DirectionalLight(0xfff1d4, 1.32);
      sunLight.position.set(16, 26, 18);
      sunLight.castShadow = true;
      sunLight.shadow.mapSize.width = 2048;
      sunLight.shadow.mapSize.height = 2048;
      sunLight.shadow.camera.near = 1;
      sunLight.shadow.camera.far = 90;
      sunLight.shadow.camera.left = -24;
      sunLight.shadow.camera.right = 24;
      sunLight.shadow.camera.top = 24;
      sunLight.shadow.camera.bottom = -24;
      sunLight.shadow.bias = -0.0005;
      sunLight.shadow.radius = 3.5;
      scene.add(sunLight);

      const rimLight = new THREE.DirectionalLight(0xffe0b2, 0.36);
      rimLight.position.set(-14, 12, -16);
      scene.add(rimLight);
      container.appendChild(renderer.domElement);

      broll = new global.BRollSampler(384, 496);
      broll.renderSubject('portrait', 404);

      sceneRegistry = buildSceneRegistry(scene, broll.texture, broll.colorTexture);

      character = new global.Character25D({ canvasW: 512, canvasH: 1024, height: 5.85, archetype: config.archetype });
      scene.add(character.mesh);

      secondaryChar = new global.Character25D({ canvasW: 512, canvasH: 1024, height: 5.65, archetype: 'aunt' });
      secondaryChar.mesh.visible = false;
      scene.add(secondaryChar.mesh);

      bgChar = new global.Character25D({ canvasW: 512, canvasH: 1024, height: 5.6, archetype: 'detective' });
      bgChar.mesh.visible = false;
      scene.add(bgChar.mesh);

      cameraRig = new global.CinematicCameraRig(camera, { shakeIntensity: config.shakeIntensity });

      storyEnv = {
        scene, camera, renderer, config, sceneRegistry,
        getActor: getPoolActor, hideActorsFrom,
        renderCaption: renderCaptionWord, renderEmotionFX, renderStoryFX, renderBRoll: renderBRollOverlay,
        setBackground: setStoryBackground, updateHUD,
        // put the stage back exactly as it was before a v2 storyboard (called when the director is disposed)
        captureStage: () => ({
          bg: scene.background.getHex(),
          sun: sunLight ? sunLight.color.getHex() : null,
          sunI: sunLight ? sunLight.intensity : null,
          dome: skyboxDome ? { visible: skyboxDome.visible, rotY: skyboxDome.rotation.y } : null,
          up: camera.up.toArray()
        }),
        restoreStage: (saved) => {
          if (!saved) return;
          scene.background.setHex(saved.bg);
          if (sunLight && saved.sun !== null) { sunLight.color.setHex(saved.sun); sunLight.intensity = saved.sunI; }
          if (skyboxDome && saved.dome) { skyboxDome.visible = saved.dome.visible; skyboxDome.rotation.y = saved.dome.rotY; }
          camera.up.set(saved.up[0], saved.up[1], saved.up[2]);
        },
        auditSummary: () => (lastAudit ? { ok: lastAudit.ok, score: lastAudit.score, ban: lastAudit.counts.ban, warn: lastAudit.counts.warn } : null)
      };

      activateScene(config.sceneMode === 'auto' ? 'bedroom' : config.sceneMode);
      resizeRenderer();
      lastBoilFrame = -1;
      lastCalYear = -1;
      ready = true;
      {
        const tEl = document.getElementById('caption-title'), subEl = document.getElementById('caption-subtitle');
        defaultCaption = { title: tEl ? tEl.textContent : config.title, sub: subEl ? subEl.textContent : '' };
      }

      renderFrameAtTime(0, 0);
      updateBRollOverlayVisibility();

      if (!config.headless) {
        isPlaying = true;
        lastTimestamp = 0;
        rafId = requestAnimationFrame(animationLoop);
      } else {
        isPlaying = false;
      }
      return true;
    },

    isReady() { return ready === true; },

    seekToFrame(frameNumber) {
      if (!ready) return null;
      isPlaying = false;
      if (rafId !== null) { cancelAnimationFrame(rafId); rafId = null; }
      const playBtn = document.getElementById('btn-play-pause');
      if (playBtn) playBtn.textContent = 'Play';
      const clamped = Math.max(0, Math.floor(Number(frameNumber) || 0));
      return renderFrameAtTime(clamped / config.fps, clamped % config.totalFrames);
    },

    setScene(mode) {
      config.sceneMode = mode;
      const starts = { bedroom: 0.0, atelier: 4.0, street: 10.5, childhood_wall: 16.5, art_lab: 23.5, observatory: 0.0 };
      if (mode !== 'auto') {
        activateScene(mode);
        const startT = starts[mode] !== undefined ? starts[mode] : 0.0;
        config.currentTime = startT;
        config.currentFrame = Math.floor(startT * config.fps);
      }
      if (ready) renderFrameAtTime(config.currentTime, config.currentFrame);
    },
    setMood(mood) { config.moodMode = mood; updateBRollOverlayVisibility(); if (ready) renderFrameAtTime(config.currentTime, config.currentFrame); },
    setCameraAngle(angleId) { config.angleMode = angleId; if (ready) renderFrameAtTime(config.currentTime, config.currentFrame); },
    setAction(act) { config.actionMode = act; if (ready) renderFrameAtTime(config.currentTime, config.currentFrame); },
    setCharacter(archId) { config.archetype = archId; if (character) character.setArchetype(archId); if (ready) renderFrameAtTime(config.currentTime, config.currentFrame); },
    setExpression(exprId) { config.expressionMode = exprId; if (ready) renderFrameAtTime(config.currentTime, config.currentFrame); },
    setSpeed(mult) { config.playbackSpeed = Math.max(0.25, Math.min(3.0, Number(mult) || 1.0)); },

    play() {
      if (!ready || isPlaying) return;
      isPlaying = true; lastTimestamp = 0;
      const playBtn = document.getElementById('btn-play-pause');
      if (playBtn) playBtn.textContent = 'Pause';
      rafId = requestAnimationFrame(animationLoop);
    },

    pause() {
      isPlaying = false;
      if (rafId !== null) { cancelAnimationFrame(rafId); rafId = null; }
      const playBtn = document.getElementById('btn-play-pause');
      if (playBtn) playBtn.textContent = 'Play';
    },

    setCharacterExpression(mouthState, eyeState) {
      if (mouthState) {
        config.autoLipSync = false; config.manualMouth = mouthState;
        const cb = document.getElementById('toggle-lipsync'); if (cb) cb.checked = false;
      }
      if (eyeState) config.manualEye = eyeState;
      if (character) {
        if (mouthState) character.setMouthState(mouthState);
        if (eyeState) character.setEyeState(eyeState);
        renderFrameAtTime(config.currentTime, config.currentFrame);
      }
    },

    setBRollMode(mode) {
      config.brollMode = mode;
      if (mode !== 'scene' && broll) broll.renderSubject(mode, 404 + mode.length * 37);
      updateBRollOverlayVisibility();
      if (ready && renderer && scene && camera) renderer.render(scene, camera);
    },

    /**
     * Load a declarative storyboard.
     *   v2 ("version": 2, or opts.v2): compiled into continuous tracks and audited BEFORE anything
     *     renders. A banned violation is refused (pass { strict: false } or set "strict": false in
     *     the spec to render it anyway and look at the damage).
     *   v1 (no version): the legacy per-beat renderer, unchanged.
     */
    loadStoryboard(spec, opts = {}) {
      if (!ready || !spec || !Array.isArray(spec.beats) || spec.beats.length === 0) return false;
      if (!(Number(spec.version) >= 2) && opts.v2 !== true) return loadLegacyStoryboard(spec);
      if (!StoryCompiler || !StoryDirector) {
        console.error('Engine.loadStoryboard: js/story_compiler.js and js/story_director.js must be loaded first.');
        return false;
      }
      let model, report;
      try {
        model = StoryCompiler.compile(spec, { propTable: global.SketchEnv.PROP_INFO });
        report = StoryCompiler.audit(model);
      } catch (err) {
        console.error('Engine.loadStoryboard: storyboard failed to compile:', err);
        return false;
      }
      lastAudit = report;
      updateQAPill(report);
      const strict = opts.strict !== undefined ? Boolean(opts.strict) : (spec.strict !== undefined ? Boolean(spec.strict) : Number(spec.version || 1) >= 2);
      const bans = report.violations.filter(v => v.severity === 'ban' && !v.fixed);
      const lines = bans.map(v => ` - ${v.code}${v.time >= 0 ? ' @' + v.time.toFixed(2) + 's' : ''}${v.beat >= 0 ? ' (beat ' + v.beat + ')' : ''}: ${v.message}`).join('\n');
      if (bans.length && strict) {
        console.error(`[StoryCompiler] REFUSED: ${bans.length} banned violation(s). Fix them at beat level, or pass { strict: false } to render anyway.\n${lines}`);
        Engine.lastError = report;
        return false;
      }
      if (bans.length) console.warn(`[StoryCompiler] ${bans.length} banned violation(s); rendering anyway because strict is off.\n${lines}`);
      if (storyDirector) storyDirector.dispose();
      customStoryboard = spec;
      config.fps = model.fps;
      config.duration = model.duration;
      config.totalFrames = model.totalFrames;
      if (spec.title) {
        config.title = spec.title;
        const tEl = document.getElementById('caption-title');
        if (tEl) tEl.textContent = spec.title;
      }
      if (spec.brollSubject && broll) broll.renderSubject(spec.brollSubject, 404 + spec.brollSubject.length * 37);
      storyDirector = new StoryDirector(storyEnv);
      storyDirector.load(model);
      const scrubber = document.getElementById('timeline-scrubber');
      if (scrubber) scrubber.max = config.totalFrames - 1;
      renderFrameAtTime(0, 0);
      return true;
    },

    /** Compile + audit a storyboard without rendering it. Returns the measured report. */
    auditStoryboard(spec) {
      if (!StoryCompiler) return null;
      const model = StoryCompiler.compile(spec, { propTable: global.SketchEnv.PROP_INFO });
      const report = StoryCompiler.audit(model);
      report.plan = StoryCompiler.plan(model);
      return report;
    },

    getAudit() { return lastAudit; },

    /** Live stage handles (camera, scene, director) for harnesses and agent self-review tools. */
    getStage() { return { camera, scene, renderer, config, storyDirector }; },

    /**
     * Agent self-review: render sample frames, measure the live picture (headroom, view, caption
     * zone, idle actors), and return a contact sheet the agent must look at with its own vision.
     */
    selfReview(opts = {}) {
      if (!storyDirector || !storyDirector.model) return null;
      const M = storyDirector.model;
      const times = [];
      const step = opts.step || Math.max(0.5, M.duration / (opts.maxFrames || 24));
      for (let t = 0; t < M.duration; t += step) times.push(t);
      M.beats.forEach(b => {
        if (b.revealTime === null) return;
        times.push(Math.max(0, b.revealTime - 0.5), Math.min(M.duration - 0.01, b.revealTime + 0.1));
      });
      times.sort((a, b) => a - b);
      const uniq = [];
      times.forEach(t => { if (!uniq.length || t - uniq[uniq.length - 1] > 0.2) uniq.push(t); });
      const prevFrame = config.currentFrame;
      const frames = [];
      uniq.forEach(t => {
        const f = Math.min(M.totalFrames - 1, Math.round(t * M.fps));
        Engine.seekToFrame(f);
        const metrics = storyDirector.measure(f / M.fps);
        const canvas = captureFrame(opts.width || 360, metrics.caption);
        frames.push({ frame: f, t: f / M.fps, metrics, canvas, image: opts.images === false ? undefined : canvas.toDataURL('image/jpeg', 0.82) });
      });
      const sheet = composeSheet(frames, opts.columns || 6);
      Engine.seekToFrame(prevFrame);
      const findings = [];
      frames.forEach(f => f.metrics.findings.forEach(x => findings.push(Object.assign({ t: f.t }, x))));
      return { audit: lastAudit, frames: frames.map(f => ({ frame: f.frame, t: f.t, metrics: f.metrics, image: f.image })), findings, sheet };
    },

    resetToDefaultStory() {
      if (storyDirector) { storyDirector.dispose(); storyDirector = null; }
      lastAudit = null;
      updateQAPill(null);
      customStoryboard = null;
      actorPool.forEach(a => { a.mesh.visible = false; });
      character.mesh.visible = true;
      config.duration = 34;
      config.totalFrames = Math.round(config.duration * config.fps);
      // put the built-in stage back exactly as it was before any storyboard
      activateScene(config.sceneMode === 'auto' ? 'bedroom' : config.sceneMode);
      lastBoilFrame = -1;
      if (defaultCaption) {
        config.title = defaultCaption.title;
        const tEl = document.getElementById('caption-title');
        if (tEl) tEl.textContent = defaultCaption.title;
        const subEl = document.getElementById('caption-subtitle');
        if (subEl) subEl.textContent = defaultCaption.sub;
      }
      renderFrameAtTime(0, 0);
      return true;
    },

    getMetadata() {
      return {
        ready, fps: config.fps, duration: config.duration, totalFrames: config.totalFrames,
        currentFrame: config.currentFrame, moodMode: config.moodMode, angleMode: config.angleMode,
        actionMode: config.actionMode, archetype: config.archetype,
        sceneMode: config.sceneMode, activeSceneId: config.activeSceneId,
        activeView: character ? character.getViewLabel() : null,
        storyboard: Boolean(storyDirector && storyDirector.model),
        audit: lastAudit ? { ok: lastAudit.ok, score: lastAudit.score, ban: lastAudit.counts.ban, warn: lastAudit.counts.warn } : null
      };
    }
  };

  global.Engine = Engine;

  function bindControls() {
    const playBtn = document.getElementById('btn-play-pause');
    if (playBtn) playBtn.addEventListener('click', () => { if (isPlaying) Engine.pause(); else Engine.play(); });

    const stepBtn = document.getElementById('btn-step-frame');
    if (stepBtn) stepBtn.addEventListener('click', () => Engine.seekToFrame((config.currentFrame + 1) % config.totalFrames));

    const scrubber = document.getElementById('timeline-scrubber');
    if (scrubber) scrubber.addEventListener('input', (e) => Engine.seekToFrame(Number(e.target.value)));

    function wireGroup(selector, fn) {
      document.querySelectorAll(selector).forEach(btn => {
        btn.addEventListener('click', () => {
          fn(btn);
          document.querySelectorAll(selector).forEach(b => b.classList.remove('active-chip'));
          btn.classList.add('active-chip');
        });
      });
    }

    wireGroup('[data-scene]', b => Engine.setScene(b.dataset.scene));
    wireGroup('[data-mood]', b => Engine.setMood(b.dataset.mood));
    wireGroup('[data-angle]', b => Engine.setCameraAngle(b.dataset.angle));
    wireGroup('[data-action]', b => Engine.setAction(b.dataset.action));
    wireGroup('[data-char]', b => Engine.setCharacter(b.dataset.char));
    wireGroup('[data-expr]', b => Engine.setExpression(b.dataset.expr));
    wireGroup('[data-speed]', b => Engine.setSpeed(parseFloat(b.dataset.speed)));
    wireGroup('[data-mouth]', b => Engine.setCharacterExpression(b.dataset.mouth, null));
    wireGroup('[data-broll]', b => Engine.setBRollMode(b.dataset.broll));

    const lipSyncToggle = document.getElementById('toggle-lipsync');
    if (lipSyncToggle) {
      lipSyncToggle.addEventListener('change', (e) => {
        config.autoLipSync = e.target.checked;
        if (!isPlaying) renderFrameAtTime(config.currentTime, config.currentFrame);
      });
    }

    const blinkBtn = document.getElementById('btn-blink');
    if (blinkBtn) {
      blinkBtn.addEventListener('click', () => {
        Engine.setCharacterExpression(null, 'blink');
        setTimeout(() => Engine.setCharacterExpression(null, 'neutral'), 220);
      });
    }

    const aspectBtn = document.getElementById('btn-aspect');
    if (aspectBtn) {
      aspectBtn.addEventListener('click', () => {
        config.aspectMode = config.aspectMode === 'wide' ? 'shorts' : 'wide';
        const frame = document.getElementById('viewport-frame');
        if (config.aspectMode === 'shorts') { frame.classList.add('shorts-mode'); aspectBtn.textContent = '16:9 Wide'; }
        else { frame.classList.remove('shorts-mode'); aspectBtn.textContent = '9:16 Shorts'; }
        setTimeout(() => { resizeRenderer(); if (ready) renderer.render(scene, camera); }, 30);
      });
    }

    const hudToggle = document.getElementById('btn-toggle-hud');
    if (hudToggle) {
      hudToggle.addEventListener('click', () => {
        const panel = document.getElementById('hud-body');
        const collapsed = panel.classList.toggle('hidden');
        hudToggle.textContent = collapsed ? 'Expand HUD' : 'Minimize';
      });
    }

    window.addEventListener('resize', () => { resizeRenderer(); if (ready && !isPlaying) renderer.render(scene, camera); });
  }

  window.addEventListener('load', () => {
    bindControls();
    Engine.init({
      fps: 24, duration: 34, playbackSpeed: 1.0,
      sceneMode: 'auto', mood: 'auto', cameraAngle: 'story',
      action: 'auto', archetype: 'ref_guy', headless: false
    });
  });
})(window);
