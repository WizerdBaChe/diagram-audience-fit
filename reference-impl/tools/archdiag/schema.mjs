// tools/archdiag/schema.mjs — structural validation of the view model (B-7).
// Scope discipline (gate-severity rule): this validator rules ONLY on what it
// can determine — field presence, types, enum membership, id resolution,
// declaration shape. Geometry belongs to asserts.mjs and the in-page §4
// checks; semantic choices (aggregation, view selection, node positions) stay
// human and are NEVER validated here.
// Determinable closure => FAIL: build() throws on any problem reported here.
// Enums derive from emit.mjs so they cannot fork from what the emitter
// actually renders (variant-recall rule: fix the source, never enumerate).

import { FILL, EDGE, PUSH, hasLabel } from './emit.mjs';
import { ROLES } from './clearance.mjs';

export const NODE_KINDS = [...Object.keys(FILL), 'stateT'];
export const EDGE_TYPES = Object.keys(EDGE);
// Optional edge.push: who sets the line going (drawn as a mark in the edge's label).
export const PUSH_KINDS = Object.keys(PUSH);
// How a crossing that remains is drawn (notation-precision §2): 'hop' (the
// default since 2026-11-01, hops.mjs) or 'plain' (receipt pin for a page issued
// before that; layout.mjs L7 names its bare crossings).
export const CROSSING_STYLES = ['plain', 'hop'];
// Optional node.actor: the reader/executor class a node stands for, so a resource × reader-class matrix
// (formal-path-governance-design §2.3) can be generated from the model. Same tokens as
// tools/design-axes-mount/parity_census.py classes, plus 'human'. Absent = not an executor node.
export const ACTORS = ['runner', 'main-loop-lab', 'main-loop-elsewhere', 'subagent', 'human'];

export const SIDES = ['top', 'bottom', 'left', 'right']; // the router's side names (route.mjs sidePoint)
const isNum = (x) => typeof x === 'number' && Number.isFinite(x);
const isPt = (p) => Array.isArray(p) && p.length === 2 && isNum(p[0]) && isNum(p[1]);
const isStr = (x) => typeof x === 'string';
const isNonEmptyStr = (x) => isStr(x) && x.length > 0;

function checkInit(init, vid, label, P) {
  if (!init || !isPt(init.at) || !isPt(init.to)) P(`${vid}: ${label} must be { at: [x,y], to: [x,y] }`);
}

const checkMust = (x, at, P) => { if (x.must !== undefined && !isNonEmptyStr(x.must)) P(`${at}.must: must say what goes wrong when nobody looks (a non-empty string)`); };

