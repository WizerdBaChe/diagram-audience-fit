"""One PNG per view of a built archdiag page (twice the size), and the page's own geometry report.
usage: python -X utf8 shots.py <page.html> [<out folder, default: beside the page>]
Files are named <n>_<view id>.png. Exit 1 when the page has no view, no report, or a report that did not pass."""
import json, sys
from pathlib import Path
from playwright.sync_api import sync_playwright

page = Path(sys.argv[1]).resolve(); out = Path(sys.argv[2]).resolve() if len(sys.argv) > 2 else page.parent; out.mkdir(parents=True, exist_ok=True)
with sync_playwright() as p:
    b = p.chromium.launch(channel="chrome", headless=True); g = b.new_page(viewport={"width": 1400, "height": 1200}, device_scale_factor=2)
    g.goto(page.as_uri()); g.wait_for_timeout(1200)
    report = g.evaluate("window.__geometryReport"); views = g.locator("svg.dia"); n = views.count()
    for i in range(n):
        # the page shows one view at a time: open the panel this one sits in
        g.evaluate("i => document.querySelectorAll('svg.dia').forEach((s, k) => { const p = s.closest('[role=tabpanel], .pane, section'); if (p) { p.hidden = k !== i; p.classList.toggle('active', k === i); p.style.display = k === i ? 'block' : 'none'; } })", i)
        g.wait_for_timeout(80); views.nth(i).screenshot(path=out / f"{i + 1}_{views.nth(i).get_attribute('data-view')}.png")
    b.close()
ok = bool(n and report and report.get("pass"))
print(f"{n} drawings -> {out}; geometry report: {'pass' if ok else json.dumps(report, ensure_ascii=False)[:1500]}")
sys.exit(0 if ok else 1)
