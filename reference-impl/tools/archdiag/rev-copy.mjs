#!/usr/bin/env node
// tools/archdiag/rev-copy.mjs — run a build script as a copy forced to one router rev, and leave its folder as it was.
//
// rev-ab.mjs compares two such copies. Everything that can hurt an accepted page is here:
//   * prepare(): the copy runs only when every route() call takes the forced rev and the page name in the
//     script was replaced by the copy's own name (a half-forced copy would report "0 changed", a half-renamed
//     one would write over the accepted page; outside review A1/A7);
//   * runCopy(): the bytes of the whole build folder are held in memory first. Afterwards, whether the copy
//     succeeded, failed or threw, a changed file that is named after the build (page, archview envelope, side
//     files, its -inputs folder) is written back and read again to prove it. Any other changed file is left as
//     it is and named: the copy's writes cannot be told from another session saving its own work, so writing it
//     back could destroy that work. In both cases the bytes that would be gone are kept under
//     --out/overwritten-*/. New files without the copy's tag are named too.
// Git is not involved: a folder below the git root, a non-ASCII name, an untracked file and an uncommitted edit
// are all put back the same way. A variable the script reads with a default (`process.env.X || …`) is taken out
// of the copy's environment, so an output path set there cannot lead the copy out of the folder.
//
// Usage: node rev-copy.mjs --selftest   (exit 0 = all pass, 2 = a case failed)

import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { envelopePath } from './envelope.mjs';
import { scan, codeOnly, withoutComments, CODE, OPEN } from './js-scan.mjs';

