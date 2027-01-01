#!/usr/bin/env node
// tools/archdiag/flow-selftest.mjs — two-sided calibration for the flowchart
// notation and line hops (2026-10-29). Every check runs on a known-defective
// input (it must fire) AND a known-clean one (it must stay silent); each case
// asserts on the VALUE the defect changes, never on a pass/fail label alone.
// Usage: node tools/archdiag/flow-selftest.mjs   (exit 0 = all pass, 2 = a case failed)

import { hopPlan, hopPath, hopEdges, bareCrossings, HOP_R } from './hops.mjs';
import { buildAsserts } from './asserts.mjs';
import { validateViews, NODE_KINDS } from './schema.mjs';
import { layoutWarnings } from './layout.mjs';
import { inPageScript } from './selfcheck.mjs';
import { viewSvg, pageHtml, pillBox, PUSH, tagRect, mustOrder } from './emit.mjs';
import { route, applyRoutes } from './route.mjs';

let failed = 0;
const ok = (name, cond, got) => {
  console.log(`${cond ? 'ok  ' : 'FAIL'} ${name}${cond ? '' : '  got: ' + JSON.stringify(got)}`);
  if (!cond) failed++;
};

const node = (id, kind, x, y, w, h, extra = {}) => ({ id, kind, x, y, w, h, t: id, ev: 'selftest', ...extra });
const edge = (id, from, to, pts, extra = {}) => ({ id, type: 'trans', from, to, pts, ev: 'selftest', ...extra });
const view = (nodes, edges, extra = {}) => ({ id: 'v', title: 'v', subtitle: 'v?', declared: ['selftest'], vb: [400, 400], nodes, edges, ...extra });

// ---- crossing fixture: A runs horizontally at y=200, B vertically at x=200
const crossNodes = [node('a1', 'proc', 40, 184, 48, 32), node('a2', 'proc', 312, 184, 48, 32),
  node('b1', 'proc', 176, 40, 48, 32), node('b2', 'proc', 176, 328, 48, 32)];
const crossEdges = [edge('A', 'a1', 'a2', [[88, 200], [312, 200]]), edge('B', 'b1', 'b2', [[200, 72], [200, 328]])];

