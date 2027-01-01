#!/usr/bin/env node
// docs/assets/marks.build.mjs — the README figure "who sets it going, where to look" (marks added in v1.7.0).
//   node docs/assets/marks.build.mjs <out.html>
// A made-up four-box example, drawn by the shipped library with nothing added by hand: build_assets.py crops its
// figure and legend into marks.png. The page itself is not committed.
import path from 'node:path';
import { build } from '../../reference-impl/tools/archdiag/index.mjs';
import { route, applyRoutes } from '../../reference-impl/tools/archdiag/route.mjs';

const out = process.argv[2];
if (!out) { console.error('usage: node docs/assets/marks.build.mjs <out.html>'); process.exit(2); }
const ev = 'made-up example';
const view = {
  id: 'marks', title: '每週活動公告', subtitle: '哪些會自己動，哪裡要人看？', declared: ['made-up example'], vb: [1040, 352],
  nodes: [
    { id: 'cal', kind: 'store', x: 24, y: 56, w: 176, h: 64, t: '活動行事曆', l: ['日期、地點、報名'], ev },
    { id: 'old', kind: 'store', x: 24, y: 264, w: 176, h: 64, t: '以前的公告', l: ['語氣和格式'], ev },
    { id: 'draft', kind: 'proc', x: 424, y: 56, w: 176, h: 64, t: '公告草稿', l: ['還沒公開'], ev },
    { id: 'page', kind: 'ext', x: 840, y: 56, w: 176, h: 64, t: '公告頁', l: ['讀者看這一頁'], seen: true, ev },
    { id: 'log', kind: 'store', x: 840, y: 264, w: 176, h: 64, t: '發布紀錄', l: ['只留給程式查'], ev },
  ],
  edges: [
    { id: 'e1', type: 'data', from: 'cal', to: 'draft', fromSide: 'right', toSide: 'left', push: 'clock', pill: '每週一早上', carries: ['這週的活動'], ev },
    { id: 'e2', type: 'data', from: 'old', to: 'draft', fromSide: 'right', toSide: 'bottom', push: 'ai', pill: '照著改寫', carries: ['語氣、格式'], ev },
    { id: 'e3', type: 'call', from: 'draft', to: 'page', fromSide: 'right', toSide: 'left', push: 'human', pill: '確認後發布', why: '要他點頭', must: '日期錯了就直接公開', ev },
    { id: 'e4', type: 'data', from: 'page', to: 'log', fromSide: 'bottom', toSide: 'top', push: 'code', pill: '記一筆', carries: ['時間、版本'], ev },
  ],
};
build({
  outPath: path.resolve(out), grid: 8, archview: false, viewer: false,
  doc: { title: 'marks', h1: 'marks', legendbar: '', footerNote: '' },
  views: [applyRoutes(view, route(view, { grid: 8 }))], sections: [],
});
