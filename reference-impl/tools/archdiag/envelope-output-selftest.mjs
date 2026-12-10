#!/usr/bin/env node
// tools/archdiag/envelope-output-selftest.mjs — two-sided control for the envelope's recorded output path
// (feedback tool:archdiag, 2026-11-27/28: a page built inside a land worktree records the worktree path,
// and the later main-tree rebuild left it because the "unchanged" check ignored `output`).
// Asserts on the VALUE the defect changes: the `output` string stored in the envelope.
// Usage: node tools/archdiag/envelope-output-selftest.mjs   (exit 0 = pass, 2 = a case failed)

import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { writeEnvelope, envelopePath } from './envelope.mjs';

const fails = [];
const ok = (cond, msg) => { console.log(`${cond ? 'ok  ' : 'FAIL'} ${msg}`); if (!cond) fails.push(msg); };
const norm = (p) => path.resolve(p).replace(/\\/g, '/');

const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'archview-out-'));
try {
  const rootA = path.join(dir, 'worktree-A');
  const rootB = path.join(dir, 'main-B');
  fs.mkdirSync(rootA); fs.mkdirSync(rootB);
  const good = { covers: { subsystems: ['sa'] }, verifiedAt: '2026-10-01' };
  const outA = path.join(rootA, 'Fx Audit F1.html');
  const outB = path.join(rootB, 'Fx Audit F1.html');
  const read = (o) => JSON.parse(fs.readFileSync(envelopePath(o), 'utf8'));

  // the page's own folder differs, so the two roots hold two envelope files; the real case is the SAME
  // envelope file seen from two build locations, so build A, then move the envelope to B's folder
  // (a land merge brings the committed file there) and rebuild from B with identical content.
  let r = writeEnvelope({ outPath: outA, decl: good, changed: true, title: 'fx' });
  ok(r.written && read(outA).output === norm(outA), `build under root A records A (${read(outA).output})`);
  fs.copyFileSync(envelopePath(outA), envelopePath(outB));
  ok(read(outB).output === norm(outA), `precondition: the carried-over envelope still names A (${read(outB).output})`);

  r = writeEnvelope({ outPath: outB, decl: good, changed: false, title: 'fx' });
  const gotB = read(outB).output;
  ok(r.written === true, `rebuild under root B with identical content is a write, not a no-op (written ${r.written}, reason ${r.reason})`);
  ok(gotB === norm(outB), `record names B after the rebuild (got ${gotB}, want ${norm(outB)})`);

  // negative control: a rebuild at the SAME output path with identical content stays a byte-identical no-op (M1)
  const before = fs.readFileSync(envelopePath(outB), 'utf8');
  r = writeEnvelope({ outPath: outB, decl: good, changed: false, title: 'fx', now: new Date(Date.now() + 9e6) });
  ok(!r.written && fs.readFileSync(envelopePath(outB), 'utf8') === before, 'same content + same output path -> byte-identical no-op');

  // refresh without a declaration (decl null) also corrects the path
  fs.copyFileSync(envelopePath(outA), envelopePath(outB));
  r = writeEnvelope({ outPath: outB, decl: null, changed: false });
  ok(read(outB).output === norm(outB), `decl-less refresh from root B also records B (got ${read(outB).output})`);

  // literal oracle: the stored string is forward-slash and independent of the `norm` expression above.
  // On win32 the input mixes both separators; the expected text is built from the known temp folder string.
  const sub = path.join(dir, 'sub');
  fs.mkdirSync(sub);
  const mixedIn = process.platform === 'win32' ? dir + '\\sub/Fx Audit F1.html' : dir + '/sub/Fx Audit F1.html';
  const mixedWant = dir.replace(/\\/g, '/') + '/sub/Fx Audit F1.html';
  writeEnvelope({ outPath: mixedIn, decl: good, changed: true, title: 'fx' });
  const gotMixed = read(path.join(sub, 'Fx Audit F1.html')).output;
  ok(gotMixed === mixedWant, `mixed-separator outPath is stored as the literal forward-slash path (got ${gotMixed}, want ${mixedWant})`);
  ok(!gotMixed.includes('\\'), 'stored output holds no backslash');

  // case: win32 treats C:\X and c:\x as one place, POSIX does not (m1.mjs norm, system-hmi is_copy)
  const outBcase = path.join(rootB.toUpperCase(), path.basename(outB));
  if (process.platform === 'win32') {
    const keptB = fs.readFileSync(envelopePath(outB), 'utf8');
    r = writeEnvelope({ outPath: outBcase, decl: good, changed: false, title: 'fx', now: new Date(Date.now() + 9e6) });
    ok(r.written === false && fs.readFileSync(envelopePath(outB), 'utf8') === keptB,
      `win32: a case-only difference in the output path is a byte-identical no-op (written ${r.written}, reason ${r.reason})`);
    ok(read(outB).output === norm(outB), `win32: the stored value keeps its original spelling (got ${read(outB).output})`);
  } else {
    fs.mkdirSync(path.dirname(outBcase), { recursive: true });
    fs.copyFileSync(envelopePath(outB), envelopePath(outBcase));
    r = writeEnvelope({ outPath: outBcase, decl: good, changed: false, title: 'fx' });
    ok(r.written === true && read(outBcase).output === norm(outBcase),
      `posix: a case-only difference is a different place and is rewritten (written ${r.written}, got ${read(outBcase).output})`);
  }
} finally {
  fs.rmSync(dir, { recursive: true, force: true });
}
if (fails.length) { console.log('SELFTEST FAIL\n- ' + fails.join('\n- ')); process.exit(2); }
console.log('SELFTEST PASS (envelope-output-selftest.mjs)');
