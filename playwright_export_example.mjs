#!/usr/bin/env node
/**
 * Deterministic frame exporter for the procedural sketch engine.
 *
 * Examples:
 *   npm run export -- --storyboard=storyboards/watch_stopped_bullet.json --outDir=./frames_out
 *   npm run export -- --aspect=16:9 --storyboard=example_zelva_storyboard.json --chunk=0 --chunks=5
 *   npm run export -- --storyboard=storyboards/watch_stopped_bullet.json --audio=audio/narration.mp3 --video=output/short.mp4
 */
import { chromium } from 'playwright';
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { validateStoryboard } from './js/storyboard_schema.mjs';

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const args = Object.fromEntries(process.argv.slice(2).map((arg) => {
  const idx = arg.indexOf('=');
  return idx < 0
    ? [arg.replace(/^--/, ''), 'true']
    : [arg.slice(0, idx).replace(/^--/, ''), arg.slice(idx + 1)];
}));

function usage() {
  console.log(`Usage: node playwright_export_example.mjs [options]
  --storyboard=FILE  JSON storyboard (defaults to the built-in 34-second story)
  --aspect=9:16|16:9  Output aspect (default 9:16)
  --width=PX --height=PX  Explicit output dimensions (overrides aspect)
  --startFrame=N --endFrame=N  Half-open frame interval [start, end)
  --chunk=N --chunks=N  Render one zero-based chunk
  --outDir=DIR  Frame output directory (default ./frames_out)
  --audio=FILE  Audio for optional MP4 output
  --video=FILE  Encode MP4 with ffmpeg (full export only; can be used with --audio)
  --help`);
}

function positiveInt(value, name, fallback) {
  if (value === undefined) return fallback;
  const n = Number(value);
  if (!Number.isSafeInteger(n) || n <= 0) throw new Error(`--${name} must be a positive integer`);
  return n;
}
function nonNegativeInt(value, name, fallback) {
  if (value === undefined) return fallback;
  const n = Number(value);
  if (!Number.isSafeInteger(n) || n < 0) throw new Error(`--${name} must be a non-negative integer`);
  return n;
}
function resolveInput(value, label) {
  const full = path.resolve(ROOT, value);
  if (!fs.existsSync(full)) throw new Error(`${label} not found: ${full}`);
  return full;
}

if (args.help === 'true') {
  usage();
  process.exit(0);
}

