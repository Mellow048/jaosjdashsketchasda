/**
 * STORY DIRECTOR v2 — renders a compiled storyboard (StoryCompiler model) as ONE CONTINUOUS TAKE.
 *
 * The v1 renderer rebuilt the world on every beat: new scene, new camera lerp, actors back at
 * their "from" point. This director builds the whole world once (rooms, door walls, props,
 * extras), then every frame simply samples the compiled tracks:
 *
 *   camera  = model.cameraPose(t)          -> moves, never cuts (door moves travel through the doorway)
 *   actors  = model.actorState(id, t)      -> continuous; walk cycles are distance-driven
 *   doors   = model.doorOpen(id, t)        -> scheduled from real crossing times
 *   props   = gripped in a hand / resting on a surface / falling
 *
 * It also exposes measure(t) and a contact-sheet self-review so an agent can look at its own
 * frames with its own vision before a human ever sees the short.
 */
(function (global) {
  'use strict';

  const SE = global.SketchEnv;
  const DEG = Math.PI / 180;
  function worldBounds(set) {
    const b = set.bounds;
    if (!b) return null;
    return { x0: set.origin[0] + b.x[0], x1: set.origin[0] + b.x[1], z0: set.origin[2] + b.z[0], z1: set.origin[2] + b.z[1] };
  }
  function setsNear(a, b, pad) {
    const A = worldBounds(a), B = worldBounds(b);
    if (!A || !B) return false;
    return A.x0 - pad <= B.x1 && A.x1 + pad >= B.x0 && A.z0 - pad <= B.z1 && A.z1 + pad >= B.z0;
  }
  const HANG = { bag: 1.0, briefcase: 1.0, tray: 0.05, bottle: 0.6, cup: 0.6, phone: 0.5, key: 0.5, letter: 0.5, clipboard: 0.5, camera: 0.5, trophy: 0.5, books: 0.5, guitar: 0.6, box: 0.8, crate: 0.9 };
  const norm = a => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
  const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];

  function idleAround(M, id, t) {
    const last = M.duration - 1e-3;
    return [-0.3, 0, 0.3].every(d => { const s = M.actorState(id, Math.max(0, Math.min(last, t + d))); return Boolean(s) && s.action === 'idle'; });
  }

  class StoryDirector {
    constructor(env) {
      this.env = env;
      this.model = null;
      this.world = null;
      this.setNodes = {};
      this.doors = {};
      this.dyn = {};
      this.builtins = [];
      this.slots = {};
      this.actorInfo = {};
      this.lastBoil = -1;
      this._fwd = new THREE.Vector3();
      this._v = new THREE.Vector3();
    }

    load(model) {
      this.dispose();
      const M = this.model = model;
      const scene = this.env.scene;
      const world = this.world = new THREE.Group();
      world.name = 'storyboard-world';
      scene.add(world);

      // the engine's own built-in sets must not sit inside the storyboard world
      this.hiddenRoots = [];
      const used = {};
      M.sets.forEach(s => { if (s.kind === 'builtin') used[s.builtin] = 1; });
      Object.keys(this.env.sceneRegistry || {}).forEach(k => {
        const b = this.env.sceneRegistry[k];
        if (b && b.root && b.root.visible && !used[k]) { b.root.visible = false; this.hiddenRoots.push(b.root); }
      });

      M.sets.forEach((set, si) => {
        let root;
        if (set.kind === 'room') {
          const def = Object.assign({}, set.room, { label: set.label, seed: 8101 + si * 37, sunbeam: set.room.sunbeam === true });
          const walls = ['left', 'right'];
          if (!set.portalIn) walls.push('front');
          if (!set.portalOut) walls.push('back');
          def.walls = walls;
          root = SE.buildRoomSet(def).root;
        } else if (set.kind === 'preset') {
          root = SE.buildPresetSet(set.preset).root;
        } else {
          const b = this.env.sceneRegistry[set.builtin];
          root = b.root;
          this.builtins.push({ root, parent: root.parent, pos: root.position.clone(), visible: root.visible });
        }
        root.position.set(set.origin[0], set.origin[1], set.origin[2]);
        world.add(root);
        this.setNodes[set.id] = { root, set };
      });

      M.staticProps.forEach((p, i) => {
        const built = SE.buildProp(p.type, { color: p.color, scale: p.scale, seedOffset: i + 1 });
        if (!built) return;
        const set = M.setsById[p.set];
        built.root.position.set(p.pos[0] - set.origin[0], p.pos[1] - set.origin[1], p.pos[2] - set.origin[2]);
        built.root.rotation.y = (p.rot || 0) * DEG;
        this.setNodes[p.set].root.add(built.root);
      });

      M.portals.forEach((p, i) => {
        const a = M.setsById[p.from], b = M.setsById[p.to];
        const wall = SE.buildDoorWall({
          width: p.wallWidth,
          height: Math.max(a.size[1] || 9.5, b.size[1] || 9.5),
          doorW: p.width,
          doorH: 7.4,
          color: SE.hexToInt((b.room && b.room.wall) || (a.room && a.room.wall), 0xcfd8e2),
          leafColor: SE.hexToInt((b.door && b.door.leafColor) || (a.room && a.room.wall), 0x8a6f5a),
          seed: 7001 + i * 13
        });
        wall.root.position.set(p.x, 0, p.z);
        if (!p.leaf) wall.pivot.visible = false;
        world.add(wall.root);
        this.doors[p.id] = { pivot: wall.pivot, handles: wall.handles || [], leaf: p.leaf, portal: p, root: wall.root };
      });

      Object.keys(M.dynProps).forEach((id, i) => {
        const d = M.dynProps[id];
        const built = SE.buildProp(d.type, { color: d.color, scale: d.scale, seedOffset: 50 + i });
        if (!built) return;
        built.root.visible = false;
        world.add(built.root);
        this.dyn[id] = { root: built.root, h: built.h, def: d };
      });

      const ids = M.actorOrder.concat(M.extras.map(e => e.id));
      ids.forEach((id, i) => { this.slots[id] = i; });
      this.actorCount = ids.length;
      this.lastBoil = -1;
      // remember the stage as the built-in story left it, so dispose() can hand it back untouched
      this.saved = this.env.captureStage ? this.env.captureStage() : null;
    }

    dispose() {
      const env = this.env;
      if (this.world) {
        this.builtins.forEach(b => {
          if (b.parent) b.parent.add(b.root);
          b.root.position.copy(b.pos);
          b.root.visible = b.visible;
        });
        if (this.world.parent) this.world.parent.remove(this.world);
        this.world.traverse(o => {
          if (o.geometry) o.geometry.dispose();
          if (o.material && o.material.dispose) o.material.dispose();
        });
      }
      this.world = null;
      this.model = null;
      this.setNodes = {};
      this.doors = {};
      this.dyn = {};
      this.builtins = [];
      this.slots = {};
      this.actorInfo = {};
      if (this.hiddenRoots) this.hiddenRoots.forEach(r => { r.visible = true; });
      this.hiddenRoots = [];
      if (env && env.restoreStage) env.restoreStage(this.saved);
      this.saved = null;
      if (env && env.hideActorsFrom) env.hideActorsFrom(0);
    }

    render(t, frame) {
      const M = this.model, env = this.env;
      if (!M) return null;
      const cam = env.camera;
      const beat = M.beatAt(t);
      const boilFrame = Math.floor(t * (env.config.boilFps || 12));
      const mood = beat.mood || 'neutral';
      const colorProgress = M.colorProgress(t);
      const splashAge = M.splashAt === null ? -1 : (t >= M.splashAt ? t - M.splashAt : -1);

      // ---- camera: one continuous pose function + handheld micro-shake
      const pose = M.cameraPose(t);
      const shakeAmp = mood === 'fear' ? 1.5 : 0.65;
      const sX = (Math.sin(t * 2.4) * 0.02 + Math.sin(t * 4.3) * 0.008) * shakeAmp;
      const sY = (Math.cos(t * 2.1) * 0.018 + Math.sin(t * 4.9) * 0.007) * shakeAmp;
      cam.fov = pose.fov;
      cam.updateProjectionMatrix();
      cam.position.set(pose.pos[0] + sX, pose.pos[1] + sY, pose.pos[2]);
      const f = norm(sub(pose.look, pose.pos));
      const r = norm(cross(f, [0, 1, 0]));
      const u = cross(r, f);
      const cr = Math.cos((pose.roll || 0) * DEG), sr = Math.sin((pose.roll || 0) * DEG);
      cam.up.set(u[0] * cr + r[0] * sr, u[1] * cr + r[1] * sr, u[2] * cr + r[2] * sr);
      cam.lookAt(pose.look[0], pose.look[1], pose.look[2]);
      const camPos = [cam.position.x, cam.position.y, cam.position.z];

      // ---- which sets are on screen: the camera's set and its neighbours
      const camSet = M.setAt(camPos);
      const visible = {};
      M.sets.forEach(s => {
        visible[s.id] = s === camSet || Boolean(M.portalBetween(s.id, camSet.id)) || setsNear(s, camSet, 12);
      });
      const jitter = mood === 'fear' ? 2.0 : (mood === 'sadness' ? 0.85 : 1.15);
      const boil = boilFrame !== this.lastBoil || mood === 'fear';
      M.sets.forEach(s => {
        const node = this.setNodes[s.id];
        node.root.visible = visible[s.id];
        if (!visible[s.id]) return;
        SE.applyMoodAndColor(node.root, colorProgress, mood);
        if (boil) SE.applyBoilingLine(node.root, boilFrame, jitter);
      });
      Object.keys(this.doors).forEach(pid => {
        const d = this.doors[pid];
        const on = visible[d.portal.from] || visible[d.portal.to];
        d.root.visible = on;
        const open = M.doorOpen(pid, t);
        // Turn the handle first, pause at the latch, then swing the leaf for legible contact choreography.
        const press = open > 0 && open < 0.22 ? Math.sin(Math.PI * open / 0.22) : 0;
        const leafOpen = Math.max(0, Math.min(1, (open - 0.22) / 0.78));
        d.handles.forEach(handle => { handle.rotation.z = -0.42 * press; });
        d.pivot.rotation.y = leafOpen * 1.75;
        if (on) { SE.applyMoodAndColor(d.root, colorProgress, mood); if (boil) SE.applyBoilingLine(d.root, boilFrame, jitter); }
      });
      this.lastBoil = boilFrame;

      // ---- actors (cast + extras)
      this.actorInfo = {};
      let fire = null;
      const speaker = beat.speaker;
      M.actorOrder.concat(M.extras.map(e => e.id)).forEach(id => {
        const actor = M.actors[id];
        const slot = this.slots[id];
        const a = env.getActor(slot, actor.archetype);
        const st = M.actorState(id, t);
        if (!st || !st.visible) { a.mesh.visible = false; return; }
        const set = M.setAt(st.pos);
        const d = Math.hypot(st.pos[0] - camPos[0], st.pos[1] - camPos[1], st.pos[2] - camPos[2]);
        if (!visible[set.id] || d > 80) { a.mesh.visible = false; return; }
        a.mesh.visible = true;
        a.setPlacement(st.pos[0], st.pos[1], st.pos[2], this._fwd.set(st.fwd[0], 0, st.fwd[2]));
        const seg = st.seg;
        let bp = seg.t1 > seg.t0 ? (t - seg.t0) / (seg.t1 - seg.t0) : 0.5;
        if (seg.fireAt !== undefined) { const u = (t - seg.fireAt) / 0.4; bp = u < 0 ? 0.42 : (u > 1 ? 0.62 : 0.42 + 0.2 * u); }
        const talking = speaker === id && Math.floor(t * 7) % 2 === 0;
        const blink = (t % 3.1) > 2.95 && (t % 3.1) < 3.08;
        a.update(cam, boilFrame, {
          fps: env.config.fps || 24,
          time: st.time, prevTime: st.prevTime,
          prevAction: st.prevAction, action: st.action, blendWeight: st.blendWeight,
          beatProgress: bp, colorProgress,
          mouthState: st.mouth || (talking ? 'talk' : 'closed'),
          eyeState: st.expr === 'shock' ? 'wide' : (blink ? 'blink' : 'neutral'),
          expression: st.expr,
          coatWatch: st.coatWatch, coatHole: st.coatHole
        });
        this.actorInfo[id] = { a, st, slot };
        if (seg.fireAt !== undefined && t >= seg.fireAt && t < seg.fireAt + 0.36) fire = { id, age: t - seg.fireAt };
      });
      env.hideActorsFrom(this.actorCount);

      // ---- props: gripped / resting / falling. Never faded.
      Object.keys(this.dyn).forEach(id => {
        const node = this.dyn[id];
        const st = M.dynPropState(id, t);
        if (!st) { node.root.visible = false; return; }
        if (st.mode === 'held') {
          const info = this.actorInfo[st.holder];
          if (!info || !info.a.mesh.visible) { node.root.visible = false; return; }
          const hand = info.a.getHandWorld(st.hand, this._v);
          const dx = camPos[0] - hand.x, dz = camPos[2] - hand.z;
          const dl = Math.hypot(dx, dz) || 1;
          const hang = HANG[node.def.type] !== undefined ? HANG[node.def.type] : 0.55;
          node.root.position.set(hand.x + (dx / dl) * 0.16, hand.y - node.h * hang, hand.z + (dz / dl) * 0.16);
          node.root.rotation.y = Math.atan2(dx, dz);
          node.root.visible = true;
        } else {
          node.root.position.set(st.pos[0], st.pos[1], st.pos[2]);
          node.root.visible = true;
        }
      });

      // ---- house style: graphite -> watercolor splash, mood tint, boiling border, kinetic caption
      env.setBackground(mood, colorProgress);
      env.renderEmotionFX(mood, colorProgress, splashAge, t, boilFrame, beat.fx || (M.setsById[camSet.id] && M.setsById[camSet.id].fx) || 'none');

      let muzzle = null;
      if (fire) {
        const info = this.actorInfo[fire.id];
        const hand = info.a.getHandWorld('L', this._v);
        const pr = M.project([hand.x, hand.y, hand.z], { pos: camPos, look: pose.look, fov: pose.fov, roll: pose.roll });
        if (pr) muzzle = { x: (pr.x + 1) / 2, y: (1 - pr.y) / 2, age: fire.age };
      }
      env.renderStoryFX({
        colorProgress,
        boilFrame,
        speedLines: beat.speedLines,
        muzzle,
        impactAt: beat.impactAt !== undefined ? t - beat.impactAt : (beat.bulletImpactAt !== undefined ? t - beat.bulletImpactAt : -1),
        impactScreen: beat.impactScreen || beat.bulletImpactScreen,
        flashAt: beat.flashAt !== undefined ? t - beat.flashAt : -1,
        transitionAlpha: M.transitionAlpha(t)
      });
      if (env.renderBRoll) env.renderBRoll(beat.broll, beat.brollLabel, colorProgress, (t - beat.start) / Math.max(0.001, beat.end - beat.start));

      const w = M.wordAt(t);
      const valuation = beat.valuationTo !== undefined
        ? Math.round(global.SketchMath.lerp(beat.valuationFrom || 0, beat.valuationTo, (t - beat.start) / Math.max(0.01, beat.end - beat.start)))
        : (beat.valuation || 0);
      env.renderCaption(w ? w.word : '', Boolean(w && w.hero), valuation);

      const subEl = document.getElementById('caption-subtitle');
      if (subEl) subEl.textContent = `${camSet.label} · ${beat.label || 'Storyboard'} · 12-FPS Boiling Line`;
      const lead = M.actorOrder.length ? M.actorState(M.actorOrder[0], t) : null;
      const leadActor = lead ? this.actorInfo[M.actorOrder[0]] : null;
      const telemetry = {
        frame, time: Number(t.toFixed(4)), boilFrame, sceneId: camSet.id, sceneType: camSet.kind === 'room' ? (camSet.room && camSet.room.exterior ? 'EXTERIOR' : 'INTERIOR') : (camSet.kind === 'builtin' ? 'BUILT-IN' : 'PRESET'),
        mood, action: lead ? lead.action : 'idle', colorProgress,
        cam: [Number(cam.position.x.toFixed(2)), Number(cam.position.y.toFixed(2)), Number(cam.position.z.toFixed(2))], fov: Number(pose.fov.toFixed(1)),
        activeView: leadActor ? leadActor.a.getViewLabel() : 'FRONT',
        shotPhase: beat.label || camSet.id,
        audit: env.auditSummary ? env.auditSummary() : null
      };
      env.updateHUD(telemetry);
      this.lastTelemetry = telemetry;
      return telemetry;
    }

    // Frame-level measurements taken from the LIVE scene (after the camera and actors are placed).
    measure(t) {
      const M = this.model, env = this.env;
      const cam = env.camera;
      const aspect = cam.aspect;
      const out = { t: Number(t.toFixed(3)), set: M.setAt([cam.position.x, cam.position.y, cam.position.z]).id, actors: [], doors: {}, caption: null, findings: [] };
      const w = M.wordAt(t);
      out.caption = w ? { word: w.word, hero: w.hero } : null;
      const prev = M.cameraPose(Math.max(0, t - 1 / M.fps));
      const cur = M.cameraPose(t);
      out.cameraStep = Number(Math.hypot(cur.pos[0] - prev.pos[0], cur.pos[1] - prev.pos[1], cur.pos[2] - prev.pos[2]).toFixed(4));
      out.fov = Number(cur.fov.toFixed(1));
      const live = { pos: [cam.position.x, cam.position.y, cam.position.z], look: cur.look, fov: cur.fov, roll: cur.roll };
      M.actorOrder.forEach(id => {
        const info = this.actorInfo[id];
        if (!info || !info.a.mesh.visible) return;
        const st = info.st;
        const h = M.actors[id].height;
        const top = global.StoryCompiler.project([st.pos[0], st.pos[1] + h, st.pos[2]], live, aspect);
        const head = global.StoryCompiler.project([st.pos[0], st.pos[1] + h * 0.93, st.pos[2]], live, aspect);
        const feet = global.StoryCompiler.project(st.pos, live, aspect);
        if (!top || !head || !feet) return;
        const onScreen = Math.abs(head.x) < 1 && Math.abs(head.y) < 1;
        const row = {
          id, action: st.action, expr: st.expr, view: info.a.getViewLabel(),
          headroom: Number(((1 - top.y) / 2).toFixed(3)),
          heightOnScreen: Number(((top.y - feet.y) / 2).toFixed(3)),
          faceInCaptionZone: onScreen && head.y < -1 + 2 * global.StoryCompiler.RULES.subtitleRoom,
          headCropped: onScreen && top.y > 1.0,
          onScreen
        };
        out.actors.push(row);
        if (row.headCropped) out.findings.push({ code: 'HEAD_CROP', id, message: `${id}'s head is cut by the frame at ${t.toFixed(2)}s.` });
        if (row.faceInCaptionZone) out.findings.push({ code: 'SUBTITLE_OVER_FACE', id, message: `${id}'s face is under the caption at ${t.toFixed(2)}s.` });
        if (onScreen && (row.view === 'back' || row.view === 'back-left' || row.view === 'back-right')) out.findings.push({ code: 'BACK_VIEW', id, message: `${id} is seen from behind at ${t.toFixed(2)}s.` });
        // "doing nothing" means standing still for a while, not the instant before a step
        if (onScreen && row.action === 'idle' && idleAround(M, id, t)) out.findings.push({ code: 'IDLE_ON_SCREEN', id, message: `${id} is on screen doing nothing at ${t.toFixed(2)}s.` });
      });
      Object.keys(this.doors).forEach(pid => { out.doors[pid] = Number(M.doorOpen(pid, t).toFixed(2)); });
      return out;
    }
  }

  global.StoryDirector = StoryDirector;
})(window);