// 1. hop plan — positive: a crossing in a hop view gets exactly one hop on the horizontal edge, at x=200
{
  const p = hopPlan(view(crossNodes, crossEdges, { crossingStyle: 'hop', declaredCrossings: 1 }));
  ok('hop: crossing in a hop view -> one hop on A at x=200', p.hops.get('A')?.get(1)?.join() === '200' && !p.hops.has('B'), [...p.hops]);
  ok('hop: no problems when there is room', p.problems.length === 0, p.problems);
}
// 1b. edge labels: who sets the line going, how, what (2027-01-01, inbox 105)
{
  const two = [node('p', 'proc', 24, 184, 64, 48), node('q', 'store', 312, 184, 64, 48)];
  const e = (id, extra = {}, y = 208) => edge(id, 'p', 'q', [[88, y], [312, y]], { type: 'data', ...extra });
  const svg = (x) => viewSvg(view(two, [x]));
  const old = svg(e('e', { pill: '寫入', pillAt: [200, 208] }));
  ok('label: a pill-only edge keeps its bytes', old.includes('<rect class="pillbg" x="183" y="199" width="34" height="18" rx="9"') && old.includes('<text class="lbl" x="200" y="212" font-size="11" fill="#334155" text-anchor="middle">寫入</text>') && !/data-push|tspan|must/.test(old), old);
  for (const k of Object.keys(PUSH)) {
    const s = svg(e('e', { pill: '寫入', push: k, pillAt: [200, 208] }));
    ok(`label: push ${k} -> its letter and data-push`, s.includes(`data-push="${k}"`) && s.includes(`>${PUSH[k].glyph}</text>`), s);
  }
  const full = { pill: '寫入', times: 5, carries: ['吃了什麼', '明天的吃法'], push: 'ai', pillAt: [200, 208] };
  const s = svg(e('e', full)), b = pillBox(full);
  ok('label: how is bold with ×5, what goes is listed under it', /font-weight="700">寫入 ×5<\/tspan><tspan[^>]*>吃了什麼<\/tspan><tspan[^>]*>明天的吃法/.test(s), s);
  ok('label: the drawn box is pillBox', s.includes(`x="${200 - b.w / 2}" y="${208 - b.dy}" width="${b.w}" height="${b.h}"`) && b.h === 54, b);
  const raw = view(two, [{ id: 'e', type: 'data', from: 'p', to: 'q', ev: 'selftest', ...full, pillAt: undefined }]);
  const placed = applyRoutes(raw, route(raw, { grid: 8 })).edges[0];
  ok('label: the router places a tall label clear of both boxes', placed.pillAt && Math.abs(placed.pillAt[0] - 200) + b.w / 2 <= 112, placed);
  // the tall label's own height counts: text just above the line leaves room for an 18px pill only
  const low = view([...two, node('n', 'note', 120, 168, 160, 24, { t: '一行字一行字一行字一行' })], [{ id: 'e', type: 'data', from: 'p', to: 'q', ev: 'selftest', ...full }]);
  const lowAt = applyRoutes(low, route(low, { grid: 8 })).edges[0].pillAt;
  ok('label: the router measures the tall label by its real height', lowAt && lowAt[1] - b.h / 2 >= 187, lowAt);
  // a line with a turn: the place the old search takes first (the middle of the longest run) would hide the turn
  const ell = (extra) => { const v = view([node('p', 'proc', 24, 104, 64, 48), node('q', 'store', 232, 152, 64, 48)], [{ id: 'e', type: 'data', from: 'p', to: 'q', fromSide: 'right', toSide: 'left', ev: 'selftest', ...extra }]);
    const r = applyRoutes(v, route(v, { grid: 8 })).edges[0]; const k = pillBox(r), x = r.pillAt[0] - k.w / 2, y = r.pillAt[1] - k.dy;
    return { turns: r.pts.length - 2, hid: r.pts.slice(1, -1).filter(([a, c]) => a > x && a < x + k.w && c > y && c < y + k.h).length }; };
  const el = ell({ pill: '發布', carries: ['程式、字型'], push: 'human' });
  ok('label: a big label leaves every turn of its line in sight', el.turns === 2 && el.hid === 0, el);
  // the line's far end and a crossing stay in sight too
  const X = (extra, nodes, edges) => { const v = view(nodes, edges(extra), { declaredCrossings: 1 }); const es = applyRoutes(v, route(v, { grid: 8 })).edges, q = es[0], k = pillBox(q); return { f: es[1]?.pts?.length, at: q.pillAt, l: q.pillAt[0] - k.w / 2, r: q.pillAt[0] + k.w / 2, t: q.pillAt[1] - k.dy, b: q.pillAt[1] + k.h - k.dy }; };
  const one = (x) => [{ id: 'e', type: 'data', from: 'p', to: 'q', ev: 'selftest', ...x }];
  const near = X({ pill: '寫入', push: 'ai' }, [node('p', 'proc', 24, 184, 64, 48), node('q', 'store', 168, 184, 64, 48)], one);
  ok('label: the arrowhead stays in sight', near.r <= 168 - 12 || near.b <= 208 - 12 || near.t >= 208 + 12, near);
  const cross = X({ pill: '寫入', push: 'ai' }, [node('p', 'proc', 24, 184, 64, 48), node('q', 'store', 312, 184, 64, 48), node('a', 'proc', 168, 40, 64, 48), node('b', 'proc', 168, 328, 64, 48)],
    (x) => [...one(x), { id: 'f', type: 'data', from: 'a', to: 'b', fromSide: 'bottom', toSide: 'top', ev: 'selftest' }]);
  ok('label: a crossing and its hop stay in sight', cross.f === 2 && (cross.r <= 200 - HOP_R || cross.l >= 200 + HOP_R || cross.b <= 208 - HOP_R || cross.t >= 208), cross);
  // no place shows the whole way in so short a gap: the label still leaves both boxes (the second pass's fallback)
  const tightN = [node('p', 'proc', 24, 104, 64, 48), node('q', 'store', 152, 152, 64, 48)];
  const tight = X({ pill: '發布', push: 'human', carries: ['程式、字型'] }, tightN, (x) => [{ ...one(x)[0], fromSide: 'right', toSide: 'left' }]);
  ok('label: with no good place a big label still leaves the boxes', !tightN.some((n) => tight.l < n.x + n.w && tight.r > n.x && tight.t < n.y + n.h && tight.b > n.y), tight);
  const bare = view(two, [{ id: 'e', type: 'data', from: 'p', to: 'q', ev: 'selftest', push: 'clock' }]);
  ok('label: a mark without words is placed too', Array.isArray(applyRoutes(bare, route(bare, { grid: 8 })).edges[0].pillAt), '');
  const bad = (x) => validateViews([view(two, [e('e', x)])]).join('|');
  ok('schema: unknown push named', /push: unknown "robot"/.test(bad({ push: 'robot', pillAt: [200, 208] })), '');
  ok('schema: carries without a pill named', /carries: needs a pill/.test(bad({ carries: ['a'], pillAt: [200, 208] })), '');
  ok('schema: times 1 named', /times: must be/.test(bad({ pill: 'a', times: 1, pillAt: [200, 208] })), '');
  ok('schema: push without pillAt named', /push requires pillAt/.test(bad({ push: 'ai' })), bad({ push: 'ai' }));
  ok('schema: a full label passes', bad(full) === '', bad(full));
  const L18 = (es, extra = {}) => layoutWarnings([view(two, es, extra)]).warnings.filter((w) => w.code === 'L18');
  ok('layout L18: two same moves -> one WARN naming both', L18([e('a', {}, 200), e('b', {}, 216)]).length === 1 && /a, b/.test(L18([e('a', {}, 200), e('b', {}, 216)])[0].message), L18([e('a', {}, 200), e('b', {}, 216)]));
  ok('layout L18: different pushers -> silent', L18([e('a', { push: 'ai', pillAt: [200, 200] }, 200), e('b', { push: 'clock', pillAt: [200, 216] }, 216)]).length === 0, '');
  ok('layout L18: two transitions -> silent', L18([e('a', { type: 'trans' }, 200), e('b', { type: 'trans' }, 216)]).length === 0, '');
  ok('layout L18: there and back -> silent', L18([e('a', {}, 200), edge('b', 'q', 'p', [[312, 216], [88, 216]], { type: 'data' })]).length === 0, '');
  ok('layout L18: messages between lifelines -> silent', L18([e('a', {}, 200), e('b', {}, 216)], { containers: [{ id: 'l', x: 0, y: 0, w: 8, h: 400, title: '', role: 'lifeline' }] }).length === 0, '');
  ok('layout L18: an untitled group is no lifeline -> still one WARN', L18([e('a', {}, 200), e('b', {}, 216)], { containers: [{ id: 'g', x: 0, y: 0, w: 400, h: 400 }] }).length === 1, '');
  // must look / why a person / seen by someone (2027-01-01)
  const hum = { pill: '不一樣', push: 'human', why: '要人判斷', must: '錯的會<上線', pillAt: [200, 208] };
  const ms = svg(e('e', hum)), mb = pillBox(hum);
  ok('must: a line prints why, what goes wrong (escaped) and its tag', /要人判斷<\/tspan><tspan[^>]*>不看：錯的會&lt;上線<\/tspan>/.test(ms) && ms.includes('>必看 1</text>') && mb.h === 60, ms);
  const nodesM = [node('p', 'proc', 24, 184, 128, 64, { must: '漏掉' }), node('q', 'store', 248, 40, 128, 64, { must: '錯', seen: true })];
  const mv = view(nodesM, [edge('e', 'p', 'q', [[152, 216], [312, 216], [312, 104]], { type: 'data' })]), mp = viewSvg(mv);
  ok('must: tags are numbered from the top', /data-id="p".*必看 2/.test(mp) && /data-id="q".*必看 1/.test(mp), mp);
  ok('must: the node gets a dark outline, others keep theirs', /data-id="p".*stroke="#0f172a" stroke-width="2.4"/.test(mp) && !/stroke-width="2.4"/.test(svg(e('e'))), '');
  ok('seen: one eye, on the marked node only', (mp.match(/class="eye"/g) || []).length === 1 && /data-id="q".*class="eye"/.test(mp), '');
  ok('schema: a full must/why/seen view passes', validateViews([mv]).length === 0 && bad(hum) === '', [validateViews([mv]), bad(hum)]);
  for (const [name, x, re] of [['why without a person', { pill: 'a', push: 'ai', why: 'b', pillAt: [200, 208] }, /why: a non-empty/], ['an empty must', { ...hum, must: '' }, /must: must say/], ['must without a pill', { must: 'x', push: 'ai', pillAt: [200, 208] }, /must: needs a pill/]])
    ok(`schema: ${name} named`, re.test(bad(x)), bad(x));
  const one1 = (n) => validateViews([view([n], [])]).join();
  ok('schema: seen on a decision and a tag above the frame named', /seen: a decision/.test(one1(node('d', 'decision', 24, 24, 96, 64, { seen: true }))) && /must: the tag stands/.test(one1(node('d', 'proc', 24, 16, 96, 64, { must: 'x' }))), '');
  // the tag's words against every other text of the drawing, boxes estimated with the tallest fallback font
  // (1.455 em, M6): the in-page check compares whole text elements, so a tag beside a wide line below it counts
  const clash = (v) => { const T = [...viewSvg(v).matchAll(/<text class="lbl"([^>]*)>(.*?)<\/text>/g)].map(([, a, body]) => {
      const at = (s, k) => +(s.match(new RegExp(` ${k}="([-\\d.]+)"`)) || [])[1], size = at(a, 'font-size'), mid = /middle/.test(a);
      const rows = body.includes('<tspan') ? [...body.matchAll(/<tspan([^>]*)>(.*?)<\/tspan>/g)].map((m) => [at(m[1], 'x'), at(m[1], 'y'), m[2]]) : [[at(a, 'x'), at(a, 'y'), body]];
      const B = rows.map(([x, y, t]) => { const w = [...t].reduce((s, c) => s + (c.charCodeAt(0) > 255 ? size : size * 0.55), 0); return [mid ? x - w / 2 : x, y - size * 1.13, mid ? x + w / 2 : x + w, y + size * 0.325]; });
      return { t: body, b: [Math.min(...B.map((b) => b[0])), Math.min(...B.map((b) => b[1])), Math.max(...B.map((b) => b[2])), Math.max(...B.map((b) => b[3]))] }; });
    return T.filter((t) => /^必看/.test(t.t)).flatMap((t) => T.filter((u) => u !== t && u.b[0] < t.b[2] + 2 && u.b[2] + 2 > t.b[0] && u.b[1] < t.b[3] + 2 && u.b[3] + 2 > t.b[1]).map((u) => `${t.t} / ${u.t}`)); };
  ok('must: a wide line under the tag does not reach it', clash(view(two, [e('e', { ...hum, pillAt: [200, 80], must: '錯的拼音會跟著卡片一起上線，學的人會學錯' })])).join() === '', clash(view(two, [e('e', { ...hum, pillAt: [200, 80], must: '錯的拼音會跟著卡片一起上線，學的人會學錯' })])));
  for (const k of NODE_KINDS) { // every kind, height and number of lines: where the text fits its box the tag is clear; where it does not, L19 says so
    const bad2 = []; let fits = 0, short = 0;
    for (const h of [32, 48, 64, 80, 96]) for (const l of [[], ['一句說明'], ['一句說明', '第二句']]) {
      const v = view([node('m', k, 24, 40, 192, h, { t: '標題很長很長', l, must: '漏掉' })], []), tall = layoutWarnings([v]).warnings.some((w) => /box-too-short/.test(w.message));
      tall ? short++ : fits++; if (!tall && clash(v).length) bad2.push(`h${h} l${l.length}: ${clash(v)}`); }
    ok(`must: a ${k} title stays clear of the tag wherever its text fits`, !bad2.length && fits >= 5 && short >= 3, { bad2, fits, short }); }
  ok('must: on a narrow box the tag leaves the top centre free', tagRect({ x: 0, y: 40, w: 96, h: 48 }).x >= 60, tagRect({ x: 0, y: 40, w: 96, h: 48 }));
  ok('must: a tall label is numbered by its top', mustOrder({ nodes: [{ id: 'n', must: 'x', x: 0, y: 190 }], edges: [{ ...e('e', hum) }] }).get('e:e') === 1, '');
  ok('schema: why on a line the caption speaks for passes, on an AI line it is named', bad({ pill: 'a', why: 'b', pillAt: [200, 208] }) === '' && /why: a non/.test(bad({ pill: 'a', push: 'ai', why: 'b', pillAt: [200, 208] })), bad({ pill: 'a', why: 'b', pillAt: [200, 208] }));
  ok('schema: a mark on a container named', /g\.must: drawn on/.test(validateViews([view(two, [], { containers: [{ id: 'g', x: 0, y: 0, w: 400, h: 400, must: 'x' }] })]).join()), '');
  const L19 = (ns, es) => layoutWarnings([view(ns, es)]).warnings.filter((w) => w.code === 'L19').map((w) => w.message).join('|');
  const many = (f) => [0, 1, 2, 3].map((i) => node(`n${i}`, 'proc', 24, 24 + 80 * i, 128, 56, f(i)));
  ok('layout L19: four must tags -> WARN, three -> silent', /4 must-look/.test(L19(many(() => ({ must: 'x' })), [])) && L19(many((i) => (i ? { must: 'x' } : {})), []) === '', '');
  ok('layout L19: three of four boxes seen -> WARN, two -> silent', /3 of 4 boxes/.test(L19(many((i) => (i ? { seen: true } : {})), [])) && L19(many((i) => (i > 1 ? { seen: true } : {})), []) === '', '');
  const lines4 = (k) => [200, 208, 216, 224].map((y, i) => e(`e${i}`, { type: 'trans', ...(i < k ? { push: 'human', pillAt: [200, y] } : {}) }, y));
  ok('layout L19: a pusher on three of four lines -> WARN, two -> silent', /3 of 4 lines/.test(L19(two, lines4(3))) && L19(two, lines4(2)) === '', '');
  ok('layout L19: a tag over the box above -> WARN, 24 px apart -> silent', /tag-on-box: the must-look tag of b covers box a/.test(L19([node('a', 'proc', 24, 24, 128, 56), node('b', 'proc', 24, 96, 128, 64, { must: 'x' })], [])) && L19([node('a', 'proc', 24, 24, 128, 56), node('b', 'proc', 24, 104, 128, 64, { must: 'x' })], []) === '', '');
  ok('layout L19: an unknown pusher on every line stays silent', L19(two, lines4(4).map((x) => ({ ...x, push: 'unknown' }))) === '', '');
  ok('layout L19: a tag over a line -> WARN, beside it -> silent', /tag-on-line/.test(L19(nodesM, [edge('e', 'q', 'p', [[312, 104], [312, 150], [110, 150], [110, 184]])])) && L19(nodesM, [edge('e', 'q', 'p', [[312, 104], [312, 150], [60, 150], [60, 184]])]) === '', '');
  const L6 = (x) => layoutWarnings([view([node('s', 'proc', 24, 24, 96, 48, { t: '六個字的標題', ...x })], [])]).warnings.some((w) => w.code === 'L6');
  ok('layout L6: the eye needs its own room', L6({ seen: true }) && !L6({}), '');
  const doc = { title: 't', h1: 'h', legendbar: 'L', footerNote: '' };
  const pg = (x) => pageHtml({ doc, views: [view(two, [x])], sections: [] });
  const withMark = pg(e('e', { push: 'clock', pillAt: [200, 208] }));
  ok('legend: lists the mark used and no other', withMark.includes(PUSH.clock.means) && !withMark.includes(PUSH.human.means), '');
  const lg = pageHtml({ doc, views: [mv], sections: [] });
  ok('legend: must and eye are explained when used', lg.includes('沒人看就會錯') && lg.includes('有人會看這個畫面') && !withMark.includes('沒人看就會錯'), '');
  ok('legend: a page with no mark keeps its legend bytes', pg(e('e')).includes('<div class="legendbar">L</div>'), '');
}
// 2. hop plan — default is hop (2026-11-01); 'plain' pin draws nothing; no crossing draws nothing
{
  const dflt = hopPlan(view(crossNodes, crossEdges, { declaredCrossings: 1 }));
  ok('hop: view without crossingStyle (default) -> one hop on A', dflt.hops.get('A')?.get(1)?.join() === '200', [...dflt.hops]);
  const plain = hopPlan(view(crossNodes, crossEdges, { crossingStyle: 'plain', declaredCrossings: 1 }));
  ok('hop: plain pin -> 0 hops', plain.hops.size === 0, [...plain.hops]);
  const bare = bareCrossings(view(crossNodes, crossEdges, { crossingStyle: 'plain' }));
  ok('bare: plain pin with a crossing -> one bare crossing A×B at 200,200', bare.length === 1 && bare[0].edge === 'A' && bare[0].other === 'B' && bare[0].at.join() === '200,200', bare);
  ok('bare: default (hop) view -> none reported', bareCrossings(view(crossNodes, crossEdges, {})).length === 0, '');
  const l7 = layoutWarnings([view(crossNodes, crossEdges, { crossingStyle: 'plain', declaredCrossings: 1 })]).warnings.filter((w) => w.code === 'L7');
  ok('layout L7: plain pin with a crossing -> one WARN', l7.length === 1, l7);
  const l7c = layoutWarnings([view(crossNodes, crossEdges, { declaredCrossings: 1 })]).warnings.filter((w) => w.code === 'L7');
  ok('layout L7: default hop view -> silent', l7c.length === 0, l7c);
  const he = hopEdges(crossEdges);
  ok('hopEdges: shared helper hops A and leaves B straight', /A5 5 0 0 1 205 200/.test(he.d.get('A')) && he.d.get('B') === 'M200 72 L200 328' && he.problems.length === 0, [...he.d]);
  const apart = [edge('A', 'a1', 'a2', [[88, 200], [312, 200]]), edge('B', 'b1', 'b2', [[200, 72], [200, 150]])];
  const p = hopPlan(view(crossNodes, apart, { crossingStyle: 'hop' }));
  ok('hop: segments that do not cross -> 0 hops', p.hops.size === 0, [...p.hops]);
}
// 3. hop path — the hop arc goes UP in both travel directions; no hops = the old path string
{
  const fwd = hopPath(crossEdges[0], new Map([[1, [200]]]));
  ok('hopPath: left->right arc sweep 1 around x=200', fwd === `M88 200 L${200 - HOP_R} 200 A${HOP_R} ${HOP_R} 0 0 1 ${200 + HOP_R} 200 L312 200`, fwd);
  const back = hopPath({ pts: [[312, 200], [88, 200]] }, new Map([[1, [200]]]));
  ok('hopPath: right->left arc sweep 0 (bump still up)', back.includes(`A${HOP_R} ${HOP_R} 0 0 0 ${200 - HOP_R} 200`), back);
  ok('hopPath: no hops -> legacy M/L string', hopPath(crossEdges[0], undefined) === 'M88 200 L312 200', hopPath(crossEdges[0]));
}
// 4. hop room — positive: a crossing 4px from a bend has no room; negative covered by case 1
{
  const tight = [edge('A', 'a1', 'a2', [[88, 200], [204, 200], [204, 216], [312, 216]]), edge('B', 'b1', 'b2', [[200, 72], [200, 328]])];
  const n2 = [...crossNodes.slice(0, 1), node('a2', 'proc', 312, 200, 48, 32), ...crossNodes.slice(2)];
  const p = hopPlan(view(n2, tight, { crossingStyle: 'hop' }));
  ok('hop: crossing 4px from a bend -> hop-no-room, no hop drawn', p.problems.length === 1 && p.problems[0].code === 'hop-no-room' && !p.hops.has('A'), p);
  const w = layoutWarnings([view(n2, tight, { crossingStyle: 'hop' })]).warnings.filter((x) => x.code === 'L5');
  ok('layout L5 fires on the no-room crossing', w.length === 1, w);
  const clean = layoutWarnings([view(crossNodes, crossEdges, { crossingStyle: 'hop' })]).warnings.filter((x) => x.code === 'L5');
  ok('layout L5 silent when the hop has room', clean.length === 0, clean);
}
// 5. junction dot — positive: two edges leave one anchor and split; negative: a plain crossing is no join
{
  const jn = [node('s', 'proc', 176, 40, 48, 32), node('l', 'proc', 40, 300, 48, 32), node('r', 'proc', 312, 300, 48, 32)];
  const je = [edge('L', 's', 'l', [[200, 72], [200, 160], [64, 160], [64, 300]]), edge('R', 's', 'r', [[200, 72], [200, 160], [336, 160], [336, 300]])];
  const p = hopPlan(view(jn, je, { crossingStyle: 'hop' }));
  ok('junction: split point (200,160) gets exactly one dot', p.dots.length === 1 && p.dots[0].at.join() === '200,160', p.dots);
  // same geometry, no common node: riding one track is not a join -> no dot
  const ju = [edge('L', 's', 'l', je[0].pts), edge('R', 'x', 'r', je[1].pts)];
  const pu = hopPlan(view([...jn, node('x', 'proc', 400, 40, 48, 32)], ju, { crossingStyle: 'hop' }));
  ok('junction: unrelated edges on one track -> 0 dots', pu.dots.length === 0, pu.dots);
  // common corner: both turn together at (200,160), split only at (264,160)->down
  const jc = [edge('L', 's', 'l', [[200, 72], [200, 160], [264, 160], [264, 300]]), edge('R', 's', 'r', [[200, 72], [200, 160], [336, 160], [336, 300]])];
  const pc = hopPlan(view(jn, jc, { crossingStyle: 'hop' }));
  ok('junction: shared corner gets no dot, the split does', pc.dots.length === 1 && pc.dots[0].at.join() === '264,160', pc.dots);
  const c = hopPlan(view(crossNodes, crossEdges, { crossingStyle: 'hop' }));
  ok('junction: a crossing is not a join -> 0 dots', c.dots.length === 0, c.dots);
  const svg = viewSvg(view(jn, je, { crossingStyle: 'hop' }));
  ok('emit: the dot is drawn as circle.junction', (svg.match(/class="junction"/g) || []).length === 1, svg.length);
}
// 6. emit — a hop view draws the arc and keeps data-pts as the orthogonal polyline (in-page checks read pts)
{
  const svg = viewSvg(view(crossNodes, crossEdges, { crossingStyle: 'hop', declaredCrossings: 1 }));
  ok('emit: hop view path contains an arc', / A5 5 0 0 1 205 200 /.test(svg), svg.slice(0, 300));
  ok('emit: data-pts unchanged by the hop', svg.includes('data-pts="88,200,312,200"'), '');
  const plainSvg = viewSvg(view(crossNodes, crossEdges, { crossingStyle: 'plain', declaredCrossings: 1 }));
  ok('emit: plain pin has no arc', !/ A5 /.test(plainSvg), '');
  const dfltSvg = viewSvg(view(crossNodes, crossEdges, { declaredCrossings: 1 }));
  ok('emit: default view draws the arc', / A5 5 0 0 1 205 200 /.test(dfltSvg), '');
}

