// tools/archdiag/envelope.mjs — the archview profile of snapshot-envelope/1.
// An audit view declares which subsystems/projects it covers and when its
// content was last VERIFIED. Its readers are this library (rebuild check m1.mjs, page
// succession) and a session about to change the system; no status is collected from it.
// Contract: tools/system-hmi/SNAPSHOT-ENVELOPE.md §4 (archview profile).
//
// Why verifiedAt and not ran_at: rebuilding a page (a library receipt
// regression rebuilt every page on 2026-10-19) proves nothing about whether
// the drawing still matches the system, so a reader goes by verified_at.
//
// Why no rewrite when nothing changed: M1 receipt regression re-runs every
// build and must leave the tree clean. An unchanged page with an unchanged
// declaration leaves its envelope byte-identical (ran_at is informational).

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { validateAnchorDecl } from './anchors.mjs';

export const ENVELOPE = 'snapshot-envelope/1';
export const PROFILE = 'archview/1';
export const DEFAULT_MAX_VERIFY_AGE_DAYS = 60;   // initial value, proposal 2026-10-21 §4 (B2 calibrates)
const RUNGS = ['R0', 'R1', 'R2'];
const SLUG = /^[a-z0-9][a-z0-9-]*$/;
const AWARE = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2}(\.\d+)?)?(Z|[+-]\d{2}:\d{2})$/;
const DAY = /^\d{4}-\d{2}-\d{2}$/;

// The audit view set's version has ONE copy: the `audit-view-set: N` line of
// representation-models.md. A page records the version its coverage
// declaration was checked against (archview.viewSet); older or absent is a note at
// build until the declaration is re-run.
export const VIEW_SET_FILE = path.resolve(path.dirname(fileURLToPath(import.meta.url)),
  '../../skills/diagram-authoring/references/representation-models.md');
const VIEW_SET_LINE = /^audit-view-set:\s*(\d+)\s*$/m;

/** Current view-set version, or null when the defining file cannot be read. */
export function currentViewSet(file = VIEW_SET_FILE) {
  try {
    const m = VIEW_SET_LINE.exec(fs.readFileSync(file, 'utf8'));
    return m ? Number(m[1]) : null;
  } catch { return null; }
}

/** A warning line when a stored block's view_set is behind `current`; null when current or unknown. */
export function viewSetNotice(av, current = currentViewSet()) {
  if (!current || !av) return null;
  const v = av.view_set;
  if (Number.isInteger(v) && v >= current) return null;
  // A note, not a warning (user ruling 2026-11-15): a newer view set alone is no reason to re-verify a
  // view whose system has not changed; re-declare when the page is next re-verified for its own sake.
  return `archview note view-set: coverage declared against view set ${Number.isInteger(v) ? v : '1 (unrecorded)'}, `
    + `current is ${current} — when this view is next re-verified, re-run the coverage declaration `
    + `(SKILL.md "Coverage declaration") and pass archview.viewSet: ${current}.`;
}

export function viewId(outPath) {
  const base = path.basename(outPath).replace(/\.html?$/i, '').toLowerCase().replace(/[^a-z0-9-]+/g, '-');
  return 'archview-' + base.replace(/^-+|-+$/g, '');
}

export function envelopePath(outPath) {
  return path.join(path.dirname(path.resolve(outPath)), viewId(outPath) + '.snapshot.json');
}

// A bare date means local midnight +08:00 (this machine); stored aware.
function awareStamp(s) {
  if (DAY.test(s)) return s + 'T00:00:00+08:00';
  return s;
}

// 2026-13-45 matches DAY; a round trip through Date.UTC tells a real date from a shaped one
function realDate(ymd) {
  const [y, m, d] = ymd.split('-').map(Number);
  const t = new Date(Date.UTC(y, m - 1, d));
  return t.getUTCFullYear() === y && t.getUTCMonth() === m - 1 && t.getUTCDate() === d;
}