const CALL = /(?<![\w.$]|function\s)route\s*\(/g;

/** Rewrite every route(x) / route(x, { ... }) so its options end in `rev: R`. `n` = calls rewritten, `total` =
 *  calls in the script; n < total means some call kept its own rev (nested braces, options in a variable, a call
 *  inside the first argument). A `route(` in a comment or a string is neither counted nor rewritten. */
export function forceRev(src, R) {
  const kind = scan(src);
  const text = src.replace(/(?<![\w.$]|function\s)route\(\s*([^,(){}]+?)\s*(?:,\s*\{([^{}]*)\}\s*,?\s*)?\)/g, (m, a, o = '', at) => {
    if (kind[at] !== CODE) return m;
    const opts = o.replace(/,?\s*rev:\s*\d+\s*/g, ' ').trim().replace(/^,\s*|\s*,$/g, '');
    return `route(${a}, { ${opts ? opts + ', ' : ''}rev: ${R} })`;
  });
  const after = scan(text);
  let n = 0;
  for (const m of text.matchAll(new RegExp(`(?<![\\w.$]|function\\s)route\\([^(){}]*\\{[^{}]*(rev: ${R} \\}\\))`, 'g'))) {
    // the rev itself must be code: behind a `//` note in the options it would do nothing
    if (after[m.index] === CODE && after[m.index + m[0].length - m[1].length] === CODE) n++;
  }
  return { text, n, total: (codeOnly(src).match(CALL) || []).length };
}

/** The copy must write a page of its own name. `n` = places where the script names its page and the name was
 *  replaced: the whole of a string, never a comment or a link inside a longer text. */
export function renamePage(src, name, tag) {
  let n = 0;
  const kind = scan(src);
  const text = src.replace(/(['"`])((?:\$\{STEM\})|[^'"`$\n]*?)\.html\1|(?<![\w.$])STEM\s*\+\s*(['"`])\.html\3/g, (m, q, stem, q2, at) => {
    const own = q2 ? kind[at] === CODE : kind[at] === OPEN && (stem === '${STEM}' || stem === name);
    if (!own) return m;
    n++;
    return `${q || q2}${tag}.html${q || q2}`;
  });
  return { text, n };
}

/** What to do with one build at one rev: {none} = draws no routed line, {excluded: why}, or {body} to run. */
export function prepare(src, name, R, tag) {
  const { text, n, total } = forceRev(src, R);
  if (!total) {
    return /\bimport\s*\{[^}]*\broute\b[^}]*\}/.test(codeOnly(src))
      ? { excluded: 'it imports route() and no route( call was found: an unused import, or called under another name' } : { none: true };
  }
  if (n < total) return { excluded: `rev set on ${n} of ${total} route() calls: write them as route(x, { … }) with no nested braces` };
  const page = renamePage(text, name, tag);
  if (!page.n) return { excluded: `its page name '${name}.html' is not written in the script, so a copy would write over the real page` };
  return { body: page.text };
}

// ---------- the build folder's bytes, held while a copy runs ----------
const SKIP_DIRS = new Set(['node_modules', '.git']);

/** Map relative path -> {mtimeMs, size, buf} or {err}. `prev` spares re-reading files whose stat did not move.
 *  A file whose stat moves while it is read is being written: read again, after three tries marked {err}. */
export function holdFolder(dir, prev = new Map()) {
  const out = new Map();
  const read = (p, old) => {
    for (let k = 0; k < 3; k++) {
      const st = fs.statSync(p);
      if (old && old.buf && old.mtimeMs === st.mtimeMs && old.size === st.size) return old;
      const buf = fs.readFileSync(p), st2 = fs.statSync(p);
      if (st2.mtimeMs === st.mtimeMs && st2.size === st.size && buf.length === st.size) return { mtimeMs: st.mtimeMs, size: st.size, buf };
    }
    return { err: 'still being written' };
  };
  const walk = (d) => {
    for (const e of fs.readdirSync(d, { withFileTypes: true })) {
      const p = path.join(d, e.name), rel = path.relative(dir, p);
      if (e.isDirectory()) { if (!SKIP_DIRS.has(e.name)) walk(p); continue; }
      if (!e.isFile()) continue;
      try { out.set(rel, read(p, prev.get(rel))); } catch (x) { if (x.code !== 'ENOENT') out.set(rel, { err: x.code || x.message }); }
    }
  };
  walk(dir);
  return out;
}

const named = (rel, name) => rel.split(/[\\/]/).some((part) => [name, `archview-${name}`]
  .some((s) => part === s || (part.startsWith(s) && /[.-]/.test(part[s.length]))));
/** Is this file an output named after the build: `x.html`, `x.matrix.json`, `x-inputs/…`, `archview-x.snapshot.json`?
 *  Not a build script, and not a file of a longer build name in the folder (`x-owner-view`): no copy of `x` writes those. */
export const isOwn = (rel, name, held) => !rel.endsWith('.build.mjs') && named(rel, name)
  && ![...held.keys()].some((f) => { const b = path.basename(f).replace(/\.build\.mjs$/, '');
    return b !== path.basename(f) && b !== name && named(b, name) && named(rel, b); });

/** Write back every held file of this build whose bytes moved; name the rest. `keep(rel, buf)` stores bytes that
 *  would otherwise be gone. One file's error never stops the next file. Returns {hit, bad, others, added}: put
 *  back; still different (read again to know); changed but not named after this build; new. */
export function putBack(dir, held, name, keep = () => {}) {
  const hit = [], bad = [], others = [], added = [];
  for (const [rel, h] of held) {
    if (!h.buf) continue;
    const p = path.join(dir, rel);
    let cur = null;
    try {
      const st = fs.statSync(p);
      if (st.mtimeMs === h.mtimeMs && st.size === h.size) continue;
      cur = fs.readFileSync(p);
    } catch { /* gone or unreadable: changed */ }
    if (cur && cur.equals(h.buf)) continue;
    const own = isOwn(rel, name, held);
    try { if (!own) keep(rel, h.buf); else if (cur) keep(rel, cur); } catch { /* the restore matters more than the spare copy */ }
    if (!own) { others.push(rel); continue; }
    hit.push(rel);
    try { fs.mkdirSync(path.dirname(p), { recursive: true }); fs.writeFileSync(p, h.buf); } catch { /* judged by the read below */ }
    let same = false;
    try { same = fs.readFileSync(p).equals(h.buf); } catch { /* unreadable = not back */ }
    if (!same) bad.push(rel);
  }
  try { for (const rel of holdFolder(dir, held).keys()) if (!held.has(rel)) added.push(rel); } catch { /* names only */ }
  return { hit, bad, others, added };
}

/** Run one copy and leave the folder as it was.
 *  Returns {status, stderr, stdout, page, spare, moveErrors, hit, bad, others, added}. */
export function runCopy({ dir, name, tag, body, outDir, held }) {
  const script = path.join(dir, tag + '.build.mjs');
  const env = { ...process.env };
  for (const m of withoutComments(body).matchAll(/process\.env\.(\w+)\s*(?:\|\||\?\?)/g)) delete env[m[1]];
  let r = { status: null, stderr: '', stdout: '' }, spare = null, back;
  const moveErrors = [];
  const keep = (rel, buf) => {
    spare = spare || fs.mkdtempSync(path.join(outDir, 'overwritten-'));
    const p = path.join(spare, rel);
    fs.mkdirSync(path.dirname(p), { recursive: true });
    fs.writeFileSync(p, buf);
  };
  try {
    fs.writeFileSync(script, body);
    r = spawnSync(process.execPath, [path.basename(script)], { cwd: dir, encoding: 'utf8', env });
  } finally {
    // the envelope's name is a slug of the page's (no leading `_`), so it does not contain the tag
    const env0 = path.basename(envelopePath(path.join(dir, tag + '.html')));
    // copy + unlink, not rename: a build folder may sit on another drive than --out
    for (const f of fs.readdirSync(dir)) {
      if (held.has(f) || !(f.includes(tag) || f === env0)) continue;
      try { fs.copyFileSync(path.join(dir, f), path.join(outDir, f)); fs.unlinkSync(path.join(dir, f)); } catch (e) { moveErrors.push(`${f} (${e.code || e.message})`); }
    }
    back = putBack(dir, held, name, keep);
  }
  const page = path.join(outDir, tag + '.html');
  return { status: r.status, stderr: r.stderr || '', stdout: r.stdout || '', page: fs.existsSync(page) ? page : null, spare, moveErrors, ...back };
}

function selftest() {
  const q = '`';
  const cases = [
    ['scan: a glob in a string opens no comment; a slash in a class ends no regular expression', codeOnly("a('x/**/*.md'); b(/[/*]/g); c = d / e; /* gone */ f(`t ${g('}')} /* text */`);"),
      (r) => /^a\( +\); b\( +\); c = d \/ e; +f\( +g\( +\) +\);$/.test(r)],
    ['forceRev replaces a pinned rev', forceRev('route(v, { grid: 8, rev: 1 });', 4), (r) => r.n === 1 && r.text === 'route(v, { grid: 8, rev: 4 });'],
    ['forceRev appends to an unpinned call with other options', forceRev("route(views[i], { provider: 'channel', grid: 8 })", 3), (r) => r.n === 1 && r.text === "route(views[i], { provider: 'channel', grid: 8, rev: 3 })"],
    ['forceRev takes route(x), no space after the comma, a trailing comma', forceRev('route(v); route(v,{grid:8}); route(v, {\n  grid: 8,\n});', 4),
      (r) => r.n === 3 && r.total === 3 && r.text === 'route(v, { rev: 4 }); route(v, { grid:8, rev: 4 }); route(v, { grid: 8, rev: 4 });'],
    ['forceRev counts a call it cannot rewrite', forceRev('route(v, { grid: 8 }); route(w, { grid: 8, ports: { A: 1 } }); route(u, opts); route(f(v), { grid: 8 });', 4), (r) => r.n === 1 && r.total === 4],
    ['forceRev: a note, a method and a definition are not calls', forceRev('// route(v) is called below\n/* route(w) */ const u = "https://x/route"; app.route(v); function route(a) {}\nroute(v, { rev: 1 });', 4), (r) => r.n === 1 && r.total === 1],
    ['forceRev: globs in strings around the call do not hide it', forceRev("const a = 'ops/**';\nroute(v, { rev: 1 });\nconst b = 'x/**/*.md', c = /\\*/g;", 4), (r) => r.n === 1 && r.total === 1 && /route\(v, \{ rev: 4 \}\)/.test(r.text)],
    ['forceRev: a call written inside a string is text', forceRev(`const s = 'pts come from route()', t = 'route(view)'; const u = ${q}n \${route(v)} route(w)${q};`, 4),
      (r) => r.n === 1 && r.total === 1 && r.text.includes("'route(view)'") && r.text.includes(` route(w)${q}`)],
    ['forceRev: a rev that lands behind a // note does not count', forceRev('route(v, { grid: 8 // note\n});', 4), (r) => r.n === 0 && r.total === 1],
    ['renamePage: every way the scripts write the name', ["'p.html'", '"p.html"', '`p.html`', '`${STEM}.html`', "STEM + '.html'"].map((s) => renamePage(`const OUT = path.join(D, ${s});`, 'p', 'T')),
      (r) => r.every((x) => x.n === 1 && /T\.html/.test(x.text) && !/STEM|[^\w]p\.html/.test(x.text))],
    ['renamePage: another page or a computed name is not this page', renamePage("const a = 'other.html', b = name + '.html', c = `${x}.html`;", 'p', 'T'), (r) => r.n === 0 && !/T\.html/.test(r.text)],
    ['renamePage: a comment, or a link inside a longer text, is not the page', renamePage(`// 'p.html'\nconst t = ${q}<a href="p.html">x</a>${q};`, 'p', 'T'), (r) => r.n === 0 && !/T\.html/.test(r.text)],
    ['prepare: a complete rewrite is run', prepare("import { route } from './r.mjs';\nroute(v); w('p.html');", 'p', 4, 'T'), (r) => /route\(v, \{ rev: 4 \}\); w\('T\.html'\)/.test(r.body || '')],
    ['prepare: half a rewrite, a missing page name and an unseen call are excluded; no route() is passed over',
      ["route(v); route(u, opts); w('p.html');", "route(v); w(n + '.html');", "import { route as r } from './r.mjs'; r(v); w('p.html');", "w('p.html');"].map((x) => prepare(x, 'p', 4, 'T')),
      (r) => /1 of 2/.test(r[0].excluded) && /page name/.test(r[1].excluded) && /no route\( call/.test(r[2].excluded) && r[3].none === true && r.every((x) => !x.body)],
    ['runCopy: own files come back, a foreign file stays and is named, the output variable is dropped, new files are named', (() => {
      const d = fs.mkdtempSync(path.join(os.tmpdir(), 'revab-hold-')), out = fs.mkdtempSync(path.join(os.tmpdir(), 'revab-out-'));
      const far = path.join(out, 'far.html'), had = process.env.REVAB_ST_OUT;
      try {
        const files = { '架構.html': 'accepted', 'archview-架構.snapshot.json': '{}', '架構-inputs/x.json': 'in', '架構.gone.json': 'g', '架構2.html': 'neighbour',
          '架構-owner-view.html': 'v', '架構-owner-view.build.mjs': 'b', '架構.build.mjs': 'b', 'other.html': 'o', 'same.html': 's' };
        fs.mkdirSync(path.join(d, '架構-inputs'));
        for (const [f, b] of Object.entries(files)) fs.writeFileSync(path.join(d, f), b);
        const body = `import fs from 'node:fs';
const W = (f, b) => fs.writeFileSync(f, b);
W(process.env.REVAB_ST_OUT || '_revab-架構-r3.html', 'page'); W(${JSON.stringify(path.basename(envelopePath(path.join(d, '_revab-架構-r3.html'))))}, '{}');
for (const f of ['架構.html', 'archview-架構.snapshot.json', '架構-inputs/x.json', '架構2.html', 'other.html', '架構-owner-view.html', '架構.build.mjs']) W(f, 'overwritten');
W('same.html', 's'); W('new.json', 'n'); fs.unlinkSync('架構.gone.json'); process.exit(3);`;
        process.env.REVAB_ST_OUT = far;
        const r = runCopy({ dir: d, name: '架構', tag: '_revab-架構-r3', body, outDir: out, held: holdFolder(d) });
        const now = Object.fromEntries([...holdFolder(d)].map(([f, h]) => [f.replace(/\\/g, '/'), String(h.buf)]));
        const spare = (f) => fs.readFileSync(path.join(r.spare, f), 'utf8');
        return { r, now, far: fs.existsSync(far), files, spares: [spare('架構.html'), spare('other.html')] };
      } finally {
        if (had === undefined) delete process.env.REVAB_ST_OUT; else process.env.REVAB_ST_OUT = had;
        for (const x of [d, out]) fs.rmSync(x, { recursive: true, force: true });
      }
    })(), ({ r, now, far, files, spares }) => {
      const own = Object.keys(files).filter((f) => !/^(架構2|架構-owner|架構\.build|other|same)/.test(f));
      return own.every((f) => now[f] === files[f]) && r.hit.length === 4 && !r.bad.length && r.status === 3 && r.page && !far
        && r.others.slice().sort().join() === 'other.html,架構-owner-view.html,架構.build.mjs,架構2.html' && now['other.html'] === 'overwritten' && r.added.join() === 'new.json'
        && !Object.keys(now).some((f) => /revab/.test(f)) && spares.join() === 'overwritten,o';
    }],
  ];
  let bad = 0;
  for (const [name, got, ok] of cases) { const pass = ok(got); if (!pass) bad++; console.log(`${pass ? 'ok  ' : 'FAIL'} ${name}${pass ? '' : ' ' + JSON.stringify(got)}`); }
  console.log(`rev-copy selftest: ${cases.length - bad}/${cases.length}`);
  process.exit(bad ? 2 : 0);
}
if (process.argv[1] && path.resolve(process.argv[1]) === path.resolve(fileURLToPath(import.meta.url))) {
  if (process.argv.includes('--selftest')) selftest();
  console.log('rev-copy: a library for rev-ab.mjs; run it with --selftest'); process.exit(2);
}
