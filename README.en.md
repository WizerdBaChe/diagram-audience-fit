<div align="center">

# diagram-audience-fit

### Your colleague gets it. Your AI can read it.

Hand a process or a system to your AI and get a diagram for your colleague, one you can check yourself, and the data behind it for the AI. Free and open source.

[繁體中文](README.md) · **English**

[![release](https://img.shields.io/github/v/release/WizerdBaChe/diagram-audience-fit?style=flat-square)](https://github.com/WizerdBaChe/diagram-audience-fit/releases/latest)
[![Claude Code plugin](https://img.shields.io/badge/Claude_Code-plugin-1f2328?style=flat-square)](#install)
[![code: MIT](https://img.shields.io/badge/code-MIT-22863a?style=flat-square)](LICENSE)
[![docs: CC BY 4.0](https://img.shields.io/badge/docs-CC_BY_4.0-22863a?style=flat-square)](LICENSE-DOCS)

<img src="docs/assets/three-readers.en.png" alt="One process drawn for three readers. First, for a colleague: notice is ready, check the date, it goes public, with the middle step in blue. Second, for you to check: calendar, draft, notice and log joined by three lines; the line where a person publishes carries a must-look tag saying the wrong date is out if nobody looks. Third, for the AI: the same data as a tree, each line with who does it and its source." width="960">

<sub>A made-up example. ② is drawn by a program from written data, and ③ is an excerpt of that data; ① is laid out for this page, what you actually get is a simplified flowchart. Script: <a href="docs/assets/three_readers.py"><code>docs/assets/three_readers.py</code></a>. The marks in ② are Chinese for now: 人 a person, 程 a program, 必看 must look, 不看 if nobody does.</sub>

[Install](#install) · [Examples](#at-a-glance) · [How it works](#how-it-works) · [Limits](#limits-summary) · [Developer guide (zh-TW)](docs/DEVELOPER.md) · [Agent entry](AGENTS.md)

</div>

## Install

Paste this into Claude Code (terminal 2.1.275 or later, VS Code 2.1.353 or later):

```text
/plugin install diagram-audience-fit --marketplace WizerdBaChe/diagram-audience-fit
```

Once it's installed, just tell it:

> Draw how this project works so I can check it, then redraw it for a colleague who has never touched the code.

Drawing needs [Node](https://nodejs.org/) 24, and the check on the colleague's version needs Python 3.12; there is no `npm install`. This installs the latest release. For another agent, a pinned version, or to verify before installing, see [Other ways to install](#other-ways-to-install).

## What it solves

Ask an AI for a diagram and it may look great while its lines are guesses. Even an accurate one is often readable only by the person who made it.

| For | What you get | Why you can rely on it |
|---|---|---|
| **A colleague who didn't build it** | A redrawn picture with only what they need to do or know | The method requires numbers, limits and problems to stay as serious as they are, and it ships with the original |
| **You** | The full picture, with the places you must check tagged 必看 (must look) and what goes wrong if you skip them | Every line has to name its source, one without a source is marked `[assumed]`, and what the sources can't answer goes into a gap report |
| **Your AI** | The written data behind the picture: what is in it, what connects to what, who does it, and the source | A program draws your full picture from this same data |

Some of this is enforced by code and some rests on people looking; [Limits](#limits-summary) says which. Below are real examples, starting with one redrawn for people who weren't involved.

## At a glance

<table>
<tr>
<td width="50%" valign="top">

**Redrawn for people who weren't involved**<br>
<sub>no annotations bolted onto the engineering diagram: a redraw with a few readable nodes, numbered back to the original's findings</sub>

<a href="docs/assets/owner-view.png"><img src="docs/assets/owner-view.png" alt="Full owner view page" width="100%"></a>

</td>
<td width="50%" valign="top">

**Five views of one audit**<br>
<sub>context, processes and channels, import layers, state machine, branch overlay; geometry self-check top right</sub>

<img src="docs/assets/audit-tabs.gif" alt="Cycling through the five tabs of the audit page, each with the in-page geometry self-check badge top right" width="100%">

<sub>A historical page kept as a baseline, so a few arrows are squeezed into their lines; routing has improved since (control A14).</sub>

</td>
</tr>
<tr>
<td colspan="2" valign="top">

**Who sets it going, where to look** (v1.7.0)<br>
<sub>The mark at the head of a label says what moves the line: 時 the clock, AI, 人 a person, 程 a program. 必看 is a must-look tag with what goes wrong if nobody does; an eye means someone looks at this box</sub>

<img src="docs/assets/marks.png" alt="Made-up example, a weekly events notice: the clock sends the events calendar into a draft, an AI rewrites it after earlier notices, and a person confirms before it is published; that line carries must-look tag 1, saying a wrong date would go public if nobody looks. The published page has an eye mark, the publishing log does not." width="100%">

</td>
</tr>
<tr>
<td width="50%" valign="top">

**Flowchart notation**<br>
<sub>terminals, decision diamonds, return edges, side notes; edges leave a diamond from its vertices</sub>

<img src="docs/assets/flowchart.png" alt="Flowchart of the diagram delivery procedure with red dashed return edges on failure" width="100%">

</td>
<td width="50%" valign="top">

**Line hops**<br>
<sub>lines that merely pass each other hop with a small semicircle; only real joins get a dot — by default no "+" that looks like a join (old pages can pin the plain style; a bare "+" raises a warning)</sub>

<img src="docs/assets/line-hop.png" alt="A solid line hops over a red dashed line with a small semicircle" width="100%">

</td>
</tr>
<tr>
<td colspan="2" valign="top">

**This repository drawn by its own method**<br>
<sub>Left to verify, right to read: one model, 20 edges each traced to a file and line (the v1.0.0 file structure). Labels are Chinese</sub>

<a href="docs/self-portrait/"><img src="docs/assets/hero.en.png" alt="This repo drawn by its own method. Left, the engineering view: methods, code and examples in three columns, 20 edges each traced to a file and line. Right, the reader view: the same model redrawn as 8 nodes. The arrow between them reads: redraw, don't annotate." width="100%"></a>

</td>
</tr>
</table>

<sub>The example is a real audit of a media downloader from the author's environment, so labels inside the figures are in Chinese; what transfers is the method. Source pages: [`reference-impl/view-pages/diagram-authoring/`](reference-impl/view-pages/diagram-authoring/) — open them in any browser.</sub>

## Other ways to install

Not on Claude Code, or you want to read and verify it first:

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

**v1.8.1 (2027-01-02)**: three more design principles, such as deciding the overall style apart from the single parts, and settling who a person is and where the pose comes from before drawing them. The drawing tools are unchanged.

**v1.8.0 (2027-01-01)**: one line installs it. Installing only the skills used to leave out the drawing tool; now everything arrives together, and if the tool is still missing, the skill tells the AI to stop and say so instead of improvising a picture. This page is rewritten too. Earlier versions: [CHANGELOG](CHANGELOG.md).

## Limits (summary)

Run only on Windows 11 + Node 24.22 + Python 3.12; the plugin install was tried on Claude Code 2.1.358 only. The words on the marks (人, 程, 必看, 不看) are Chinese for now. This release ran the in-page geometry check on the hero and the marks figure, not on the three example pages, and did not run `viewer-check.mjs`; the example pages' appearance was not re-confirmed by a person. The full limits list and the manual acceptance checklist are in [`docs/DEVELOPER.md`](docs/DEVELOPER.md#範圍與限制) (Traditional Chinese) and spec §8; what this release did not claim is in [`docs/EVIDENCE.md`](docs/EVIDENCE.md).

Not every method rule above is enforced by code. Code enforces that a source is filled in, the geometry, and that a reader edition invents no number (a screen over numbers with 3+ significant digits); control A1 checks that bytes reproduce; that a source really supports its edge, that an ambiguous reference draws no edge, that a skill without its tool stops, that another session reviews the gap table, that a reader edition softened nothing, and paired delivery all rest on the workflow and human review. Which file and line enforces each rule: [EVIDENCE · Enforcement map](docs/EVIDENCE.md#enforcement-map--which-rules-a-program-enforces-which-only-the-workflow-asks-for).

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