/** Determinable shape checks on a declaration; returns a list of problems. */
export function validateDeclaration(d) {
  const p = [];
  if (!d || typeof d !== 'object') return ['archview must be an object or false'];
  const c = d.covers;
  if (!c || typeof c !== 'object') p.push('archview.covers must be {subsystems:[], projects:[], partial:[]}');
  else {
    // external (2026-11-15, user ruling): an outside system audited for study (not ours, not in the
    // core tree); system-hmi lists it and judges neither its coverage nor its age.
    for (const k of ['subsystems', 'projects', 'partial', 'external']) {
      if (c[k] !== undefined && !(Array.isArray(c[k]) && c[k].every((x) => typeof x === 'string' && x)))
        p.push(`archview.covers.${k} must be a list of non-empty strings`);
    }
    const named = [...(c.subsystems || []), ...(c.projects || [])];
    if (!named.length && !(c.external || []).length && !d.retired) p.push('archview.covers names nothing (a view that covers nothing is not an archview)');
    for (const x of c.partial || []) if (!named.includes(x)) p.push(`archview.covers.partial names ${x}, which covers does not list`);
    for (const k of Object.keys(c)) if (!['subsystems', 'projects', 'partial', 'external'].includes(k)) p.push(`archview.covers.${k} is not a known key`);
  }
  if (typeof d.verifiedAt !== 'string' || !(DAY.test(d.verifiedAt) || AWARE.test(d.verifiedAt)))
    p.push('archview.verifiedAt must be YYYY-MM-DD or an aware ISO-8601 stamp');
  else if (!realDate(d.verifiedAt.slice(0, 10))) p.push(`archview.verifiedAt ${d.verifiedAt} is not a calendar date`);
  if (d.rung !== undefined && !RUNGS.includes(d.rung)) p.push(`archview.rung must be one of ${RUNGS.join('/')}`);
  if (d.maxVerifyAgeDays !== undefined && !(Number.isFinite(d.maxVerifyAgeDays) && d.maxVerifyAgeDays > 0))
    p.push('archview.maxVerifyAgeDays must be a positive number');
  if (d.title !== undefined && (typeof d.title !== 'string' || !d.title)) p.push('archview.title must be a non-empty string');
  if (d.anchors !== undefined) p.push(...validateAnchorDecl(d.anchors));
  // supersedes (2026-11-28): the SUCCESSOR's build names the older views it replaces; markSuperseded()
  // writes `superseded_by` into their envelopes. The fact is not stored in this page's own envelope.
  if (d.supersedes !== undefined && !(Array.isArray(d.supersedes) && d.supersedes.length
      && d.supersedes.every((x) => typeof x === 'string' && SLUG.test(x))))
    p.push('archview.supersedes must be a non-empty list of envelope ids ([a-z0-9-], e.g. archview-<page>)');
  // scope (2026-11-28): the repo paths this view describes; kept for the reader: count the files changed
  // there since verified_at (info only).
  if (d.scope !== undefined) {
    const s = d.scope;
    if (!s || typeof s !== 'object' || Array.isArray(s)) p.push('archview.scope must be {repo, paths}');
    else {
      if (typeof s.repo !== 'string' || !path.isAbsolute(s.repo)) p.push('archview.scope.repo must be an absolute path');
      if (!(Array.isArray(s.paths) && s.paths.length && s.paths.every((x) => typeof x === 'string' && x && !path.isAbsolute(x))))
        p.push('archview.scope.paths must be a non-empty list of repo-relative paths');
      for (const k of Object.keys(s)) if (!['repo', 'paths'].includes(k)) p.push(`archview.scope.${k} is not a known key`);
    }
  }
  if (d.viewSet !== undefined) {
    const cur = currentViewSet();
    if (!(Number.isInteger(d.viewSet) && d.viewSet >= 1)) p.push('archview.viewSet must be a positive integer');
    else if (cur && d.viewSet > cur) p.push(`archview.viewSet ${d.viewSet} does not exist (current view set is ${cur})`);
  }
  return p;
}

// `anchors` (B-10, anchors.mjs) is present only when the build declared a pin,
// so every envelope written before 2026-10-23 keeps its bytes (M1).
function block(d, anchors) {
  const c = d.covers || {};
  return {
    profile: PROFILE,
    covers: { subsystems: [...(c.subsystems || [])], projects: [...(c.projects || [])], partial: [...(c.partial || [])],
      ...((c.external || []).length ? { external: [...c.external] } : {}) },
    verified_at: awareStamp(d.verifiedAt),
    rung: d.rung || 'R2',
    max_verify_age_s: Math.round((d.maxVerifyAgeDays || DEFAULT_MAX_VERIFY_AGE_DAYS) * 86400),
    ...(anchors ? { anchors } : {}),
    ...(d.viewSet !== undefined ? { view_set: d.viewSet } : {}),
    ...(d.scope !== undefined ? { scope: { repo: d.scope.repo.replace(/\\/g, '/'), paths: [...d.scope.paths] } } : {}),
  };
}

function writeJsonAtomic(ep, env) {
  const tmp = ep + '.tmp';
  fs.writeFileSync(tmp, JSON.stringify(env, null, 2) + '\n', 'utf8');
  fs.renameSync(tmp, ep);
}

