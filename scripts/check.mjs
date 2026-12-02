#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const targets = [
  ...fs.readdirSync(path.join(root, 'js')).filter(name => name.endsWith('.js') || name.endsWith('.mjs')).map(name => path.join(root, 'js', name)),
  path.join(root, 'playwright_export_example.mjs'),
  path.join(root, 'scripts', 'validate_storyboard.mjs')
];
let failed = false;
for (const target of targets) {
  const result = spawnSync(process.execPath, ['--check', target], { encoding: 'utf8' });
  if (result.status !== 0) {
    failed = true;
    process.stderr.write(`${path.relative(root, target)}\n${result.stderr || result.stdout}`);
  }
}
if (failed) process.exit(1);
console.log(`Syntax OK: ${targets.length} JavaScript files checked`);
