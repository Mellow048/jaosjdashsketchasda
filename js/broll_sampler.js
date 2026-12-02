/**
 * MODULE 3: DYNAMIC SOURCE SAMPLING (100% PIXEL-IDENTICAL GRAPHITE & COLOR-SPLASH PAINTING)
 * - Guarantees ZERO "scribble -> sudden human" mismatch!
 * - Step 1: Draws the unified fine-art portrait onto `sourceCanvas`.
 * - Step 2: Builds the Monochrome Graphite painting (`outputCanvas` -> `texture`) with a clean
 *   grayscale graphite wash of the EXACT SAME portrait + Simplex Flow-Field pencil hatching + crisp pencil linework!
 * - Step 3: Builds the Color Splash painting (`colorCanvas` -> `colorTexture`) with the EXACT SAME
 *   portrait's watercolor palette + the EXACT SAME Simplex Flow-Field strokes + crisp pencil linework!
 * - Result: The portrait is clearly recognizable in graphite BEFORE color, and blooms seamlessly into color!
 */
(function (global) {
  'use strict';

  const { createRNG, SimplexNoise2D } = global.SketchMath;

  class BRollSampler {
    constructor(width = 384, height = 496) {
      this.width = width;
      this.height = height;

      this.sourceCanvas = document.createElement('canvas');
      this.sourceCanvas.width = width;
      this.sourceCanvas.height = height;
      this.sourceCtx = this.sourceCanvas.getContext('2d', { willReadFrequently: true });

      this.outputCanvas = document.createElement('canvas');
      this.outputCanvas.width = width;
      this.outputCanvas.height = height;
      this.outputCtx = this.outputCanvas.getContext('2d');

      this.colorCanvas = document.createElement('canvas');
      this.colorCanvas.width = width;
      this.colorCanvas.height = height;
      this.colorCtx = this.colorCanvas.getContext('2d');

      this.texture = new THREE.CanvasTexture(this.outputCanvas);
      this.texture.minFilter = THREE.LinearFilter;
      this.texture.magFilter = THREE.LinearFilter;

      this.colorTexture = new THREE.CanvasTexture(this.colorCanvas);
      this.colorTexture.minFilter = THREE.LinearFilter;
      this.colorTexture.magFilter = THREE.LinearFilter;

      this.currentSubject = 'portrait';
      this.renderSubject('portrait', 404);
    }

    _drawUnifiedSource(subject) {
      const ctx = this.sourceCtx;
      const W = this.width;
      const H = this.height;
      const rng = createRNG(2026);

      ctx.fillStyle = '#f4f4f0';
      ctx.fillRect(0, 0, W, H);

      if (subject === 'heart') {
        ctx.save();
        ctx.translate(W * 0.5, H * 0.52);
        ctx.strokeStyle = '#9e2a2b'; ctx.lineWidth = 28; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.arc(4, -92, 46, Math.PI * 0.9, Math.PI * 2.05); ctx.stroke();
        ctx.fillStyle = '#3d5a80'; ctx.fillRect(-62, -148, 26, 78);
        const grad = ctx.createRadialGradient(-22, -22, 12, 0, 12, 126);
        grad.addColorStop(0, '#e07a5f'); grad.addColorStop(0.5, '#b23a48'); grad.addColorStop(1, '#590d22');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.moveTo(0, -64);
        ctx.bezierCurveTo(-96, -120, -134, 18, 12, 134);
        ctx.bezierCurveTo(132, 34, 108, -110, 0, -64);
        ctx.fill();
        ctx.restore();
      } else if (subject === 'watch') {
        ctx.save();
        ctx.translate(W * 0.5, H * 0.53);
        ctx.strokeStyle = '#9c6644'; ctx.lineWidth = 10;
        ctx.beginPath(); ctx.arc(0, -142, 24, 0, Math.PI * 2); ctx.stroke();
        ctx.fillStyle = '#b08968'; ctx.fillRect(-14, -126, 28, 22);
        const g = ctx.createRadialGradient(-30, -30, 18, 0, 0, 118);
        g.addColorStop(0, '#f4e285'); g.addColorStop(0.75, '#c99738'); g.addColorStop(1, '#5c3d15');
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, 114, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#f8f5ec'; ctx.beginPath(); ctx.arc(0, 0, 92, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = '#222228';
        for (let i = 0; i < 12; i++) {
          const a = (i / 12) * Math.PI * 2;
          ctx.lineWidth = i % 3 === 0 ? 6 : 3;
          ctx.beginPath(); ctx.moveTo(Math.cos(a) * 72, Math.sin(a) * 72); ctx.lineTo(Math.cos(a) * 86, Math.sin(a) * 86); ctx.stroke();
        }
        ctx.lineWidth = 8; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(-34, -44); ctx.moveTo(0, 0); ctx.lineTo(54, -22); ctx.stroke();
        // Bullet impact dent + radial shattered glass cracks for "The Watch That Stopped a Bullet"
        const dentGrad = ctx.createRadialGradient(18, -14, 4, 18, -14, 34);
        dentGrad.addColorStop(0, '#2b2d36');
        dentGrad.addColorStop(0.55, '#6b6456');
        dentGrad.addColorStop(1, 'rgba(92, 61, 21, 0)');
        ctx.fillStyle = dentGrad;
        ctx.beginPath(); ctx.arc(18, -14, 32, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = '#1b1c22'; ctx.lineWidth = 3.2;
        [[-52, -48], [-58, 18], [62, -46], [56, 44], [6, 66], [-24, -68]].forEach(([ex, ey]) => {
          ctx.beginPath(); ctx.moveTo(18, -14); ctx.lineTo(ex, ey); ctx.stroke();
        });
        ctx.restore();
      } else {
        // Unified Fine-Art Portrait (Woman in Feathered Hat)
        const bg = ctx.createRadialGradient(W * 0.45, H * 0.35, 30, W * 0.5, H * 0.5, 270);
        bg.addColorStop(0, '#d8eef2');
        bg.addColorStop(0.62, '#7cb5c7');
        bg.addColorStop(1, '#315463');
        ctx.fillStyle = bg;
        ctx.fillRect(0, 0, W, H);

        for (let i = 0; i < 55; i++) {
          ctx.fillStyle = i % 2 === 0 ? 'rgba(235, 248, 250, 0.22)' : 'rgba(38, 82, 100, 0.22)';
          ctx.fillRect(rng() * W - 20, rng() * H - 10, 26 + rng() * 34, 10 + rng() * 14);
        }

        ctx.save();
        ctx.translate(W * 0.5, H * 0.54);

        // Teal collared coat / shawl
        ctx.fillStyle = '#1f6f68';
        ctx.beginPath(); ctx.ellipse(0, 152, 134, 98, 0, Math.PI, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#2a9d8f';
        ctx.beginPath(); ctx.moveTo(-78, 72); ctx.quadraticCurveTo(0, 140, 78, 72); ctx.lineTo(96, 165); ctx.lineTo(-96, 165); ctx.closePath(); ctx.fill();
        ctx.fillStyle = '#e9c46a';
        ctx.beginPath(); ctx.moveTo(-40, 56); ctx.lineTo(40, 56); ctx.lineTo(8, 128); ctx.lineTo(-14, 128); ctx.closePath(); ctx.fill();

        // Neck & Chin Shadow
        ctx.fillStyle = '#b57b5b';
        ctx.fillRect(-22, 34, 44, 46);

        // Sculpted Face Form
        const faceGrad = ctx.createRadialGradient(-20, -28, 10, 8, -10, 82);
        faceGrad.addColorStop(0, '#fae0c8');
        faceGrad.addColorStop(0.62, '#e3ad87');
        faceGrad.addColorStop(1, '#8c5338');
        ctx.fillStyle = faceGrad;
        ctx.beginPath();
        ctx.moveTo(-54, -46);
        ctx.bezierCurveTo(-58, 12, -32, 48, 4, 54);
        ctx.bezierCurveTo(42, 46, 56, 10, 52, -46);
        ctx.bezierCurveTo(44, -84, -44, -84, -54, -46);
        ctx.fill();

        ctx.fillStyle = 'rgba(214, 72, 62, 0.28)';
        ctx.beginPath(); ctx.ellipse(-24, 2, 16, 11, -0.2, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.ellipse(26, 2, 14, 10, 0.2, 0, Math.PI * 2); ctx.fill();

        // Sculpted Feathered Hat
        ctx.fillStyle = '#1f2128';
        ctx.beginPath(); ctx.ellipse(2, -74, 96, 30, -0.15, 0, Math.PI * 2); ctx.fill();
        const hatGrad = ctx.createRadialGradient(-20, -112, 8, -4, -98, 66);
        hatGrad.addColorStop(0, '#e63946');
        hatGrad.addColorStop(0.7, '#9e1c26');
        hatGrad.addColorStop(1, '#4a0d14');
        ctx.fillStyle = hatGrad;
        ctx.beginPath(); ctx.ellipse(-8, -102, 62, 34, -0.18, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#f4a261';
        ctx.fillRect(-20, -96, 32, 16);

        // Crisp Sculpted Brows, Almond Eyes, Nose & Lips
        ctx.strokeStyle = '#2b1d17'; ctx.lineWidth = 4.5; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(-36, -34); ctx.quadraticCurveTo(-22, -40, -10, -34); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(10, -34); ctx.quadraticCurveTo(22, -40, 36, -34); ctx.stroke();

        ctx.fillStyle = '#f8f5f0';
        ctx.beginPath(); ctx.ellipse(-22, -22, 11, 5.5, 0, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.ellipse(22, -22, 11, 5.5, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#251e1c';
        ctx.beginPath(); ctx.arc(-21, -22, 4.5, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.arc(23, -22, 4.5, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = '#1c1818'; ctx.lineWidth = 2.6;
        ctx.beginPath(); ctx.moveTo(-34, -22); ctx.quadraticCurveTo(-22, -30, -10, -22); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(10, -22); ctx.quadraticCurveTo(22, -30, 34, -22); ctx.stroke();

        ctx.strokeStyle = '#7d4a34'; ctx.lineWidth = 2.8;
        ctx.beginPath(); ctx.moveTo(-2, -24); ctx.lineTo(-6, 4); ctx.lineTo(8, 6); ctx.stroke();

        ctx.fillStyle = '#b52834';
        ctx.beginPath(); ctx.moveTo(-16, 22); ctx.quadraticCurveTo(0, 15, 16, 22); ctx.quadraticCurveTo(0, 32, -16, 22); ctx.fill();
        ctx.strokeStyle = '#5c1218'; ctx.lineWidth = 1.6;
        ctx.beginPath(); ctx.moveTo(-15, 22); ctx.lineTo(15, 22); ctx.stroke();
        ctx.restore();
        // Handwritten "Picasso" signature in top-left corner (for Scene 4 signature reveal!)
        ctx.save();
        ctx.font = 'italic 700 28px Georgia, serif';
        ctx.fillStyle = '#18181f';
        ctx.translate(22, 48);
        ctx.rotate(-0.06);
        ctx.fillText('Picasso', 0, 0);
        ctx.strokeStyle = '#18181f';
        ctx.lineWidth = 2.2;
        ctx.beginPath(); ctx.moveTo(-2, 7); ctx.quadraticCurveTo(42, 4, 88, 9); ctx.stroke();
        ctx.restore();
      }
    }

    renderSubject(subject = 'portrait', seed = 404) {
      this.currentSubject = subject;
      this._drawUnifiedSource(subject);

      const W = this.width;
      const H = this.height;
      const srcImg = this.sourceCtx.getImageData(0, 0, W, H);
      const data = srcImg.data;
      const total = W * H;

      // Build an EXACT grayscale graphite underpainting of `sourceCanvas` so the face, hat & coat
      // are 100% recognizable in monochrome graphite BEFORE Color Splash hits!
      const grayCanvas = document.createElement('canvas');
      grayCanvas.width = W; grayCanvas.height = H;
      const grayCtx = grayCanvas.getContext('2d');
      const grayImg = grayCtx.createImageData(W, H);
      const gData = grayImg.data;

      const darkness = new Float32Array(total);
      const darkPool = [];

      for (let i = 0; i < total; i++) {
        const o = i * 4;
        const lum = 0.299 * data[o] + 0.587 * data[o + 1] + 0.114 * data[o + 2];
        // Warm paper-toned graphite luminance
        const v = Math.min(244, Math.max(38, Math.round(lum * 0.92 + 18)));
        gData[o] = v;
        gData[o + 1] = v;
        gData[o + 2] = Math.max(0, v - 4);
        gData[o + 3] = 255;

        const d = Math.max(0, 1 - lum / 255);
        darkness[i] = d;
        if (d > 0.10 && (i % 2 === 0)) {
          darkPool.push(i);
          if (d > 0.42) darkPool.push(i);
          if (d > 0.68) darkPool.push(i);
        }
      }
      grayCtx.putImageData(grayImg, 0, 0);

      const tangent = new Float32Array(total);
      const edgeMag = new Float32Array(total);
      for (let y = 1; y < H - 1; y++) {
        const row = y * W;
        for (let x = 1; x < W - 1; x++) {
          const i = row + x;
          const gx = -darkness[i - W - 1] + darkness[i - W + 1] - 2 * darkness[i - 1] + 2 * darkness[i + 1] - darkness[i + W - 1] + darkness[i + W + 1];
          const gy = -darkness[i - W - 1] - 2 * darkness[i - W] - darkness[i - W + 1] + darkness[i + W - 1] + 2 * darkness[i + W] + darkness[i + W + 1];
          edgeMag[i] = Math.min(1, Math.hypot(gx, gy) * 1.6);
          tangent[i] = Math.atan2(gy, gx) + Math.PI * 0.5;
        }
      }

      // 1. Monochrome Graphite Portrait (exact grayscale underpainting + Simplex flow-field hatching!)
      const gCtx = this.outputCtx;
      gCtx.save();
      gCtx.globalCompositeOperation = 'source-over';
      gCtx.fillStyle = '#f4f4f0';
      gCtx.fillRect(0, 0, W, H);
      gCtx.globalAlpha = 0.78;
      gCtx.drawImage(grayCanvas, 0, 0);
      gCtx.globalAlpha = 1.0;
      gCtx.globalCompositeOperation = 'multiply';
      gCtx.lineCap = 'round';

      // 2. Color Splash Portrait (exact color watercolor underpainting + IDENTICAL Simplex flow-field strokes!)
      const cCtx = this.colorCtx;
      cCtx.save();
      cCtx.globalCompositeOperation = 'source-over';
      cCtx.fillStyle = '#f4f4f0';
      cCtx.fillRect(0, 0, W, H);
      cCtx.globalAlpha = 0.78;
      cCtx.drawImage(this.sourceCanvas, 0, 0);
      cCtx.globalAlpha = 1.0;
      cCtx.globalCompositeOperation = 'multiply';
      cCtx.lineCap = 'round';

      const rng = createRNG(seed);
      const simplex = new SimplexNoise2D(seed + 77);
      const strokeCount = 2600;

      if (darkPool.length > 0) {
        for (let n = 0; n < strokeCount; n++) {
          const idx = darkPool[Math.floor(rng() * darkPool.length)];
          let x = idx % W;
          let y = (idx / W) | 0;
          const startD = darkness[idx];
          const steps = 9 + Math.floor(rng() * 12);
          const baseW = (0.65 + rng() * 1.2) * (0.55 + startD * 0.8);
          const baseA = 0.20 + startD * 0.36;
          let prevVx = 0, prevVy = 0;

          for (let s = 0; s < steps; s++) {
            const ix = Math.min(W - 1, Math.max(0, x | 0));
            const iy = Math.min(H - 1, Math.max(0, y | 0));
            const pIdx = iy * W + ix;
            const localD = darkness[pIdx];
            if (s > 1 && localD < 0.08) break;

            const nAng = simplex.noise2D(x * 0.012, y * 0.012) * Math.PI * 2;
            const eW = Math.min(0.88, edgeMag[pIdx] * 0.95);
            const tAng = tangent[pIdx];
            let vx = Math.cos(tAng) * eW + Math.cos(nAng) * (1 - eW);
            let vy = Math.sin(tAng) * eW + Math.sin(nAng) * (1 - eW);
            if (s > 0 && vx * prevVx + vy * prevVy < 0) { vx = -vx; vy = -vy; }
            const len = Math.hypot(vx, vy) || 1;
            vx /= len; vy /= len;
            prevVx = vx; prevVy = vy;

            const nx = x + vx * 2.0;
            const ny = y + vy * 2.0;
            if (nx < 1 || nx >= W - 1 || ny < 1 || ny >= H - 1) break;

            const t = (s + 0.5) / steps;
            const pressure = Math.pow(Math.sin(Math.PI * t), 1.25);
            const lw = Math.max(0.4, baseW * (0.25 + 1.0 * pressure));
            const a = baseA * pressure * Math.min(1, localD * 1.2);

            // Identical pencil hatching strokes on BOTH monochrome and color versions!
            gCtx.lineWidth = lw;
            gCtx.strokeStyle = `rgba(30, 30, 35, ${a.toFixed(3)})`;
            gCtx.beginPath(); gCtx.moveTo(x, y); gCtx.lineTo(nx, ny); gCtx.stroke();

            const po = pIdx * 4;
            const cr = Math.max(20, Math.round(data[po] * 0.65));
            const cg = Math.max(20, Math.round(data[po + 1] * 0.65));
            const cb = Math.max(20, Math.round(data[po + 2] * 0.65));
            cCtx.lineWidth = lw;
            cCtx.strokeStyle = `rgba(${cr}, ${cg}, ${cb}, ${(a * 0.90).toFixed(3)})`;
            cCtx.beginPath(); cCtx.moveTo(x, y); cCtx.lineTo(nx, ny); cCtx.stroke();

            x = nx; y = ny;
          }
        }
      }

      gCtx.restore();
      cCtx.restore();
      this.texture.needsUpdate = true;
      this.colorTexture.needsUpdate = true;
    }
  }

  global.BRollSampler = BRollSampler;
})(window);