/**
 * Write `superseded_by: <successor view id>` into the envelopes of the views a successor replaces
 * (archview.supersedes in the successor's build, 2026-11-28). The older envelopes sit beside the
 * successor's page; an id with no envelope there, a self reference, a view that is already
 * superseded by another one, or a cycle is a declaration defect and throws before anything is written.
 * Idempotent: an envelope that already carries the same value is left byte-identical (M1 no-op).
 * Returns [{id, written}]. `checkSuperseded` is the same validation without writing: build() runs it
 * BEFORE the page is written, so a defective declaration throws on a clean tree.
 */
export function checkSuperseded({ outPath, supersedes }) {
  const by = viewId(outPath);
  const dir = path.dirname(path.resolve(outPath));
  const own = readJson(path.join(dir, by + '.snapshot.json'));
  const plan = [];
  const seen = new Set();   // a duplicate id is one envelope: planned, written and reported once
  for (const id of supersedes) {
    if (typeof id !== 'string' || !SLUG.test(id)) throw new Error(`ARCHVIEW FAILED: archview.supersedes entry ${JSON.stringify(id)} is not an envelope id ([a-z0-9-])`);
    if (seen.has(id)) continue;
    seen.add(id);
    if (id === by) throw new Error(`ARCHVIEW FAILED: ${by} lists itself in archview.supersedes`);
    const ep = path.join(dir, id + '.snapshot.json');
    const env = readJson(ep);
    if (!env) throw new Error(`ARCHVIEW FAILED: archview.supersedes names ${id}, but ${ep} is missing or unreadable`);
    if (!env.archview || env.archview.profile !== PROFILE) throw new Error(`ARCHVIEW FAILED: ${ep} carries no ${PROFILE} block`);
    if (env.superseded_by && env.superseded_by !== by)
      throw new Error(`ARCHVIEW FAILED: ${id} is already superseded by ${env.superseded_by}; ${by} cannot also supersede it`);
    if (own && own.superseded_by === id) throw new Error(`ARCHVIEW FAILED: ${by} and ${id} supersede each other`);
    plan.push({ id, ep, env });
  }
  return { by, plan };
}

export function markSuperseded({ outPath, supersedes }) {
  const { by, plan } = checkSuperseded({ outPath, supersedes });
  const out = [];
  for (const { id, ep, env } of plan) {
    if (env.superseded_by === by) { out.push({ id, written: false }); continue; }
    const next = {};
    for (const [k, v] of Object.entries(env)) { if (k === 'archview') next.superseded_by = by; next[k] = v; }
    writeJsonAtomic(ep, next);
    out.push({ id, written: true });
  }
  return out;
}

/**
 * Remove a stale `superseded_by` (G7, 2026-11-28): every envelope in THIS build's folder whose
 * `superseded_by` equals this build's view id and whose id is not in the build's current `supersedes`
 * list loses that one key (the build no longer claims to replace it). An envelope naming another
 * successor, a file that is not a readable archview-*.snapshot.json, and anything in a sub-folder is
 * never touched. Same bytes discipline as markSuperseded (JSON.stringify(obj, null, 2) + '\n', only the
 * key removed); nothing is written when there is nothing to remove (M1 no-op). Returns [{id}] removed.
 */
export function clearSuperseded({ outPath, supersedes = [] }) {
  const by = viewId(outPath);
  const dir = path.dirname(path.resolve(outPath));
  const keep = new Set(supersedes);
  const removed = [];
  let names;
  try { names = fs.readdirSync(dir).sort(); } catch { return removed; }
  for (const name of names) {
    const m = /^(archview-[a-z0-9-]+)\.snapshot\.json$/.exec(name);
    if (!m || m[1] === by || keep.has(m[1])) continue;
    const ep = path.join(dir, name);
    const env = readJson(ep);
    if (!env || typeof env !== 'object' || env.superseded_by !== by) continue;
    const next = {};
    for (const [k, v] of Object.entries(env)) if (k !== 'superseded_by') next[k] = v;
    writeJsonAtomic(ep, next);
    removed.push({ id: m[1] });
  }
  return removed;
}

function readJson(p) {
  try { return JSON.parse(fs.readFileSync(p, 'utf8')); } catch { return null; }
}

/**
 * Two page names can reduce to one envelope id (`a_b.html` / `a b.html`, or any two all-CJK names):
 * the second build silently took over the first page's record (outside review A2, 2026-12-24). Another page
 * that still sits in the folder owns the envelope -> throw. The other page gone = a rename, and this
 * page takes the record over. build() calls this before it writes the page.
 */
