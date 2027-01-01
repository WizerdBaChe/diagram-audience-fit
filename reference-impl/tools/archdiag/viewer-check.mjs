// tools/archdiag/viewer-check.mjs — behaviour check of the in-figure viewer on BUILT pages.
// Why: the viewer is input handling in a real browser; no build-time assert can see
// whether a ctrl wheel zooms the figure, a plain wheel leaves it alone, the point under
// the pointer stays put, a drag pans inside its clamp, and the measuring pass still reads
// the same geometry. Each property is checked on the first view of every page given.
//
//   node tools/archdiag/viewer-check.mjs <page.html> [<page.html> ...]
//
// Exit 0 = every page passed every check; 1 = a check failed (each failure printed);
// 2 = playwright not found or a page could not be loaded.
// Calibrated both ways (2026-11-28): a page built with `viewer: false` fails `structure`,
// and a copy whose wheel handler drops the ctrl test fails `plain-wheel`.
// Playwright: tools/ui-shot on this machine, elsewhere ARCHDIAG_PLAYWRIGHT=<its index.mjs>.

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const PW = process.env.ARCHDIAG_PLAYWRIGHT || path.resolve(HERE, '..', 'ui-shot', 'node_modules', 'playwright', 'index.mjs');

const pages = process.argv.slice(2);
if (!pages.length) { console.log('usage: node tools/archdiag/viewer-check.mjs <page.html> [...]'); process.exit(2); }
if (!fs.existsSync(PW)) { console.log(`viewer-check: playwright not found at ${PW}`); process.exit(2); }
const { chromium } = await import(pathToFileURL(PW).href);

// scale and translate of the shown figure's svg, read from its inline style; a transform
// that is set but does not parse is reported, never read as zero
const READ = `(() => {
  const svg = document.querySelector('.pane.on .fig .stage svg.dia');
  const t = svg ? svg.style.transform : null;
  const m = t && t.match(/translate\\(([-\\d.e+]+)px,\\s*([-\\d.e+]+)px\\)\\s*scale\\(([\\d.e+]+)\\)/);
  return { t, parsed: !t || !!m, x: m ? +m[1] : 0, y: m ? +m[2] : 0, k: m ? +m[3] : 1,
    out: document.querySelector('.pane.on .fig .zoombar output')?.textContent, scrollY: window.scrollY,
    dragging: !!document.querySelector('.pane.on .stage.drag') };
})()`;
// two animation frames: the viewer applies input once per frame
const SETTLE = 'new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)))';

