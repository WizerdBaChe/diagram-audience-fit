// tools/archdiag/emit.mjs — SVG + page emission for archdiag deliverables.
// Extracted (S1, 2026-08-29) from dit-audit-f1.build.mjs v1.1 ∪
// prism-audit-f2.build.mjs; the blocks below are byte-faithful cuts from
// those sources so regeneration stays receipt-stable. Single normalization
// applied at extraction: the node <rect> no longer leaves a stray space
// before "/>" when the overlay flag is off (keeps F1 v1.1 byte-identical;
// F2 absorbed the whitespace change in its v1.1 bump).
// Emission invariant: pageHtml is deterministic — identical model + doc
// strings => identical bytes (receipt-friendly). Doc strings (title/h1/
// legendbar/footerNote/section h2s) are trusted raw text/HTML from the
// build script; view-model strings go through esc().
// a11y contract (2026-09-05, B-3): each svg.dia carries role="img" and
// aria-labelledby → <title id="t-<view>"> (first child) + <desc id="d-<view>">
// (the view's question). Asserted on the emitted page by asserts.mjs
// a11yAsserts; the receipts of every accepted artifact were re-issued for
// this byte change (MAINTENANCE.md, 2026-09-05 entry).

import { inPageScript } from './selfcheck.mjs';
import { hopPlan, hopPath, DOT_R } from './hops.mjs';

// ---------- shared styling (single source; F2 superset: ov + absent) ----------
// Flowchart kinds (2026-10-29, notation-precision §3 Flowchart): term = start/end
// capsule, decision = diamond inscribed in its bbox (edges at the 4 vertices
// only), note = annotation text with no outline (joined by an `annot` edge).
const FILL = { block: '#dbeafe', ext: '#e2e8f0', store: '#fef3c7', state: '#dcfce7', proc: '#dbeafe', port: '#ede9fe',
  term: '#f1f5f9', decision: '#fce7f3', note: '#ffffff' };
const STROKE = { block: '#2563eb', ext: '#64748b', store: '#b45309', state: '#16a34a', proc: '#2563eb', port: '#7c3aed',
  term: '#334155', decision: '#be185d', note: 'none' };
const FLOW_KINDS = new Set(['term', 'decision', 'note']);
// Node text layout — SINGLE SOURCE for both the emitter and route.mjs's
// offline text-rect estimate (a second copy of these numbers is the fork
// that drifts: the router placed pills against a stale y+38 on 2026-09-02).
// subDy 41 (was 38): the 13px title's bbox bottom and the 11px subtitle's
// bbox top must stay ≥ PAD (2px) apart under EVERY fallback font — bbox
// height includes leading and varies ~7% by family (Segoe UI 1.364× vs Noto
// Sans TC 1.455×). At 18px baseline distance the gap was 2.63px on Segoe UI
// and 1.0–1.45px on Noto Sans TC → 44 label-overlap in an external macOS run.
// +3 measured: worst-font gap 4.0px; +4 starts touching the neighbour below.
// See MAINTENANCE.md M6.
const NODE_TEXT = { titleDy: 20, subDy: 41, subLh: 15 };
const OVL = { fill: '#ffedd5', stroke: '#ea580c' }; // branch-only overlay (un-accepted)
// Diagram text + surface colours — SINGLE SOURCE, exported for the same reason
// NODE_TEXT is: tokens.mjs grades the contrast of what is ACTUALLY emitted.
// Until 2026-09-07 tokens.mjs carried its own transcription of these seven
// values behind a dated `grep-verified` receipt, so `--check` imported FILL and
// EDGE but graded a COPY of the foregrounds — change a text colour here and the
// contrast check stayed silent at 0 fail. Measured, not assumed: the control
// that mutated FILL.block turned it red, the one that mutated the title colour
// did not. A palette gate reading half its own palette from a transcription is
// the "gate reads the producer's intermediate state" defect in miniature.
const TEXT = { title: '#0f172a', sub: '#334155', container: '#475569', badge: '#c2410c' };
const SURFACE = {
  pill: '#ffffff', pillStroke: '#cbd5e1',
  container: '#f8fafc', containerStroke: '#94a3b8',
  page: '#ffffff',   // the body background every edge stroke is graded against
};
const EDGE = {
  call:  { stroke: '#64748b', dash: '', marker: 'mOpen' },   // synchronous call / import
  data:  { stroke: '#0f172a', dash: '', marker: 'mFill' },   // data flow
  proto: { stroke: '#0369a1', dash: '', marker: 'mProto' },  // async protocol (SSE / event)
  egress:{ stroke: '#b91c1c', dash: '', marker: 'mEgr' },    // leaves the process boundary
  warn:  { stroke: '#b91c1c', dash: '6 4', marker: 'mEgr' }, // error flow (dual-coded)
  trans: { stroke: '#0f172a', dash: '', marker: 'mFill' },   // FSM transition
  eps:   { stroke: '#7c3aed', dash: '5 4', marker: 'mEps' }, // automatic transition
  absent:{ stroke: '#94a3b8', dash: '2 3', marker: null },   // contractual NON-dependency (ADR-16)
  annot: { stroke: '#64748b', dash: '2 4', marker: null },   // annotation joiner (flowchart remark; not a step)
};