export function checkOwner(outPath) {
  const ep = envelopePath(outPath);
  const prev = readJson(ep);
  const owner = prev && typeof prev.output === 'string' ? path.basename(prev.output.replace(/\\/g, '/')) : null;
  const me = path.basename(outPath);
  if (owner && owner.toLowerCase() !== me.toLowerCase() && fs.existsSync(path.join(path.dirname(ep), owner)))
    throw new Error(`ARCHVIEW FAILED: ${me} and ${owner} both use the envelope ${path.basename(ep)}, so one would erase the other's record; `
      + 'give one of the pages a name that differs in a-z, 0-9 or "-"');
}

/**
 * Write (or keep) the archview envelope beside outPath.
 *  decl      — the declaration ({covers, verifiedAt, rung?, maxVerifyAgeDays?, title?, retired?}),
 *              or null to refresh an existing envelope's declaration as-is.
 *  changed   — whether the page bytes changed in this run.
 *  producer  — {tool, carrier}; remedy — one command that re-runs the producer.
 * Returns {path, written: bool, reason}.
 */
export function writeEnvelope({ outPath, decl, changed, title, producer, remedy, anchors, now = new Date() }) {
  const ep = envelopePath(outPath);
  const prev = readJson(ep);
  if (!decl && !prev) return { path: ep, written: false, reason: 'undeclared' };
  checkOwner(outPath);
  let av;
  let retired;
  let ttl;
  // superseded_by is written by the SUCCESSOR's build (markSuperseded), never by this page's own build;
  // a rewrite of this envelope must not drop it
  const supersededBy = prev && typeof prev.superseded_by === 'string' && prev.superseded_by ? prev.superseded_by : undefined;
  if (decl) {
    const problems = validateDeclaration(decl);
    if (problems.length) throw new Error('ARCHVIEW FAILED:\n- ' + problems.join('\n- '));
    av = block(decl, anchors);
    retired = decl.retired === true ? true : undefined;
    ttl = decl.title || title;
  } else {
    if (!prev.archview || prev.archview.profile !== PROFILE)
      throw new Error(`ARCHVIEW FAILED: ${ep} exists but carries no ${PROFILE} block; pass archview:{...} to rebuild it`);
    av = prev.archview;
    retired = prev.retired;
    ttl = prev.title;
  }
  const externalOnly = !(av.covers?.subsystems || []).length && !(av.covers?.projects || []).length;
  const notice = retired || externalOnly ? null : viewSetNotice(av);
  // the recorded output path is part of "unchanged": a page first built in a land worktree and rebuilt from
  // the main checkout has identical content but a different path, and must be rewritten (feedback tool:archdiag)
  const output = path.resolve(outPath).replace(/\\/g, '/');
  // Windows treats `C:\X` and `c:\x` as one place (m1.mjs `norm`, system-hmi envelopes.is_copy), so a case
  // difference alone must not rewrite the envelope; the stored value keeps the spelling it was written with.
  // POSIX paths are case-sensitive and are compared as written.
  const pathKey = (p) => (process.platform === 'win32' ? p.toLowerCase() : p);
  const same = prev && JSON.stringify(prev.archview) === JSON.stringify(av) && prev.retired === retired && prev.title === ttl
    && typeof prev.output === 'string' && pathKey(prev.output) === pathKey(output);
  if (same && !changed) return { path: ep, written: false, reason: 'unchanged', notice };
  const stamp = now.toISOString().replace(/\.\d{3}Z$/, 'Z');
  const env = {
    envelope: ENVELOPE,
    view: viewId(outPath),
    title: ttl,
    output,
    producer: producer || { tool: 'tools/archdiag build()', carrier: 'manual' },
    ran_at: stamp,
    result: changed ? 'written' : 'unchanged',
    last_success_at: stamp,
    data_cut_at: av.verified_at,
    fingerprint: 'none',
    max_age_s: null,
    ...(remedy ? { remedy } : {}),
    ...(retired ? { retired: true } : {}),
    ...(supersededBy ? { superseded_by: supersededBy } : {}),
    archview: av,
  };
  if (!SLUG.test(env.view)) throw new Error(`ARCHVIEW FAILED: view id ${env.view} is not a slug`);
  writeJsonAtomic(ep, env);
  return { path: ep, written: true, reason: decl ? 'declared' : 'refreshed', notice };
}