let failed = 0;
// the installed Chrome: what the reader uses, and the bundled shell wakes a sleeping discrete GPU (hooks/_lib/page_browser.py)
const browser = await chromium.launch({ channel: 'chrome' }).catch((e) => {
  console.error(`viewer-check: installed Chrome did not start (${String(e).split('\n')[0]}); using Playwright's bundled browser`);
  return chromium.launch();
});
for (const file of pages) {
  const abs = path.resolve(file);
  const fail = (check, detail) => { failed++; console.log(`FAIL ${check} ${path.basename(abs)}: ${detail}`); };
  const page = await browser.newPage({ viewport: { width: 1400, height: 900 } });
  const errors = [];
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  page.on('pageerror', (e) => errors.push(String(e)));
  try {
    await page.goto(pathToFileURL(abs).href);
    await page.waitForFunction('window.__geometryReport !== undefined', null, { timeout: 20000 });
  } catch (e) { console.log(`viewer-check: cannot load ${abs}: ${e.message}`); process.exit(2); }

  const report = await page.evaluate('window.__geometryReport');
  if (!report.pass) fail('measuring', `geometry report pass=false, ${report.diagnostics.length} diagnostic(s)`);

  const shape = await page.evaluate(`(() => {
    const svgs = [...document.querySelectorAll('svg.dia')];
    return { svgs: svgs.length, wrapped: svgs.filter((s) => s.parentElement.matches('.fig > .stage')
      && s.closest('.fig').querySelector('.zoombar output')).length };
  })()`);
  if (!shape.svgs || shape.wrapped !== shape.svgs) {
    fail('structure', `${shape.wrapped} of ${shape.svgs} figure(s) sit in .fig > .stage with a zoom bar`);
    await page.close(); continue;
  }

  const near = (a, b, tol = 1.5) => Math.abs(a - b) <= tol;
  const read = async () => {
    await page.evaluate(SETTLE);
    const s = await page.evaluate(READ);
    if (!s.parsed) fail('transform', `transform set but not parsed: ${s.t}`);
    return s;
  };
  // a plain wheel that reaches the page with its default prevented cannot scroll it
  await page.evaluate(`window.__plainPrevented = 0; window.addEventListener('wheel', (e) => {
    if (!e.ctrlKey && !e.metaKey && e.defaultPrevented) window.__plainPrevented++; }, { passive: true })`);

  const box = await page.locator('.pane.on .stage').boundingBox();
  await page.mouse.move(box.x + box.width * 0.3, box.y + box.height * 0.4);

  // plain wheel: the figure keeps its transform and the page scrolls. Upward first,
  // because a zoom-out at scale 1 is clamped away and would hide a handler that ignores
  // ctrl; then downward, which must move the page.
  await page.mouse.wheel(0, -400);
  let s = await read();
  if (s.t) fail('plain-wheel', `a wheel without ctrl changed the figure: ${s.t}`);
  const y0 = s.scrollY;
  await page.mouse.wheel(0, 300);
  await page.waitForFunction(`window.scrollY !== ${y0}`, null, { timeout: 2000 }).catch(() => {});
  s = await read();
  if (s.t) fail('plain-wheel', `a wheel without ctrl changed the figure: ${s.t}`);
  const prevented = await page.evaluate('window.__plainPrevented');
  if (prevented || !(s.scrollY > y0)) fail('plain-wheel', `page scroll ${y0} -> ${s.scrollY}, ${prevented} plain wheel(s) prevented`);
  await page.evaluate('window.scrollTo(0, 0)');
  const b2 = await page.locator('.pane.on .stage').boundingBox();
  const qx = b2.x + b2.width * 0.3, qy = b2.y + b2.height * 0.4;
  await page.mouse.move(qx, qy);

  // the scene point under the pointer, in user units, before the zoom
  const under = `(([cx, cy]) => { const svg = document.querySelector('.pane.on svg.dia');
    const p = new DOMPoint(cx, cy).matrixTransform(svg.getScreenCTM().inverse()); return [p.x, p.y]; })`;
  const before = await page.evaluate(`${under}([${qx}, ${qy}])`);

  // ctrl wheel: zooms this figure about the pointer
  await page.keyboard.down('Control');
  await page.mouse.wheel(0, -400);
  await page.keyboard.up('Control');
  s = await read();
  if (!(s.k > 1.5)) fail('ctrl-wheel', `scale after a ctrl wheel is ${s.k} (transform ${s.t})`);
  if (s.out !== Math.round(s.k * 100) + '%') fail('readout', `zoom readout says ${s.out} at scale ${s.k}`);
  const after = await page.evaluate(`${under}([${qx}, ${qy}])`);
  const drift = Math.hypot(after[0] - before[0], after[1] - before[1]);
  if (drift > 2) fail('anchor', `the scene point under the pointer moved ${drift.toFixed(1)} user units`);
  const touchAction = await page.evaluate(`getComputedStyle(document.querySelector('.pane.on .stage')).touchAction`);
  if (touchAction !== 'none') fail('touch', `a zoomed stage has touch-action ${touchAction}: a finger drag scrolls the page instead of panning`);

  // drag pans by the pointer's travel
  const k = s.k, x0 = s.x;
  await page.mouse.down();
  await page.mouse.move(qx - 120, qy, { steps: 6 });
  await page.mouse.up();
  s = await read();
  const want = Math.max(b2.width * (1 - k), Math.min(0, x0 - 120));
  if (!near(s.x, want) || near(s.x, x0, 1)) fail('drag', `x went ${x0} -> ${s.x} for a 120 px drag (want ${want})`);

  // a ctrl wheel during a drag leaves the scale alone (no jump when the drag goes on)
  await page.mouse.down();
  await page.keyboard.down('Control');
  await page.mouse.wheel(0, -300);
  await page.keyboard.up('Control');
  await page.mouse.move(qx - 100, qy, { steps: 3 });
  await page.mouse.up();
  s = await read();
  if (!near(s.k, k, 0.001)) fail('wheel-in-drag', `scale ${k} -> ${s.k} from a ctrl wheel during a drag`);

  // a drag far past each corner stops exactly at the clamp (the figure covers its frame)
  await page.mouse.move(qx, qy);
  await page.mouse.down();
  await page.mouse.move(qx + 5000, qy + 5000, { steps: 4 });
  await page.mouse.up();
  s = await read();
  if (!near(s.x, 0, 0.5) || !near(s.y, 0, 0.5)) fail('clamp', `dragged past the top-left corner: translate ${s.x}, ${s.y}`);
  await page.mouse.move(qx, qy);
  await page.mouse.down();
  await page.mouse.move(qx - 5000, qy - 5000, { steps: 4 });
  await page.mouse.up();
  s = await read();
  if (!near(s.x, b2.width * (1 - k)) || !near(s.y, b2.height * (1 - k)))
    fail('clamp', `dragged past the bottom-right corner: translate ${s.x}, ${s.y}, want ${b2.width * (1 - k)}, ${b2.height * (1 - k)}`);

  // print shows the whole figure, not the zoomed crop
  await page.emulateMedia({ media: 'print' });
  const printed = await page.evaluate(`getComputedStyle(document.querySelector('.pane.on svg.dia')).transform`);
  await page.emulateMedia({ media: 'screen' });
  if (printed !== 'none') fail('print', `a zoomed figure prints with transform ${printed}`);

  // leaving full screen in the middle of a drag ends the drag without an error
  await page.mouse.move(qx, qy);
  await page.mouse.down();
  await page.evaluate(`document.dispatchEvent(new Event('fullscreenchange'))`);
  await page.mouse.move(qx - 40, qy, { steps: 2 });
  await page.mouse.up();
  s = await read();
  if (s.dragging) fail('fullscreen-drag', 'the stage still shows a drag after full screen ended mid-drag');

  // fit returns to the page's own picture
  await page.locator('.pane.on .zoombar button[data-z="fit"]').click();
  s = await read();
  if (s.t) fail('fit', `fit left transform ${s.t}`);

  // buttons zoom about the centre; minus undoes plus
  await page.locator('.pane.on .zoombar button[data-z="in"]').click();
  s = await read();
  if (!near(s.k, 1.25, 0.01) || !near(s.x, b2.width * -0.125) || !near(s.y, b2.height * -0.125))
    fail('button', `one press of + gives scale ${s.k}, translate ${s.x}, ${s.y} (want 1.25 about the centre)`);
  await page.locator('.pane.on .zoombar button[data-z="out"]').click();
  s = await read();
  if (s.t) fail('button', `+ then - leaves transform ${s.t}`);

  if (errors.length) fail('console', errors.slice(0, 3).join(' | '));
  console.log(`checked ${path.basename(abs)}: ${shape.svgs} figure(s); geometry pass=${report.pass}`);
  await page.close();
}
await browser.close();
console.log(failed ? `viewer-check: ${failed} failure(s)` : `viewer-check: PASS (${pages.length} page(s))`);
process.exit(failed ? 1 : 0);
