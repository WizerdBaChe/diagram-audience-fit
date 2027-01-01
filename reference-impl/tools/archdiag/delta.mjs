// tools/archdiag/delta.mjs — S3 model delta differ (B-9 automation).
// Diffs two view-model arrays (same schema version) by element identity
// (viewId + nodeId/containerId/edgeId) and reports added / removed / changed
// elements plus overlay-flag suggestions. Replaces the ~12-min/round hand
// procedure measured in F2 (the hand table is the claim; this output is the
// evidence — audit discipline applies to our own tooling, so disagreements
// are listed for adjudication, never silently reconciled).
//
// Change classification: 'geometry' (x/y/w/h, pts, pillAt — a re-layout) vs
// 'semantic' (t, l, pill, kind, type, from/to, ov, declarations — the model
// itself moved) vs 'provenance' (ev — the evidence anchor moved, the claim did
// not; re-borrow ledger B-11, after archify's architecture-delta, which counts
// fact and provenance changes apart). A line shift in an anchored file must not
// read as "the model changed". Neither a geometry-only nor a provenance-only
// change suggests an overlay.
//
// Determinism: pure function of the two inputs; fixed orders (input order of
// the head model wins for reporting).

const GEO_NODE = ['x', 'y', 'w', 'h'];
const SEM_NODE = ['kind', 't', 'l', 'ov', 'must', 'seen'];
const PROV = ['ev'];
const GEO_EDGE = ['pts', 'pillAt'];
const SEM_EDGE = ['type', 'from', 'to', 'pill', 'push', 'carries', 'times', 'why', 'must', 'fromSide', 'toSide', 'fromComp', 'selfLoop'];

const J = (v) => JSON.stringify(v === undefined ? null : v);

function diffFields(a, b, geoKeys, semKeys, provKeys = []) {
  const geometry = geoKeys.filter((k) => J(a[k]) !== J(b[k]));
  const semantic = semKeys.filter((k) => J(a[k]) !== J(b[k]));
  const provenance = provKeys.filter((k) => J(a[k]) !== J(b[k]));
  return { geometry, semantic, provenance };
}

function indexBy(list) {
  return new Map((list || []).map((el) => [el.id, el]));
}

function diffCollection(baseList, headList, geoKeys, semKeys, provKeys) {
  const base = indexBy(baseList), head = indexBy(headList);
  const added = [], removed = [], changed = [];
  for (const el of headList || []) {
    if (!base.has(el.id)) { added.push(el); continue; }
    const { geometry, semantic, provenance } = diffFields(base.get(el.id), el, geoKeys, semKeys, provKeys);
    if (geometry.length || semantic.length || provenance.length) changed.push({ id: el.id, geometry, semantic, provenance });
  }
  for (const el of baseList || []) if (!head.has(el.id)) removed.push(el);
  return { added, removed, changed };
}