// ---- flowchart fixture: start capsule -> decision -> yes (down) / no (right)
const fNodes = [node('st', 'term', 120, 24, 160, 48), node('q', 'decision', 120, 120, 160, 96, { t: '合適嗎？' }),
  node('yes', 'proc', 120, 264, 160, 48), node('no', 'proc', 328, 144, 64, 48)];
const fEdges = [edge('e1', 'st', 'q', [[200, 72], [200, 120]]), edge('e2', 'q', 'yes', [[200, 216], [200, 264]], { pill: '是', pillAt: [216, 240] }),
  edge('e3', 'q', 'no', [[280, 168], [328, 168]], { pill: '否', pillAt: [304, 152] })];

// 7. decision vertex — negative: the fixture's ends sit on vertices; positive: an end 16px off the vertex FAILs
{
  const clean = buildAsserts([view(fNodes, fEdges)], 8).filter((m) => /vertices|decision|term/.test(m));
  ok('assert: edges on decision vertices -> no vertex problem', clean.length === 0, clean);
  const off = fEdges.map((e) => (e.id === 'e3' ? { ...e, pts: [[280, 184], [328, 184]] } : e));
  const bad = buildAsserts([view(fNodes, off)], 8).filter((m) => /not one of its vertices/.test(m));
  ok('assert: end at (280,184) on the facet -> FAIL names e3', bad.length === 1 && bad[0].includes('e3'), bad);
}
// 8. shape sizes — decision w not a multiple of 2*grid FAILs; term h > w FAILs
{
  const odd = fNodes.map((n) => (n.id === 'q' ? { ...n, w: 168 } : n));
  ok('assert: decision w=168 -> multiple-of-16 FAIL', buildAsserts([view(odd, [])], 8).some((m) => /decision w=168/.test(m)), buildAsserts([view(odd, [])], 8));
  const tall = fNodes.map((n) => (n.id === 'st' ? { ...n, w: 40, h: 48 } : n));
  ok('assert: term h>w -> capsule FAIL', buildAsserts([view(tall, [])], 8).some((m) => /term h=48 > w=40/.test(m)), '');
  ok('assert: fixture sizes clean', !buildAsserts([view(fNodes, [])], 8).some((m) => /decision w=|term h=/.test(m)), '');
}
// 9. schema — crossingStyle enum; the new kinds and edge type are known
{
  ok('schema: crossingStyle "zigzag" -> FAIL', validateViews([view(fNodes, fEdges, { crossingStyle: 'zigzag' })]).some((m) => /crossingStyle/.test(m)), '');
  const okRun = validateViews([view([...fNodes, node('n', 'note', 8, 300, 96, 24)], [...fEdges, edge('an', 'n', 'yes', [[104, 288], [120, 288]], { type: 'annot' })], { crossingStyle: 'hop' })]);
  ok('schema: term/decision/note + annot + hop accepted', okRun.length === 0, okRun);
}
// 10. decision text — a long question in a small diamond warns (L6); the fixture does not
{
  const cramped = fNodes.map((n) => (n.id === 'q' ? { ...n, w: 96, h: 64, t: '第一句的主詞是論點嗎？' } : n));
  ok('layout L6: long question in 96x64 diamond -> WARN', layoutWarnings([view(cramped, [])]).warnings.some((w) => w.code === 'L6'), '');
  ok('layout L6: 合適嗎？ in 160x96 -> silent', !layoutWarnings([view(fNodes, [])]).warnings.some((w) => w.code === 'L6'), '');
}
// 11. in-page check #11 gating — present only in flow pages; issued-page script unchanged
{
  const base = inPageScript({ grid: 8, viewCount: 1 });
  ok('selfcheck: default script has no check #11', !base.includes('decision-off-vertex'), '');
  ok('selfcheck: flow script carries check #11', inPageScript({ grid: 8, viewCount: 1, flow: true }).includes('decision-off-vertex'), '');
  const doc = { title: 't', h1: 'h', legendbar: '', footerNote: '' };
  ok('pageHtml: a page with a decision gets check #11', pageHtml({ doc, views: [view(fNodes, fEdges)], sections: [] }).includes('decision-off-vertex'), '');
  ok('pageHtml: a page without one does not', !pageHtml({ doc, views: [view(crossNodes, crossEdges)], sections: [] }).includes('decision-off-vertex'), '');
}
// 12. router — routing to a decision anchors on its vertices (side midpoints), never along a facet
{
  // neighbours deliberately OFF the decision's axes: a router that projects the far
  // node's centre onto the facet (the pre-vertex behaviour) lands off-vertex here
  const skew = fNodes.map((n) => (n.id === 'no' ? { ...n, y: 176 } : n.id === 'yes' ? { ...n, x: 152 } : n));
  const raw = view(skew, fEdges.map(({ pts, pillAt, ...e }) => ({ ...e, pts: [[0, 0], [0, 0]] })));
  const routed = applyRoutes(raw, route(raw, { grid: 8 }));
  const probs = buildAsserts([routed], 8).filter((m) => /vertices/.test(m));
  ok('router: every routed end on the decision is a vertex', probs.length === 0, probs.concat(routed.edges.map((e) => e.id + ':' + JSON.stringify(e.pts))));
}