// ---------- text helpers ----------
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const cjkW = (s, px) => [...s].reduce((w, ch) => w + (ch.charCodeAt(0) > 255 ? px : px * 0.55), 0);

// Node text placement — SINGLE SOURCE for the emitter and route.mjs's offline
// text-rect estimate (same reason as NODE_TEXT). For the pre-2026-10-29 kinds
// it returns exactly the numbers the emitter always used, so their bytes and
// the router's pill choices do not move. term/decision centre their text block
// vertically; note is a left-aligned 12px annotation.
function textLayout(n) {
  const k = (n.l || []).length;
  const gap = NODE_TEXT.subDy - NODE_TEXT.titleDy;
  if (n.kind === 'term' || n.kind === 'decision') {
    const span = k ? gap + (k - 1) * NODE_TEXT.subLh : 0;
    const titleY = n.y + n.h / 2 + 5 - span / 2;
    return { anchor: 'middle', x: n.x + n.w / 2, titleY, titleSize: 13, titleWeight: 700, titleFill: TEXT.title,
      subY: (n.l || []).map((_, i) => titleY + gap + i * NODE_TEXT.subLh) };
  }
  if (n.kind === 'note') {
    const titleY = n.y + 16;
    return { anchor: 'start', x: n.x + 4, titleY, titleSize: 12, titleWeight: 400, titleFill: TEXT.sub,
      subY: (n.l || []).map((_, i) => titleY + gap + i * NODE_TEXT.subLh) };
  }
  const centred = n.kind === 'ext';
  return { anchor: centred ? 'middle' : 'start', x: centred ? n.x + n.w / 2 : n.x + 12, titleY: n.y + NODE_TEXT.titleDy,
    titleSize: 13, titleWeight: 700, titleFill: TEXT.title,
    subY: (n.l || []).map((_, i) => n.y + NODE_TEXT.subDy + i * NODE_TEXT.subLh) };
}

function flowNodeSvg(n) {
  const fill = n.ov ? OVL.fill : FILL[n.kind];
  const stroke = n.ov ? OVL.stroke : STROKE[n.kind];
  const dash = n.ov ? ' stroke-dasharray="6 4"' : '';
  let s = `<g class="node" data-id="${esc(n.id)}" data-x="${n.x}" data-y="${n.y}" data-w="${n.w}" data-h="${n.h}" data-kind="${n.kind}">`;
  if (n.kind === 'decision') {
    const cx = n.x + n.w / 2, cy = n.y + n.h / 2;
    s += `<polygon points="${cx},${n.y} ${n.x + n.w},${cy} ${cx},${n.y + n.h} ${n.x},${cy}" fill="${fill}" stroke="${stroke}" stroke-width="1.5"${dash}/>`;
  } else if (n.kind === 'term') {
    s += `<rect x="${n.x}" y="${n.y}" width="${n.w}" height="${n.h}" rx="${n.h / 2}" fill="${fill}" stroke="${stroke}" stroke-width="1.5"${dash}/>`;
  } else {
    s += `<rect x="${n.x}" y="${n.y}" width="${n.w}" height="${n.h}" fill="${fill}" stroke="${stroke}"${dash}/>`;
  }
  const t = textLayout(n);
  s += `<text class="lbl" x="${t.x}" y="${t.titleY}" font-size="${t.titleSize}"${t.titleWeight === 700 ? ' font-weight="700"' : ''} fill="${t.titleFill}" text-anchor="${t.anchor}">${esc(n.t)}</text>`;
  if (n.ov) s += `<text class="lbl" x="${n.x + n.w - 8}" y="${n.y + n.h - 8}" font-size="11" font-weight="700" fill="${TEXT.badge}" text-anchor="end">未驗收</text>`;
  if (n.l?.length) {
    const tspans = n.l.map((ln, i) => `<tspan x="${t.x}" y="${t.subY[i]}">${esc(ln)}</tspan>`).join('');
    s += `<text class="lbl" font-size="11" fill="${TEXT.sub}" text-anchor="${t.anchor}">${tspans}</text>`;
  }
  return s + '</g>';
}