export function diffViews(baseViews, headViews) {
  const base = indexBy(baseViews), head = indexBy(headViews);
  const views = [];
  for (const hv of headViews) {
    const bv = base.get(hv.id);
    if (!bv) { views.push({ id: hv.id, viewAdded: true }); continue; }
    const nodes = diffCollection(bv.nodes, hv.nodes, GEO_NODE, SEM_NODE, PROV);
    const containers = diffCollection(bv.containers, hv.containers, GEO_NODE, ['title', 'role']);
    const edges = diffCollection(bv.edges, hv.edges, GEO_EDGE, SEM_EDGE, PROV);
    // absent-type edges are contractual NON-dependencies — count them apart
    // so "+N edges" never inflates with declared non-edges (F2 B-9 rule)
    const addedEdges = edges.added.filter((e) => e.type !== 'absent');
    const addedAbsent = edges.added.filter((e) => e.type === 'absent');
    const viewMeta = ['title', 'subtitle', 'declared', 'declaredCrossings', 'vb']
      .filter((k) => J(bv[k]) !== J(hv[k]));
    views.push({
      id: hv.id,
      nodes, containers,
      edges: { ...edges, added: addedEdges, addedAbsent },
      viewMeta,
      // overlay suggestions: head-only elements that do not yet carry ov
      overlaySuggestions: [
        ...nodes.added.filter((n) => !n.ov).map((n) => ({ kind: 'node', id: n.id })),
        ...addedEdges.filter((e) => !e.ov).map((e) => ({ kind: 'edge', id: e.id })),
      ],
    });
  }
  for (const bv of baseViews) if (!head.has(bv.id)) views.push({ id: bv.id, viewRemoved: true });
  const sum = (f) => views.reduce((n, v) => n + (f(v) || 0), 0);
  return {
    views,
    totals: {
      addedNodes: sum((v) => v.nodes?.added.length),
      removedNodes: sum((v) => v.nodes?.removed.length),
      changedNodes: sum((v) => v.nodes?.changed.length),
      addedEdges: sum((v) => v.edges?.added.length),
      addedAbsent: sum((v) => v.edges?.addedAbsent.length),
      removedEdges: sum((v) => v.edges?.removed.length),
      changedEdges: sum((v) => v.edges?.changed.length),
      addedContainers: sum((v) => v.containers?.added.length),
      removedContainers: sum((v) => v.containers?.removed.length),
      changedContainers: sum((v) => v.containers?.changed.length),
      // fact vs provenance vs layout, counted apart (B-11): an element counts
      // once, in the strongest class it moved in (semantic > provenance > geometry)
      factChanged: sum((v) => [...(v.nodes?.changed || []), ...(v.edges?.changed || [])].filter((c) => c.semantic.length).length),
      provenanceOnly: sum((v) => [...(v.nodes?.changed || []), ...(v.edges?.changed || [])].filter((c) => !c.semantic.length && c.provenance.length).length),
      geometryOnly: sum((v) => [...(v.nodes?.changed || []), ...(v.edges?.changed || [])].filter((c) => !c.semantic.length && !c.provenance.length).length),
    },
  };
}

// Strip the branch overlay to recover the base model: the documented F2
// workflow half ("the model table IS the delta source") — removes ov nodes,
// drops edges that lose an endpoint, clears remaining ov flags.
export function stripOverlay(views) {
  return views.map((v) => {
    const keptIds = new Set([
      ...v.nodes.filter((n) => !n.ov).map((n) => n.id),
      ...(v.containers || []).map((c) => c.id),
    ]);
    return {
      ...v,
      nodes: v.nodes.filter((n) => !n.ov).map(({ ov, ...n }) => n),
      // an ov edge between two base nodes is overlay too (overlaySuggestions tells users to flag edges ov)
      edges: v.edges.filter((e) => !e.ov && keptIds.has(e.from) && keptIds.has(e.to)),
    };
  });
}

// ---------- emitters ----------
const ids = (list) => list.map((el) => el.id).join('、') || '—';

// Rows for tables.table(): one line per delta class per view, B-9 shape.
export function deltaTableRows(delta) {
  const rows = [];
  for (const v of delta.views) {
    if (v.viewAdded) { rows.push([v.id, 'view added', '—']); continue; }
    if (v.viewRemoved) { rows.push([v.id, 'view removed', '—']); continue; }
    if (v.nodes.added.length) rows.push([v.id, `nodes +${v.nodes.added.length}`, ids(v.nodes.added)]);
    if (v.nodes.removed.length) rows.push([v.id, `nodes -${v.nodes.removed.length}`, ids(v.nodes.removed)]);
    for (const c of v.nodes.changed) rows.push([v.id, `node changed (${[...c.semantic, ...c.provenance.map((p) => p + '†'), ...c.geometry.map((g) => g + '*')].join(',')})`, c.id]);
    if (v.edges.added.length) rows.push([v.id, `edges +${v.edges.added.length}`, ids(v.edges.added)]);
    if (v.edges.addedAbsent.length) rows.push([v.id, `absent (non-dependency) +${v.edges.addedAbsent.length}`, ids(v.edges.addedAbsent)]);
    if (v.edges.removed.length) rows.push([v.id, `edges -${v.edges.removed.length}`, ids(v.edges.removed)]);
    for (const c of v.edges.changed) rows.push([v.id, `edge changed (${[...c.semantic, ...c.provenance.map((p) => p + '†'), ...c.geometry.map((g) => g + '*')].join(',')})`, c.id]);
    // containers (outside review A4, 2026-12-24): they were compared and never printed
    if (v.containers.added.length) rows.push([v.id, `containers +${v.containers.added.length}`, ids(v.containers.added)]);
    if (v.containers.removed.length) rows.push([v.id, `containers -${v.containers.removed.length}`, ids(v.containers.removed)]);
    for (const c of v.containers.changed) rows.push([v.id, `container changed (${[...c.semantic, ...c.geometry.map((g) => g + '*')].join(',')})`, c.id]);
    if (v.viewMeta.length) rows.push([v.id, `view meta changed`, v.viewMeta.join('、')]);
  }
  const t = delta.totals;
  // The provenance clause appears only when a provenance change exists, so a
  // delta without one emits the same bytes as before B-11 (M1).
  const prov = t.provenanceOnly ? `; provenance-only ~${t.provenanceOnly}` : '';
  // Same rule for containers: no container change, no extra bytes.
  const box = t.addedContainers || t.removedContainers || t.changedContainers
    ? `; containers +${t.addedContainers}/-${t.removedContainers}/~${t.changedContainers}` : '';
  const note = t.provenanceOnly ? 'geometry-only changes are marked with *, provenance (evidence anchor) with †' : 'geometry-only changes are marked with *';
  rows.push(['Σ', `nodes +${t.addedNodes}/-${t.removedNodes}/~${t.changedNodes}; edges +${t.addedEdges}/-${t.removedEdges}/~${t.changedEdges}; absent +${t.addedAbsent}${prov}${box}`, note]);
  return rows;
}