// `node envelope.mjs --selftest` — two-sided controls over a temp folder;
// run by tools/system-hmi/controls.py (archview envelope writer selftest).
async function selftest() {
  const os = await import('node:os');
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'archview-st-'));
  const out = path.join(dir, 'Fx Audit F1.html');
  const fails = [];
  const ok = (cond, msg) => { if (!cond) fails.push(msg); };
  const good = { covers: { subsystems: ['sa'] }, verifiedAt: '2026-10-01' };
  try {
    ok(viewId(out) === 'archview-fx-audit-f1', `viewId slug: ${viewId(out)}`);
    ok(validateDeclaration(good).length === 0, 'good declaration validates');
    for (const [bad, needle] of [[{ covers: {}, verifiedAt: '2026-10-01' }, 'names nothing'],
      [{ covers: { subsystems: ['sa'] }, verifiedAt: '2026-10-01T00:00:00' }, 'verifiedAt'],
      [{ covers: { subsystems: ['sa'], partial: ['sb'] }, verifiedAt: '2026-10-01' }, 'partial'],
      [{ covers: { subsystems: ['sa'], other: [] }, verifiedAt: '2026-10-01' }, 'not a known key'],
      [{ covers: { subsystems: ['sa'] }, verifiedAt: '2026-10-01', rung: 'R9' }, 'rung']])
      ok(validateDeclaration(bad).some((p) => p.includes(needle)), `bad declaration must name "${needle}"`);
    let r = writeEnvelope({ outPath: out, decl: null, changed: true });
    ok(!r.written && r.reason === 'undeclared', 'no declaration + no envelope -> nothing written');
    r = writeEnvelope({ outPath: out, decl: good, changed: true, title: 'fx' });
    ok(r.written, 'first declared write');
    const first = fs.readFileSync(r.path, 'utf8');
    const env = JSON.parse(first);
    ok(!('watched_by' in env) && env.max_age_s === null && env.archview.verified_at === '2026-10-01T00:00:00+08:00',
      'envelope names no watcher and stores an aware verified_at');
    r = writeEnvelope({ outPath: out, decl: good, changed: false, title: 'fx', now: new Date(Date.now() + 9e6) });
    ok(!r.written && fs.readFileSync(r.path, 'utf8') === first, 'same page + same declaration -> byte-identical (M1 no-op)');
    r = writeEnvelope({ outPath: out, decl: null, changed: true, now: new Date(Date.now() + 9e6) });
    const refreshed = JSON.parse(fs.readFileSync(r.path, 'utf8'));
    ok(r.written && JSON.stringify(refreshed.archview) === JSON.stringify(env.archview) && refreshed.ran_at !== env.ran_at,
      'rebuild without a declaration keeps the declaration and refreshes the run record');
    r = writeEnvelope({ outPath: out, decl: { ...good, verifiedAt: '2026-10-20' }, changed: false, title: 'fx' });
    ok(r.written && JSON.parse(fs.readFileSync(r.path, 'utf8')).archview.verified_at.startsWith('2026-10-20'),
      'a new verifiedAt rewrites the envelope (re-verification is recorded)');
    let threw = false;
    try { writeEnvelope({ outPath: out, decl: { covers: {} , verifiedAt: 'x' }, changed: true }); } catch { threw = true; }
    ok(threw, 'malformed declaration throws before writing');
    // view-set versioning (2026-11-06; a note, not a warn, since 2026-11-15): positive controls note, negative stays silent
    const cur = currentViewSet();
    ok(Number.isInteger(cur) && cur >= 2, `representation-models.md carries audit-view-set >= 2 (read ${cur})`);
    const vsFile = path.join(dir, 'vs.md');
    fs.writeFileSync(vsFile, 'x\n\naudit-view-set: 7\n', 'utf8');
    ok(currentViewSet(vsFile) === 7 && currentViewSet(path.join(dir, 'none.md')) === null, 'version line parsed; unreadable -> null');
    ok(viewSetNotice({ profile: PROFILE }, 2) !== null, 'positive control: no view_set recorded -> note');
    ok(viewSetNotice({ view_set: 1 }, 2) !== null, 'positive control: older view_set -> note');
    ok(viewSetNotice({ view_set: 2 }, 2) === null, 'negative control: current view_set -> silent');
    ok(viewSetNotice({}, null) === null, 'unknown current set -> no claim');
    ok(validateDeclaration({ ...good, viewSet: cur + 50 }).some((p) => p.includes('does not exist')), 'future viewSet is a declaration defect');
    ok(validateDeclaration({ ...good, viewSet: 0 }).some((p) => p.includes('positive integer')), 'viewSet 0 rejected');
    const out2 = path.join(dir, 'vs audit.html');
    r = writeEnvelope({ outPath: out2, decl: good, changed: true, title: 'fx' });
    ok(!('view_set' in JSON.parse(fs.readFileSync(r.path, 'utf8')).archview) && r.notice, 'no viewSet -> no key (M1 bytes) and a notice');
    r = writeEnvelope({ outPath: out2, decl: { ...good, viewSet: cur }, changed: false, title: 'fx' });
    ok(r.written && JSON.parse(fs.readFileSync(r.path, 'utf8')).archview.view_set === cur && r.notice === null,
      're-declared at the current set -> stored and silent');
    // external scope (2026-11-15): an outside system validates, is stored, and gets no view-set notice
    const ext = { covers: { external: ['outside-sys'] }, verifiedAt: '2026-10-01' };
    ok(validateDeclaration(ext).length === 0, 'external-only declaration validates');
    ok(validateDeclaration({ covers: { external: [''] }, verifiedAt: '2026-10-01' }).some((p) => p.includes('non-empty')),
      'empty external name rejected');
    r = writeEnvelope({ outPath: path.join(dir, 'ext audit.html'), decl: ext, changed: true, title: 'fx' });
    const extEnv = JSON.parse(fs.readFileSync(r.path, 'utf8'));
    ok(r.written && extEnv.archview.covers.external[0] === 'outside-sys' && r.notice === null,
      'external stored, no view-set notice');
    r = writeEnvelope({ outPath: path.join(dir, 'empty ext.html'), decl: { covers: { subsystems: ['sa'], external: [] }, verifiedAt: '2026-10-01' }, changed: true, title: 'fx' });
    ok(!('external' in env.archview.covers) && !('external' in JSON.parse(fs.readFileSync(r.path, 'utf8')).archview.covers),
      'no or empty external -> no key (M1 bytes)');
    // supersedes / scope (2026-11-28): declaration shape, and the older envelopes written FROM the successor's build
    for (const [bad, needle] of [[{ supersedes: [] }, 'supersedes'], [{ supersedes: ['Not A Slug'] }, 'supersedes'],
      [{ scope: { repo: 'rel/dir', paths: ['a'] } }, 'scope.repo'], [{ scope: { repo: os.tmpdir(), paths: [] } }, 'scope.paths'],
      [{ scope: { repo: os.tmpdir(), paths: ['/abs'] } }, 'scope.paths'], [{ scope: { repo: os.tmpdir(), paths: ['a'], x: 1 } }, 'not a known key']])
      ok(validateDeclaration({ ...good, ...bad }).some((p) => p.includes(needle)), `bad declaration must name "${needle}"`);
    ok(validateDeclaration({ ...good, supersedes: ['archview-old-a'], scope: { repo: os.tmpdir(), paths: ['a'] } }).length === 0,
      'good supersedes + scope validate');
    const dirS = path.join(dir, 'sup');
    fs.mkdirSync(dirS);
    const succ = path.join(dirS, 'new.html');
    for (const n of ['old-a', 'old-b', 'new'])
      writeEnvelope({ outPath: path.join(dirS, n + '.html'), decl: good, changed: true, title: n });
    const bytesOf = (n) => fs.readFileSync(path.join(dirS, `archview-${n}.snapshot.json`), 'utf8');
    const newBytes = bytesOf('new');
    let res = markSuperseded({ outPath: succ, supersedes: ['archview-old-a', 'archview-old-b'] });
    const envA = JSON.parse(bytesOf('old-a'));
    ok(res.every((x) => x.written) && envA.superseded_by === 'archview-new' && !('superseded_by' in JSON.parse(bytesOf('new'))),
      'markSuperseded writes superseded_by into the older envelopes, not into the successor');
    ok(Object.keys(envA).indexOf('superseded_by') === Object.keys(envA).indexOf('archview') - 1, 'superseded_by sits just before archview');
    ok(bytesOf('new') === newBytes, 'the successor envelope bytes are untouched');
    const once = bytesOf('old-a');
    res = markSuperseded({ outPath: succ, supersedes: ['archview-old-a'] });
    ok(!res[0].written && bytesOf('old-a') === once, 'a second run leaves the older envelope byte-identical (M1 no-op)');
    writeEnvelope({ outPath: path.join(dirS, 'old-a.html'), decl: null, changed: true, now: new Date(Date.now() + 9e6) });
    ok(JSON.parse(bytesOf('old-a')).superseded_by === 'archview-new', 'the older page rebuilding itself keeps superseded_by');
    for (const [list, needle] of [[['archview-ghost'], 'missing or unreadable'], [['archview-new'], 'lists itself']])
      { let t = ''; try { markSuperseded({ outPath: succ, supersedes: list }); } catch (e) { t = e.message; }
        ok(t.includes(needle), `supersedes ${list} must throw "${needle}"`); }
    let t2 = '';
    try { markSuperseded({ outPath: path.join(dirS, 'other.html'), supersedes: ['archview-old-a'] }); } catch (e) { t2 = e.message; }
    ok(t2.includes('already superseded'), 'a second successor for the same view is refused');
    const newPath = path.join(dirS, 'archview-new.snapshot.json');
    fs.writeFileSync(newPath, JSON.stringify({ ...JSON.parse(newBytes), superseded_by: 'archview-old-b' }, null, 2) + '\n', 'utf8');
    let t3 = '';
    try { markSuperseded({ outPath: succ, supersedes: ['archview-old-b'] }); } catch (e) { t3 = e.message; }
    ok(t3.includes('supersede each other'), 'a two-view cycle is refused');
    fs.writeFileSync(newPath, newBytes, 'utf8');
    // review 2026-11-28 N5/N4: every id is slug-checked inside the function; the check alone writes nothing
    let t4 = '';
    try { markSuperseded({ outPath: succ, supersedes: ['../archview-old-a'] }); } catch (e) { t4 = e.message; }
    ok(t4.includes('is not an envelope id'), 'markSuperseded refuses an id that is not a slug (path escape)');
    const preB = bytesOf('old-b');
    let t5 = '';
    try { checkSuperseded({ outPath: succ, supersedes: ['archview-old-b', 'archview-ghost'] }); } catch (e) { t5 = e.message; }
    ok(t5.includes('missing or unreadable') && bytesOf('old-b') === preB, 'checkSuperseded throws on a ghost id and writes nothing');
    ok(checkSuperseded({ outPath: succ, supersedes: ['archview-old-b'] }).plan.length === 1, 'checkSuperseded passes a valid list');
    ok(!('superseded_by' in JSON.parse(fs.readFileSync(envelopePath(out2), 'utf8'))), 'an envelope never named stays without the key (M1 bytes)');
    // NIT 2026-11-28: a duplicate id in supersedes is one planned envelope, written and reported once
    const dirD = path.join(dir, 'dup');
    fs.mkdirSync(dirD);
    for (const n of ['old-a', 'new'])
      writeEnvelope({ outPath: path.join(dirD, n + '.html'), decl: good, changed: true, title: n });
    const dup = markSuperseded({ outPath: path.join(dirD, 'new.html'), supersedes: ['archview-old-a', 'archview-old-a'] });
    ok(dup.length === 1 && dup.filter((x) => x.written).length === 1, `duplicate supersedes id reported once (entries ${dup.length}, written ${dup.filter((x) => x.written).length})`);
    // G7 2026-11-28: a marker the successor no longer justifies is removed; nothing else is touched
    const dirC = path.join(dir, 'clr');
    fs.mkdirSync(dirC);
    const succC = path.join(dirC, 'new.html');
    for (const n of ['old-a', 'old-b', 'old-c', 'old-d', 'new'])
      writeEnvelope({ outPath: path.join(dirC, n + '.html'), decl: good, changed: true, title: n });
    const pathC = (n) => path.join(dirC, `archview-${n}.snapshot.json`);
    const bytesC = (n) => fs.readFileSync(pathC(n), 'utf8');
    const pristine = Object.fromEntries(['old-a', 'old-b', 'old-c', 'old-d', 'new'].map((n) => [n, bytesC(n)]));
    markSuperseded({ outPath: succC, supersedes: ['archview-old-a', 'archview-old-b', 'archview-old-c'] });
    // old-d is claimed by a DIFFERENT successor; a stray file in a sub-folder carries this successor's id
    fs.writeFileSync(pathC('old-d'), JSON.stringify({ superseded_by: 'archview-someone-else', ...JSON.parse(pristine['old-d']) }, null, 2) + '\n', 'utf8');
    const otherBytes = bytesC('old-d');
    fs.mkdirSync(path.join(dirC, 'sub'));
    const subFile = path.join(dirC, 'sub', 'archview-old-s.snapshot.json');
    fs.writeFileSync(subFile, JSON.stringify({ superseded_by: 'archview-new', ...JSON.parse(pristine['old-a']) }, null, 2) + '\n', 'utf8');
    const subBytes = fs.readFileSync(subFile, 'utf8');
    // (a) the successor drops old-b only: old-b loses the key (bytes == before it was ever marked), the rest keep it
    let gone = clearSuperseded({ outPath: succC, supersedes: ['archview-old-a', 'archview-old-c'] });
    ok(gone.length === 1 && gone[0].id === 'archview-old-b', `(a) removed exactly old-b, got ${JSON.stringify(gone)}`);
    ok(bytesC('old-b') === pristine['old-b'], '(a) old-b bytes equal its never-marked bytes (only the key removed, same formatting)');
    ok(JSON.parse(bytesC('old-a')).superseded_by === 'archview-new' && JSON.parse(bytesC('old-c')).superseded_by === 'archview-new',
      '(a) still-listed old-a and old-c keep the marker');
    // (b) a marker naming another successor, and a file outside the folder level, are untouched
    ok(bytesC('old-d') === otherBytes && JSON.parse(otherBytes).superseded_by === 'archview-someone-else', '(b) a marker naming another successor is untouched');
    ok(fs.readFileSync(subFile, 'utf8') === subBytes, '(b) an envelope in a sub-folder is never touched');
    ok(bytesC('new') === pristine['new'], '(b) the successor envelope itself is untouched');
    // (c) second run writes nothing
    const before = ['old-a', 'old-b', 'old-c', 'old-d'].map((n) => [bytesC(n), fs.statSync(pathC(n)).mtimeMs]);
    Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 30);
    gone = clearSuperseded({ outPath: succC, supersedes: ['archview-old-a', 'archview-old-c'] });
    const after = ['old-a', 'old-b', 'old-c', 'old-d'].map((n) => [bytesC(n), fs.statSync(pathC(n)).mtimeMs]);
    ok(gone.length === 0 && JSON.stringify(before) === JSON.stringify(after), `(c) second run removes ${gone.length} and rewrites no file`);
    // (d) a build with no supersedes at all clears every marker it ever wrote
    gone = clearSuperseded({ outPath: succC });
    ok(gone.length === 2 && bytesC('old-a') === pristine['old-a'] && bytesC('old-c') === pristine['old-c'],
      `(d) no supersedes clears its own stale markers (removed ${gone.length}, bytes restored)`);
    ok(bytesC('old-d') === otherBytes, '(d) the other successor\'s marker still untouched');
    // G11: build() itself rejects a ghost id before writing (needs the real index.mjs path; run as a child process)
    const { spawnSync } = await import('node:child_process');
    const idx = spawnSync(process.execPath, [path.join(path.dirname(fileURLToPath(import.meta.url)), 'index.mjs'), '--selftest'], { encoding: 'utf8', timeout: 120000 });
    ok(idx.status === 0 && /SELFTEST PASS \(index\.mjs\)/.test(idx.stdout), `index.mjs --selftest (G11 preflight, G7 wiring) exit ${idx.status}: ${(idx.stdout || '').trim().split('\n').join(' | ')} ${(idx.stderr || '').trim().slice(0, 200)}`);
    // outside review A2: two pages, one envelope id
    const dirX = path.join(dir, 'clash');
    fs.mkdirSync(dirX);
    const page = (n) => { fs.writeFileSync(path.join(dirX, n + '.html'), n); return path.join(dirX, n + '.html'); };
    for (const [a, b] of [['架構圖', '流程圖'], ['a_b', 'a b']]) {
      const first = page(a);
      const w = writeEnvelope({ outPath: first, decl: good, changed: true, title: a });
      const held = fs.readFileSync(w.path, 'utf8');
      let tx = '';
      try { writeEnvelope({ outPath: page(b), decl: good, changed: true, title: b }); } catch (e) { tx = e.message; }
      ok(tx.includes('both use the envelope') && fs.readFileSync(w.path, 'utf8') === held, `${a} / ${b}: the second page is refused and the first record kept`);
      ok(!writeEnvelope({ outPath: first, decl: good, changed: false, title: a }).written, `${a} rebuilds on its own record as before`);
      fs.unlinkSync(first);
      ok(writeEnvelope({ outPath: path.join(dirX, b + '.html'), decl: good, changed: true, title: b }).written, `${a} gone (a rename): ${b} takes the record over`);
      fs.unlinkSync(w.path);
    }
    // recorded output path is part of the sameness check (feedback tool:archdiag); the control lives in its own file so it can run against an old build
    const outSt = spawnSync(process.execPath, [path.join(path.dirname(fileURLToPath(import.meta.url)), 'envelope-output-selftest.mjs')], { encoding: 'utf8', timeout: 120000 });
    ok(outSt.status === 0 && /SELFTEST PASS \(envelope-output-selftest\.mjs\)/.test(outSt.stdout), `envelope-output-selftest.mjs exit ${outSt.status}: ${(outSt.stdout || '').trim().split('\n').filter((l) => l.startsWith('FAIL')).join(' | ')}`);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
  if (fails.length) { console.log('SELFTEST FAIL\n- ' + fails.join('\n- ')); process.exit(2); }
  console.log('SELFTEST PASS (envelope.mjs)');
}

// fileURLToPath decodes %20 and non-ASCII; the raw URL pathname never matched such a path (false green)
if (process.argv[1] && path.resolve(process.argv[1]) === path.resolve(fileURLToPath(import.meta.url))
    && process.argv.includes('--selftest')) await selftest();