// ---------- node/view SVG (F2 superset: ov overlay + badge, absent ✕,
// multi-inits, optional container titles / lifeline containers) ----------
function nodeSvg(n) {
  if (FLOW_KINDS.has(n.kind)) return flowNodeSvg(n);
  const kind = n.kind === 'stateT' ? 'state' : n.kind;
  // A capsule only while it is wider than tall: a taller ext node would render as an
  // ellipse whose outline leaves the bbox the router anchors on, so it gets corners instead.
  const rx = (n.kind === 'state' || n.kind === 'stateT') ? 16 : n.kind === 'ext' ? (n.h <= n.w ? n.h / 2 : 16) : 6;
  const fill = n.ov ? OVL.fill : FILL[kind];
  const stroke = n.ov ? OVL.stroke : STROKE[kind];
  let s = `<g class="node" data-id="${esc(n.id)}" data-x="${n.x}" data-y="${n.y}" data-w="${n.w}" data-h="${n.h}" data-kind="${n.kind}">`;
  s += `<rect x="${n.x}" y="${n.y}" width="${n.w}" height="${n.h}" rx="${rx}" fill="${fill}" stroke="${stroke}" stroke-width="1.5"${n.ov ? ' stroke-dasharray="6 4"' : ''}/>`;
  if (n.kind === 'stateT') s += `<rect x="${n.x + 4}" y="${n.y + 4}" width="${n.w - 8}" height="${n.h - 8}" rx="12" fill="none" stroke="${STROKE.state}" stroke-width="1.2"/>`;
  const cx = n.kind === 'ext' ? n.x + n.w / 2 : n.x + 12;
  const anchor = n.kind === 'ext' ? 'middle' : 'start';
  s += `<text class="lbl" x="${cx}" y="${n.y + NODE_TEXT.titleDy}" font-size="13" font-weight="700" fill="${TEXT.title}" text-anchor="${anchor}">${esc(n.t)}</text>`;
  if (n.ov) s += `<text class="lbl" x="${n.x + n.w - 8}" y="${n.y + n.h - 8}" font-size="11" font-weight="700" fill="${TEXT.badge}" text-anchor="end">未驗收</text>`;
  if (n.l?.length) {
    const tspans = n.l.map((ln, i) => `<tspan x="${cx}" y="${n.y + NODE_TEXT.subDy + i * NODE_TEXT.subLh}">${esc(ln)}</tspan>`).join('');
    s += `<text class="lbl" font-size="11" fill="${TEXT.sub}" text-anchor="${anchor}">${tspans}</text>`;
  }
  return s + '</g>';
}