// 13. model ids reach HTML attributes escaped (outside review 2026-11-01: data-id took n.id raw)
{
  const bad = 'a"b<x>&';
  const html = pageHtml({ doc: { title: 't', h1: 'h', legendbar: '', footerNote: '' },
    views: [view([node(bad, 'proc', 40, 184, 48, 32), node('z', 'proc', 312, 184, 48, 32)],
      [edge('e"1', bad, 'z', [[88, 200], [312, 200]])])], sections: [] });
  ok('emit: node id with " < > & is escaped in data-id and data-from', html.includes('data-id="a&quot;b&lt;x&gt;&amp;"')
    && html.includes('data-from="a&quot;b&lt;x&gt;&amp;"') && html.includes('data-edge="e&quot;1"'), '');
  ok('emit: the raw id never reaches the page', !html.includes(bad) && !html.includes('e"1'), '');
  const plain = pageHtml({ doc: { title: 't', h1: 'h', legendbar: '', footerNote: '' }, views: [view(crossNodes, crossEdges)], sections: [] });
  ok('emit: a plain ASCII id is emitted unchanged', plain.includes('data-id="a1"') && plain.includes('data-view="v"'), '');
  const sp = validateViews([{ ...view(crossNodes, crossEdges), id: 'my view' }]);
  ok('schema: a view id with whitespace is refused (aria-labelledby token)', sp.some((m) => /whitespace/.test(m)), sp);
  ok('schema: a view id without whitespace passes that rule', !validateViews([view(crossNodes, crossEdges)]).some((m) => /whitespace/.test(m)), '');
}

