"""The README hero: one process for three readers (colleague, yourself, AI). Maintainer tool, needs Python
Playwright with Chromium and node.

    python -X utf8 docs/assets/three_readers.py [--selftest]      -> three-readers.zh-TW.png, three-readers.en.png

Panel 2 is drawn by the shipped library and panel 3 prints part of the same model as
a tree laid out for this page (three-readers.build.mjs writes the rows); panel 1 is an illustration of the
redraw for a colleague, worded and laid out here by hand (a real run gives a simplified flowchart). --selftest adds one
known-bad page per language (a step too long for its box) that the fit check must catch.
"""
from __future__ import annotations

import json
import subprocess
import sys
import tempfile
from pathlib import Path

from playwright.sync_api import sync_playwright

OUT = Path(__file__).resolve().parent
TEXT = {
    "zh-TW": {"lang": "zh-Hant", "h1": "同事看得懂，AI 也能讀", "sub": "同一個流程，三種讀者",
              "c1": ("① 給同事", "只留他要做的事"),
              "steps": [("公告寫好了", "每週一，AI 先寫"), ("你看一眼日期", "只有這步要你"), ("大家看到公告", "你按下才公開")],
              "c2": ("② 給自己查", "整個流程，標出一定要看的地方"), "c3": ("③ 給 AI", "左圖背後的資料（節錄）"),
              "root": "每週活動公告", "who": "誰做", "src": "出處", "must": "必看", "if": "不看：", "foot": "示範用的虛構例子"},
    "en": {"lang": "en", "h1": "Your colleague gets it. Your AI can read it.", "sub": "",
           "c1": ("① For a colleague", "only what they have to do"),
           "steps": [("Notice is ready", "AI drafts it on Mondays"), ("Check the date", "the only step you do"), ("It goes public", "once you press publish")],
           "c2": ("② For you to check", "the whole process, with the place you must look"), "c3": ("③ For the AI", "the data behind it (excerpt)"),
           "root": "Weekly notice", "who": "by", "src": "source", "must": "look", "if": "or: ", "foot": "Made-up example. Marks in the figure: 人 a person, 程 a program, 必看 must look, 不看： if nobody does."},
}
CSS = """
*{box-sizing:border-box;margin:0}
body{font-family:"Noto Sans TC","Microsoft JhengHei",sans-serif;color:#0f172a;background:#eef2f7}
#shot{background:#eef2f7;display:flex;flex-direction:column}
h1{font-weight:900;letter-spacing:.01em}
.sub{color:#475569}
.cards{display:flex}
.card{background:#fff;border-radius:22px;display:flex;flex-direction:column;overflow:hidden;border:1px solid #d5dde8}
.cap{display:flex;align-items:baseline}
.cap b{font-weight:800}.cap span{color:#475569}
/* panel 3: same paper and ink as the other two; its chips wear the box colours of panel 2 */
.chip{display:inline-block;border:2px solid;border-radius:9px;padding:0 .45em;font-weight:700;white-space:nowrap}
.store{background:#fef3c7;border-color:#b45309}.proc{background:#dbeafe;border-color:#2563eb}.ext{background:#e2e8f0;border-color:#64748b;border-radius:99px}
.to{color:#475569;margin:0 .3em}.k{color:#64748b}.v{font-weight:600}.must{background:#0f172a;color:#fff;border-radius:6px;padding:.05em .45em;font-weight:700;margin-right:.45em}
.root{font-weight:800}
.tree ul{list-style:none;padding:0;margin:0}.tree li{position:relative}
.tree li::before{content:"";position:absolute;border-left:3px solid #94a3b8;border-bottom:3px solid #94a3b8;border-bottom-left-radius:10px;top:0;left:var(--l);width:var(--w);height:var(--h)}
.tree li:not(:last-child)::after{content:"";position:absolute;border-left:3px solid #94a3b8;top:0;bottom:0;left:var(--l)}
.eng{flex:1;display:flex;align-items:center;justify-content:center}.eng svg.dia{width:100%;height:auto;display:block}
.steps{display:flex;flex:1}
.step{border-radius:18px;background:#f1f5f9;display:flex;flex-direction:column;justify-content:center;text-align:center;flex:1}
.step b{font-weight:800}.step span{color:#475569}
.you{background:#1d4ed8;color:#fff}.you span{color:#dbeafe}
.ar{display:flex;align-items:center;justify-content:center;color:#1d4ed8;font-weight:900}
.foot{color:#64748b}
#shot{width:1200px;height:1000px;padding:28px 32px 16px;gap:14px}
h1{font-size:60px;line-height:1.2}.sub{font-size:27px}.head{display:flex;align-items:baseline;gap:24px}
.cards{display:grid;grid-template-columns:1fr 392px;grid-template-rows:auto 1fr;gap:16px;flex:1;min-height:0}.c1{grid-column:1/3}
.card{padding:18px 22px}.cap{gap:14px;margin-bottom:10px}.cap b{font-size:32px;white-space:nowrap}.cap span{font-size:22px}
.c2 .cap,.c3 .cap{flex-direction:column;gap:2px}
.p1{font-size:23px;line-height:1.35;flex:1}.tree{--l:12px;--w:16px;--h:18px;display:flex;flex-direction:column;justify-content:flex-start;gap:12px}.tree>ul{margin-top:4px}.tree li{padding:0 0 20px 38px}.tree li:last-child{padding-bottom:0}.leaf,.nt{display:block;margin-top:5px}.br{display:block}.leaf>span{display:block}
.step{padding:22px 8px;gap:6px}.step b{font-size:42px}.step span{font-size:27px}.ar{width:56px;font-size:34px}
.foot{font-size:18px}
.en h1{font-size:52px}.en .step b{font-size:38px}.en .step span{font-size:24px}.en .p1{font-size:22px}.en .tree li{padding-bottom:16px}.k{display:inline-block;min-width:3.2em}
"""
FIT = """() => [...document.querySelectorAll('#shot, .card, .step, .p1, .p1 li')].filter(e =>
  e.scrollWidth > e.clientWidth + 1 || e.scrollHeight > e.clientHeight + 1).map(e => (e.className || e.id || e.tagName)
  + ' over by ' + [e.scrollWidth - e.clientWidth, e.scrollHeight - e.clientHeight])"""