function viewSvg(v) {
  let s = [];
  for (const c of v.containers || []) {
    s.push(`<rect x="${c.x}" y="${c.y}" width="${c.w}" height="${c.h}" rx="12" fill="${SURFACE.container}" stroke="${SURFACE.containerStroke}" stroke-width="1.5" stroke-dasharray="8 5" class="comp" data-id="${esc(c.id)}" data-x="${c.x}" data-y="${c.y}" data-w="${c.w}" data-h="${c.h}"/>`);
    if (c.title) s.push(`<text class="lbl" x="${c.x + 14}" y="${c.y + 22}" font-size="12" font-weight="600" fill="${TEXT.container}">${esc(c.title)}</text>`);
  }
  const plan = hopPlan(v); // empty only for crossingStyle 'plain' (hop is the default)
  for (const e of v.edges) {
    const st = EDGE[e.type];
    const d = hopPath(e, plan.hops.get(e.id));
    s.push(`<path d="${d}" fill="none" stroke="${st.stroke}" stroke-width="1.6" ${st.dash ? `stroke-dasharray="${st.dash}"` : ''} ${st.marker ? `marker-end="url(#${st.marker})"` : ''} class="edge" data-edge="${esc(e.id)}" data-from="${esc(e.from)}" data-to="${esc(e.to)}" data-pts="${e.pts.flat().join(',')}" ${e.fromComp ? 'data-fromcomp="1"' : ''} ${e.selfLoop ? 'data-selfloop="1"' : ''}/>`);
    if (e.type === 'absent') { // contractual non-dependency: ✕ at first-segment midpoint
      const mx = (e.pts[0][0] + e.pts[1][0]) / 2, my = (e.pts[0][1] + e.pts[1][1]) / 2;
      s.push(`<path d="M${mx - 5} ${my - 5} L${mx + 5} ${my + 5} M${mx - 5} ${my + 5} L${mx + 5} ${my - 5}" stroke="#64748b" stroke-width="1.8" fill="none"/>`);
    }
  }
  for (const dot of plan.dots) {
    const st = EDGE[(v.edges.find((e) => e.id === dot.edge) || {}).type] || EDGE.data;
    s.push(`<circle class="junction" cx="${dot.at[0]}" cy="${dot.at[1]}" r="${DOT_R}" fill="${st.stroke}"/>`);
  }
  s.push(`<metadata data-declared-crossings="${v.declaredCrossings || 0}"></metadata>`);
  for (const init of v.inits || (v.init ? [v.init] : [])) {
    s.push(`<circle cx="${init.at[0]}" cy="${init.at[1]}" r="7" fill="#0f172a"/>`);
    s.push(`<path d="M${init.at[0] + 7} ${init.at[1]} L${init.to[0]} ${init.to[1]}" stroke="#0f172a" stroke-width="1.6" marker-end="url(#mFill)"/>`);
  }
  for (const n of v.nodes) s.push(nodeSvg(n));
  for (const e of v.edges) {
    if (!e.pill) continue;
    const w = Math.ceil(cjkW(e.pill, 11)) + 12;
    const [px, py] = e.pillAt;
    s.push(`<rect class="pillbg" x="${px - w / 2}" y="${py - 9}" width="${w}" height="18" rx="9" fill="${SURFACE.pill}" stroke="${SURFACE.pillStroke}" stroke-width="0.8"/>`);
    s.push(`<text class="lbl" x="${px}" y="${py + 4}" font-size="11" fill="${TEXT.sub}" text-anchor="middle">${esc(e.pill)}</text>`);
  }
  return s.join('\n');
}

export { FILL, STROKE, OVL, EDGE, NODE_TEXT, TEXT, SURFACE, FLOW_KINDS, esc, cjkW, textLayout, nodeSvg, viewSvg };

// ---------- marker defs (single source; build-time closure in index.mjs:
// every EDGE marker must resolve here — determinable face of check #8) ----------
export const DEFS = `<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>
<marker id="mOpen" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="8" markerHeight="8" orient="auto-start-reverse"><path d="M1 1 L9 5 L1 9" fill="none" stroke="#64748b" stroke-width="1.6"/></marker>
<marker id="mFill" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="8" markerHeight="8" orient="auto-start-reverse"><path d="M0 0 L10 5 L0 10 z" fill="#0f172a"/></marker>
<marker id="mProto" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="8" markerHeight="8" orient="auto-start-reverse"><path d="M1 1 L9 5 L1 9" fill="none" stroke="#0369a1" stroke-width="1.6"/></marker>
<marker id="mEgr" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="8" markerHeight="8" orient="auto-start-reverse"><path d="M0 0 L10 5 L0 10 z" fill="#b91c1c"/></marker>
<marker id="mEps" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="8" markerHeight="8" orient="auto-start-reverse"><path d="M1 1 L9 5 L1 9" fill="none" stroke="#7c3aed" stroke-width="1.6"/></marker>
</defs></svg>`;

