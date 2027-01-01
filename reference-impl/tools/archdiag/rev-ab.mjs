#!/usr/bin/env node
// tools/archdiag/rev-ab.mjs — router revision A/B kit (MAINTENANCE.md "Router revisions").
//
// Why: M1 proves issued pages keep their bytes (they pin their rev); it cannot
// show what a NEW router rev does to the drawings. Rev 4 (2026-11-07) shipped a
// side effect (the rev-3 title-anchor guard read `rev !== 3`) that only this
// comparison caught: 7 views moved with nothing in the new rules to explain it.
//
// What it does: every archdiag build M1 knows (same folder discovery: m1.mjs
// --list) whose route() calls can be rewritten is rebuilt twice, every route()
// forced to --old and to --new, into copies beside the original (builds import
// relatively). Then, per view:
//   * metrics: crossings, length, bends, warnings by code, changed edge ids;
//   * explained-change check: each edge the new rev moves must carry one of
//     --codes in the OLD render (direct) or sit in a view that has such an edge
//     (ripple). Anything else is UNEXPLAINED: a side effect of the rev bump.
//     It rules on whether a move is explained, never on better/worse (that is
//     a blind review or the owner's look);
//   * overlay PNG per changed view: old-only ink red, new-only ink blue, the
//     rest faded grey (computed in a canvas, no alpha channel needed). An
//     unchanged view comes out blank.
// A build is compared only when the rewrite is complete, and its folder is left as it was: rev-copy.mjs makes,
// runs and cleans up the copies (outside review A1/A7, 2026-12-24). A build that is not compared is listed as excluded
// with its reason; a file that changed for any other reason is named in a WARN and nothing of it is lost.
//
// Usage:
//   node tools/archdiag/rev-ab.mjs --old 3 --new 4 --out <dir> [--codes L16,L17] [--no-overlay]
//   node tools/archdiag/rev-ab.mjs --selftest
// Exit: 0 every move explained; 1 some UNEXPLAINED; 2 a page not put back / bad args /
// selftest fail; 3 nothing measured. A build that fails at either rev, or whose
// copy cannot be made safely, is listed as excluded and does not change the exit code.

import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { clearanceWarnings, viewsFromHtml } from './clearance.mjs';
import { cjkW } from './emit.mjs';
import { prepare, holdFolder, isOwn, runCopy } from './rev-copy.mjs';
export { forceRev, renamePage, holdFolder, putBack } from './rev-copy.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const PW = path.resolve(HERE, '..', 'ui-shot', 'node_modules', 'playwright', 'index.mjs');
const TAG = '_revab-';

