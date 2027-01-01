#!/usr/bin/env node
// tools/archdiag/m1-selftest.mjs — which build scripts m1.mjs finds (outside review A6, 2026-12-24).
// A temp tree holds five scripts; the asserted value is the plan `m1 --list` prints, never "it ran".
// Usage: node m1-selftest.mjs   (exit 0 = all pass, 2 = a case failed)
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const T = fs.mkdtempSync(path.join(os.tmpdir(), 'm1-st-'));
let bad = 0;
const ok = (name, pass, got) => { if (!pass) bad++; console.log(`${pass ? 'ok  ' : 'FAIL'} ${name}${pass ? '' : ' — ' + got}`); };
try {
  const tools = path.join(T, 'tools', 'archdiag'), dir = path.join(T, 'view-pages', 'diagram-authoring');
  fs.mkdirSync(tools, { recursive: true });
  for (const f of ['m1.mjs', 'js-scan.mjs']) fs.copyFileSync(path.join(HERE, f), path.join(tools, f));
  const list = () => { const r = spawnSync(process.execPath, [path.join(tools, 'm1.mjs'), '--list'], { encoding: 'utf8' }); return { ...r, all: r.stdout + r.stderr }; };
  let r = list();
  ok('no view-pages folder: a sentence and exit 2, not a stack trace', r.status === 2 && /no folder to check/.test(r.all) && !/ENOENT|    at /.test(r.all), r.all);
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, 'plain.build.mjs'), "import { build } from '../../tools/archdiag/index.mjs';\n");
  fs.writeFileSync(path.join(dir, 'joined.build.mjs'), "const AD = path.join(HERE, '..', '..', 'tools', 'archdiag');\nawait import(pathToFileURL(path.join(AD, 'index.mjs')).href);\n");
  fs.writeFileSync(path.join(dir, 'prefix.build.mjs'), "const LIB = 'C:/x/tools/archdiag/';\nawait import(pathToFileURL(LIB + 'route.mjs').href);\n");
  fs.writeFileSync(path.join(dir, 'glob.build.mjs'), "// sources: mods/*/hooks\nimport { build } from '../../tools/archdiag/index.mjs';\nconst x = s.replace(/\\*/g, '');\n");
  fs.writeFileSync(path.join(dir, 'other.build.mjs'), "// not an archdiag page\nimport fs from 'node:fs';\n");
  r = list();
  const planned = (n) => new RegExp(`^ {4}${n}\\.build\\.mjs$`, 'm').test(r.stdout);
  for (const n of ['plain', 'joined', 'prefix', 'glob']) ok(`${n}: the script is in the plan`, planned(n), r.all);
  ok('a script that never names archdiag is not run, and is named', !planned('other') && /WARN not run[^\n]*other\.build\.mjs/.test(r.stdout), r.all);
  // a full run asks git which receipts are dirty; git's own trace records the argv it was given
  const trace = path.join(T, 'trace.json');
  spawnSync(process.execPath, [path.join(tools, 'm1.mjs')], { encoding: 'utf8', env: { ...process.env, GIT_TRACE2_EVENT: trace } });
  const st = (fs.existsSync(trace) ? fs.readFileSync(trace, 'utf8').split('\n').filter(Boolean) : [])
    .map((l) => JSON.parse(l)).filter((e) => e.event === 'start' && e.argv.includes('status'));
  ok('git status is asked without optional locks', st.length > 0 && st.every((e) => e.argv.includes('--no-optional-locks')), JSON.stringify(st.map((e) => e.argv)));
} finally { fs.rmSync(T, { recursive: true, force: true }); }
console.log(bad ? `m1 selftest: ${bad} FAILED` : 'm1 selftest: PASS');
process.exit(bad ? 2 : 0);