let browser;
try {
  const aspect = args.aspect || '9:16';
  if (!['9:16', '16:9'].includes(aspect)) throw new Error('--aspect must be 9:16 or 16:9');
  const defaultSize = aspect === '16:9' ? [1920, 1080] : [1080, 1920];
  const width = positiveInt(args.width, 'width', defaultSize[0]);
  const height = positiveInt(args.height, 'height', defaultSize[1]);
  const outDir = path.resolve(ROOT, args.outDir || './frames_out');
  const storyboardFile = args.storyboard ? resolveInput(args.storyboard, 'Storyboard') : null;
  if (args.audio === 'true' || args.video === 'true') throw new Error('--audio and --video each require an explicit file path');
  const audioFile = args.audio ? resolveInput(args.audio, 'Audio') : null;
  const videoFile = args.video ? path.resolve(ROOT, args.video) : null;

  let storyboard;
  if (storyboardFile) {
    try { storyboard = JSON.parse(fs.readFileSync(storyboardFile, 'utf8')); }
    catch (error) { throw new Error(`Could not parse storyboard ${storyboardFile}: ${error.message}`); }
    const validation = validateStoryboard(storyboard);
    for (const warning of validation.warnings) console.warn(`WARN ${warning}`);
    if (validation.errors.length) throw new Error(`Invalid storyboard:\n${validation.errors.map(e => `  - ${e}`).join('\n')}`);
  }

  fs.mkdirSync(outDir, { recursive: true });
  browser = await chromium.launch({
    headless: true,
    args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader']
  });
  const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: 1 });
  const pageErrors = [];
  page.on('pageerror', error => pageErrors.push(error.message));
  page.on('console', msg => { if (msg.type() === 'error') pageErrors.push(msg.text()); });
  await page.goto(pathToFileURL(path.join(ROOT, 'index.html')).href, { waitUntil: 'load' });
  await page.evaluate(() => document.fonts.ready);
  await page.waitForFunction(() => window.Engine && window.Engine.isReady(), null, { timeout: 120_000 });
  await page.evaluate(() => window.Engine.init({ headless: true }));

  if (storyboard) {
    const loaded = await page.evaluate(spec => window.Engine.loadStoryboard(spec), storyboard);
    if (!loaded) throw new Error(`Engine rejected storyboard: ${storyboardFile}`);
    console.log(`Loaded ${storyboard.title}: ${storyboard.beats.length} beats`);
  }
  const meta = await page.evaluate(() => window.Engine.getMetadata());
  if (!meta.ready || !Number.isFinite(meta.totalFrames) || meta.totalFrames < 1) throw new Error('Engine returned invalid export metadata');

  let startFrame = nonNegativeInt(args.startFrame, 'startFrame', 0);
  let endFrame = nonNegativeInt(args.endFrame, 'endFrame', meta.totalFrames);
  const hasChunk = args.chunk !== undefined || args.chunks !== undefined;
  if (hasChunk) {
    if (args.startFrame !== undefined || args.endFrame !== undefined) throw new Error('Use either --chunk/--chunks or --startFrame/--endFrame, not both');
    if (args.chunk === undefined || args.chunks === undefined) throw new Error('--chunk and --chunks must be supplied together');
    const chunkIndex = nonNegativeInt(args.chunk, 'chunk', 0);
    const chunkCount = positiveInt(args.chunks, 'chunks', 1);
    if (chunkIndex >= chunkCount) throw new Error('--chunk must be less than --chunks');
    const perChunk = Math.ceil(meta.totalFrames / chunkCount);
    startFrame = chunkIndex * perChunk;
    endFrame = Math.min(meta.totalFrames, (chunkIndex + 1) * perChunk);
  }
  if (startFrame >= meta.totalFrames || endFrame > meta.totalFrames || endFrame <= startFrame) {
    throw new Error(`Invalid frame range [${startFrame}, ${endFrame}) for ${meta.totalFrames}-frame timeline`);
  }
  if (videoFile && hasChunk) throw new Error('--video cannot be used with chunked export; stitch complete frame chunks first');

  // Remove time-based CSS animation from the captured HTML layer; all scene motion is frame-seek driven.
  await page.addStyleTag({ content: '*,*::before,*::after{animation:none!important;transition:none!important;caret-color:transparent!important}' });
  const storyHash = storyboardFile
    ? createHash('sha256').update(fs.readFileSync(storyboardFile)).digest('hex')
    : null;
  console.log(`Rendering [${startFrame}, ${endFrame}) / ${meta.totalFrames} @ ${meta.fps}fps (${width}x${height})`);
  const startedAt = Date.now();
  for (let frame = startFrame; frame < endFrame; frame++) {
    await page.evaluate(n => window.Engine.seekToFrame(n), frame);
    await page.screenshot({
      path: path.join(outDir, `frame_${String(frame).padStart(5, '0')}.png`),
      type: 'png', fullPage: false, animations: 'disabled'
    });
    if ((frame + 1 - startFrame) % Math.max(1, Math.floor(meta.fps * 2)) === 0 || frame + 1 === endFrame) {
      const done = frame + 1 - startFrame;
      const elapsed = (Date.now() - startedAt) / 1000;
      console.log(`  ${done}/${endFrame - startFrame} frames · ${elapsed.toFixed(1)}s`);
    }
  }
  if (pageErrors.length) throw new Error(`Browser reported errors:\n${[...new Set(pageErrors)].slice(0, 12).map(e => `  - ${e}`).join('\n')}`);

  const manifest = {
    title: storyboard?.title || meta.title || 'Procedural Sketch Engine',
    storyboard: storyboardFile ? path.relative(ROOT, storyboardFile) : null,
    storyboardSha256: storyHash,
    fps: meta.fps, duration: meta.duration, totalFrames: meta.totalFrames,
    width, height, aspect, startFrame, endFrame, frameCount: endFrame - startFrame,
    framesPattern: 'frame_%05d.png'
  };
  fs.writeFileSync(path.join(outDir, `render-manifest-${String(startFrame).padStart(5, '0')}.json`), `${JSON.stringify(manifest, null, 2)}\n`);

  if (videoFile) {
    fs.mkdirSync(path.dirname(videoFile), { recursive: true });
    const ffmpegArgs = [
      '-y', '-framerate', String(meta.fps), '-start_number', String(startFrame),
      '-i', path.join(outDir, 'frame_%05d.png'), '-frames:v', String(endFrame - startFrame)
    ];
    if (audioFile) ffmpegArgs.push('-i', audioFile);
    ffmpegArgs.push('-c:v', 'libx264', '-preset', 'medium', '-crf', '18', '-pix_fmt', 'yuv420p');
    if (audioFile) ffmpegArgs.push('-c:a', 'aac', '-b:a', '192k', '-shortest');
    ffmpegArgs.push(videoFile);
    const result = spawnSync('ffmpeg', ffmpegArgs, { stdio: 'inherit' });
    if (result.error) throw new Error(`Could not run ffmpeg: ${result.error.message}`);
    if (result.status !== 0) throw new Error(`ffmpeg exited with status ${result.status}`);
    console.log(`Encoded video: ${videoFile}`);
  } else if (audioFile) {
    console.log('Frames rendered. Add --video=output.mp4 to mux them with the supplied audio using ffmpeg.');
  }
  console.log(`Done: ${endFrame - startFrame} frames written to ${outDir}`);
} catch (error) {
  console.error(`Export failed: ${error.message}`);
  process.exitCode = 1;
} finally {
  if (browser) await browser.close();
}
