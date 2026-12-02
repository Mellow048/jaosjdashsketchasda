#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { validateStoryboard } from '../js/storyboard_schema.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const files = process.argv.slice(2).map(file => path.resolve(process.cwd(), file));
if (files.length === 0) {
  console.error('Usage: node scripts/validate_storyboard.mjs <storyboard.json> [...storyboard.json]');
  process.exit(2);
}
let failed = false;
for (const file of files) {
  let spec;
  try {
    spec = JSON.parse(fs.readFileSync(file, 'utf8'));
  } catch (error) {
    console.error(`FAIL ${path.relative(root, file)}: ${error.message}`);
    failed = true;
    continue;
  }
  const { errors, warnings, summary } = validateStoryboard(spec);
  for (const warning of warnings) console.warn(`WARN ${path.relative(root, file)}: ${warning}`);
  if (errors.length) {
    for (const error of errors) console.error(`ERROR ${path.relative(root, file)}: ${error}`);
    failed = true;
  } else {
    console.log(`OK ${path.relative(root, file)} · ${summary.beats} beats · ${summary.duration}s · ${summary.totalFrames} frames @ ${summary.fps}fps`);
  }
}
if (failed) process.exitCode = 1;
