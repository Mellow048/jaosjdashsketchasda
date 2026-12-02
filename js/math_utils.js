/**
 * Core Math, Noise, Easing & Procedural Sketch Utilities
 * Zero external dependencies — deterministic for Playwright frame-seeking.
 */
(function (global) {
  'use strict';

  // Deterministic Mulberry32 PRNG
  function createRNG(seed) {
    let a = (seed >>> 0) || 1;
    return function () {
      a |= 0;
      a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  // Fast hash for deterministic 12-FPS boiling line offsets
  function hashFloat(seed, index) {
    let h = (seed * 374761393 + index * 668265263) | 0;
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    h = h ^ (h >>> 16);
    return ((h >>> 0) / 4294967296) - 0.5;
  }

  // Smoothstep easing
  function smoothstep(edge0, edge1, x) {
    const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
    return t * t * (3 - 2 * t);
  }

  // Cubic Bezier easing (1D solver for physical camera weight)
  function cubicBezier(p1x, p1y, p2x, p2y, t) {
    t = Math.max(0, Math.min(1, t));
    const cx = 3 * p1x;
    const bx = 3 * (p2x - p1x) - cx;
    const ax = 1 - cx - bx;
    const cy = 3 * p1y;
    const by = 3 * (p2y - p1y) - cy;
    const ay = 1 - cy - by;

    function sampleX(u) { return ((ax * u + bx) * u + cx) * u; }
    function sampleY(u) { return ((ay * u + by) * u + cy) * u; }
    function sampleDerivX(u) { return (3 * ax * u + 2 * bx) * u + cx; }

    let u = t;
    for (let i = 0; i < 6; i++) {
      const err = sampleX(u) - t;
      if (Math.abs(err) < 1e-5) break;
      const d = sampleDerivX(u);
      if (Math.abs(d) < 1e-6) break;
      u -= err / d;
    }
    return sampleY(Math.max(0, Math.min(1, u)));
  }

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  // Seeded 2D Simplex Noise for Flow Fields
  class SimplexNoise2D {
    constructor(seed = 1337) {
      this.grad3 = [
        [1, 1], [-1, 1], [1, -1], [-1, -1],
        [1, 0], [-1, 0], [1, 0], [-1, 0],
        [0, 1], [0, -1], [0, 1], [0, -1]
      ];
      const rng = createRNG(seed);
      const p = new Uint8Array(256);
      for (let i = 0; i < 256; i++) p[i] = i;
      for (let i = 255; i > 0; i--) {
        const j = Math.floor(rng() * (i + 1));
        const tmp = p[i]; p[i] = p[j]; p[j] = tmp;
      }
      this.perm = new Uint8Array(512);
      this.permMod12 = new Uint8Array(512);
      for (let i = 0; i < 512; i++) {
        this.perm[i] = p[i & 255];
        this.permMod12[i] = this.perm[i] % 12;
      }
      this.F2 = 0.5 * (Math.sqrt(3.0) - 1.0);
      this.G2 = (3.0 - Math.sqrt(3.0)) / 6.0;
    }

    noise2D(xin, yin) {
      const { perm, permMod12, grad3, F2, G2 } = this;
      let n0 = 0, n1 = 0, n2 = 0;
      const s = (xin + yin) * F2;
      const i = Math.floor(xin + s);
      const j = Math.floor(yin + s);
      const t = (i + j) * G2;
      const x0 = xin - (i - t);
      const y0 = yin - (j - t);
      const i1 = x0 > y0 ? 1 : 0;
      const j1 = x0 > y0 ? 0 : 1;
      const x1 = x0 - i1 + G2;
      const y1 = y0 - j1 + G2;
      const x2 = x0 - 1.0 + 2.0 * G2;
      const y2 = y0 - 1.0 + 2.0 * G2;
      const ii = i & 255;
      const jj = j & 255;

      let t0 = 0.5 - x0 * x0 - y0 * y0;
      if (t0 >= 0) {
        const gi0 = permMod12[ii + perm[jj]];
        t0 *= t0;
        n0 = t0 * t0 * (grad3[gi0][0] * x0 + grad3[gi0][1] * y0);
      }
      let t1 = 0.5 - x1 * x1 - y1 * y1;
      if (t1 >= 0) {
        const gi1 = permMod12[ii + i1 + perm[jj + j1]];
        t1 *= t1;
        n1 = t1 * t1 * (grad3[gi1][0] * x1 + grad3[gi1][1] * y1);
      }
      let t2 = 0.5 - x2 * x2 - y2 * y2;
      if (t2 >= 0) {
        const gi2 = permMod12[ii + 1 + perm[jj + 1]];
        t2 *= t2;
        n2 = t2 * t2 * (grad3[gi2][0] * x2 + grad3[gi2][1] * y2);
      }
      return 70.0 * (n0 + n1 + n2);
    }
  }

  /**
   * Procedural Graphite Bezier Stroke on Canvas 2D
   * Uses sine-wave pressure modulation (thin -> thick -> sharp taper) + multi-pass jitter
   */
  function drawGraphiteBezier(ctx, x1, y1, cx1, cy1, cx2, cy2, x2, y2, opts = {}) {
    const passes = opts.passes || 3;
    const baseWidth = opts.width || 2.0;
    const alpha = opts.alpha || 0.5;
    const jitter = opts.jitter !== undefined ? opts.jitter : 2.6;
    const steps = opts.steps || 14;
    const rng = opts.rng || Math.random;
    const color = opts.color || '30, 30, 35';

    ctx.save();
    ctx.globalCompositeOperation = 'multiply';
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    for (let p = 0; p < passes; p++) {
      const jx1 = (rng() - 0.5) * jitter;
      const jy1 = (rng() - 0.5) * jitter;
      const jcx1 = (rng() - 0.5) * jitter * 1.4;
      const jcy1 = (rng() - 0.5) * jitter * 1.4;
      const jcx2 = (rng() - 0.5) * jitter * 1.4;
      const jcy2 = (rng() - 0.5) * jitter * 1.4;
      const jx2 = (rng() - 0.5) * jitter;
      const jy2 = (rng() - 0.5) * jitter;

      let prevX = x1 + jx1;
      let prevY = y1 + jy1;

      for (let s = 1; s <= steps; s++) {
        const t = s / steps;
        const u = 1 - t;
        const px = u * u * u * (x1 + jx1) + 3 * u * u * t * (cx1 + jcx1) + 3 * u * t * t * (cx2 + jcx2) + t * t * t * (x2 + jx2);
        const py = u * u * u * (y1 + jy1) + 3 * u * u * t * (cy1 + jcy1) + 3 * u * t * t * (cy2 + jcy2) + t * t * t * (y2 + jy2);

        // Sine pressure taper
        const pressure = Math.pow(Math.sin(Math.PI * ((s - 0.5) / steps)), 1.15);
        ctx.lineWidth = Math.max(0.45, baseWidth * (0.3 + 0.95 * pressure));
        ctx.strokeStyle = `rgba(${color}, ${(alpha * (0.45 + 0.55 * pressure)).toFixed(3)})`;
        ctx.beginPath();
        ctx.moveTo(prevX, prevY);
        ctx.lineTo(px, py);
        ctx.stroke();

        prevX = px;
        prevY = py;
      }
    }
    ctx.restore();
  }

  function drawGraphiteHatching(ctx, cx, cy, rx, ry, angle, count, opts = {}) {
    const rng = opts.rng || Math.random;
    const alpha = opts.alpha || 0.22;
    const width = opts.width || 1.2;
    const color = opts.color || '30, 30, 35';
    const cosA = Math.cos(angle);
    const sinA = Math.sin(angle);

    ctx.save();
    ctx.globalCompositeOperation = 'multiply';
    ctx.lineCap = 'round';

    for (let i = 0; i < count; i++) {
      const f = (i / Math.max(1, count - 1)) * 2 - 1;
      const offset = f * ry * 0.88 + (rng() - 0.5) * 3;
      const halfSpan = Math.sqrt(Math.max(0.05, 1 - f * f)) * rx * (0.75 + rng() * 0.35);

      const x1 = cx - cosA * halfSpan - sinA * offset;
      const y1 = cy - sinA * halfSpan + cosA * offset;
      const x2 = cx + cosA * halfSpan - sinA * offset;
      const y2 = cy + sinA * halfSpan + cosA * offset;

      ctx.lineWidth = width * (0.6 + rng() * 0.7);
      ctx.strokeStyle = `rgba(${color}, ${(alpha * (0.6 + rng() * 0.6)).toFixed(3)})`;
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.quadraticCurveTo(
        (x1 + x2) * 0.5 + (rng() - 0.5) * 4,
        (y1 + y2) * 0.5 + (rng() - 0.5) * 4,
        x2,
        y2
      );
      ctx.stroke();
    }
    ctx.restore();
  }

  global.SketchMath = {
    createRNG,
    hashFloat,
    smoothstep,
    cubicBezier,
    lerp,
    SimplexNoise2D,
    drawGraphiteBezier,
    drawGraphiteHatching
  };
})(window);