export function deltaMarkdown(delta) {
  const lines = ['| view | delta | elements |', '|---|---|---|'];
  for (const r of deltaTableRows(delta)) lines.push(`| ${r[0]} | ${r[1]} | ${r[2]} |`);
  return lines.join('\n');
}

// `node delta.mjs --selftest` — container changes reach the table (outside review A4), and a delta without one keeps its bytes.
function selftest() {
  const box = (id, title, extra = {}) => ({ id, x: 0, y: 0, w: 80, h: 80, title, ...extra });
  const v = (containers, t = 'n') => [{ id: 'v', title: 'v', nodes: [{ id: 'n', x: 0, y: 0, w: 8, h: 8, t }], edges: [], containers }];
  const rows = (a, b) => deltaTableRows(diffViews(a, b)).map((r) => r.join(' | '));
  const cases = [
    ['renamed + added', rows(v([box('c', 'Old')]), v([box('c', 'New'), box('c2', 'two')])),
      ['v | containers +1 | c2', 'v | container changed (title) | c', 'Σ | nodes +0/-0/~0; edges +0/-0/~0; absent +0; containers +1/-0/~1 | geometry-only changes are marked with *']],
    ['removed', rows(v([box('c', 'Old')]), v([])),
      ['v | containers -1 | c', 'Σ | nodes +0/-0/~0; edges +0/-0/~0; absent +0; containers +0/-1/~0 | geometry-only changes are marked with *']],
    ['moved + role', rows(v([box('c', 'Old')]), v([box('c', 'Old', { x: 8, role: 'lane' })])),
      ['v | container changed (role,x*) | c', 'Σ | nodes +0/-0/~0; edges +0/-0/~0; absent +0; containers +0/-0/~1 | geometry-only changes are marked with *']],
    ['only a node changed: the bytes of before', rows(v([box('c', 'Old')]), v([box('c', 'Old')], 'm')),
      ['v | node changed (t) | n', 'Σ | nodes +0/-0/~1; edges +0/-0/~0; absent +0 | geometry-only changes are marked with *']],
  ];
  let bad = 0;
  for (const [name, got, want] of cases) { const pass = JSON.stringify(got) === JSON.stringify(want); if (!pass) bad++; console.log(`${pass ? 'ok  ' : 'FAIL'} ${name}${pass ? '' : ' ' + JSON.stringify(got)}`); }
  console.log(`delta selftest: ${cases.length - bad}/${cases.length}`);
  return bad ? 2 : 0;
}
if (typeof process !== 'undefined' && process.argv[1] && process.argv.includes('--selftest')) {
  const { fileURLToPath } = await import('node:url');
  if (process.argv[1] === fileURLToPath(import.meta.url)) process.exit(selftest());
}