// 14. follow-up audit (2026-11-01): malformed input fails with a named message, never a TypeError
{
  const msg = (f) => { try { f(); return 'no error'; } catch (e) { return `${e.constructor.name}: ${e.message}`; } };
  const dangling = view(crossNodes, [edge('e1', 'a1', 'zzz', [[0, 0], [0, 0]])]);
  const rm = msg(() => route(dangling, { grid: 8 }));
  ok('router: a dangling edge target is named (Error, not TypeError)', /^Error: .*e1\.to "zzz"/.test(rm), rm);
  ok('router: a valid view still routes', msg(() => route(view(crossNodes, crossEdges), { grid: 8 })) === 'no error', '');
  const sv = (patch) => validateViews([{ ...view(crossNodes, crossEdges), ...patch }]);
  ok('schema: missing edges is refused', sv({ edges: undefined }).some((m) => /edges must be an array/.test(m)), sv({ edges: undefined }));
  ok('schema: edges: [] passes that rule', !sv({ edges: [] }).some((m) => /edges must be/.test(m)), sv({ edges: [] }));
  ok('schema: null node / edge / container entries are named, not thrown',
    msg(() => sv({ nodes: [...crossNodes, null], edges: [...crossEdges, null], containers: [null] })) === 'no error'
    && sv({ nodes: [...crossNodes, null], edges: [...crossEdges, null], containers: [null] }).filter((m) => /not an object/.test(m)).length === 3, '');
  ok('schema: a container with w <= 0 is refused', sv({ containers: [{ id: 'c', x: 0, y: 0, w: -96, h: 40 }] }).some((m) => /c\.w: must be > 0/.test(m)), '');
  ok('schema: containers that is not an array is refused', sv({ containers: 'abc' }).some((m) => /containers must be an array/.test(m)), '');
  const side = sv({ edges: [{ ...crossEdges[0], fromSide: 'north' }, crossEdges[1]] });
  ok('schema: an unknown fromSide is refused; a known one passes',
    side.some((m) => /fromSide: must be one of/.test(m)) && !sv({ edges: [{ ...crossEdges[0], fromSide: 'right' }, crossEdges[1]] }).some((m) => /fromSide/.test(m)), side);
  const pm = msg(() => pageHtml({ doc: { title: 't', h1: 'h' }, views: [view(crossNodes, crossEdges)], sections: [] }));
  ok('pageHtml: missing doc strings are named instead of printing "undefined"', /doc\.legendbar, doc\.footerNote/.test(pm), pm);
  ok('pageHtml: missing sections is named', /sections is missing/.test(msg(() => pageHtml({ doc: { title: 't', h1: 'h', legendbar: '', footerNote: '' }, views: [view(crossNodes, crossEdges)] }))), '');
  const piped = view(crossNodes.map((n) => (n.id === 'a1' ? { ...n, id: 'a|1' } : n)), [edge('A', 'a|1', 'a2', [[0, 0], [0, 0]]), crossEdges[1]]);
  ok('router: a node id containing "|" still anchors on its own rect', msg(() => {
    const r = applyRoutes(piped, route(piped, { grid: 8 }));
    const p = buildAsserts([r], 8).filter((m) => /start off|end off/.test(m));
    if (p.length) throw new Error(p.join('; '));
  }) === 'no error', '');
}
{
  const { stripOverlay } = await import('./delta.mjs');
  const v = view(crossNodes, [crossEdges[0], { ...crossEdges[1], ov: true }]);
  const ids = stripOverlay([v])[0].edges.map((e) => e.id);
  ok('delta: stripOverlay drops an ov edge between two base nodes', ids.join() === 'A', ids);
  const { validateDeclaration } = await import('./envelope.mjs');
  const decl = (verifiedAt) => validateDeclaration({ covers: { subsystems: ['x'] }, verifiedAt });
  ok('envelope: 2026-13-45 and 2026-02-30 are not calendar dates; 2026-02-28 is',
    decl('2026-13-45').some((m) => /not a calendar date/.test(m)) && decl('2026-02-30').some((m) => /not a calendar date/.test(m)) && !decl('2026-02-28').some((m) => /calendar/.test(m)), decl('2026-13-45'));
  const { spawnSync } = await import('node:child_process');
  const { fileURLToPath } = await import('node:url');
  const topo = fileURLToPath(new URL('./topology.mjs', import.meta.url));
  const fs = await import('node:fs'), os = await import('node:os'), path = await import('node:path');
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'archdiag-topo-'));
  try {
    fs.writeFileSync(path.join(dir, 'hand.html'), '<html><body><svg><rect/></svg></body></html>');
    fs.writeFileSync(path.join(dir, 'empty.html'), '<html><body><svg data-view="v"><rect/></svg></body></html>');
    const rc = (f) => spawnSync(process.execPath, [topo, f], { encoding: 'utf8' }).status;
    ok('topology CLI: a hand-drawn page, a view with no recognised nodes and a missing file exit 3 (not measured), never 0',
      rc(path.join(dir, 'hand.html')) === 3 && rc(path.join(dir, 'empty.html')) === 3 && rc(path.join(dir, 'nope.html')) === 3,
      [rc(path.join(dir, 'hand.html')), rc(path.join(dir, 'empty.html')), rc(path.join(dir, 'nope.html'))]);
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
}

console.log(failed ? `flow selftest: ${failed} FAILED` : 'flow selftest: PASS');
process.exit(failed ? 2 : 0);