// ---------- pure parts (selftest covers these) ----------
const segs = (p) => p.slice(1).map((q, i) => [p[i], q]);
const cross = (s, t) => {
  const sv = s[0][0] === s[1][0], tv = t[0][0] === t[1][0];
  if (sv === tv) return false;
  const [v, h] = sv ? [s, t] : [t, s];
  const inn = (a, b, c) => c > Math.min(a, b) && c < Math.max(a, b);
  return inn(h[0][0], h[1][0], v[0][0]) && inn(v[0][1], v[1][1], h[0][1]);
};
export function metrics(v) {
  let crossings = 0, length = 0, bends = 0;
  v.edges.forEach((e, i) => {
    length += segs(e.pts).reduce((t, [a, b]) => t + Math.abs(b[0] - a[0]) + Math.abs(b[1] - a[1]), 0);
    bends += Math.max(0, e.pts.length - 2);
    for (const f of v.edges.slice(i + 1)) for (const s of segs(e.pts)) for (const t of segs(f.pts)) if (cross(s, t)) crossings++;
  });
  const warn = {};
  for (const w of clearanceWarnings(v)) warn[w.code] = (warn[w.code] || 0) + 1;
  return { crossings, length: Math.round(length), bends, warn };
}
// old/new: views of one id. Returns [{edge, kind}] for every moved edge.
export function explain(oldV, newV, codes) {
  const flagged = new Set(clearanceWarnings(oldV).filter((w) => codes.includes(w.code))
    .map((w) => (w.message.match(/^\S+ (\S+) \(/) || [])[1]).filter(Boolean));
  const out = [];
  for (const e of oldV.edges) {
    const o = newV.edges.find((q) => q.id === e.id);
    if (o && JSON.stringify(o.pts) === JSON.stringify(e.pts)) continue;
    out.push({ edge: e.id, kind: flagged.has(e.id) ? 'direct' : flagged.size ? 'ripple' : 'UNEXPLAINED', flagged: [...flagged] });
  }
  return out;
}
function selftest() {
  const box = (id, x, y) => ({ id, x, y, w: 80, h: 40 });
  const nodes = [box('A', 0, 0), box('B', 400, 0), box('C', 0, 200), box('D', 400, 200)];
  const grp = { id: 'G', x: -20, y: -40, w: 520, h: 100, title: 'g', role: 'group' };
  const base = { id: 'v', nodes, containers: [grp] };
  const straight = { id: 'e1', from: 'A', to: 'B', pts: [[80, 20], [400, 20]] };
  const outside = { id: 'e1', from: 'A', to: 'B', pts: [[40, 0], [40, -200], [440, -200], [440, 0]] }; // leaves its own group
  const cd = { id: 'e2', from: 'C', to: 'D', pts: [[80, 220], [400, 220]] };
  const cd2 = { id: 'e2', from: 'C', to: 'D', pts: [[40, 240], [40, 300], [440, 300], [440, 240]] };
  const cases = [
    ['moved edge flagged in old -> direct', explain({ ...base, edges: [outside, cd] }, { ...base, edges: [straight, cd] }, ['L16']), (r) => r.length === 1 && r[0].kind === 'direct'],
    ['other edge moved in a flagged view -> ripple', explain({ ...base, edges: [outside, cd] }, { ...base, edges: [straight, cd2] }, ['L16']), (r) => r.find((x) => x.edge === 'e2')?.kind === 'ripple'],
    ['move in a view with no flagged edge -> UNEXPLAINED', explain({ ...base, edges: [straight, cd] }, { ...base, edges: [straight, cd2] }, ['L16']), (r) => r.length === 1 && r[0].kind === 'UNEXPLAINED'],
    ['nothing moved -> empty', explain({ ...base, edges: [straight, cd] }, { ...base, edges: [straight, cd] }, ['L16']), (r) => r.length === 0],
    ['metrics counts one crossing', metrics({ ...base, containers: [], edges: [{ id: 'h', from: 'A', to: 'B', pts: [[0, 100], [300, 100]] }, { id: 'v', from: 'C', to: 'D', pts: [[150, 0], [150, 200]] }] }), (r) => r.crossings === 1 && r.bends === 0],
  ];
  let bad = 0;
  for (const [name, got, ok] of cases) { const pass = ok(got); if (!pass) bad++; console.log(`${pass ? 'ok  ' : 'FAIL'} ${name}${pass ? '' : ' ' + JSON.stringify(got)}`); }
  console.log(`rev-ab selftest: ${cases.length - bad}/${cases.length}`);
  process.exit(bad ? 2 : 0);
}

// ---------- harness ----------
function arg(name, dflt) { const i = process.argv.indexOf(name); return i > 0 ? process.argv[i + 1] : dflt; }

function plan() {
  const r = spawnSync(process.execPath, [path.join(HERE, 'm1.mjs'), '--list'], { encoding: 'utf8' });
  const out = []; let dir = null;
  for (const l of r.stdout.split('\n')) {
    const d = l.match(/^ {2}(\S.*)$/), b = l.match(/^ {4}(\S+\.build\.mjs)$/);
    if (d && !b) dir = d[1].trim();
    else if (b && dir && !b[1].startsWith('_')) out.push({ dir, build: b[1] });
  }
  return out;
}

async function shoot(browser, html, view) {
  const p = await browser.newPage({ viewport: { width: 1800, height: 1200 } });
  await p.goto(pathToFileURL(html).href);
  const ok = await p.evaluate((view) => {
    const svg = document.querySelector(`svg.dia[data-view="${view}"]`);
    if (!svg) return false;
    for (let n = svg; n && n !== document.body; n = n.parentElement) { n.hidden = false; if (n.tagName !== 'svg' && getComputedStyle(n).display === 'none') n.style.display = 'block'; }
    return true;
  }, view);
  const buf = ok ? await p.locator(`svg.dia[data-view="${view}"]`).screenshot() : null;
  await p.close();
  return buf;
}
async function overlay(browser, a, b) {
  const p = await browser.newPage();
  const url = await p.evaluate(async ([a, b]) => {
    const load = (s) => new Promise((ok) => { const i = new Image(); i.onload = () => ok(i); i.src = 'data:image/png;base64,' + s; });
    const [ia, ib] = await Promise.all([load(a), load(b)]);
    const w = Math.max(ia.width, ib.width), h = Math.max(ia.height, ib.height);
    const px = (img) => { const c = new OffscreenCanvas(w, h), x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, w, h); x.drawImage(img, 0, 0); return x.getImageData(0, 0, w, h).data; };
    const A = px(ia), B = px(ib);
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    const x = c.getContext('2d'), o = x.createImageData(w, h);
    for (let i = 0; i < A.length; i += 4) {
      const la = (A[i] + A[i + 1] + A[i + 2]) / 3, lb = (B[i] + B[i + 1] + B[i + 2]) / 3;
      let rgb;
      if (lb - la > 40) rgb = [220, 40, 40];        // darker in old only
      else if (la - lb > 40) rgb = [30, 90, 230];   // darker in new only
      else rgb = [0, 1, 2].map((k) => Math.round(B[i + k] * 0.25 + 255 * 0.75));
      o.data.set([...rgb, 255], i);
    }
    x.putImageData(o, 0, 0);
    return c.toDataURL('image/png');
  }, [a.toString('base64'), b.toString('base64')]);
  await p.close();
  return Buffer.from(url.split(',')[1], 'base64');
}

