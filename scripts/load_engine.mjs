// Loads the browser IIFE modules (math_utils, sketch_env, story_compiler) into a Node vm
// context so the audit can run without a browser. No THREE / DOM is needed for compiling.
import vm from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

export function loadCompiler({ withProps = true } = {}) {
  // sketch_env.js builds a few THREE.Color constants at load time; nothing else needs THREE.
  class Color { constructor(c) { this.c = c; } copy() { return this; } lerp() { return this; } multiply() { return this; } clone() { return new Color(this.c); } }
  const ctx = { console, Math, JSON, Number, String, Array, Object, Date, Float32Array, THREE: { Color } };
  ctx.window = ctx;
  ctx.globalThis = ctx;
  vm.createContext(ctx);
  const files = ['js/math_utils.js'];
  if (withProps) files.push('js/sketch_env.js');
  files.push('js/story_compiler.js');
  for (const f of files) vm.runInContext(fs.readFileSync(path.join(ROOT, f), 'utf8'), ctx, { filename: f });
  const C = ctx.StoryCompiler;
  if (!C) throw new Error('StoryCompiler failed to load');
  if (withProps && ctx.SketchEnv && ctx.SketchEnv.PROP_INFO) C.setPropTable(ctx.SketchEnv.PROP_INFO);
  return C;
}

export function readJson(file) {
  return JSON.parse(fs.readFileSync(path.resolve(file), 'utf8'));
}