export function validateViews(views) {
  const problems = [];
  const P = (m) => problems.push(m);
  if (!Array.isArray(views) || views.length === 0) return ['views: empty or not an array'];
  const vids = new Set();
  for (const v of views) {
    const vid = v && v.id;
    if (!isNonEmptyStr(vid)) { P('view without a string id'); continue; }
    if (vids.has(vid)) P(`duplicate view id ${vid}`);
    // a view id becomes two space-separated aria-labelledby tokens (t-<id> d-<id>)
    if (/\s/.test(vid)) P(`view id "${vid}" must not contain whitespace (it is an aria-labelledby token)`);
    vids.add(vid);
    if (!isNonEmptyStr(v.title)) P(`${vid}: missing title`);
    if (!Array.isArray(v.vb) || v.vb.length !== 2 || !v.vb.every((n) => isNum(n) && n > 0)) P(`${vid}: vb must be [w,h] with w,h > 0`);
    if (!isNonEmptyStr(v.subtitle)) P(`${vid}: missing subtitle (the view's question)`);
    if (!Array.isArray(v.declared) || v.declared.length === 0 || !v.declared.every(isNonEmptyStr))
      P(`${vid}: declared must be a non-empty array of declaration strings`);
    if (v.declaredCrossings !== undefined && (!Number.isInteger(v.declaredCrossings) || v.declaredCrossings < 0 || v.declaredCrossings > 3))
      P(`${vid}: declaredCrossings must be an integer 0..3 (over 3: split the view instead of declaring)`);
    if (v.crossingStyle !== undefined && !CROSSING_STYLES.includes(v.crossingStyle))
      P(`${vid}: crossingStyle must be one of ${CROSSING_STYLES.join(', ')} (got "${v.crossingStyle}")`);
    const nodes = Array.isArray(v.nodes) ? v.nodes : [];
    const containers = Array.isArray(v.containers) ? v.containers : [];
    const edges = Array.isArray(v.edges) ? v.edges : [];
    if (!Array.isArray(v.nodes) || nodes.length === 0) P(`${vid}: nodes missing or empty`);
    // the router, asserts and emitter iterate v.edges and v.containers raw: a missing or
    // non-array value crashed there with a TypeError instead of failing here
    if (!Array.isArray(v.edges)) P(`${vid}: edges must be an array (use [] for a view with no edges)`);
    if (v.containers !== undefined && !Array.isArray(v.containers)) P(`${vid}: containers must be an array`);
    const ids = new Set();
    for (const n of nodes) {
      if (!n || typeof n !== 'object') { P(`${vid}: a node entry is not an object`); continue; }
      if (!isNonEmptyStr(n.id)) { P(`${vid}: node without a string id`); continue; }
      if (ids.has(n.id)) P(`${vid}/${n.id}: duplicate id`);
      ids.add(n.id);
      if (!NODE_KINDS.includes(n.kind)) P(`${vid}/${n.id}: unknown kind "${n.kind}" (known: ${NODE_KINDS.join(', ')})`);
      for (const k of ['x', 'y', 'w', 'h']) if (!isNum(n[k])) P(`${vid}/${n.id}.${k}: not a finite number`);
      if (isNum(n.w) && n.w <= 0) P(`${vid}/${n.id}.w: must be > 0`);
      if (isNum(n.h) && n.h <= 0) P(`${vid}/${n.id}.h: must be > 0`);
      if (!isNonEmptyStr(n.t)) P(`${vid}/${n.id}: missing t (title text)`);
      if (n.l !== undefined && (!Array.isArray(n.l) || !n.l.every(isStr))) P(`${vid}/${n.id}.l: must be an array of strings`);
      if (!isNonEmptyStr(n.ev)) P(`${vid}/${n.id}: missing ev (evidence anchor — audit discipline, no untraced element)`);
      if (n.actor !== undefined && !ACTORS.includes(n.actor))
        P(`${vid}/${n.id}.actor: unknown "${n.actor}" (known: ${ACTORS.join(', ')}; omit for a non-executor node)`);
      checkMust(n, `${vid}/${n.id}`, P);
      if (n.must && isNum(n.y) && n.y < 24) P(`${vid}/${n.id}.must: the tag stands above the box and needs y >= 24`);
      if (n.seen !== undefined && n.seen !== true) P(`${vid}/${n.id}.seen: must be true or left out`);
      if (n.seen && n.kind === 'decision') P(`${vid}/${n.id}.seen: a decision is a step, not something a person looks at`);
    }
    for (const c of containers) {
      if (!c || typeof c !== 'object') { P(`${vid}: a container entry is not an object`); continue; }
      if (!isNonEmptyStr(c.id)) { P(`${vid}: container without a string id`); continue; }
      if (ids.has(c.id)) P(`${vid}/${c.id}: duplicate id (container vs node)`);
      ids.add(c.id);
      for (const k of ['x', 'y', 'w', 'h']) if (!isNum(c[k])) P(`${vid}/${c.id}.${k}: not a finite number`);
      if (isNum(c.w) && c.w <= 0) P(`${vid}/${c.id}.w: must be > 0`);
      if (isNum(c.h) && c.h <= 0) P(`${vid}/${c.id}.h: must be > 0`);
      if (c.title !== undefined && !isStr(c.title)) P(`${vid}/${c.id}.title: must be a string ('' allowed for lifelines)`);
      for (const k of ['must', 'seen']) if (c[k] !== undefined) P(`${vid}/${c.id}.${k}: drawn on nodes${k === 'must' ? ' and edges' : ''} only, not on a container`);
      if (c.role !== undefined && !ROLES.includes(c.role)) P(`${vid}/${c.id}.role: unknown "${c.role}" (known: ${ROLES.join(', ')}; omit to infer)`);
    }
    const eids = new Set();
    for (const e of edges) {
      if (!e || typeof e !== 'object') { P(`${vid}: an edge entry is not an object`); continue; }
      if (!isNonEmptyStr(e.id)) { P(`${vid}: edge without a string id`); continue; }
      for (const k of ['fromSide', 'toSide'])
        if (e[k] !== undefined && !SIDES.includes(e[k])) P(`${vid}/${e.id}.${k}: must be one of ${SIDES.join(', ')} (got "${e[k]}")`);
      if (eids.has(e.id)) P(`${vid}/${e.id}: duplicate edge id`);
      eids.add(e.id);
      if (!EDGE_TYPES.includes(e.type)) P(`${vid}/${e.id}: unknown edge type "${e.type}" (known: ${EDGE_TYPES.join(', ')})`);
      for (const end of ['from', 'to'])
        if (!ids.has(e[end])) P(`${vid}/${e.id}.${end}: "${e[end]}" resolves to no node/container in this view`);
      if (!Array.isArray(e.pts) || e.pts.length < 2 || !e.pts.every(isPt)) P(`${vid}/${e.id}.pts: must be >= 2 points of [x,y]`);
      if (e.pill !== undefined) {
        if (!isNonEmptyStr(e.pill)) P(`${vid}/${e.id}.pill: must be a non-empty string`);
        if (!isPt(e.pillAt)) P(`${vid}/${e.id}: pill requires pillAt [x,y]`);
      }
      if (e.push !== undefined && !PUSH_KINDS.includes(e.push)) P(`${vid}/${e.id}.push: unknown "${e.push}" (known: ${PUSH_KINDS.join(', ')}; unknown when the others are marked)`);
      if (e.why !== undefined && (!isNonEmptyStr(e.why) || (e.push || 'human') !== 'human' || !e.pill)) P(`${vid}/${e.id}.why: a non-empty string on an edge with a pill whose pusher is a person (push 'human', or none where the caption says it)`);
      checkMust(e, `${vid}/${e.id}`, P);
      if (e.must && !e.pill) P(`${vid}/${e.id}.must: needs a pill to sit on`);
      if (e.carries !== undefined && (!Array.isArray(e.carries) || !e.carries.length || !e.carries.every(isNonEmptyStr))) P(`${vid}/${e.id}.carries: must be a non-empty array of strings`);
      else if (e.carries && !e.pill) P(`${vid}/${e.id}.carries: needs a pill (how it goes) above what goes`);
      if (e.times !== undefined && (!Number.isInteger(e.times) || e.times < 2 || !e.pill)) P(`${vid}/${e.id}.times: must be an integer ≥ 2 on an edge with a pill`);
      if (e.pill === undefined && hasLabel(e) && !isPt(e.pillAt)) P(`${vid}/${e.id}: ${e.push ? 'push' : 'carries'} requires pillAt [x,y]`);
      if (!isNonEmptyStr(e.ev)) P(`${vid}/${e.id}: missing ev (evidence anchor — audit discipline, no untraced element)`);
    }
    if (v.init !== undefined) checkInit(v.init, vid, 'init', P);
    if (v.inits !== undefined) {
      if (!Array.isArray(v.inits) || v.inits.length === 0) P(`${vid}: inits must be a non-empty array`);
      else v.inits.forEach((init, i) => checkInit(init, vid, `inits[${i}]`, P));
    }
  }
  return problems;
}
