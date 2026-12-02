/**
 * Deterministic Headless Playwright Exporter (Full OR Chunked/Matrix Mode)
 * Usage:
 *   node playwright_export_example.mjs --aspect=9:16 --storyboard=storyboards/watch_stopped_bullet.json --audio=audio/narration.mp3
 *   node playwright_export_example.mjs --aspect=9:16 --storyboard=storyboards/watch_stopped_bullet.json --chunk=0 --chunks=6 --outDir=./frames_out
 */
import { chromium } from 'playwright';
import fs from 'fs';
import path from 'path';

const args = Object.fromEntries(
  process.argv.slice(2).map((a) => {
    const idx = a.indexOf('=');
    if (idx === -1) return [a.replace(/^--/, ''), 'true'];
    return [a.slice(0, idx).replace(/^--/, ''), a.slice(idx + 1)];
  })
);

const ASPECT = args.aspect || '9:16';
const WIDTH = ASPECT === '16:9' ? 1920 : 1080;
const HEIGHT = ASPECT === '16:9' ? 1080 : 1920;
const STORYBOARD_FILE = args.storyboard || null;
const AUDIO_FILE = args.audio || null;
const OUT_DIR = path.resolve(args.outDir || './frames_out');

fs.mkdirSync(OUT_DIR, { recursive: true });

const browser = await chromium.launch({
  headless: true,
  args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader']
});
const page = await browser.newPage({ viewport: { width: WIDTH, height: HEIGHT } });
await page.goto('file://' + path.resolve('./index.html'), { waitUntil: 'load' });

await page.waitForFunction(() => window.Engine && window.Engine.isReady());
await page.evaluate(() => window.Engine.init({ headless: true }));

if (STORYBOARD_FILE && fs.existsSync(STORYBOARD_FILE)) {
  const sbJson = JSON.parse(fs.readFileSync(STORYBOARD_FILE, 'utf-8'));
  const loaded = await page.evaluate((sb) => window.Engine.loadStoryboard(sb), sbJson);
  if (!loaded) {
    throw new Error(`Failed to load storyboard: ${STORYBOARD_FILE}`);
  }
  console.log(`Loaded declarative storyboard: ${STORYBOARD_FILE}`);
}

const meta = await page.evaluate(() => window.Engine.getMetadata());
let startFrame = args.startFrame !== undefined ? Math.max(0, Number(args.startFrame)) : 0;
let endFrame = args.endFrame !== undefined ? Math.min(meta.totalFrames, Number(args.endFrame)) : meta.totalFrames;

if (args.chunk !== undefined && args.chunks !== undefined) {
  const chunkIdx = Number(args.chunk);
  const totalChunks = Math.max(1, Number(args.chunks));
  const perChunk = Math.ceil(meta.totalFrames / totalChunks);
  startFrame = Math.min(meta.totalFrames, chunkIdx * perChunk);
  endFrame = Math.min(meta.totalFrames, (chunkIdx + 1) * perChunk);
}

console.log(
  `Rendering frames [${startFrame}, ${endFrame}) of ${meta.totalFrames} @ ${meta.fps}fps (${WIDTH}x${HEIGHT})...`
);

for (let f = startFrame; f < endFrame; f++) {
  await page.evaluate((n) => window.Engine.seekToFrame(n), f);
  const framePath = path.join(OUT_DIR, `frame_${String(f).padStart(5, '0')}.png`);
  await page.screenshot({ path: framePath });
}

await browser.close();
console.log(`Done! Rendered ${Math.max(0, endFrame - startFrame)} frames to ${OUT_DIR}.`);
if (AUDIO_FILE) {
  console.log(
    `ffmpeg -y -framerate ${meta.fps} -i frames_out/frame_%05d.png -i "${AUDIO_FILE}" -c:v libx264 -pix_fmt yuv420p -c:a aac -shortest final_short.mp4`
  );
}
