#!/usr/bin/env node
// docs/assets/three-readers.build.mjs — the model behind the README hero (one process, three readers).
//   node docs/assets/three-readers.build.mjs <out-folder> [--lang en]
// Writes page.html (panel 2, drawn by the shipped library) and rows.json (panel 3, the same model as rows).
// A made-up example: the files named in `ev` do not exist. The marks' own words (人, 程, 必看, 不看：) are
// fixed Chinese in the library, so the English page keeps them and its caption explains them.
import fs from 'node:fs';
import path from 'node:path';
import { build } from '../../reference-impl/tools/archdiag/index.mjs';
import { route, applyRoutes } from '../../reference-impl/tools/archdiag/route.mjs';

const out = process.argv[2], en = process.argv.includes('--lang') && process.argv[process.argv.indexOf('--lang') + 1] === 'en';
if (!out || out.startsWith('--')) { console.error('usage: node docs/assets/three-readers.build.mjs <out-folder> [--lang en]'); process.exit(2); }
const T = (zh, english) => (en ? english : zh);
const view = {
  id: 'three', title: T('每週活動公告', 'Weekly notice'), subtitle: T('誰在做，哪裡要人看？', 'Who does it, and where must someone look?'),
  declared: ['made-up example'], vb: [392, 232],
  nodes: [
    { id: 'cal', kind: 'store', x: 8, y: 16, w: 112, h: 56, t: T('活動行事曆', 'Calendar'), l: [T('日期、地點', 'dates, places')], ev: 'calendar.csv' },
    { id: 'draft', kind: 'proc', x: 248, y: 16, w: 112, h: 56, t: T('公告草稿', 'Draft'), l: [T('還沒公開', 'not public yet')], ev: 'weekly.yml:12' },
    { id: 'page', kind: 'ext', x: 248, y: 160, w: 112, h: 56, t: T('公告頁', 'Notice'), l: [T('大家看這頁', 'everyone reads it')], seen: true, ev: 'publish.py:31' },
    { id: 'log', kind: 'store', x: 8, y: 160, w: 112, h: 56, t: T('發布紀錄', 'Log'), l: [T('只給程式查', 'for programs only')], ev: 'publish.py:40' },
  ],
  edges: [
    { id: 'e1', type: 'data', from: 'cal', to: 'draft', fromSide: 'right', toSide: 'left', push: 'ai', pill: T('寫草稿', 'writes'), carries: [T('每週一早上', 'Mondays')], ev: 'weekly.yml:8' },
    { id: 'e2', type: 'data', from: 'draft', to: 'page', fromSide: 'bottom', toSide: 'top', push: 'human', pill: T('確認後發布', 'publishes'), must: T('日期錯了就公開', 'wrong date is out'), ev: 'publish.py:31' },
    { id: 'e3', type: 'data', from: 'page', to: 'log', fromSide: 'left', toSide: 'right', push: 'code', pill: T('記一筆', 'records'), carries: [T('時間、版本', 'time')], ev: 'publish.py:40' },
  ],
};
build({
  outPath: path.join(path.resolve(out), 'page.html'), grid: 8, archview: false, viewer: false,
  doc: { title: 'three readers', h1: 'three readers', legendbar: '', footerNote: '' },
  views: [applyRoutes(view, route(view, { grid: 8 }))], sections: [],
});
const node = Object.fromEntries(view.nodes.map((n) => [n.id, n])), who = T({ ai: 'AI', human: '人', code: '程式' }, { ai: 'AI', human: 'a person', code: 'a program' });
fs.writeFileSync(path.join(path.resolve(out), 'rows.json'), JSON.stringify(view.edges.map((e) => ({
  from: node[e.from].t, fromKind: node[e.from].kind, to: node[e.to].t, toKind: node[e.to].kind, who: who[e.push], must: e.must ?? '', ev: e.ev })), null, 1));
