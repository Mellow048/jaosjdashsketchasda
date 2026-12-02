/**
 * MODULE 2: RICHLY ILLUSTRATED 3D ENVIRONMENTS (ARCHITECTURAL BRICK, WALLPAPER & COBBLESTONE TEXTURES!)
 * - Dedicated hand-drawn CanvasTextures so walls & London buildings are densely illustrated (NEVER simple boxes!):
 *     1. `getStudyWallpaperTexture()` — Victorian striped wallpaper + wainscoting + wood grain
 *     2. `getBrickFacadeTexture()`    — Hand-sketched London brick courses + arched Victorian windows + sills
 *     3. `getCobblestoneTexture()`    — Hand-sketched London cobblestones & curb details
 * - Plus rich props: hanging chandelier, studio easel, wall clock, vintage London cab, chimneys, railings, Big Ben!
 */
(function (global) {
  'use strict';

  const { hashFloat, createRNG } = global.SketchMath;

  const texCache = {};

  function getPaperHatchTexture() {
    if (texCache.paper) return texCache.paper;
    const c = document.createElement('canvas'); c.width = 256; c.height = 256;
    const ctx = c.getContext('2d'); const rng = createRNG(4049);
    ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 48; i++) {
      const x = rng() * 256, y = rng() * 256, r = 18 + rng() * 44;
      const g = ctx.createRadialGradient(x, y, 2, x, y, r);
      const s = 220 + Math.floor(rng() * 24);
      g.addColorStop(0, `rgba(${s},${s - 3},${s - 6},0.28)`); g.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = g; ctx.fillRect(x - r, y - r, r * 2, r * 2);
    }
    // Layered diagonal pencil cross-hatching
    ctx.strokeStyle = 'rgba(28, 28, 34, 0.16)'; ctx.lineWidth = 1.1;
    for (let i = 0; i < 240; i++) {
      const x = rng() * 256, y = rng() * 256, l = 16 + rng() * 36;
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + l * 0.72, y + l * 0.68); ctx.stroke();
    }
    ctx.strokeStyle = 'rgba(28, 28, 34, 0.09)';
    for (let i = 0; i < 120; i++) {
      const x = rng() * 256, y = rng() * 256, l = 14 + rng() * 28;
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - l * 0.68, y + l * 0.72); ctx.stroke();
    }
    const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(2, 2);
    return (texCache.paper = t);
  }

  /**
   * Hand-drawn Victorian Wallpaper + Wood Paneling for Scene 1 Study Walls!
   */
  function getStudyWallpaperTexture() {
    if (texCache.wallpaper) return texCache.wallpaper;
    const c = document.createElement('canvas'); c.width = 256; c.height = 256;
    const ctx = c.getContext('2d'); const rng = createRNG(5101);
    ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, 256, 256);
    for (let x = 0; x < 256; x += 24) {
      ctx.fillStyle = 'rgba(28, 32, 40, 0.07)';
      ctx.fillRect(x, 0, 10, 256);
      ctx.strokeStyle = 'rgba(26, 26, 32, 0.20)';
      ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x + (rng() - 0.5) * 2.5, 256); ctx.stroke();
    }
    ctx.strokeStyle = 'rgba(30, 30, 38, 0.14)';
    for (let i = 0; i < 240; i++) {
      const x = rng() * 256, y = rng() * 256;
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + 20, y + 14); ctx.stroke();
    }
    const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(4, 2);
    return (texCache.wallpaper = t);
  }

  /**
   * Hand-drawn London Brickwork + Arched Victorian Window Panes for Scene 2 Buildings!
   */
  function getBrickFacadeTexture() {
    if (texCache.brick) return texCache.brick;
    const c = document.createElement('canvas'); c.width = 256; c.height = 256;
    const ctx = c.getContext('2d'); const rng = createRNG(6202);
    ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, 256, 256);

    ctx.strokeStyle = 'rgba(24, 24, 30, 0.28)';
    ctx.lineWidth = 1.2;
    for (let y = 0; y < 256; y += 16) {
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(256, y + (rng() - 0.5) * 2.5); ctx.stroke();
      const offset = (y / 16) % 2 === 0 ? 0 : 18;
      for (let x = offset; x < 256; x += 36) {
        ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + (rng() - 0.5) * 1.5, y + 16); ctx.stroke();
        if (rng() > 0.65) {
          ctx.fillStyle = 'rgba(28, 28, 34, 0.08)';
          ctx.fillRect(x + 2, y + 2, 32, 12);
        }
      }
    }

    [48, 176].forEach(wx => {
      [44, 172].forEach(wy => {
        ctx.fillStyle = 'rgba(28, 34, 48, 0.22)';
        ctx.fillRect(wx - 22, wy - 24, 44, 54);
        ctx.strokeStyle = 'rgba(20, 20, 26, 0.78)';
        ctx.lineWidth = 2.4;
        ctx.strokeRect(wx - 22, wy - 24, 44, 54);
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(wx, wy - 24); ctx.lineTo(wx, wy + 30);
        ctx.moveTo(wx - 22, wy + 2); ctx.lineTo(wx + 22, wy + 2);
        ctx.stroke();
        ctx.fillStyle = 'rgba(240, 238, 230, 0.90)';
        ctx.fillRect(wx - 26, wy + 30, 52, 6);
        ctx.strokeRect(wx - 26, wy + 30, 52, 6);
        ctx.strokeRect(wx - 26, wy - 30, 52, 6);
      });
    });

    const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(2, 3);
    return (texCache.brick = t);
  }

  /**
   * Hand-drawn London Cobblestone Road Texture!
   */
  function getCobblestoneTexture() {
    if (texCache.cobble) return texCache.cobble;
    const c = document.createElement('canvas'); c.width = 256; c.height = 256;
    const ctx = c.getContext('2d'); const rng = createRNG(7303);
    ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, 256, 256);
    ctx.strokeStyle = 'rgba(26, 26, 32, 0.36)'; ctx.lineWidth = 1.4;
    for (let y = 0; y < 256; y += 22) {
      const off = (y / 22) % 2 === 0 ? 0 : 16;
      for (let x = off; x < 256; x += 32) {
        const w = 27 + (rng() - 0.5) * 3, h = 17 + (rng() - 0.5) * 2;
        ctx.strokeRect(x + 2, y + 2, w, h);
        ctx.beginPath(); ctx.moveTo(x + 4, y + h); ctx.lineTo(x + w, y + h); ctx.stroke();
      }
    }
    const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(6, 10);
    return (texCache.cobble = t);
  }

  function createSketchProp(geometry, options = {}) {
    const thresholdAngle = options.thresholdAngle !== undefined ? options.thresholdAngle : 16;
    const passes = options.passes || 4;
    const jitterAmount = options.jitterAmount !== undefined ? options.jitterAmount : 0.036;
    const opacity = options.opacity !== undefined ? options.opacity : 0.64;
    const color = options.color !== undefined ? options.color : 0x18181d;
    const baseSeed = options.seed || Math.floor(Math.random() * 10000);
    const occlude = options.occlude !== undefined ? options.occlude : true;
    const paperFill = options.paperFill !== undefined ? options.paperFill : 0xf4f4f0;
    const colorFill = options.colorFill !== undefined ? options.colorFill : paperFill;
    const doubleSide = options.doubleSide || false;
    const surfaceMap = options.map || getPaperHatchTexture();

    const sketchGroup = new THREE.Group();
    sketchGroup.userData.isSketchProp = true;

    if (occlude) {
      // Minecraft-Shader Realistic Lighting & Soft Shadows while preserving hand-drawn paper texture!
      const occMat = new THREE.MeshStandardMaterial({
        color: paperFill,
        map: surfaceMap,
        roughness: 0.88,
        metalness: 0.02,
        polygonOffset: true,
        polygonOffsetFactor: 1.6,
        polygonOffsetUnits: 2.2,
        side: doubleSide ? THREE.DoubleSide : THREE.FrontSide
      });
      const occMesh = new THREE.Mesh(geometry, occMat);
      occMesh.castShadow = !doubleSide;
      occMesh.receiveShadow = true;
      occMesh.userData.isOccluder = true;
      occMesh.userData.paperColor = new THREE.Color(paperFill);
      occMesh.userData.splashColor = new THREE.Color(colorFill);
      sketchGroup.add(occMesh);
    }

    const edges = new THREE.EdgesGeometry(geometry, thresholdAngle);
    for (let p = 0; p < passes; p++) {
      const mat = new THREE.LineBasicMaterial({
        color,
        transparent: true,
        opacity: Math.min(0.92, opacity * (0.70 + (p / Math.max(1, passes)) * 0.38)),
        depthWrite: false
      });

      const clonedEdges = edges.clone();
      const line = new THREE.LineSegments(clonedEdges, mat);
      const scaleJitter = 1.002 + p * 0.0032;
      line.scale.set(scaleJitter, scaleJitter, scaleJitter);
      line.position.set(
        hashFloat(baseSeed + p, 1) * jitterAmount * 0.45,
        hashFloat(baseSeed + p, 2) * jitterAmount * 0.45,
        hashFloat(baseSeed + p, 3) * jitterAmount * 0.45
      );

      line.userData.originalPositions = new Float32Array(clonedEdges.attributes.position.array);
      line.userData.jitterAmount = jitterAmount;
      line.userData.boilSeed = baseSeed + p * 97;
      sketchGroup.add(line);
    }

    return sketchGroup;
  }

  function createSketchSegments(positionsArray, options = {}) {
    const passes = options.passes || 2;
    const jitterAmount = options.jitterAmount !== undefined ? options.jitterAmount : 0.03;
    const opacity = options.opacity !== undefined ? options.opacity : 0.50;
    const baseSeed = options.seed || 777;
    const group = new THREE.Group();

    const baseGeo = new THREE.BufferGeometry();
    baseGeo.setAttribute('position', new THREE.Float32BufferAttribute(positionsArray, 3));

    for (let p = 0; p < passes; p++) {
      const mat = new THREE.LineBasicMaterial({
        color: 0x18181d,
        transparent: true,
        opacity: opacity * (0.75 + p * 0.2),
        depthWrite: false
      });
      const line = new THREE.LineSegments(baseGeo.clone(), mat);
      line.userData.originalPositions = new Float32Array(positionsArray);
      line.userData.jitterAmount = jitterAmount;
      line.userData.boilSeed = baseSeed + p * 61;
      group.add(line);
    }
    return group;
  }

  function applyBoilingLine(rootObject, boilFrame, jitterScale = 1.0) {
    rootObject.traverse((child) => {
      if (child.isLineSegments && child.userData.originalPositions && child.visible) {
        let p = child.parent;
        while (p) { if (p.visible === false) return; p = p.parent; }
        const pos = child.geometry.attributes.position.array;
        const orig = child.userData.originalPositions;
        const jitter = (child.userData.jitterAmount || 0.03) * jitterScale;
        const seed = (child.userData.boilSeed || 1) + boilFrame * 131;
        for (let i = 0; i < pos.length; i++) pos[i] = orig[i] + hashFloat(seed, i) * jitter;
        child.geometry.attributes.position.needsUpdate = true;
      }
    });
  }

  const MOOD_TINTS = {
    neutral: new THREE.Color(0xffffff),
    sadness: new THREE.Color(0xe6edf4),
    fear:    new THREE.Color(0xefeee9),
    positive: new THREE.Color(0xffffff)
  };
  const _tmpCol = new THREE.Color();

  function applyMoodAndColor(rootObject, colorProgress, mood = 'neutral') {
    const tint = MOOD_TINTS[mood] || MOOD_TINTS.neutral;
    const t = Math.max(0, Math.min(1, colorProgress));
    rootObject.traverse((child) => {
      if (child.isMesh && child.userData.isOccluder && child.userData.paperColor && child.userData.splashColor) {
        _tmpCol.copy(child.userData.paperColor).multiply(tint);
        if (t > 0.001) _tmpCol.lerp(child.userData.splashColor, t);
        child.material.color.copy(_tmpCol);
      }
    });
  }

  function create3DPocketWatchProp(seedBase = 1500) {
    const g = new THREE.Group();
    // Deep crimson museum velvet cushion
    const cushion = createSketchProp(new THREE.BoxGeometry(1.75, 0.22, 1.75), {
      passes: 3, opacity: 0.64, paperFill: 0xebe9e1, colorFill: 0x7c2d3b, seed: seedBase
    });
    cushion.position.set(0, 0.11, 0);
    g.add(cushion);

    // Brass pocket watch body
    const bezel = createSketchProp(new THREE.CylinderGeometry(0.64, 0.66, 0.16, 20), {
      passes: 4, opacity: 0.72, paperFill: 0xf4f4f0, colorFill: 0xd9a83e, seed: seedBase + 5
    });
    bezel.position.set(0, 0.30, 0);
    g.add(bezel);

    // Cracked dial CanvasTexture
    const dCan = document.createElement('canvas');
    dCan.width = 256; dCan.height = 256;
    const dCtx = dCan.getContext('2d');
    dCtx.fillStyle = '#f8f5ec'; dCtx.fillRect(0, 0, 256, 256);
    dCtx.strokeStyle = '#9c6c24'; dCtx.lineWidth = 10;
    dCtx.beginPath(); dCtx.arc(128, 128, 118, 0, Math.PI * 2); dCtx.stroke();
    dCtx.strokeStyle = '#222228';
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      dCtx.lineWidth = i % 3 === 0 ? 7 : 3;
      dCtx.beginPath();
      dCtx.moveTo(128 + Math.cos(a) * 86, 128 + Math.sin(a) * 86);
      dCtx.lineTo(128 + Math.cos(a) * 106, 128 + Math.sin(a) * 106);
      dCtx.stroke();
    }
    // Frozen bent hands
    dCtx.lineWidth = 8; dCtx.lineCap = 'round';
    dCtx.beginPath(); dCtx.moveTo(128, 128); dCtx.lineTo(94, 78); dCtx.moveTo(128, 128); dCtx.lineTo(182, 102); dCtx.stroke();
    // Bullet dent crater + shatter cracks
    const dg = dCtx.createRadialGradient(148, 112, 4, 148, 112, 34);
    dg.addColorStop(0, '#22242c'); dg.addColorStop(0.55, '#635c4e'); dg.addColorStop(1, 'rgba(92,61,21,0)');
    dCtx.fillStyle = dg; dCtx.beginPath(); dCtx.arc(148, 112, 32, 0, Math.PI * 2); dCtx.fill();
    dCtx.strokeStyle = '#18181f'; dCtx.lineWidth = 3;
    [[74, 68], [62, 148], [202, 72], [198, 178], [136, 206], [104, 48]].forEach(([ex, ey]) => {
      dCtx.beginPath(); dCtx.moveTo(148, 112); dCtx.lineTo(ex, ey); dCtx.stroke();
    });
    const dialTex = new THREE.CanvasTexture(dCan);
    const dialMesh = new THREE.Mesh(
      new THREE.CircleGeometry(0.54, 20),
      new THREE.MeshBasicMaterial({ map: dialTex })
    );
    dialMesh.rotation.x = -Math.PI / 2;
    dialMesh.position.set(0, 0.386, 0);
    g.add(dialMesh);

    // Top crown stem & bow ring
    const crown = createSketchProp(new THREE.CylinderGeometry(0.09, 0.09, 0.16, 8), {
      passes: 3, opacity: 0.68, colorFill: 0xe2b64a, seed: seedBase + 10
    });
    crown.rotation.x = Math.PI / 2;
    crown.position.set(0, 0.30, -0.70);
    g.add(crown);
    const ring = createSketchProp(new THREE.TorusGeometry(0.14, 0.035, 6, 14), {
      passes: 3, opacity: 0.68, colorFill: 0xe2b64a, seed: seedBase + 12
    });
    ring.rotation.x = Math.PI / 2;
    ring.position.set(0, 0.30, -0.84);
    g.add(ring);

    // Curved brass chain resting on table
    for (let c = 0; c < 6; c++) {
      const link = createSketchProp(new THREE.TorusGeometry(0.09, 0.025, 5, 10), {
        passes: 2, opacity: 0.62, colorFill: 0xd9a83e, seed: seedBase + 20 + c
      });
      link.rotation.x = Math.PI / 2;
      link.position.set(0.18 + Math.sin(c * 0.7) * 0.22, 0.06, -0.92 - c * 0.16);
      g.add(link);
    }
    return g;
  }

  // =========================================================================
  // SCENE 1: RICHLY ILLUSTRATED INTERIOR — INVESTIGATOR'S STUDY
  // =========================================================================
  function buildAtelierInterior(paintingTexture, paintingColorTexture) {
    const root = new THREE.Group();
    root.userData.sceneType = 'INTERIOR';

    const floor = createSketchProp(new THREE.PlaneGeometry(24, 22, 16, 14), {
      thresholdAngle: 1, passes: 1, jitterAmount: 0.018, opacity: 0.24,
      paperFill: 0xf2f1eb, colorFill: 0xe6d7c3, doubleSide: true, seed: 101
    });
    floor.rotation.x = -Math.PI / 2;
    root.add(floor);

    const rug = createSketchProp(new THREE.BoxGeometry(10.5, 0.05, 6.8), {
      passes: 3, opacity: 0.48, paperFill: 0xebe9e1, colorFill: 0xd99b84, seed: 104
    });
    rug.position.set(0, 0.03, 0.4);
    root.add(rug);

    // Victorian Wallpapered Interior Walls!
    const backWall = createSketchProp(new THREE.BoxGeometry(24, 11.5, 0.3), {
      passes: 2, jitterAmount: 0.03, opacity: 0.34,
      paperFill: 0xeeede6, colorFill: 0xa7cde0, map: getStudyWallpaperTexture(), seed: 110
    });
    backWall.position.set(0, 5.75, -7.2);
    root.add(backWall);

    const leftWall = createSketchProp(new THREE.BoxGeometry(0.3, 11.5, 22), {
      passes: 2, jitterAmount: 0.03, opacity: 0.28,
      paperFill: 0xf0efe8, colorFill: 0xb4d5e6, map: getStudyWallpaperTexture(), seed: 112
    });
    leftWall.position.set(-10.2, 5.75, 0);
    root.add(leftWall);

    // Wainscoting Wood Paneling below chair rail
    const wainscot = createSketchProp(new THREE.BoxGeometry(23.6, 3.0, 0.22), {
      passes: 2, opacity: 0.40, paperFill: 0xeae8e0, colorFill: 0xd4b692, seed: 114
    });
    wainscot.position.set(0, 1.5, -7.02);
    root.add(wainscot);

    const molding = createSketchProp(new THREE.BoxGeometry(23.6, 0.22, 0.28), {
      passes: 3, jitterAmount: 0.024, opacity: 0.48,
      paperFill: 0xf4f4f0, colorFill: 0xf1e3c8, seed: 115
    });
    molding.position.set(0, 3.1, -6.96);
    root.add(molding);

    // Wall Clock + Framed Wall Art
    const clockFace = createSketchProp(new THREE.CylinderGeometry(0.85, 0.85, 0.16, 16), {
      passes: 3, opacity: 0.58, paperFill: 0xf4f4f0, colorFill: 0xf5e8c8, seed: 116
    });
    clockFace.rotation.x = Math.PI / 2;
    clockFace.position.set(-2.2, 7.6, -6.95);
    root.add(clockFace);

    [[-5.2, 6.2, 2.2, 2.7, 0xe8c78a], [-5.2, 6.2, 1.7, 2.2, 0xc9dce6]].forEach((fr, idx) => {
      const f = createSketchProp(new THREE.BoxGeometry(fr[2], fr[3], 0.12 + idx * 0.03), {
        passes: 3, opacity: 0.54, paperFill: 0xf4f4f0, colorFill: fr[4], seed: 118 + idx * 5
      });
      f.position.set(fr[0], fr[1], -6.95 + idx * 0.04);
      root.add(f);
    });

    // Ceiling Beams & Hanging Vintage Pendant Lamp
    for (let i = -2; i <= 1; i++) {
      const beam = createSketchProp(new THREE.BoxGeometry(24, 0.38, 0.42), {
        passes: 2, jitterAmount: 0.03, opacity: 0.32,
        paperFill: 0xeae8e0, colorFill: 0xc29e7c, seed: 120 + i * 7
      });
      beam.position.set(0, 10.6, i * 3.8);
      root.add(beam);
    }
    const cord = createSketchProp(new THREE.CylinderGeometry(0.03, 0.03, 2.4, 5), { passes: 2, opacity: 0.48, seed: 132 });
    cord.position.set(0.2, 9.3, -0.2);
    root.add(cord);
    const pendant = createSketchProp(new THREE.CylinderGeometry(0.25, 0.95, 0.58, 12), {
      passes: 3, opacity: 0.56, paperFill: 0xf2f0e6, colorFill: 0xf6d87a, seed: 135
    });
    pendant.position.set(0.2, 7.95, -0.2);
    root.add(pendant);

    // Tall Mullioned Window + Potted Fern + Archival Crates
    const winFrame = createSketchProp(new THREE.BoxGeometry(0.35, 5.4, 3.8), {
      passes: 3, opacity: 0.56, paperFill: 0xf4f4f0, colorFill: 0xcde5f5, seed: 140
    });
    winFrame.position.set(-9.9, 5.4, -1.5);
    root.add(winFrame);
    const winGrid = createSketchProp(new THREE.PlaneGeometry(3.4, 5.0, 2, 3), {
      thresholdAngle: 1, passes: 2, opacity: 0.42, occlude: false, seed: 144
    });
    winGrid.rotation.y = Math.PI / 2;
    winGrid.position.set(-9.7, 5.4, -1.5);
    root.add(winGrid);

    const pot = createSketchProp(new THREE.CylinderGeometry(0.55, 0.38, 0.95, 9), {
      passes: 3, opacity: 0.54, paperFill: 0xebe9e1, colorFill: 0xc87a58, seed: 148
    });
    pot.position.set(-7.6, 0.48, -4.8);
    root.add(pot);
    [[-0.35, 0.25], [0.0, 0.0], [0.35, -0.2], [-0.15, -0.35]].forEach((off, i) => {
      const leaf = createSketchProp(new THREE.ConeGeometry(0.42, 1.85, 5), {
        passes: 2, opacity: 0.48, paperFill: 0xeeede6, colorFill: 0x6ea872, seed: 152 + i * 3
      });
      leaf.position.set(-7.6 + off[0], 1.65, -4.8 + off[1]);
      leaf.rotation.z = -off[0] * 0.9; leaf.rotation.x = off[1] * 0.8;
      root.add(leaf);
    });

    const crate1 = createSketchProp(new THREE.BoxGeometry(1.6, 1.2, 1.4), { passes: 3, opacity: 0.52, colorFill: 0xd4b68c, seed: 157 });
    crate1.position.set(-5.8, 0.6, -5.6);
    root.add(crate1);
    const crate2 = createSketchProp(new THREE.BoxGeometry(1.2, 0.95, 1.1), { passes: 3, opacity: 0.52, colorFill: 0xe3c9a4, seed: 159 });
    crate2.position.set(-5.7, 1.68, -5.5); crate2.rotation.y = 0.22;
    root.add(crate2);

    // Stocked Bookshelf
    const shelfGroup = new THREE.Group();
    const shelfBody = createSketchProp(new THREE.BoxGeometry(1.1, 7.2, 4.4), {
      passes: 3, opacity: 0.54, paperFill: 0xebe9e1, colorFill: 0xc9a382, seed: 160
    });
    shelfBody.position.set(0, 3.6, 0);
    shelfGroup.add(shelfBody);
    const bookColors = [0xe08d72, 0x7db3cf, 0xf2d179, 0x8db57a, 0xc98ca2];
    for (let s = 1; s <= 4; s++) {
      for (let b = 0; b < 5; b++) {
        const bh = 0.72 + (b % 3) * 0.16;
        const book = createSketchProp(new THREE.BoxGeometry(0.75, bh, 0.28), {
          passes: 2, opacity: 0.52, paperFill: 0xf4f4f0, colorFill: bookColors[(s + b) % bookColors.length], seed: 180 + s * 11 + b
        });
        book.position.set(-0.28, s * 1.45 + bh * 0.5, -1.5 + b * 0.72);
        if (b === 4) book.rotation.x = 0.18;
        shelfGroup.add(book);
      }
    }
    shelfGroup.position.set(8.2, 0, -2.2);
    root.add(shelfGroup);

    // Evidence Corkboard
    const board = createSketchProp(new THREE.BoxGeometry(4.8, 2.8, 0.14), {
      passes: 3, opacity: 0.54, paperFill: 0xf4f4f0, colorFill: 0xdfc198, seed: 200
    });
    board.position.set(2.4, 6.2, -6.95);
    root.add(board);
    [[1.0, 6.6], [2.4, 6.9], [3.7, 6.2], [1.7, 5.5], [3.3, 5.4]].forEach((np, i) => {
      const note = createSketchProp(new THREE.BoxGeometry(0.78, 0.58, 0.04), {
        passes: 2, opacity: 0.50, paperFill: 0xf7f6f2, colorFill: i % 2 === 0 ? 0xf9e99f : 0xf4f1de, seed: 210 + i
      });
      note.position.set(np[0], np[1], -6.82); note.rotation.z = (i % 2 === 0 ? 0.08 : -0.07);
      root.add(note);
    });
    root.add(createSketchSegments([
      1.0, 6.6, -6.78, 2.4, 6.9, -6.78,
      2.4, 6.9, -6.78, 3.7, 6.2, -6.78,
      1.7, 5.5, -6.78, 2.4, 6.9, -6.78,
      1.7, 5.5, -6.78, 3.3, 5.4, -6.78
    ], { passes: 2, opacity: 0.52, jitterAmount: 0.022, seed: 225 }));

    // Worktable + Antique Sewing Machine + Lamp
    const tableGroup = new THREE.Group();
    const tableTop = createSketchProp(new THREE.BoxGeometry(7.2, 0.34, 4.0), {
      passes: 4, opacity: 0.68, paperFill: 0xf4f4f0, colorFill: 0xd4ad87, seed: 301
    });
    tableTop.position.y = 3.1;
    tableGroup.add(tableTop);

    [[-3.25, 1.5, -1.7], [3.25, 1.5, -1.7], [-3.25, 1.5, 1.7], [3.25, 1.5, 1.7]].forEach((pos, idx) => {
      const leg = createSketchProp(new THREE.BoxGeometry(0.24, 3.0, 0.24), {
        passes: 3, opacity: 0.62, paperFill: 0xf0efe8, colorFill: 0xb98d66, seed: 310 + idx * 9
      });
      leg.position.set(pos[0], pos[1], pos[2]);
      tableGroup.add(leg);
    });

    const smBase = createSketchProp(new THREE.BoxGeometry(2.0, 0.26, 1.0), { passes: 4, opacity: 0.68, paperFill: 0xebeae3, colorFill: 0x7b829c, seed: 330 });
    smBase.position.set(2.0, 3.40, -0.35);
    tableGroup.add(smBase);
    const smPillar = createSketchProp(new THREE.BoxGeometry(0.42, 1.45, 0.78), { passes: 4, opacity: 0.68, paperFill: 0xebeae3, colorFill: 0x676e87, seed: 335 });
    smPillar.position.set(2.75, 4.22, -0.35);
    tableGroup.add(smPillar);
    const smArm = createSketchProp(new THREE.BoxGeometry(1.58, 0.38, 0.64), { passes: 4, opacity: 0.68, paperFill: 0xebeae3, colorFill: 0x676e87, seed: 340 });
    smArm.position.set(2.08, 4.78, -0.35);
    tableGroup.add(smArm);
    const smWheel = createSketchProp(new THREE.CylinderGeometry(0.40, 0.40, 0.14, 14), { passes: 3, opacity: 0.66, paperFill: 0xf4f4f0, colorFill: 0xe8c48d, seed: 345 });
    smWheel.rotation.z = Math.PI / 2; smWheel.position.set(3.08, 4.48, -0.35);
    tableGroup.add(smWheel);

    const lampBase = createSketchProp(new THREE.CylinderGeometry(0.40, 0.48, 0.14, 12), { passes: 3, opacity: 0.62, colorFill: 0x9ca48f, seed: 355 });
    lampBase.position.set(-2.75, 3.34, -1.2);
    tableGroup.add(lampBase);
    const lampStem = createSketchProp(new THREE.CylinderGeometry(0.05, 0.05, 1.7, 6), { passes: 3, opacity: 0.62, colorFill: 0x9ca48f, seed: 360 });
    lampStem.position.set(-2.75, 4.18, -1.2); lampStem.rotation.z = -0.18;
    tableGroup.add(lampStem);
    const lampShade = createSketchProp(new THREE.CylinderGeometry(0.18, 0.50, 0.52, 12), { passes: 3, opacity: 0.64, paperFill: 0xefeee7, colorFill: 0xf7da86, seed: 365 });
    lampShade.position.set(-2.36, 5.00, -1.1); lampShade.rotation.z = -0.58;
    tableGroup.add(lampShade);

    // Animated Hero Framed Painting (scaled to match character's 2-hand grip span!)
    const paintingGroup = new THREE.Group();
    paintingGroup.add(createSketchProp(new THREE.BoxGeometry(1.72, 2.18, 0.11), {
      passes: 4, opacity: 0.78, jitterAmount: 0.032, paperFill: 0xf4f4f0, colorFill: 0xe6be67, seed: 401
    }));
    let paintingColorMat = null;
    if (paintingTexture) {
      const artMesh = new THREE.Mesh(
        new THREE.PlaneGeometry(1.48, 1.92),
        new THREE.MeshBasicMaterial({ map: paintingTexture, transparent: false })
      );
      artMesh.position.z = 0.062;
      paintingGroup.add(artMesh);
    }
    if (paintingColorTexture) {
      paintingColorMat = new THREE.MeshBasicMaterial({ map: paintingColorTexture, transparent: true, opacity: 0 });
      const colorArtMesh = new THREE.Mesh(new THREE.PlaneGeometry(1.48, 1.92), paintingColorMat);
      colorArtMesh.position.z = 0.068;
      paintingGroup.add(colorArtMesh);
    }
    // Vintage WWII Newspaper Wrap over painting while under sewing machine (ref_03.jpg!)
    const newsCanvas = document.createElement('canvas');
    newsCanvas.width = 256; newsCanvas.height = 320;
    const nctx = newsCanvas.getContext('2d');
    nctx.fillStyle = '#e8dcc0'; nctx.fillRect(0, 0, 256, 320);
    nctx.fillStyle = '#2b241d'; nctx.font = 'bold 28px Georgia, serif'; nctx.fillText('BRITAIN', 22, 46);
    nctx.font = 'bold 14px Georgia, serif'; nctx.fillText('AIR RAIDS CONTINUE', 22, 72);
    nctx.fillText('ON LONDON', 22, 92);
    nctx.strokeStyle = 'rgba(43,36,29,0.5)'; nctx.lineWidth = 2;
    for (let ny = 112; ny < 300; ny += 14) {
      nctx.beginPath(); nctx.moveTo(20, ny); nctx.lineTo(234, ny); nctx.stroke();
    }
    const newsTex = new THREE.CanvasTexture(newsCanvas);
    const newspaperMat = new THREE.MeshBasicMaterial({ map: newsTex, side: THREE.DoubleSide });
    const newspaperWrap = new THREE.Mesh(new THREE.PlaneGeometry(1.76, 2.22), newspaperMat);
    newspaperWrap.position.set(1.45, 1.02, 1.85);
    newspaperWrap.rotation.set(-Math.PI / 2, 0, 0.08);
    root.add(newspaperWrap);

    paintingGroup.position.set(1.45, 0.92, 1.85);
    paintingGroup.rotation.set(-Math.PI / 2, 0, 0.08);
    root.add(paintingGroup);

    root.add(tableGroup);

    // Framed Purple Wooden Doorway on Right Wall (swings WIDE OUTWARD so Nephew NEVER phases through!)
    const doorFrameGroup = new THREE.Group();
    doorFrameGroup.position.set(5.4, 0, 2.2);
    // Bright sunlit hallway opening behind doorframe
    const hallGlow = new THREE.Mesh(
      new THREE.PlaneGeometry(2.8, 6.2),
      new THREE.MeshBasicMaterial({ color: 0xfaf7eb, side: THREE.DoubleSide })
    );
    hallGlow.rotation.y = -Math.PI / 2;
    hallGlow.position.set(0.28, 3.1, -1.4);
    doorFrameGroup.add(hallGlow);
    // Doorframe posts & lintel
    const postF = createSketchProp(new THREE.BoxGeometry(0.26, 6.4, 0.24), { passes: 3, opacity: 0.68, colorFill: 0x5c3658, seed: 436 });
    postF.position.set(0, 3.2, 0.06); doorFrameGroup.add(postF);
    const postB = createSketchProp(new THREE.BoxGeometry(0.26, 6.4, 0.24), { passes: 3, opacity: 0.68, colorFill: 0x5c3658, seed: 437 });
    postB.position.set(0, 3.2, -2.86); doorFrameGroup.add(postB);
    const lintel = createSketchProp(new THREE.BoxGeometry(0.28, 0.28, 3.16), { passes: 3, opacity: 0.68, colorFill: 0x5c3658, seed: 438 });
    lintel.position.set(0, 6.35, -1.4); doorFrameGroup.add(lintel);
    root.add(doorFrameGroup);

    // Hinged Purple Door Leaf (hinged at z = -2.8 so rotating +1.55 swings OUTWARD into +X hallway, away from character!)
    const doorPivot = new THREE.Group();
    doorPivot.position.set(5.4, 0, -0.6);
    const doorPanel = createSketchProp(new THREE.BoxGeometry(0.16, 6.2, 2.76), {
      passes: 4, opacity: 0.68, paperFill: 0xebe9e1, colorFill: 0x7c4a78, seed: 440
    });
    doorPanel.position.set(0, 3.1, 1.38);
    doorPivot.add(doorPanel);
    const doorKnob = createSketchProp(new THREE.SphereGeometry(0.14, 8, 8), {
      passes: 2, opacity: 0.64, colorFill: 0xe6be67, seed: 444
    });
    doorKnob.position.set(-0.16, 3.0, 2.38);
    doorPivot.add(doorKnob);
    root.add(doorPivot);

    const atelierWatchGroup = create3DPocketWatchProp(1450);
    atelierWatchGroup.position.set(-1.1, 3.28, 0.25);
    atelierWatchGroup.scale.setScalar(0.82);
    atelierWatchGroup.visible = false;
    root.add(atelierWatchGroup);

    return {
      root,
      type: 'INTERIOR',
      label: 'Interior · Sewing Machine Room',
      doorPivot,
      newspaperWrap,
      paintingGroup,
      paintingColorMat,
      atelierWatchGroup,
      focusPoint: paintingGroup.position.clone(),
      characterPlacement: { x: -4.0, y: 0, z: 3.1, forward: new THREE.Vector3(0.65, 0, -0.75) }
    };
  }

  // =========================================================================
  // SCENE 2: DENSELY ILLUSTRATED LONDON VICTORIAN STREET (BRICKWORK, COBBLESTONES, CAB, BIG BEN!)
  // =========================================================================
  function buildStreetExterior(paintingColorTexture) {
    const root = new THREE.Group();
    root.userData.sceneType = 'EXTERIOR';

    // Hand-drawn Cobblestone Road!
    const road = createSketchProp(new THREE.PlaneGeometry(46, 64, 10, 14), {
      thresholdAngle: 1, passes: 1, jitterAmount: 0.02, opacity: 0.22,
      paperFill: 0xf0efe8, colorFill: 0xc2c8d1, map: getCobblestoneTexture(), doubleSide: true, seed: 501
    });
    road.rotation.x = -Math.PI / 2;
    root.add(road);

    const leftWalk = createSketchProp(new THREE.BoxGeometry(6.5, 0.28, 52), {
      passes: 3, opacity: 0.58, paperFill: 0xf4f4f0, colorFill: 0xe3dac9, map: getCobblestoneTexture(), seed: 510
    });
    leftWalk.position.set(-7.5, 0.14, -4);
    root.add(leftWalk);

    const rightWalk = createSketchProp(new THREE.BoxGeometry(6.5, 0.28, 52), {
      passes: 3, opacity: 0.58, paperFill: 0xf4f4f0, colorFill: 0xe3dac9, map: getCobblestoneTexture(), seed: 515
    });
    rightWalk.position.set(7.5, 0.14, -4);
    root.add(rightWalk);

    for (let z = -26; z <= 14; z += 4.0) {
      const dash = createSketchProp(new THREE.BoxGeometry(0.28, 0.04, 2.0), {
        passes: 2, opacity: 0.42, colorFill: 0xf5d67c, seed: 520 + z
      });
      dash.position.set(0, 0.02, z);
      root.add(dash);
    }

    // Densely Illustrated Victorian Brick Buildings with Arched Windows, Awnings & Chimneys!
    const brickMap = getBrickFacadeTexture();
    [
      { x: -13.5, z: -1,  w: 6.5, h: 16, d: 9.5, fill: 0xefeee7, col: 0xd4a498, awning: 0xc8645a, seed: 540 },
      { x: -13.5, z: -12, w: 7.0, h: 20, d: 10,  fill: 0xeae8e0, col: 0xa7bfd4, awning: 0x5c8ead, seed: 550 },
      { x: 13.5,  z: -1,  w: 6.5, h: 15, d: 9.5, fill: 0xefeee7, col: 0xdfc19f, awning: 0x5d8c68, seed: 560 },
      { x: 13.5,  z: -12, w: 7.2, h: 22, d: 10.5,fill: 0xeae8e0, col: 0x9ab3c7, awning: 0xc99c5b, seed: 570 },
      { x: -5.2,  z: -28, w: 7.5, h: 17, d: 6.0, fill: 0xf1f0e9, col: 0xb4c6d9, seed: 580 },
      { x: 5.5,   z: -29, w: 8.0, h: 21, d: 6.5, fill: 0xeeede6, col: 0xc2b6c7, seed: 590 }
    ].forEach((b) => {
      const bldg = createSketchProp(new THREE.BoxGeometry(b.w, b.h, b.d), {
        passes: 3, jitterAmount: 0.045, opacity: 0.58, paperFill: b.fill, colorFill: b.col, map: brickMap, seed: b.seed
      });
      bldg.position.set(b.x, b.h * 0.5, b.z);
      root.add(bldg);

      const cornice = createSketchProp(new THREE.BoxGeometry(b.w + 0.55, 0.55, b.d + 0.55), {
        passes: 2, opacity: 0.50, paperFill: 0xf4f4f0, colorFill: 0xe8e0d0, seed: b.seed + 1
      });
      cornice.position.set(b.x, b.h + 0.25, b.z);
      root.add(cornice);

      // Victorian Rooftop Chimney Stack
      const chim = createSketchProp(new THREE.BoxGeometry(1.1, 2.2, 1.1), {
        passes: 2, opacity: 0.48, paperFill: 0xeae8e0, colorFill: 0xb8867a, seed: b.seed + 2
      });
      chim.position.set(b.x + (b.x < 0 ? 1.5 : -1.5), b.h + 1.4, b.z - 1.5);
      root.add(chim);

      if (b.awning) {
        const aw = createSketchProp(new THREE.BoxGeometry(2.1, 0.16, b.d * 0.78), {
          passes: 3, opacity: 0.62, paperFill: 0xebe9e1, colorFill: b.awning, seed: b.seed + 7
        });
        aw.position.set(b.x + (b.x < 0 ? b.w * 0.5 + 0.85 : -b.w * 0.5 - 0.85), 3.6, b.z);
        aw.rotation.z = b.x < 0 ? -0.34 : 0.34;
        root.add(aw);
      }
    });

    // Vintage Parked London Cab Silhouette on Right Lane!
    const cab = new THREE.Group();
    const cabBody = createSketchProp(new THREE.BoxGeometry(2.1, 1.1, 4.4), { passes: 3, opacity: 0.64, colorFill: 0x525866, seed: 595 });
    cabBody.position.y = 0.95; cab.add(cabBody);
    const cabTop = createSketchProp(new THREE.BoxGeometry(1.9, 0.95, 2.4), { passes: 3, opacity: 0.64, colorFill: 0x6c7587, seed: 597 });
    cabTop.position.set(0, 1.92, -0.2); cab.add(cabTop);
    [[-1.05, 0.45, 1.3], [1.05, 0.45, 1.3], [-1.05, 0.45, -1.3], [1.05, 0.45, -1.3]].forEach((wp, i) => {
      const wh = createSketchProp(new THREE.CylinderGeometry(0.42, 0.42, 0.25, 10), { passes: 2, opacity: 0.62, colorFill: 0x3b3e47, seed: 599 + i });
      wh.rotation.z = Math.PI / 2; wh.position.set(wp[0], wp[1], wp[2]); cab.add(wh);
    });
    cab.position.set(2.4, 0, -8.5);
    root.add(cab);

    // Iconic Big Ben Clock Tower Skyline
    const towerGroup = new THREE.Group();
    const shaft = createSketchProp(new THREE.BoxGeometry(3.8, 22, 3.8), {
      passes: 3, opacity: 0.46, paperFill: 0xefeee7, colorFill: 0xd9c29c, map: brickMap, seed: 601
    });
    shaft.position.y = 11; towerGroup.add(shaft);
    const clockBox = createSketchProp(new THREE.BoxGeometry(4.4, 4.4, 4.4), {
      passes: 3, opacity: 0.52, paperFill: 0xf4f4f0, colorFill: 0xf5e3b3, seed: 604
    });
    clockBox.position.y = 24; towerGroup.add(clockBox);
    const spire = createSketchProp(new THREE.ConeGeometry(3.0, 8.0, 4), {
      passes: 3, opacity: 0.48, paperFill: 0xe6e4dc, colorFill: 0x7b8c9e, seed: 608
    });
    spire.rotation.y = Math.PI / 4; spire.position.y = 30.2; towerGroup.add(spire);
    towerGroup.position.set(0.4, 0, -36);
    root.add(towerGroup);

    // Classic Red London Phone Booth
    const booth = new THREE.Group();
    booth.add(createSketchProp(new THREE.BoxGeometry(1.45, 3.8, 1.45), {
      passes: 4, opacity: 0.66, paperFill: 0xebe9e1, colorFill: 0xd65a5a, seed: 612
    }));
    const dome = createSketchProp(new THREE.CylinderGeometry(0.65, 0.78, 0.45, 8), {
      passes: 3, opacity: 0.62, paperFill: 0xebe9e1, colorFill: 0xc24949, seed: 615
    });
    dome.position.y = 2.1; booth.add(dome);
    booth.position.set(5.4, 2.18, 1.6);
    root.add(booth);

    // Vintage Streetlamp + Hanging Signboard
    const lampGroup = new THREE.Group();
    lampGroup.add(createSketchProp(new THREE.CylinderGeometry(0.18, 0.34, 1.1, 8), { passes: 3, opacity: 0.66, colorFill: 0x7b829c, seed: 620 }));
    const pole = createSketchProp(new THREE.CylinderGeometry(0.08, 0.12, 7.6, 8), { passes: 3, opacity: 0.66, colorFill: 0x7b829c, seed: 624 });
    pole.position.y = 4.2; lampGroup.add(pole);
    const arm = createSketchProp(new THREE.BoxGeometry(1.8, 0.12, 0.12), { passes: 3, opacity: 0.64, colorFill: 0x7b829c, seed: 628 });
    arm.position.set(0.85, 7.9, 0); lampGroup.add(arm);
    const lantern = createSketchProp(new THREE.CylinderGeometry(0.32, 0.18, 0.65, 6), { passes: 4, opacity: 0.70, colorFill: 0xffe082, seed: 632 });
    lantern.position.set(1.65, 7.55, 0); lampGroup.add(lantern);
    const signBoard = createSketchProp(new THREE.BoxGeometry(1.75, 0.48, 0.08), { passes: 3, opacity: 0.64, paperFill: 0xf4f4f0, colorFill: 0xe6c896, seed: 635 });
    signBoard.position.set(0.95, 5.8, 0); lampGroup.add(signBoard);
    lampGroup.position.set(-4.8, 0.28, -1.2);
    root.add(lampGroup);

    // Overhead Telegraph Wires
    root.add(createSketchSegments([
      -10.2, 11.5, -3,  0, 10.4, -3,   0, 10.4, -3,  10.2, 11.5, -3,
      -10.2, 10.8, -11, 0,  9.7, -11,  0,  9.7, -11, 10.2, 10.8, -11
    ], { passes: 1, opacity: 0.36, jitterAmount: 0.04, seed: 640 }));

    // Park Bench & Hydrant
    const benchSeat = createSketchProp(new THREE.BoxGeometry(1.1, 0.14, 3.2), { passes: 3, opacity: 0.62, colorFill: 0xc9a382, seed: 645 });
    benchSeat.position.set(5.4, 1.15, -3.4); root.add(benchSeat);
    const benchBack = createSketchProp(new THREE.BoxGeometry(0.14, 1.0, 3.2), { passes: 3, opacity: 0.62, colorFill: 0xc9a382, seed: 648 });
    benchBack.position.set(5.9, 1.72, -3.4); root.add(benchBack);
    const hydrant = createSketchProp(new THREE.CylinderGeometry(0.24, 0.28, 1.1, 8), { passes: 3, opacity: 0.64, colorFill: 0xe08080, seed: 652 });
    hydrant.position.set(-4.7, 0.84, 3.2); root.add(hydrant);

    // Street Vendor Art Easel & Chalkboard Sign (WWII London Flashback — properly scaled for 1.85x root!)
    const easel = createSketchProp(new THREE.BoxGeometry(1.15, 1.5, 0.10), {
      passes: 3, opacity: 0.64, paperFill: 0xf4f4f0, colorFill: 0xc9a382, seed: 656
    });
    easel.position.set(-5.4, 1.35, -3.9);
    easel.rotation.y = 0.38;
    root.add(easel);
    const chalk = createSketchProp(new THREE.BoxGeometry(0.85, 1.05, 0.10), {
      passes: 3, opacity: 0.64, paperFill: 0xebe9e1, colorFill: 0x3b424c, seed: 658
    });
    chalk.position.set(-3.5, 0.82, -3.9);
    chalk.rotation.y = -0.28;
    root.add(chalk);

    // Dark London Alleyway Props (Crates + Trash Barrel + Shadow Wall between left buildings)
    const alleyCrate = createSketchProp(new THREE.BoxGeometry(1.1, 0.95, 1.1), { passes: 3, opacity: 0.66, colorFill: 0x8f6b48, seed: 659 });
    alleyCrate.position.set(-7.6, 0.72, -6.2); root.add(alleyCrate);
    const alleyBarrel = createSketchProp(new THREE.CylinderGeometry(0.42, 0.44, 1.15, 10), { passes: 3, opacity: 0.68, colorFill: 0x454a54, seed: 660 });
    alleyBarrel.position.set(-6.6, 0.85, -6.6); root.add(alleyBarrel);

    // Scale entire London street up 1.85x so phone booth, cab, awnings & buildings tower realistically over the 5.85m character!
    root.scale.setScalar(1.85);

    // 3D Flying Brass Bullet + Speed Trail (in world coordinates for bullet-time impact!)
    const flyingBullet = new THREE.Group();
    const bulletTip = createSketchProp(new THREE.ConeGeometry(0.14, 0.46, 8), {
      passes: 3, opacity: 0.85, paperFill: 0xf4e2a0, colorFill: 0xd99b26, seed: 668
    });
    bulletTip.rotation.x = Math.PI / 2;
    flyingBullet.add(bulletTip);
    const bulletCasing = createSketchProp(new THREE.CylinderGeometry(0.14, 0.14, 0.42, 8), {
      passes: 3, opacity: 0.85, paperFill: 0xe6c870, colorFill: 0xc2841e, seed: 669
    });
    bulletCasing.rotation.x = Math.PI / 2;
    bulletCasing.position.z = -0.44;
    flyingBullet.add(bulletCasing);
    const bulletTrail = createSketchSegments([
      0, 0, -0.65, 0, 0, -3.6,
      0.1, 0.08, -0.7, 0.14, 0.12, -2.9,
      -0.1, -0.08, -0.7, -0.14, -0.12, -2.9
    ], { passes: 2, opacity: 0.78, jitterAmount: 0.05, seed: 670 });
    flyingBullet.add(bulletTrail);
    flyingBullet.visible = false;
    // Compensate parent 1.85x scale so bullet is crisp world size
    flyingBullet.scale.setScalar(1 / 1.85);
    root.add(flyingBullet);

    // Uncle's Held Painting in WWII London (sized so his hands grip OUTER EDGES with zero canvas phasing!)
    // Note: street root is scaled 1.85x, so 0.72x0.94 local = 1.33x1.74 world!
    const unclePainting = new THREE.Group();
    unclePainting.add(createSketchProp(new THREE.BoxGeometry(0.72, 0.94, 0.05), {
      passes: 3, opacity: 0.74, paperFill: 0xf4f4f0, colorFill: 0xe6be67, seed: 662
    }));
    if (paintingColorTexture) {
      const uArt = new THREE.Mesh(
        new THREE.PlaneGeometry(0.62, 0.82),
        new THREE.MeshBasicMaterial({ map: paintingColorTexture, transparent: false })
      );
      uArt.position.z = 0.032;
      unclePainting.add(uArt);
    }
    unclePainting.position.set(-3.46, 2.08, -2.14);
    unclePainting.rotation.y = -0.22;
    root.add(unclePainting);

    return {
      root,
      type: 'EXTERIOR',
      label: 'Exterior · WWII London Street',
      unclePainting,
      flyingBullet,
      focusPoint: new THREE.Vector3(-7.7, 4.2, -4.4),
      characterPlacement: { x: -6.4, y: 0.52, z: -4.2, forward: new THREE.Vector3(-0.62, 0, 0.78) }
    };
  }

  // =========================================================================
  // SCENE 3: INTERIOR → EXTERIOR — OBSERVATORY ARCHWAY & TERRACE
  // =========================================================================
  function buildObservatoryHybrid() {
    const root = new THREE.Group();
    root.userData.sceneType = 'INT / EXT';

    const floor = createSketchProp(new THREE.PlaneGeometry(24, 26, 12, 14), {
      thresholdAngle: 1, passes: 1, opacity: 0.22, paperFill: 0xf2f1eb, colorFill: 0xe8dfd0, doubleSide: true, seed: 801
    });
    floor.rotation.x = -Math.PI / 2; root.add(floor);

    [-6.0, -2.8, 2.8, 6.0].forEach((cx, i) => {
      const col = createSketchProp(new THREE.CylinderGeometry(0.38, 0.46, 8.2, 10), {
        passes: 3, opacity: 0.62, paperFill: 0xefeee7, colorFill: 0xede4d3, seed: 810 + i * 7
      });
      col.position.set(cx, 4.1, 0.0); root.add(col);
    });
    const archLintel = createSketchProp(new THREE.BoxGeometry(15.2, 0.9, 1.1), { passes: 3, opacity: 0.60, paperFill: 0xefeee7, colorFill: 0xe5dac7, seed: 840 });
    archLintel.position.set(0, 8.6, 0.0); root.add(archLintel);
    const railTop = createSketchProp(new THREE.BoxGeometry(18.0, 0.22, 0.38), { passes: 3, opacity: 0.62, paperFill: 0xf4f4f0, colorFill: 0xe8decb, seed: 850 });
    railTop.position.set(0, 2.25, -6.5); root.add(railTop);
    for (let bx = -8.2; bx <= 8.2; bx += 1.64) {
      const post = createSketchProp(new THREE.CylinderGeometry(0.10, 0.12, 2.2, 6), { passes: 2, opacity: 0.52, colorFill: 0xe5dac7, seed: 860 + Math.round(bx * 10) });
      post.position.set(bx, 1.1, -6.5); root.add(post);
    }

    const scopeGroup = new THREE.Group();
    const tube = createSketchProp(new THREE.CylinderGeometry(0.24, 0.36, 3.6, 12), { passes: 4, opacity: 0.68, paperFill: 0xebeae2, colorFill: 0xe6c373, seed: 880 });
    tube.rotation.x = Math.PI * 0.38; tube.position.set(0, 4.1, 0); scopeGroup.add(tube);
    for (let l = 0; l < 3; l++) {
      const a = (l / 3) * Math.PI * 2;
      const tleg = createSketchProp(new THREE.CylinderGeometry(0.05, 0.05, 4.2, 5), { passes: 3, opacity: 0.58, colorFill: 0xb98d66, seed: 885 + l });
      tleg.position.set(Math.cos(a) * 0.65, 1.95, Math.sin(a) * 0.65);
      tleg.rotation.z = Math.cos(a) * 0.28; tleg.rotation.x = -Math.sin(a) * 0.28;
      scopeGroup.add(tleg);
    }
    scopeGroup.position.set(2.4, 0, -4.0); scopeGroup.rotation.y = -0.35; root.add(scopeGroup);

    [
      { x: -16, z: -26, r: 9.5, h: 15, col: 0xa6c0d9, seed: 901 },
      { x: -3, z: -30, r: 12.5, h: 20, col: 0x93b2cf, seed: 905 },
      { x: 11, z: -27, r: 10.5, h: 17, col: 0xadc6de, seed: 910 },
      { x: 22, z: -25, r: 9.0, h: 13, col: 0xb8cee3, seed: 915 }
    ].forEach(m => {
      const mtn = createSketchProp(new THREE.ConeGeometry(m.r, m.h, 5), {
        passes: 2, jitterAmount: 0.07, opacity: 0.38, paperFill: 0xf1f0ea, colorFill: m.col, seed: m.seed
      });
      mtn.position.set(m.x, m.h * 0.5 - 2, m.z); root.add(mtn);
    });

    [[-9.5, -10.5, 4.8], [-6.8, -12.0, 5.6], [8.8, -11.0, 5.2], [11.2, -13.5, 6.0]].forEach((p, idx) => {
      const tree = createSketchProp(new THREE.ConeGeometry(1.15, p[2], 6), {
        passes: 2, opacity: 0.44, paperFill: 0xefeee7, colorFill: 0x8fb87c, seed: 925 + idx * 5
      });
      tree.position.set(p[0], p[2] * 0.5 - 0.5, p[1]); root.add(tree);
    });

    return {
      root,
      type: 'INT / EXT',
      label: 'Interior → Exterior · Observatory Terrace',
      focusPoint: new THREE.Vector3(2.4, 4.1, -4.0),
      characterPlacement: { x: -1.1, y: 0, z: -2.4, forward: new THREE.Vector3(0.45, 0, -0.88) }
    };
  }

  // =========================================================================
  // SCENE 1 (VIDEO BEAT 1): AUNT'S BEDROOM (BED, BLANKET, WINDOW & SEWING MACHINE)
  // =========================================================================
  function buildBedroomScene() {
    const root = new THREE.Group();
    root.userData.sceneType = 'INTERIOR';

    const floor = createSketchProp(new THREE.PlaneGeometry(24, 22, 14, 12), {
      thresholdAngle: 1, passes: 1, opacity: 0.22, paperFill: 0xf2f1eb, colorFill: 0xd8e2e8, doubleSide: true, seed: 1001
    });
    floor.rotation.x = -Math.PI / 2; root.add(floor);

    const backWall = createSketchProp(new THREE.BoxGeometry(24, 11.5, 0.3), {
      passes: 2, opacity: 0.34, paperFill: 0xeeede6, colorFill: 0x6ea6d4, map: getStudyWallpaperTexture(), seed: 1005
    });
    backWall.position.set(0, 5.75, -7.2); root.add(backWall);

    // Bed Frame, Mattress, Pillow & Green Blanket (matching video 00:00!)
    const bedFrame = createSketchProp(new THREE.BoxGeometry(4.6, 1.1, 6.8), {
      passes: 4, opacity: 0.64, paperFill: 0xebe9e1, colorFill: 0xc29e7c, seed: 1010
    });
    bedFrame.position.set(-3.2, 0.85, -1.8); root.add(bedFrame);
    const headboard = createSketchProp(new THREE.BoxGeometry(4.8, 3.2, 0.35), {
      passes: 4, opacity: 0.64, paperFill: 0xebe9e1, colorFill: 0xa47148, seed: 1014
    });
    headboard.position.set(-3.2, 2.2, -5.2); root.add(headboard);
    const mattress = createSketchProp(new THREE.BoxGeometry(4.3, 0.75, 6.4), {
      passes: 3, opacity: 0.58, paperFill: 0xf4f4f0, colorFill: 0xe3e8ee, seed: 1018
    });
    mattress.position.set(-3.2, 1.75, -1.8); root.add(mattress);
    const pillow = createSketchProp(new THREE.BoxGeometry(3.6, 0.65, 1.4), {
      passes: 3, opacity: 0.58, paperFill: 0xf4f4f0, colorFill: 0xa7c0de, seed: 1022
    });
    pillow.position.set(-3.2, 2.35, -4.1); root.add(pillow);
    const blanket = createSketchProp(new THREE.BoxGeometry(4.45, 0.45, 4.4), {
      passes: 4, opacity: 0.64, paperFill: 0xe6e8e0, colorFill: 0x56a35e, seed: 1026
    });
    blanket.position.set(-3.2, 2.28, -0.6); root.add(blanket);

    // Tall Window behind Bed
    const win = createSketchProp(new THREE.BoxGeometry(3.2, 3.8, 0.25), {
      passes: 3, opacity: 0.56, paperFill: 0xf4f4f0, colorFill: 0xbce0f5, seed: 1030
    });
    win.position.set(-3.2, 6.8, -6.98); root.add(win);
    const bedBeam = createVolumetricSunbeam(4.6, 10.5); bedBeam.position.set(-1.6, 4.4, -3.4); bedBeam.rotation.set(-0.35, 0.15, -0.45); root.add(bedBeam);

    // Sewing Machine Desk across the room (camera pans here on "to look under her sewing machine"!)
    const desk = createSketchProp(new THREE.BoxGeometry(4.6, 0.32, 2.4), {
      passes: 4, opacity: 0.66, paperFill: 0xf4f4f0, colorFill: 0xb98d66, seed: 1040
    });
    desk.position.set(4.5, 3.0, -3.5); root.add(desk);
    [[2.5, 1.5, -4.5], [6.5, 1.5, -4.5], [2.5, 1.5, -2.5], [6.5, 1.5, -2.5]].forEach((lp, i) => {
      const l = createSketchProp(new THREE.BoxGeometry(0.22, 3.0, 0.22), { passes: 3, opacity: 0.60, colorFill: 0x454852, seed: 1044 + i });
      l.position.set(lp[0], lp[1], lp[2]); root.add(l);
    });
    const smB = createSketchProp(new THREE.BoxGeometry(1.9, 0.26, 0.9), { passes: 4, opacity: 0.66, colorFill: 0x454a5c, seed: 1050 });
    smB.position.set(4.5, 3.30, -3.5); root.add(smB);
    const smA = createSketchProp(new THREE.BoxGeometry(1.5, 1.25, 0.65), { passes: 4, opacity: 0.66, colorFill: 0x3b4052, seed: 1054 });
    smA.position.set(4.9, 4.05, -3.5); root.add(smA);
    const famFrame = createSketchProp(new THREE.BoxGeometry(2.8, 2.1, 0.12), { passes: 3, opacity: 0.56, colorFill: 0xc29e7c, seed: 1060 });
    famFrame.position.set(4.5, 6.8, -6.95); root.add(famFrame);
    // Hidden newspaper-wrapped painting peeking out UNDER the sewing machine for Hook Cut 3!
    const hiddenParcel = createSketchProp(new THREE.BoxGeometry(1.45, 0.14, 1.85), {
      passes: 3, opacity: 0.64, paperFill: 0xe8dcc0, colorFill: 0xd6c39c, seed: 1066
    });
    hiddenParcel.position.set(4.4, 0.16, -3.35);
    hiddenParcel.rotation.y = 0.18;
    root.add(hiddenParcel);

    return {
      root,
      type: 'INTERIOR',
      label: 'Scene 1 · Aunt\'s Bedroom',
      focusPoint: new THREE.Vector3(4.5, 3.4, -3.5),
      characterPlacement: { x: 0.3, y: 0, z: -1.4, forward: new THREE.Vector3(-0.85, 0, -0.52) }
    };
  }

  // =========================================================================
  // SCENE 5 (VIDEO BEAT 5): ART RESTORATION LAB (CALENDAR 2011->2019, MAGNIFIER & $25M!)
  // =========================================================================
  function buildArtLabScene(paintingColorTexture) {
    const root = new THREE.Group();
    root.userData.sceneType = 'INTERIOR';

    const floor = createSketchProp(new THREE.PlaneGeometry(24, 22, 14, 12), {
      thresholdAngle: 1, passes: 1, opacity: 0.22, paperFill: 0xf2f1eb, colorFill: 0xdce4ea, doubleSide: true, seed: 1101
    });
    floor.rotation.x = -Math.PI / 2; root.add(floor);

    const backWall = createSketchProp(new THREE.BoxGeometry(24, 11.5, 0.3), {
      passes: 2, opacity: 0.34, paperFill: 0xeeede6, colorFill: 0x62a2d6, map: getStudyWallpaperTexture(), seed: 1105
    });
    backWall.position.set(0, 5.75, -7.2); root.add(backWall);

    // Weathered Wooden Restoration Inspection Table
    const tableTop = createSketchProp(new THREE.BoxGeometry(7.6, 0.36, 4.2), {
      passes: 4, opacity: 0.68, paperFill: 0xf4f4f0, colorFill: 0xc89b6e, seed: 1110
    });
    tableTop.position.set(0, 3.1, 0); root.add(tableTop);
    [[-3.4, 1.5, -1.8], [3.4, 1.5, -1.8], [-3.4, 1.5, 1.8], [3.4, 1.5, 1.8]].forEach((lp, i) => {
      const l = createSketchProp(new THREE.BoxGeometry(0.24, 3.0, 0.24), { passes: 3, opacity: 0.60, colorFill: 0x9c734b, seed: 1114 + i });
      l.position.set(lp[0], lp[1], lp[2]); root.add(l);
    });

    // Painting Lying Flat on the Restoration Table!
    const labPainting = new THREE.Group();
    labPainting.add(createSketchProp(new THREE.BoxGeometry(2.2, 2.8, 0.12), {
      passes: 4, opacity: 0.76, paperFill: 0xf4f4f0, colorFill: 0xe6be67, seed: 1120
    }));
    if (paintingColorTexture) {
      const artMesh = new THREE.Mesh(
        new THREE.PlaneGeometry(1.94, 2.50),
        new THREE.MeshBasicMaterial({ map: paintingColorTexture, transparent: false })
      );
      artMesh.position.z = 0.068;
      labPainting.add(artMesh);
    }
    labPainting.position.set(-0.2, 3.35, 0.2);
    labPainting.rotation.set(-Math.PI / 2, 0, -0.08);
    root.add(labPainting);

    // (No floating 3D magnifying glass — magnifier is physically held in the Art Expert's hand!)

    // Dynamic 3D Desk Flip Calendar (2011 -> 2019!)
    const calCanvas = document.createElement('canvas');
    calCanvas.width = 256; calCanvas.height = 256;
    const calCtx = calCanvas.getContext('2d');
    const calTex = new THREE.CanvasTexture(calCanvas);
    function drawCalendarYear(yr) {
      calCtx.fillStyle = '#f4f4f0'; calCtx.fillRect(0, 0, 256, 256);
      calCtx.fillStyle = '#d64545'; calCtx.fillRect(0, 0, 256, 92);
      calCtx.fillStyle = '#ffffff'; calCtx.font = '800 66px Inter, sans-serif'; calCtx.textAlign = 'center';
      calCtx.fillText(String(yr), 128, 70);
      calCtx.fillStyle = '#2a2a32'; calCtx.font = '600 20px Inter, sans-serif';
      calCtx.fillText('Jan  Feb  Mar  Apr', 128, 136);
      calCtx.fillText('May  Jun  Jul  Aug', 128, 178);
      calCtx.fillText('Sep  Oct  Nov  Dec', 128, 220);
      calCtx.strokeStyle = '#18181f'; calCtx.lineWidth = 8; calCtx.strokeRect(4, 4, 248, 248);
      calTex.needsUpdate = true;
    }
    drawCalendarYear(2011);

    const calGroup = new THREE.Group();
    calGroup.add(createSketchProp(new THREE.BoxGeometry(1.45, 1.6, 0.55), { passes: 3, opacity: 0.66, colorFill: 0xf4f4f0, seed: 1135 }));
    const calFace = new THREE.Mesh(new THREE.PlaneGeometry(1.38, 1.52), new THREE.MeshBasicMaterial({ map: calTex }));
    calFace.position.z = 0.29; calGroup.add(calFace);
    calGroup.position.set(2.45, 4.10, -0.85);
    calGroup.rotation.y = -0.35;
    root.add(calGroup);

    const labWatchGroup = create3DPocketWatchProp(1550);
    labWatchGroup.position.set(-0.2, 3.28, 0.2);
    labWatchGroup.scale.setScalar(1.18);
    labWatchGroup.visible = false;
    root.add(labWatchGroup);

    // Background Studio Easel
    const bgEasel = createSketchProp(new THREE.BoxGeometry(2.2, 2.8, 0.14), { passes: 3, opacity: 0.54, colorFill: 0xf4f4f0, seed: 1140 });
    bgEasel.position.set(-4.2, 4.6, -5.2); bgEasel.rotation.y = 0.25; root.add(bgEasel);
    const labBeam = createVolumetricSunbeam(5.2, 11.0); labBeam.position.set(0.6, 5.2, -1.6); labBeam.rotation.set(-0.28, 0.1, -0.38); root.add(labBeam);

    return {
      root,
      type: 'INTERIOR',
      label: 'Scene 5 · Art Authentication Lab',
      calGroup,
      labPainting,
      labWatchGroup,
      drawCalendarYear,
      focusPoint: labPainting.position.clone(),
      characterPlacement: { x: -1.6, y: 0, z: -2.4, forward: new THREE.Vector3(0.25, 0, 0.96) }
    };
  }

  // =========================================================================
  // SCENE 4 (VIDEO BEAT 4 — ref_07.jpg): CHILDHOOD FLASHBACK — AUNT HANGING PAINTING ON BLUE WALL
  // =========================================================================
  function buildChildhoodWallScene(paintingColorTexture) {
    const root = new THREE.Group();
    root.userData.sceneType = 'INTERIOR';

    const floor = createSketchProp(new THREE.PlaneGeometry(24, 22, 12, 12), {
      thresholdAngle: 1, passes: 1, opacity: 0.22, paperFill: 0xf2f1eb, colorFill: 0xcfe2ee, doubleSide: true, seed: 1201
    });
    floor.rotation.x = -Math.PI / 2; root.add(floor);

    const blueWall = createSketchProp(new THREE.BoxGeometry(24, 12, 0.3), {
      passes: 2, opacity: 0.30, paperFill: 0xeeede6, colorFill: 0x5ea6dd, seed: 1205
    });
    blueWall.position.set(0, 6.0, -4.5); root.add(blueWall);

    const baseboard = createSketchProp(new THREE.BoxGeometry(24, 0.55, 0.14), {
      passes: 2, opacity: 0.50, paperFill: 0xf4f4f0, colorFill: 0xf4f4f0, seed: 1208
    });
    baseboard.position.set(0, 0.28, -4.32); root.add(baseboard);

    // Painting being hung high on the blue wall by Younger Aunt!
    const wallPainting = new THREE.Group();
    wallPainting.add(createSketchProp(new THREE.BoxGeometry(1.75, 2.25, 0.10), {
      passes: 4, opacity: 0.74, paperFill: 0xf4f4f0, colorFill: 0xe6be67, seed: 1212
    }));
    if (paintingColorTexture) {
      const art = new THREE.Mesh(
        new THREE.PlaneGeometry(1.56, 2.02),
        new THREE.MeshBasicMaterial({ map: paintingColorTexture, transparent: false })
      );
      art.position.z = 0.06;
      wallPainting.add(art);
    }
    wallPainting.position.set(1.1, 6.0, -4.25);
    root.add(wallPainting);

    // Potted houseplant on left edge (ref_07.jpg!)
    const pot = createSketchProp(new THREE.CylinderGeometry(0.55, 0.42, 0.9, 8), { passes: 3, opacity: 0.60, colorFill: 0xb57c58, seed: 1218 });
    pot.position.set(-4.6, 0.45, -3.2); root.add(pot);
    const leaves = createSketchProp(new THREE.ConeGeometry(1.1, 2.2, 6), { passes: 2, opacity: 0.52, colorFill: 0x4c8a57, seed: 1220 });
    leaves.position.set(-4.6, 1.9, -3.2); root.add(leaves);

    return {
      root,
      type: 'INTERIOR',
      label: 'Scene 4 · Childhood Memory',
      wallPainting,
      focusPoint: wallPainting.position.clone(),
      characterPlacement: { x: -1.8, y: 0, z: -1.0, forward: new THREE.Vector3(0.75, 0, -0.65) }
    };
  }

  // =========================================================================
  // MINECRAFT-SHADER SKYBOX DOME + VOLUMETRIC GOLDEN GOD-RAYS!
  // =========================================================================
  function createShaderSkybox() {
    const cColor = document.createElement('canvas'); cColor.width = 1024; cColor.height = 512;
    const ctx = cColor.getContext('2d');
    const rng = createRNG(9091);

    // Rich golden-hour Minecraft-shader sky gradient
    const skyGrad = ctx.createLinearGradient(0, 0, 0, 512);
    skyGrad.addColorStop(0.00, '#2a5a9e');
    skyGrad.addColorStop(0.32, '#5c9ad8');
    skyGrad.addColorStop(0.56, '#b7daf5');
    skyGrad.addColorStop(0.72, '#fde2b8');
    skyGrad.addColorStop(0.84, '#f6c58f');
    skyGrad.addColorStop(1.00, '#d8cfc4');
    ctx.fillStyle = skyGrad;
    ctx.fillRect(0, 0, 1024, 512);

    // Radiant Sun Disc + Volumetric Atmospheric Halo
    const sx = 720, sy = 250;
    const halo = ctx.createRadialGradient(sx, sy, 12, sx, sy, 165);
    halo.addColorStop(0.0, 'rgba(255, 252, 232, 0.98)');
    halo.addColorStop(0.18, 'rgba(255, 238, 185, 0.72)');
    halo.addColorStop(0.55, 'rgba(255, 212, 145, 0.22)');
    halo.addColorStop(1.0, 'rgba(255, 212, 145, 0)');
    ctx.fillStyle = halo;
    ctx.beginPath(); ctx.arc(sx, sy, 165, 0, Math.PI * 2); ctx.fill();

    // Soft Hand-Sketched Shader Clouds drifting across the sky dome
    for (let i = 0; i < 26; i++) {
      const cx = rng() * 1024, cy = 85 + rng() * 185;
      const w = 55 + rng() * 95, h = 14 + rng() * 22;
      ctx.fillStyle = 'rgba(255, 250, 240, 0.72)';
      ctx.beginPath();
      ctx.ellipse(cx, cy, w, h, 0, 0, Math.PI * 2);
      ctx.ellipse(cx - w * 0.4, cy + 4, w * 0.55, h * 0.75, 0, 0, Math.PI * 2);
      ctx.ellipse(cx + w * 0.42, cy + 5, w * 0.52, h * 0.72, 0, 0, Math.PI * 2);
      ctx.fill();
      // Subtle warm underside shading + graphite sketch rim
      ctx.strokeStyle = 'rgba(65, 78, 102, 0.14)';
      ctx.lineWidth = 1.5;
      ctx.stroke();
    }

    const skyTex = new THREE.CanvasTexture(cColor);
    const skyMat = new THREE.MeshBasicMaterial({
      map: skyTex,
      side: THREE.BackSide,
      depthWrite: false,
      color: new THREE.Color(0xf4f4f0)
    });
    const dome = new THREE.Mesh(new THREE.SphereGeometry(190, 32, 24), skyMat);
    dome.userData.isSkybox = true;
    return dome;
  }

  function createVolumetricSunbeam(width, length) {
    if (!texCache.sunbeam) {
      const c = document.createElement('canvas'); c.width = 128; c.height = 256;
      const ctx = c.getContext('2d');
      const g = ctx.createLinearGradient(0, 0, 0, 256);
      g.addColorStop(0.0, 'rgba(255, 244, 205, 0.36)');
      g.addColorStop(0.55, 'rgba(255, 232, 175, 0.14)');
      g.addColorStop(1.0, 'rgba(255, 232, 175, 0.0)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, 128, 256);
      // Soft horizontal edge fade
      const hMask = ctx.createLinearGradient(0, 0, 128, 0);
      hMask.addColorStop(0.0, 'rgba(0,0,0,1)');
      hMask.addColorStop(0.22, 'rgba(0,0,0,0)');
      hMask.addColorStop(0.78, 'rgba(0,0,0,0)');
      hMask.addColorStop(1.0, 'rgba(0,0,0,1)');
      ctx.globalCompositeOperation = 'destination-out';
      ctx.fillStyle = hMask;
      ctx.fillRect(0, 0, 128, 256);
      texCache.sunbeam = new THREE.CanvasTexture(c);
    }
    const mat = new THREE.MeshBasicMaterial({
      map: texCache.sunbeam,
      transparent: true,
      opacity: 0.72,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide
    });
    return new THREE.Mesh(new THREE.PlaneGeometry(width, length), mat);
  }

  // =========================================================================
  // ONE-SHOT PRESET SET BUILDER FOR STORYBOARD JSON (Zelva & Zack D. Scenes!)
  // =========================================================================
  function buildPresetSet(presetId) {
    const root = new THREE.Group();
    root.userData.sceneType = (presetId === 'beach' || presetId === 'underwater') ? 'EXTERIOR' : 'INTERIOR';

    if (presetId === 'hallway') {
      const floor = createSketchProp(new THREE.PlaneGeometry(14, 48, 8, 20), { thresholdAngle: 1, passes: 1, opacity: 0.24, paperFill: 0xebeae4, colorFill: 0x3b4d63, doubleSide: true, seed: 2101 });
      floor.rotation.x = -Math.PI / 2; root.add(floor);
      [-5.2, 5.2].forEach((wx, side) => {
        const wall = createSketchProp(new THREE.BoxGeometry(0.4, 9.5, 48), { passes: 2, opacity: 0.36, paperFill: 0xeeede6, colorFill: 0x3e628c, seed: 2110 + side });
        wall.position.set(wx, 4.75, -10); root.add(wall);
        for (let z = 6; z >= -26; z -= 3.2) {
          const locker = createSketchProp(new THREE.BoxGeometry(1.1, 5.4, 2.8), { passes: 3, opacity: 0.58, colorFill: 0x2e5888, seed: 2120 + Math.abs(Math.round(z)) + side * 50 });
          locker.position.set(wx + (side === 0 ? 0.75 : -0.75), 2.7, z); root.add(locker);
        }
      });
      const ceil = createSketchProp(new THREE.PlaneGeometry(14, 48, 4, 10), { thresholdAngle: 1, passes: 1, opacity: 0.22, colorFill: 0x2c3c52, doubleSide: true, seed: 2190 });
      ceil.rotation.x = Math.PI / 2; ceil.position.set(0, 9.5, -10); root.add(ceil);
      const beam = createVolumetricSunbeam(4.5, 11); beam.position.set(0, 5.2, -14); beam.rotation.set(-0.25, 0, -0.35); root.add(beam);
    } else if (presetId === 'classroom') {
      const floor = createSketchProp(new THREE.PlaneGeometry(24, 22, 12, 12), { thresholdAngle: 1, passes: 1, opacity: 0.22, colorFill: 0xc2b8a8, doubleSide: true, seed: 2201 });
      floor.rotation.x = -Math.PI / 2; root.add(floor);
      const backWall = createSketchProp(new THREE.BoxGeometry(24, 11, 0.3), { passes: 2, opacity: 0.36, colorFill: 0x5c7394, seed: 2205 });
      backWall.position.set(0, 5.5, -8.5); root.add(backWall);
      const board = createSketchProp(new THREE.BoxGeometry(11.5, 3.8, 0.18), { passes: 4, opacity: 0.66, colorFill: 0x2c5e42, seed: 2210 });
      board.position.set(0, 5.2, -8.25); root.add(board);
      const clock = createSketchProp(new THREE.CylinderGeometry(0.75, 0.75, 0.14, 14), { passes: 3, opacity: 0.64, colorFill: 0xf4f4f0, seed: 2215 });
      clock.rotation.x = Math.PI / 2; clock.position.set(0, 8.2, -8.2); root.add(clock);
      [[-4.2, -2.5], [0, -2.5], [4.2, -2.5], [-4.2, 2.2], [4.2, 2.2]].forEach((d, i) => {
        const desk = createSketchProp(new THREE.BoxGeometry(2.4, 0.18, 1.5), { passes: 3, opacity: 0.60, colorFill: 0xc89a66, seed: 2220 + i });
        desk.position.set(d[0], 2.4, d[1]); root.add(desk);
      });
      const beam = createVolumetricSunbeam(5.5, 12); beam.position.set(-2.5, 5.0, -2.0); beam.rotation.set(-0.3, 0.15, -0.42); root.add(beam);
    } else if (presetId === 'beach') {
      const sand = createSketchProp(new THREE.PlaneGeometry(60, 44, 16, 12), { thresholdAngle: 1, passes: 1, opacity: 0.24, colorFill: 0xdcc49c, doubleSide: true, seed: 2301 });
      sand.rotation.x = -Math.PI / 2; root.add(sand);
      const sea = createSketchProp(new THREE.PlaneGeometry(80, 40, 14, 10), { thresholdAngle: 1, passes: 1, opacity: 0.26, colorFill: 0x2d688f, doubleSide: true, seed: 2305 });
      sea.rotation.x = -Math.PI / 2; sea.position.set(0, 0.08, -28); root.add(sea);
      [[-10, 2.6, -14], [12, 3.2, -16], [18, 4.5, -20]].forEach((r, i) => {
        const rock = createSketchProp(new THREE.DodecahedronGeometry(r[1], 0), { passes: 3, opacity: 0.58, colorFill: 0x625a58, seed: 2310 + i });
        rock.position.set(r[0], r[1] * 0.65, r[2]); root.add(rock);
      });
    } else if (presetId === 'underwater') {
      const seabed = createSketchProp(new THREE.PlaneGeometry(50, 50, 12, 12), { thresholdAngle: 1, passes: 1, opacity: 0.24, colorFill: 0x1e4d5e, doubleSide: true, seed: 2401 });
      seabed.rotation.x = -Math.PI / 2; root.add(seabed);
      [[-7, 1.8, -6], [8, 2.2, -8], [0, 1.4, -10]].forEach((r, i) => {
        const rock = createSketchProp(new THREE.DodecahedronGeometry(r[1], 0), { passes: 3, opacity: 0.54, colorFill: 0x1b3c4a, seed: 2410 + i });
        rock.position.set(r[0], r[1] * 0.5, r[2]); root.add(rock);
      });
    } else {
      // auditorium / stage
      const floor = createSketchProp(new THREE.PlaneGeometry(28, 24, 12, 12), { thresholdAngle: 1, passes: 1, opacity: 0.22, colorFill: 0xb68d68, doubleSide: true, seed: 2501 });
      floor.rotation.x = -Math.PI / 2; root.add(floor);
      const curtain = createSketchProp(new THREE.BoxGeometry(28, 12, 0.4), { passes: 2, opacity: 0.34, colorFill: 0x263859, seed: 2505 });
      curtain.position.set(0, 6.0, -7.5); root.add(curtain);
      const podium = createSketchProp(new THREE.BoxGeometry(2.2, 3.6, 1.6), { passes: 4, opacity: 0.68, colorFill: 0xc28e5c, seed: 2510 });
      podium.position.set(0, 1.8, -1.6); root.add(podium);
      const spot = createVolumetricSunbeam(5.0, 13); spot.position.set(0, 6.2, -2.5); spot.rotation.set(0.1, 0, 0); root.add(spot);
    }

    return {
      root,
      type: root.userData.sceneType,
      label: `Preset · ${presetId.toUpperCase()}`,
      focusPoint: new THREE.Vector3(0, 3.5, 0),
      characterPlacement: { x: 0, y: 0, z: 0, forward: new THREE.Vector3(0, 0, 1) }
    };
  }

  function buildSceneRegistry(scene, paintingTexture, paintingColorTexture) {
    const scenes = {
      bedroom: buildBedroomScene(),
      atelier: buildAtelierInterior(paintingTexture, paintingColorTexture),
      street: buildStreetExterior(paintingColorTexture),
      childhood_wall: buildChildhoodWallScene(paintingColorTexture),
      art_lab: buildArtLabScene(paintingColorTexture),
      observatory: buildObservatoryHybrid()
    };
    Object.values(scenes).forEach(s => { s.root.visible = false; scene.add(s.root); });
    return scenes;
  }

  global.SketchEnv = {
    createSketchProp,
    createSketchSegments,
    applyBoilingLine,
    applyMoodAndColor,
    createShaderSkybox,
    buildSceneRegistry,
    buildPresetSet
  };
})(window);