// ---------- in-figure viewer (2026-11-28, owner: the figure could not be enlarged,
// browser zoom grew the whole page while the figure stayed fitted to its width) ----------
// Ctrl/⌘ + wheel and a touchpad pinch (which arrives as a ctrl wheel) zoom THIS figure
// about the pointer; a plain wheel still scrolls the page, so the page below a figure
// stays reachable. Once zoomed, a drag pans (mouse, pen, or one finger: a zoomed stage
// takes `touch-action: none`), a ctrl wheel during a drag is ignored, and print shows the
// whole figure; buttons zoom about the centre, fit, and put the figure full screen. The transform is CSS on the svg element itself, never
// an attribute inside the scene (selfcheck precondition #1), and getBBox stays in user
// units, so the measuring pass reads the same numbers. Input work runs once per frame;
// layout is read in the frame before the write, or at the gesture start.
// `viewer: false` in build() opts emits the page without it.
const VIEWER_CSS = `
  .zoombar { display: flex; gap: 6px; align-items: center; flex-wrap: wrap; padding: 4px 16px; font-size: 12px; color: #475569; }
  .zoombar button { font: inherit; min-width: 32px; padding: 3px 8px; border-radius: 6px; border: 1px solid #cbd5e1; background: #f8fafc; color: #0f172a; cursor: pointer; }
  .zoombar output { min-width: 3.5em; text-align: center; font-variant-numeric: tabular-nums; color: #0f172a; }
  .stage { overflow: hidden; }
  .stage svg.dia { transform-origin: 0 0; }
  .stage.zoomed { cursor: grab; touch-action: none; }
  .stage.drag { cursor: grabbing; user-select: none; }
  .fig:fullscreen { background: #fff; display: flex; flex-direction: column; }
  .fig:fullscreen .stage { flex: 1; min-height: 0; }
  .fig:fullscreen svg.dia { height: 100%; max-height: none; }
  @media print { .zoombar { display: none; } .stage svg.dia { transform: none !important; } }`;