def page(t: dict, rows: list, defs: str, svg: str) -> str:
    def li(x):
        note = f'<span class="nt"><span class="must">{t["must"]}</span>{t["if"]}{x["must"]}</span>' if x["must"] else ""
        return (f'<li><span class="chip {x["fromKind"]}">{x["from"]}</span><span class="to">→</span>'
                f'<span class="chip {x["toKind"]}">{x["to"]}</span><div class="leaf"><span><span class="k">{t["who"]}</span> '
                f'<span class="v">{x["who"]}</span></span><span><span class="k">{t["src"]}</span> {x["ev"]}</span></div>{note}</li>')
    step = [f'<div class="step{" you" if i == 1 else ""}"><b>{b}</b><span>{s}</span></div>' for i, (b, s) in enumerate(t["steps"])]
    cap = {k: f'<div class="cap"><b>{t[k][0]}</b><span>{t[k][1]}</span></div>' for k in ("c1", "c2", "c3")}
    return f"""<!doctype html><html lang="{t["lang"]}"><meta charset="utf-8"><style>{CSS}</style><body class="{t["lang"]}"><div id="shot">
<div class="head"><h1>{t["h1"]}</h1><div class="sub">{t["sub"]}</div></div><div class="cards">
<div class="card c1">{cap["c1"]}<div class="steps">{'<div class="ar">➜</div>'.join(step)}</div></div>
<div class="card c2">{cap["c2"]}<div class="eng">{defs}{svg}</div></div>
<div class="card c3">{cap["c3"]}<div class="p1 tree"><div class="root">{t["root"]}</div><ul>{"".join(map(li, rows))}</ul></div></div>
</div><div class="foot">{t["foot"]}</div></div></body></html>"""


def three_readers(browser, tmp: Path, selftest: bool = False) -> int:
    bad = 0
    for lang, t in TEXT.items():
        d = tmp / f"three.{lang}"
        d.mkdir()
        subprocess.run(["node", str(OUT / "three-readers.build.mjs"), str(d), *(["--lang", "en"] if lang == "en" else [])],
                       check=True, stdout=subprocess.DEVNULL)
        rows = json.loads((d / "rows.json").read_text(encoding="utf-8"))
        pg = browser.new_page(viewport={"width": 1280, "height": 900})
        pg.goto((d / "page.html").as_uri())
        pg.wait_for_timeout(500)
        status = pg.inner_text("#geoStatus")
        defs, svg = pg.evaluate("""() => { const f = document.querySelector('svg.dia'); return [
          [...document.querySelectorAll('svg')].filter(s => s !== f && s.querySelector('marker')).map(s => s.outerHTML).join(''), f.outerHTML]; }""")
        pg.close()
        cases = [("built", t, True)]
        if selftest:
            long = [("a step far too long for its box " * 6, s) for _, s in t["steps"]]
            cases.append(("control: long steps", {**t, "steps": long}, False))
        for name, text, clean in cases:
            f = d / "hero.html"
            f.write_text(page(text, rows, defs, svg), encoding="utf-8")
            pg = browser.new_page(viewport={"width": 1200, "height": 1000}, device_scale_factor=2)
            pg.goto(f.as_uri())
            pg.wait_for_timeout(400)
            fails = pg.evaluate(FIT)
            if clean and not fails and "PASS" in status:
                pg.locator("#shot").screenshot(path=str(OUT / f"three-readers.{lang}.png"))
            pg.close()
            ok = ("PASS" in status and not fails) if clean else bool(fails)
            print(f"{'ok' if ok else 'BAD'}  three-readers {lang} {name}: {len(fails)} fit FAIL" + (f"; {status}" if clean else "") + "".join(f"\n  {x}" for x in (fails if clean else [])))
            bad += not ok
    return bad


if __name__ == "__main__":
    with tempfile.TemporaryDirectory() as d, sync_playwright() as p:
        b = p.chromium.launch()
        code = three_readers(b, Path(d), selftest="--selftest" in sys.argv)
        b.close()
    sys.exit(2 if code else 0)