async function main() {
  if (process.argv.includes('--selftest')) return selftest();
  const oldR = +arg('--old'), newR = +arg('--new'), outDir = arg('--out');
  const codes = (arg('--codes', 'L16,L17')).split(',');
  if (!oldR || !newR || !outDir) { console.log('rev-ab FAIL need --old N --new N --out <dir> (see header)'); process.exit(2); }
  fs.mkdirSync(path.join(outDir, 'overlay'), { recursive: true });
  const runs = [], excluded = [], notes = [], holds = new Map();
  for (const { dir, build } of plan()) {
    const src = fs.readFileSync(path.join(dir, build), 'utf8');
    const name = build.slice(0, -'.build.mjs'.length);
    const html = {};
    for (const R of [oldR, newR]) {
      const tag = `${TAG}${name}-r${R}`, at = `${name} at rev ${R}`;
      const job = prepare(src, name, R, tag);
      if (job.none) break; // draws no routed line: nothing to compare
      if (job.excluded) { excluded.push(`${name} (${job.excluded})`); break; }
      const held = holdFolder(dir, holds.get(dir));
      holds.set(dir, held);
      const locked = [...held].filter(([rel, h]) => h.err && isOwn(rel, name, held)).map(([rel, h]) => `${rel}: ${h.err}`);
      if (locked.length) { excluded.push(`${name} (not run, its own files could not be held first: ${locked.join(', ')})`); break; }
      const r = runCopy({ dir, name, tag, body: job.body, outDir, held });
      if (r.others.length) notes.push(`${at}: changed while the copy ran and left as they are (another program, or the copy?): ${r.others.join(', ')}; their bytes from before are in ${r.spare}`);
      if (r.added.length) notes.push(`${at}: new files left in ${dir}: ${r.added.join(', ')}`);
      if (r.bad.length || r.moveErrors.length) {
        console.log(`rev-ab ABORT: ${dir}/${build} at rev ${R}`);
        if (r.bad.length) console.log(`  written over and NOT put back (restore these by hand): ${r.bad.join(', ')}`);
        if (r.moveErrors.length) console.log(`  copies left in the folder: ${r.moveErrors.join(', ')}`);
        if (r.spare) console.log(`  what the copy wrote is kept in ${r.spare}`);
        process.exit(2);
      }
      if (r.hit.length) notes.push(`${at}: wrote over ${r.hit.join(', ')}; put back and read again, bytes equal; what it wrote is in ${r.spare}`);
      const real = r.hit.filter((f) => f === `${name}.html` || f === `archview-${name}.snapshot.json`);
      const why = `${r.stderr}${r.stdout}`.split('\n').map((l) => l.trim()).filter((l) => /error|fail/i.test(l)).pop() || '';
      const no = real.length ? `the copy wrote over the real ${real.join(', ')}; put back`
        : r.status !== 0 ? `exit ${r.status}${why ? ' — ' + why.slice(0, 160) : ''}`
          : !r.page ? `the copy ran but wrote no page of its own name in ${dir}: look for where it wrote` : '';
      if (no) { excluded.push(`${name} (rev ${R}: ${no})`); break; }
      html[R] = r.page;
    }
    if (html[oldR] && html[newR]) runs.push({ dir, name, html });
  }
  for (const x of notes) console.log(`rev-ab WARN ${x}`);
  if (!runs.length) { for (const x of excluded) console.log(`  excluded: ${x}`); console.log('rev-ab: nothing measured'); process.exit(3); }
  const report = []; let unexplained = 0;
  // overlays need playwright (this machine: tools/ui-shot; elsewhere set ARCHDIAG_PLAYWRIGHT
  // to its index.mjs); without it the run measures and checks, and says overlays were skipped
  const pw = process.env.ARCHDIAG_PLAYWRIGHT || PW;
  let browser = null;
  if (!process.argv.includes('--no-overlay')) {
    if (fs.existsSync(pw)) {
      const { chromium } = await import(pathToFileURL(pw).href);
      // the installed Chrome first: same choice and reason as hooks/_lib/page_browser.py
      browser = await chromium.launch({ channel: 'chrome' }).catch((e) => {
        console.error(`rev-ab: installed Chrome did not start (${String(e).split('\n')[0]}); using Playwright's bundled browser`);
        return chromium.launch();
      });
    }
    else console.log(`rev-ab: overlays skipped — playwright not found at ${pw} (set ARCHDIAG_PLAYWRIGHT, or pass --no-overlay)`);
  }
  for (const { name, html } of runs) {
    const A = viewsFromHtml(fs.readFileSync(html[oldR], 'utf8'), cjkW).filter((v) => v.nodes.length);
    const B = viewsFromHtml(fs.readFileSync(html[newR], 'utf8'), cjkW).filter((v) => v.nodes.length);
    for (const a of A) {
      const b = B.find((x) => x.id === a.id);
      if (!b) continue;
      const moves = explain(a, b, codes);
      unexplained += moves.filter((m) => m.kind === 'UNEXPLAINED').length;
      const row = { page: name, view: a.id, edges: a.edges.length, moves, old: metrics(a), new: metrics(b) };
      if (moves.length && browser) {
        const [sa, sb] = [await shoot(browser, html[oldR], a.id), await shoot(browser, html[newR], a.id)];
        if (sa && sb) { const f = path.join(outDir, 'overlay', `${name}--${a.id}.png`); fs.writeFileSync(f, await overlay(browser, sa, sb)); row.overlay = f; }
      }
      report.push(row);
    }
  }
  if (browser) await browser.close();
  fs.writeFileSync(path.join(outDir, 'rev-ab.json'), JSON.stringify({ old: oldR, new: newR, codes, excluded, notes, report }, null, 1));
  const sum = (k, f) => report.reduce((s, r) => s + f(r[k]), 0);
  const w = (m) => Object.values(m.warn).reduce((a, b) => a + b, 0);
  const changed = report.filter((r) => r.moves.length);
  console.log(`rev-ab rev ${oldR} -> ${newR}: ${report.length} views, ${changed.length} changed, ${sum('moves', (m) => m.length)} of ${report.reduce((s, r) => s + r.edges, 0)} edges moved`);
  for (const k of ['crossings', 'length', 'bends']) console.log(`  ${k}: ${sum('old', (m) => m[k])} -> ${sum('new', (m) => m[k])}`);
  console.log(`  warnings: ${sum('old', w)} -> ${sum('new', w)}`);
  for (const r of changed) for (const m of r.moves) console.log(`  ${r.page}/${r.view} ${m.edge}: ${m.kind}`);
  for (const x of excluded) console.log(`  excluded: ${x}`);
  console.log(`rev-ab: UNEXPLAINED ${unexplained}; report ${path.join(outDir, 'rev-ab.json')}`);
  process.exit(unexplained ? 1 : 0);
}
// importable: the A/B run starts only when this file is the program
if (process.argv[1] && path.resolve(process.argv[1]) === path.resolve(fileURLToPath(import.meta.url))) await main();