const VIEWER_JS = `(function () {
  'use strict';
  const MAX = 8;
  document.querySelectorAll('.fig').forEach((fig) => {
    const stage = fig.querySelector('.stage'), svg = stage.querySelector('svg.dia'), out = fig.querySelector('.zoombar output');
    const full = fig.querySelector('[data-z="full"]');
    const st = { k: 1, x: 0, y: 0 };
    let box = null, frame = 0, wheel = null, drag = null, move = null, isFull = false;
    const measure = () => { box = { w: stage.clientWidth, h: stage.clientHeight }; };
    const clamp = () => {
      if (!box) measure();
      if (st.k < 1.001) st.k = 1;
      st.k = Math.min(MAX, st.k);
      st.x = Math.min(0, Math.max(box.w * (1 - st.k), st.x));
      st.y = Math.min(0, Math.max(box.h * (1 - st.k), st.y));
    };
    const write = () => {
      svg.style.transform = st.k === 1 ? '' : 'translate(' + st.x + 'px,' + st.y + 'px) scale(' + st.k + ')';
      stage.classList.toggle('zoomed', st.k > 1);
      out.textContent = Math.round(st.k * 100) + '%';
    };
    const zoomAt = (f, px, py) => {
      const k = Math.min(MAX, Math.max(1, st.k * f));
      st.x = px - (px - st.x) * k / st.k; st.y = py - (py - st.y) * k / st.k; st.k = k; clamp();
    };
    const reset = () => { st.k = 1; st.x = 0; st.y = 0; };
    const stop = () => { drag = null; move = null; stage.classList.remove('drag'); };
    const tick = () => {
      frame = 0;
      if (wheel) { const r = stage.getBoundingClientRect(); measure(); zoomAt(wheel.f, wheel.cx - r.left, wheel.cy - r.top); wheel = null; }
      if (drag && move) { st.x = drag.x + move.cx - drag.cx; st.y = drag.y + move.cy - drag.cy; move = null; clamp(); }
      write();
    };
    const schedule = () => { if (!frame) frame = requestAnimationFrame(tick); };
    stage.addEventListener('wheel', (e) => {
      if (!(e.ctrlKey || e.metaKey)) return;
      e.preventDefault();
      if (drag) return;
      const d = e.deltaY * (e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? 400 : 1);
      wheel = { f: (wheel ? wheel.f : 1) * Math.exp(-d * 0.002), cx: e.clientX, cy: e.clientY };
      schedule();
    }, { passive: false });
    stage.addEventListener('pointerdown', (e) => {
      if (drag || st.k === 1 || e.button !== 0) return;
      measure(); wheel = null; drag = { x: st.x, y: st.y, cx: e.clientX, cy: e.clientY };
      stage.setPointerCapture(e.pointerId); stage.classList.add('drag');
    });
    stage.addEventListener('pointermove', (e) => { if (drag) { move = { cx: e.clientX, cy: e.clientY }; schedule(); } });
    stage.addEventListener('pointerup', (e) => {
      if (!drag) return;
      st.x = drag.x + e.clientX - drag.cx; st.y = drag.y + e.clientY - drag.cy; clamp(); write(); stop();
    });
    stage.addEventListener('pointercancel', stop);
    if (!(document.fullscreenEnabled && fig.requestFullscreen)) full.hidden = true;
    fig.querySelector('.zoombar').addEventListener('click', (e) => {
      const b = e.target.closest('button');
      if (!b) return;
      if (b === full) {
        const p = document.fullscreenElement ? document.exitFullscreen() : fig.requestFullscreen();
        if (p && p.catch) p.catch((err) => { full.hidden = true; console.error('archdiag viewer: full screen refused:', err && err.message); });
        return;
      }
      stop(); measure();
      if (b.dataset.z === 'fit') reset();
      else zoomAt(b.dataset.z === 'in' ? 1.25 : 0.8, box.w / 2, box.h / 2);
      write();
    });
    document.addEventListener('fullscreenchange', () => {
      const on = document.fullscreenElement === fig;
      if (on === isFull && !drag) return;
      isFull = on; stop(); wheel = null; box = null; reset(); write();
      full.textContent = on ? '離開全螢幕' : '全螢幕';
    });
    window.addEventListener('resize', () => {
      box = null;
      if (st.k > 1 && stage.clientWidth) { clamp(); write(); }
    });
  });
})();`;

const viewerBar = (v) => `<div class="zoombar" role="group" aria-label="${esc(v.title)}：縮放">
    <button type="button" data-z="out" aria-label="縮小">－</button><output aria-live="off">100%</output><button type="button" data-z="in" aria-label="放大">＋</button>
    <button type="button" data-z="fit">符合畫面</button><button type="button" data-z="full">全螢幕</button>
    <span>Ctrl＋滾輪或觸控板雙指縮放這張圖；放大後拖曳平移</span>
  </div>`;

