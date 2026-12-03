#!/usr/bin/env node
// Measured storyboard audit — no browser needed.
//   node scripts/audit_storyboard.mjs storyboards/hallway_door.json [--plan] [--json]
//   node scripts/audit_storyboard.mjs --all            (every storyboards/*.json + example_zelva_storyboard.json)
//   node scripts/audit_storyboard.mjs --all --v1       (also gate legacy v1 specs, for a migration)
// Exit code 1 when a gated storyboard has a banned violation or does not compile, so CI and agents
// cannot ship a failing short. Legacy v1 specs (no "version": 2) are rendered by the v1 path: they are
// audited for information only and never fail the gate unless --v1 is given.
import fs from 'node:fs';
import path from 'node:path';
import { ROOT, loadCompiler, readJson } from './load_engine.mjs';

const args = process.argv.slice(2);
const flags = new Set(args.filter(a => a.startsWith('--')));
const files = args.filter(a => !a.startsWith('--'));
const C = loadCompiler();

function auditFile(file) {
  const name = path.basename(file);
  let spec;
  try {
    spec = readJson(file);
  } catch (e) {
    console.log(`${name}\n[ERROR] cannot read storyboard: ${e.message}\n`);
    return { ok: false, error: true, legacy: false };
  }
  const legacy = Number(spec.version) !== 2;
  try {
    const M = C.compile(spec);
    const rep = C.audit(M);
    if (flags.has('--plan')) console.log(C.plan(M).join('\n') + '\n');
    if (flags.has('--json')) console.log(JSON.stringify(rep, null, 2));
    else {
      if (legacy) console.log(`${name}\nlegacy v1 spec (no "version": 2) — rendered by the v1 path; this v2 audit is advisory only${flags.has('--v1') ? ' and IS gated (--v1)' : ''}.`);
      else console.log(name);
      console.log(C.formatReport(rep) + '\n');
    }
    return { ok: rep.ok, error: false, legacy, rep };
  } catch (e) {
    // a storyboard that does not compile must never pass silently
    console.log(`${name}\n[ERROR] ${e.message}\n${(e.stack || '').split('\n').slice(1, 4).join('\n')}\n`);
    return { ok: false, error: true, legacy };
  }
}

let failed = false;
const gate = r => { if (r.error || (!r.legacy || flags.has('--v1')) && !r.ok) failed = true; };
if (flags.has('--all')) {
  const dir = path.join(ROOT, 'storyboards');
  const list = fs.existsSync(dir) ? fs.readdirSync(dir).filter(f => f.endsWith('.json')).sort().map(f => path.join(dir, f)) : [];
  const ex = path.join(ROOT, 'example_zelva_storyboard.json');
  if (fs.existsSync(ex)) list.push(ex);
  const sig = {};
  list.forEach(f => {
    let spec = null;
    try { spec = readJson(f); } catch (e) { /* reported by auditFile */ }
    const s = spec && spec.idea && spec.idea.signature;
    if (s) {
      if (sig[s]) console.log(`[TEMPLATE_REUSE] "${path.basename(f)}" reuses the signature "${s}" from ${path.basename(sig[s])}.\n`);
      else sig[s] = f;
    }
    gate(auditFile(f));
  });
} else {
  if (!files.length) { console.error('usage: audit_storyboard.mjs <storyboard.json> [--plan] [--json] | --all [--v1]'); process.exit(2); }
  files.forEach(f => gate(auditFile(f)));
}
process.exit(failed ? 1 : 0);
