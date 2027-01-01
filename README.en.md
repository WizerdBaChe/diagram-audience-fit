<div align="center">

# diagram-audience-fit

**Make an AI agent draw architecture diagrams where every line traces to a source — then redraw the same findings for people who didn't build the system.**

Two Claude Code skills + a zero-install Node diagram library + a Python gate + real worked examples and acceptance scripts.

[繁體中文](README.md) · **English**

[![release](https://img.shields.io/github/v/release/WizerdBaChe/diagram-audience-fit?style=flat-square)](https://github.com/WizerdBaChe/diagram-audience-fit/releases/latest)
[![code: MIT](https://img.shields.io/badge/code-MIT-22863a?style=flat-square)](LICENSE)
[![docs: CC BY 4.0](https://img.shields.io/badge/docs-CC_BY_4.0-22863a?style=flat-square)](LICENSE-DOCS)
[![Claude Code skill](https://img.shields.io/badge/Claude_Code-skill-1f2328?style=flat-square)](AGENTS.md)
[![Node 24](https://img.shields.io/badge/node-24_tested-1f2328?style=flat-square)](docs/DEVELOPER.md)
[![Python 3.12](https://img.shields.io/badge/python-3.12_tested-1f2328?style=flat-square)](docs/DEVELOPER.md)
[![npm install: none](https://img.shields.io/badge/npm_install-none-1f2328?style=flat-square)](docs/DEVELOPER.md)

[Examples](#at-a-glance) · [Quick start](#quick-start-hand-it-to-your-agent) · [How it works](#how-it-works) · [Developer guide (zh-TW)](docs/DEVELOPER.md) · [Agent entry](AGENTS.md) · [Changelog](CHANGELOG.md)

<img src="docs/assets/hero.en.png" alt="This repo drawn by its own method. Left, the engineering view: methods, code and examples in three columns, 20 edges each traced to a file and line. Right, the reader view: the same model redrawn as 8 nodes, your system, the drawing method, the drawing library, the audit diagram, audience fit, the reader-edition gate, the acceptance script and the owner's diagram. The arrow between them reads: redraw, don't annotate." width="960">

<sub>The image above is produced by this repository itself: a probe reads the references between files → engineering view (every citation resolved at the pinned commit, tag v1.0.0; the drawing shows the v1.0.0 file structure) → reader view (reader-edition gate 0 FAIL, run recorded in <code>afgate_run.txt</code>). Labels inside the diagrams are Traditional Chinese. Both pages and their build scripts: <a href="docs/self-portrait/"><code>docs/self-portrait/</code></a>.</sub>

</div>

## What it solves

Ask an AI to draw your system's architecture and you usually get one of two things: **a pretty diagram whose lines are guessed**, or an accurate one **only its author can read**.

This repository connects both ends:

| | What you get | How it is kept honest |
|---|---|---|
| **① Diagram authoring** | architecture, state machine, flowchart and audit view sets | every node and edge traces to a listed source or carries `[assumed]`; a text model comes before the picture; the page carries its own geometry self-check; a **gap report** (what the data cannot answer) always ships |
| **② Audience fit** | editions for owners, managers, non-engineers | change the reader, never the findings: numbers, causal strength, scope and limits are never softened; the rewrite ships paired with the original |

## At a glance

<table>
<tr>
<td width="50%" valign="top">

**Five views of one audit**<br>
<sub>context, processes and channels, import layers, state machine, branch overlay; geometry self-check top right</sub>

<img src="docs/assets/audit-tabs.gif" alt="Cycling through the five tabs of the audit page, each with the in-page geometry self-check badge top right" width="100%">

<sub>This page is pinned to router revision 1 (spec A14 uses it as the baseline), so a few arrows end on a run too short for their head and merge into the line; the same page rebuilt at revision 2 logs 105 layout warnings instead of 201 (measured by A14), and revision 4 is the default. The page also predates the in-page zoom bar, so the animation shows none.</sub>

</td>
<td width="50%" valign="top">

**Flowchart notation**<br>
<sub>terminals, decision diamonds, return edges, side notes; edges leave a diamond from its vertices</sub>

<img src="docs/assets/flowchart.png" alt="Flowchart of the diagram delivery procedure with red dashed return edges on failure" width="100%">

</td>
</tr>
<tr>
<td valign="top">

**Line hops**<br>
<sub>lines that merely pass each other hop with a small semicircle; only real joins get a dot — by default no "+" that looks like a join (old pages can pin the plain style; a bare "+" raises a warning)</sub>

<img src="docs/assets/line-hop.png" alt="A solid line hops over a red dashed line with a small semicircle" width="100%">

</td>
<td valign="top">

**Redrawn owner view**<br>
<sub>no annotations bolted onto the engineering diagram: a redraw with a few readable nodes, numbered back to the original's findings</sub>

<a href="docs/assets/owner-view.png"><img src="docs/assets/owner-view.png" alt="Full owner view page" width="100%"></a>

</td>
</tr>
<tr>
<td colspan="2" valign="top">

**Who sets it going, where to look** (v1.7.0)<br>
<sub>The mark at the head of a label says what moves the line: 時 the clock, AI, 人 a person, 程 a program. 必看 is a must-look tag with what goes wrong if nobody does; an eye means someone looks at this box</sub>

<img src="docs/assets/marks.png" alt="Made-up example, a weekly events notice: the clock sends the events calendar into a draft, an AI rewrites it after earlier notices, and a person confirms before it is published; that line carries must-look tag 1, saying a wrong date would go public if nobody looks. The published page has an eye mark, the publishing log does not." width="100%">

</td>
</tr>
</table>

<sub>The example is a real audit of a media downloader from the author's environment, so labels inside the figures are in Chinese; what transfers is the method. Source pages: [`reference-impl/view-pages/diagram-authoring/`](reference-impl/view-pages/diagram-authoring/) — open them in any browser.</sub>

## Quick start: hand it to your agent

1. Download the zip from [Releases](https://github.com/WizerdBaChe/diagram-audience-fit/releases/latest), or `git clone` and check out a version tag (pin a tag, not `main`).
2. Give the whole folder to your agent (Claude Code, Codex, Cursor — anything that reads files and runs commands) with:

```text
Read AGENTS.md first and follow its reading order through docs/BUILD-SPEC.md and docs/EVIDENCE.md; reference-impl/ holds working originals to learn from, not to paste wholesale.
From the repo root run python -X utf8 verify/run_controls.py reference-impl <a-new-folder-that-does-not-exist> (it copies, mutates and deletes that folder, so never point it at an existing one) and compare the output with verify/controls_run.txt; sha256 values and counts must match and every control line must end in ok (route-stats timings differ per run).
Then read spec §8 and list which paths and tools map to what in my environment; wait for my confirmation before adapting.
Then draw my first audit diagram per spec §2: list sources (step 0), write the text model, open the gap report, render last; have a subagent that did not draw it review the gap table.
```

3. Needs Node 24, Python 3.12 and `git` (only these versions were run; no `npm install`, the gate is stdlib-only).

## How it works

<img src="docs/assets/pipeline.en.png" alt="Workflow figure. Top row, Diagram authoring: Sources, Text model, Structure check, Render, Audit page. Bottom row, Audience fit: audience-fit, afgate check, Owner view. The blue main path is numbered 1 to 7; both checks send work back along a red dashed line on fail; a grey line from the Audit page hands the gap table to a Fresh reviewer." width="100%">

1. **Sources → Text model**: code, config and design docs are written down as node, edge and state tables first.
2. **Text model → Structure check**: schema and asserts check the model; on fail it goes back to the Text model.
3. **Structure check → Render**: only a passing model is drawn — routing, line hops, an in-page geometry self-check.
4. **Render → Audit page**: the audit page ships with its gap report; the gap table goes to a Fresh reviewer, a clean context that did not draw it.
5. **Audit page → audience-fit**: the same findings are redrawn for readers.
6. **audience-fit → afgate check**: numbers, scope and terms are checked; on fail it goes back to be redrawn.
7. **afgate check → Owner view**: on pass it ships paired with the original.

<sub>Drawn by <a href="docs/assets/pipeline.build.mjs"><code>docs/assets/pipeline.build.mjs</code></a> (<code>--lang en</code>); the model asserts and the in-browser text-fit check each ship with known-bad controls.</sub>

<details><summary>Text edition (mermaid)</summary>

```mermaid
flowchart LR
  S["Sources<br/>code · config · docs"] --> M["Text model<br/>nodes · edges · states"]
  M --> G{"Structure check<br/>schema · asserts"}
  G -- fail --> M
  G -- pass --> R["Render<br/>routing · hops · checks"]
  R --> P["Audit page<br/>+ gap report"]
  P --> V["Fresh reviewer<br/>checks the gap table"]
  P --> A["audience-fit<br/>redraw for readers"]
  A --> K{"afgate check<br/>numbers · scope · terms"}
  K -- fail --> A
  K -- pass --> O["Owner view<br/>shipped as a pair"]
```

</details>

Four principles run through everything: **a diagram without a model is a screenshot** (build scripts ship with the figures) · **structure and geometry are machine-checked, appearance is human-checked** · **a check rules only on what it can determine** · **a reader edition changes the reader, never the findings**.

## Documentation map

| You want to… | Read | Language |
|---|---|---|
| know what it does | this page | English / [中文](README.md) |
| structure tree, pipeline, design choices, limits, manual acceptance | [`docs/DEVELOPER.md`](docs/DEVELOPER.md) | zh-TW |
| have an agent build it | [`AGENTS.md`](AGENTS.md) → [`docs/BUILD-SPEC.md`](docs/BUILD-SPEC.md) | English |
| see what was measured and what is not claimed | [`docs/EVIDENCE.md`](docs/EVIDENCE.md) | English |
| a machine-readable index (llms.txt) | [`llms.txt`](llms.txt) | English |

## This release

**v1.7.0 (2027-01-01)**: a figure can show who sets each line going and where someone must look. A line can be marked as moved by a person, an AI, a program, the clock, or nobody knows yet; where it takes a person, one more line says why. A place that goes wrong when nobody looks gets a must-look tag that says what goes wrong, at most three per figure; a box someone actually looks at gets an eye, and the rest only store or pass things on. Overused marks and one move drawn as several lines raise a warning (never a build stop). The view-selection table gains three questions (what differs, how things are classified, too many relations), and an important figure now states why this kind of figure was chosen. Defects reported by an outside reader are fixed. If you installed an older version: two method files moved, so replace both skills, both tools and the rule files you copied from here together (leave your own rules alone), as the install table in [AGENTS.md](AGENTS.md) says. Figures without the new marks come out identical to the last version; the text on the marks is Chinese only for now; all 13 machine controls pass.

**v1.6.0 (2026-12-10)**: figures zoom and pan inside the page. Every page the renderer builds gets a zoom bar above each figure: Ctrl or ⌘ plus the wheel, or a touchpad pinch, zooms (a plain wheel still scrolls the page), a drag pans once zoomed, plus fit-to-screen and full screen; pass `viewer: false` to build without it. A separate check (`viewer-check.mjs`, needs Playwright; not run for this release) tests these gestures in a real browser. Audit mode gains a procedure file, "draw the ideal first, then compare" (`audit-ideal-first.md`); each cross-medium principle now carries an id and an enforcing-tool tag, with several new principles; the snapshot envelope records its output path and can mark a view a newer one replaces. The shipped audit example page stays the origin's frozen edition (no zoom bar); the flowchart example is the re-issued page with it; all 13 machine controls pass.

**v1.5.0 (2026-11-18)**: two kinds of line never share one run. When two lines of different look (say a data flow and a warning flow) merge into one run before a shared node, the reader sees one style and reads one kind of flow; this now warns as `fan-mixed` (WARN only, never a build stop). Router revision 5 prices it, but in a blind review two reviewers preferred revision 4 (11 pairs: rev 4 on 6, rev 5 on 3, split on 2), so rev 4 stays the default and rev 5 is opt-in; a page pinned to an older revision now prints a notice when built. Diagram authoring first checks that its two method files are present and stops, naming the missing one, if not; the spec now says how to read `~/.claude/` under a custom config root. The audit and flowchart example pages gain one narrow-screen style line (tables scroll sideways), the drawings are unchanged; all 13 machine controls pass. Full history: [CHANGELOG](CHANGELOG.md).

**v1.4.0 (2026-11-11)**: an edge can be observed, not only inferred from code. New tracer evidence: plant a same-shape synthetic record with a unique marker into an isolated copy, run it, and look for the marker in the stores the edge reaches; found → the gap table's basis is `tracer`, missing → a gap row. Each filter gets a deliberately broken control that must fail. Example pages move to `reference-impl/view-pages/`, matching the origin. Full history: [CHANGELOG](CHANGELOG.md).

**v1.3.0 (2026-11-07)**: a line stays near its relation. A line with both ends in one box that runs outside it (it reads as a link out), or one that wanders away from its target outside every box, now warns as L16; a line drawn more than 3× its ends' Manhattan distance warns as L17 (WARN only; a loop back against the flow is exempt). The router now defaults to revision 4, which prices both and the length of any detour, so it no longer trades one crossing for a long loop (a hopped crossing reads fine). Origin before/after over 50 views: warnings 72 → 67, crossings 57 → 58, total line length −4712 px. Ships `rev-ab.mjs`, the origin's router-revision A/B kit (its self-test runs here; the full A/B run needs the origin environment). Example page bytes unchanged; all 13 machine controls pass. Full history: [CHANGELOG](CHANGELOG.md).

**v1.2.0 (2026-11-07)**: line clearance becomes one shared module: a line through a foreign group box, over a title, hugging a node, crowding another line or turning back on its own endpoints raises a warning (WARN only, never a build stop), and the check also runs standalone on a page. The router now defaults to revision 3, which avoids these while placing lines. Audit pages record which standard view set they were checked against and warn once the set moves on. Audit builds read the audited sources frozen at a commit, never the live working tree. Example page bytes unchanged; new machine control A17, all 13 pass.

**v1.1.0 (2026-11-05)**: reader diagrams gain a default visual vocabulary, rule R14: one accent path numbered with a step list under the figure; at most four edge kinds, told apart by colour and line style; name and role in two text sizes; at least one node width between nodes. Nothing that encodes no meaning is added, and no icons or logos (R7). The "How it works" figure above is the first one drawn under R14, with its build script and two-sided checks. Example page bytes unchanged; all 12 machine controls pass.

**v1.0.2 (2026-11-01)**: correctness fixes in both checkers (numbers glued to Chinese text were missed, plain long numbers were taken for hashes, malformed models crashed the build), each with self-test cases; `docs/EVIDENCE.md` gains an enforcement map (which rules code enforces, which are process only), `AGENTS.md` opens with facts, `llms.txt` gains a read-only route. Example page bytes unchanged.

**v1.0.1 (2026-11-01)**: a self-portrait (this repo drawn by its own method, engineering + reader view) as the hero; rewritten overview, English page, developer guide, llms.txt. The capability itself (skills, library, gate, original examples) is unchanged.

**v1.0.0 (2026-11-01)**: flowchart notation, line hops by default, a flowchart added to the audit's standard view set, presentational-view rule R13 (a crossing never reads as a join); all 12 machine controls pass. Full notes: [`CHANGELOG.md`](CHANGELOG.md).

## Limits (summary)

Run only on Windows 11 + Node 24.22 + Python 3.12. This release ran the in-page geometry check in a browser on the new marks figure only, not on the three example pages, and did not run `viewer-check.mjs` (the origin's own browser record, 19 pages passing on 2026-11-28 in `MAINTENANCE.md`, is origin evidence, not a run here), and appearance was not re-confirmed by a person. The full limits list and the manual acceptance checklist are in [`docs/DEVELOPER.md`](docs/DEVELOPER.md#範圍與限制) (Traditional Chinese) and spec §8; what this release did not claim is in [`docs/EVIDENCE.md`](docs/EVIDENCE.md).

Not every method rule above is enforced by code. Code enforces that a source is filled in, the geometry, and that a reader edition invents no number (a screen over numbers with 3+ significant digits); control A1 checks that bytes reproduce; that a source really supports its edge, that an ambiguous reference draws no edge, that another session reviews the gap table, that a reader edition softened nothing, and paired delivery all rest on the workflow and human review. Which file and line enforces each rule: [EVIDENCE · Enforcement map](docs/EVIDENCE.md#enforcement-map--which-rules-a-program-enforces-which-only-the-workflow-asks-for).

## Author

**BaChe 巴哲** (NathanBaChe) — packaging the AI work system I use daily into shareable pieces.

[![Website](https://img.shields.io/badge/Website-wizerdbache.com-1f2328?style=for-the-badge)](https://wizerdbache.com/)
[![YouTube](https://img.shields.io/badge/YouTube-@wizerdbache-c4302b?style=for-the-badge&logo=youtube&logoColor=white)](https://www.youtube.com/@wizerdbache)
[![Threads](https://img.shields.io/badge/Threads-%40wizerd.bache-1f2328?style=for-the-badge&logo=threads&logoColor=white)](https://www.threads.com/@wizerd.bache)
[![GitHub](https://img.shields.io/badge/GitHub-WizerdBaChe-1f2328?style=for-the-badge&logo=github&logoColor=white)](https://github.com/WizerdBaChe)

## Licence

- Code (`.mjs`, `.py`, and script embedded in the generated pages): MIT, see [`LICENSE`](LICENSE).
- Documentation and other content (skills, rules, spec, records, page text and figures): CC BY 4.0, see [`LICENSE-DOCS`](LICENSE-DOCS); please credit when reusing.
- Borrowed third-party material (archify, sepia, diagram-design, anatomy under MIT; graphify ideas only): see [`THIRD_PARTY_NOTICES.md`](THIRD_PARTY_NOTICES.md).