// ---------- page assembly ----------
export function pageHtml({ grid = 8, doc, views, sections, selfcheckNotes, viewer = true }) {
  // a missing doc string used to print the literal "undefined" into the page; a missing
  // sections array crashed with a TypeError
  const missing = ['title', 'h1', 'legendbar', 'footerNote'].filter((k) => typeof doc?.[k] !== 'string');
  if (missing.length || !Array.isArray(sections))
    throw new Error(`pageHtml(): doc.${missing.join(', doc.') || '…'} must be strings ('' allowed) and sections an array`
      + (Array.isArray(sections) ? '' : ' (sections is missing)'));
  const tabs = views.map((v, i) => `<button class="tab${i === 0 ? ' on' : ''}" data-tab="${esc(v.id)}">${esc(v.title)}</button>`).join('');
  const svgOf = (v) => `<svg class="dia" data-view="${esc(v.id)}" viewBox="0 0 ${v.vb[0]} ${v.vb[1]}" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="t-${esc(v.id)} d-${esc(v.id)}">
    <title id="t-${esc(v.id)}">${esc(v.title)}</title>
    <desc id="d-${esc(v.id)}">${esc(v.subtitle)}</desc>
    <g class="scene">${viewSvg(v)}</g>
  </svg>`;
  const panes = views.map((v, i) => `
<section class="pane${i === 0 ? ' on' : ''}" id="pane-${esc(v.id)}">
  <p class="note">${esc(v.subtitle)}　宣告：${v.declared.map(esc).join('；')}</p>
  ${viewer ? `<div class="fig">\n  ${viewerBar(v)}\n  <div class="stage">${svgOf(v)}</div>\n  </div>` : svgOf(v)}
</section>`).join('\n');
  const sectionHtml = sections.map((s) => `  <h2>${s.h2}</h2>${s.html}`).join('\n');
  // The decision-vertex check is emitted only into pages that draw a decision
  // node, so every page issued before 2026-10-29 keeps its embedded script bytes.
  const flow = views.some((v) => (v.nodes || []).some((n) => n.kind === 'decision'));
  const script = inPageScript({ grid, viewCount: views.length, notes: selfcheckNotes, flow });
  return `<!doctype html>
<html lang="${esc(doc.lang || 'zh-Hant')}" data-page-class="${esc(doc.pageClass || 'diagram')}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${doc.title}</title>
<style>
  :root { color-scheme: light; }
  body { margin: 0; background: ${SURFACE.page}; color: ${TEXT.title}; font-family: "Segoe UI", "Noto Sans TC", system-ui, sans-serif; }
  header { display: flex; gap: 8px; align-items: center; padding: 10px 16px; border-bottom: 1px solid #e2e8f0; flex-wrap: wrap; }
  header .sp { flex: 1; }
  .tab { font: inherit; font-size: 13px; padding: 6px 12px; border-radius: 8px; border: 1px solid #cbd5e1; background: #f8fafc; cursor: pointer; }
  .tab.on { background: #1d4ed8; color: #fff; border-color: #1d4ed8; }
  #geoStatus { font-size: 13px; padding: 4px 10px; border-radius: 8px; }
  #geoStatus.pass { background: #dcfce7; color: #166534; }
  #geoStatus.fail { background: #fee2e2; color: #991b1b; }
  .pane { display: none; border-bottom: 1px solid #e2e8f0; }
  .pane.on, body.measuring .pane { display: block; }
  svg.dia { display: block; width: 100%; height: auto; max-height: 78vh; }
  main { max-width: 1240px; margin: 0 auto; padding: 16px; }
  h1 { font-size: 18px; margin: 12px 16px 4px; }
  h2 { font-size: 15px; margin: 20px 0 8px; }
  table { border-collapse: collapse; font-size: 12.5px; width: 100%; }
  th, td { border: 1px solid #e2e8f0; padding: 5px 8px; text-align: left; vertical-align: top; }
  th { background: #f8fafc; }
  .note { font-size: 12.5px; color: #475569; margin: 8px 16px; }
  #geoDetail { font-family: Consolas, monospace; font-size: 12px; white-space: pre-wrap; background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; padding: 10px; max-height: 320px; overflow: auto; }
  .legendbar { font-size: 12px; color: #334155; padding: 6px 16px; border-bottom: 1px solid #e2e8f0; }
  @media (max-width: 760px) { main table { display: block; overflow-x: auto; } main td, main th { overflow-wrap: anywhere; min-width: 6em; } .note { overflow-wrap: anywhere; } }${viewer ? VIEWER_CSS : ''}
</style>
</head>
<body>
${DEFS}
<h1>${doc.h1}</h1>
<div class="legendbar">${doc.legendbar}</div>
<header>${tabs}<span class="sp"></span><span id="geoStatus">幾何自檢：執行中…</span></header>
${panes}
<main>
${sectionHtml}
  <h2>幾何自檢輸出（notation-precision §4，B-1 診斷物件格式）</h2>
  <div id="geoDetail">執行中…</div>
  <p class="note">${doc.footerNote}</p>
</main>
<script>
${script}
</script>${viewer ? `\n<script>\n${VIEWER_JS}\n</script>` : ''}
</body>
</html>
`;
}
