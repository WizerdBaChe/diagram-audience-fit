# Changelog

Versions are git tags; each GitHub release attaches a zip built from that tag.

## v1.8.1 — 2027-01-02

Design principles only (`references/design-axes/part-principles.md`, in Chinese): the library, the gate, both skills
and the example pages are those of v1.8.0. 13 of 13 controls ok, with the same values.

- **The whole and its parts are decided apart (PP-095):** line, palette and shading steps belong to the whole work;
  shape, pose and props belong to each thing; light is split into four places.
- **Drawing a person (PP-093):** why this figure, who it is, what its pose comes from, answered before drawing.
- **A redesign keeps its art style (PP-094)**; changing the style is raised on its own.
- The flat-look rule (PP-027) no longer covers games, 3D and generated pictures, which live on light.

Some of these cite the origin's own records and rule files, which are not shipped (`verify/unshipped_paths.txt`).

## v1.8.0 — 2027-01-01

One line installs the pack, and the README opens with what you get. The library, the gate and the example pages
are those of v1.7.0 (origin commit `21749b82d`; one log line in `MAINTENANCE.md` differs). 13 of 13 controls ok,
with the same values.

- **Claude Code plugin:** the repository is its own marketplace (`.claude-plugin/marketplace.json`). The plugin is the
  whole `reference-impl/`, so the two skills arrive with the drawing library and the gate:
  `/plugin install diagram-audience-fit --marketplace WizerdBaChe/diagram-audience-fit` (Claude Code 2.1.275 or later,
  VS Code extension 2.1.353). The licence and notice files now also sit in `reference-impl/`, so an install carries them.
  If you already have the skills in `~/.claude/skills/`, remove that copy or stay with it; do not keep both.
- **Both skills:** a new first section, "Where this pack's files are". Paths start at the folder that holds `skills/`; a
  skill that finds no library tells the agent to stop and give the install line; the figure its maker checks is built with the library.
- **README (both languages):** new title, hero (`three_readers.py`), install section, a table by reader, and only the
  newest release; older notes are in this file. The self-portrait moved from the hero to the examples.

## v1.7.0 — 2027-01-01

Marks for who sets a line going, why it takes a person, where someone must look and what someone sees; three
new rows and a written reason in the view table; the defects of an outside review fixed; and the other origin
changes since v1.6.0 copied by the refresh script (origin commit `6a2918c7c`). 13 of 13 controls ok. The example
pages and their rebuild hashes are those of v1.6.0.

- **Line and box marks (archdiag `emit.mjs`, `schema.mjs`, `layout.mjs`, `route.mjs`, `delta.mjs`), all optional:** edge
  `push` (`human`, `ai`, `code`, `clock`, `unknown`), `why`, `carries`, `times`; node or edge `must` (at most three in
  a view; prints what goes wrong when nobody looks); node `seen`. The page adds a legend for the marks it uses.
  New warnings L18 `repeated-line` and L19 (marks used so often that they say nothing). The router keeps a big
  label off its own line's turns, ends and hops when it can. A model without these fields keeps its page bytes
  (one other change moves bytes: a container that declares a `role` now carries it as an attribute, nothing drawn). The
  drawn text (人, 程, 時, 必看, 不看：, the legend) is Chinese and fixed in `emit.mjs`.
- **Rules:** `notation-precision.md` §1 (who sets it going, why a person, must look, seen) and §2 (one move, one line);
  audience-fit R17 and R18 say the same for reader editions.
- **View selection:** rows for "how do A and B differ", "how are these classified" and "too many relations to draw as
  lines", and a four-line reason (why this view, why not the other) for a figure that matters.
- **Moved files (upgrade note):** `representation-models.md` and `view-integrity-checks.md` are now under
  `skills/diagram-authoring/references/` (before: `skills/product-design-thinking/references/`). Replace the whole
  `diagram-authoring` folder together with `audience-fit`, both tools and the rule files copied from this pack
  (`AGENTS.md`, install table); the
  skill stops when either file is missing there.
- **Defects reported by an outside review (2026-12-24), fixed at the origin:** archdiag: evidence anchors read every
  range of a citation and name one they cannot read; two pages that would share one envelope id are refused; container
  changes reach the model diff; a container's declared role survives to the page check; `m1.mjs` and `rev-ab.mjs` find
  builds that import the library by another route, put overwritten pages back and name what they skipped (new
  `rev-copy.mjs`, `js-scan.mjs`, `m1-selftest.mjs`). afgate: `id-like` nouns such as `SHA-256` WARN and no longer FAIL;
  `sums` reads Markdown tables without outer pipes and HTML tables with colspan or nesting, and WARNs when it could not
  recompute a total; `2026.8.1` is a date; `--allow` matches with or without thousands separators; line numbers are the
  file's own, and a page written on one line gives the findings of the same page on many lines. The envelope no longer
  writes `watched_by`.
- **Also from the origin:** both skills shortened (general advice cut, procedures kept); `shots.py` saves one picture per
  view of a built page; `figure-self-read.md` covers pictures the user sent; new part-principles on content versus
  staging motion, who acts a motion out, one base board built up over pages, and settling a text before its versions.
- **README:** one new figure (`docs/assets/marks.png`, from `docs/assets/marks.build.mjs`). The self-portrait still draws
  the v1.0.0 file structure.
- **Shipped files:** 53 → 57 under `reference-impl/`. Unshipped referenced paths 106 → 110 (`verify/unshipped_paths.txt`).
- **Outbound edits** (BUILD-SPEC §9 items 1, 2, 3): the second outside reader's name and item id, one short session id,
  and the name of a research folder.
- **Not run this release:** `viewer-check.mjs`, and the in-page check on the three example pages (it was run on the new README figure).

## v1.6.0 — 2026-12-10

An in-figure viewer on every page the renderer builds, an ideal-first audit procedure, and the origin
changes since v1.5.0 copied by the refresh script (origin commit `cfaf0a2ec`). 13 of 13 controls ok.
The shipped audit page (the origin's frozen edition) no longer equals its own rebuild: the rebuild
`6e2bb45c…` adds the viewer (the shipped file stays `989f5b0f…`); the flowchart specimen is the
origin's re-issued page (`068db0d1…`, was `2754419b…`); the owner view keeps its bytes (`3b773da1…`).
Details in `docs/EVIDENCE.md` M1.

- **archdiag in-figure viewer (`emit.mjs`, `index.mjs`), default on:** each figure sits under a zoom bar;
  Ctrl or ⌘ plus the wheel, or a touchpad pinch, zooms about the pointer (a plain wheel still scrolls the
  page), a drag pans once zoomed, plus fit-to-screen and full screen. `build({ viewer: false })` emits the
  page as before. New `viewer-check.mjs` tests the behaviour on built pages in a real browser (needs
  Playwright, named by `ARCHDIAG_PLAYWRIGHT`; exits 2 without it; not part of `run_controls.py`).
- **archdiag envelope (`envelope.mjs`):** the recorded `output` path is part of the "unchanged" check, so a
  rebuild at another path rewrites the envelope, and on Windows a case-only difference counts as the same
  path; new two-sided `envelope-output-selftest.mjs`, called from `envelope.mjs --selftest` (A15). New
  `archview.supersedes`: a successor's build names the older views it replaces, and their envelopes get
  `superseded_by`; a self reference, an id with no envelope beside the successor's page, a view already
  superseded by another one, or a cycle throws before anything is written.
- **diagram-authoring:** the audit-mode procedure "ideal first, then compare" moved to
  `references/audit-ideal-first.md` (the ideal is drawn from the requirements alone by a dispatched agent;
  every ideal-versus-actual difference is a gap row with a disposition); the skill now says a quick
  render without the Step 0–6 artifacts is not this skill's output and the reply must say so; a raster
  export shrunk by its page's CSS is a defect (resolution outranks file size).
- **Design-axes principles:** each part-principle carries a management tag (`PP-id`, media, class,
  enforcing tool); new principles on walkthroughs, 2D first, two-tier step motion and turning a
  weakness into a signature; the roster pointer to the owner's voice section is dropped from the
  shipped copy (BUILD-SPEC §9 item 6).
- **Shipped files:** 50 → 53 under `reference-impl/` (new: `audit-ideal-first.md`, `envelope-output-selftest.mjs`,
  `viewer-check.mjs`; the audit measurement note keeps shipping, from the origin's new `view-pages/diagram-authoring/_notes/`).
  Unshipped referenced paths 86 → 106 (`verify/unshipped_paths.txt`).
- **`LICENSE` scope path:** the MIT clause for code embedded in generated HTML pages named
  `reference-impl/outputs/`, which holds only a Markdown record; it now names `reference-impl/view-pages/` and
  `docs/self-portrait/`, where those pages are. A path correction, the licence terms are unchanged.
- **Outbound edits** (BUILD-SPEC §9 items 2, 8, 9): short session ids, a described reader and a school name
  (with a tool named after it) are generalised in the shipped copies.
- **Not run this release:** `viewer-check.mjs` and the in-page geometry check in a browser. The origin's
  own record (19 pages pass, 2026-11-28, `tools/archdiag/MAINTENANCE.md`) is origin evidence only.
- **README images:** `flowchart.png` and `line-hop.png` regenerated from the re-issued specimen (the viewer
  moved the figure down by its zoom bar; `docs/assets/build_assets.py` crops below it). The audit animation is
  unchanged: it is cut from the shipped audit page, which still pins router revision 1.

## v1.5.0 — 2026-11-18

Two kinds of line never share one run. Fixed at the origin and copied by the refresh script; reported
from outside on 2026-11-11 and checked here before adoption. The audit page and the flowchart
specimen change bytes by one narrow-screen style line (new sha256 `989f5b0f…` and `2754419b…`); the
owner view keeps its bytes. 13 of 13 controls ok.

- **archdiag `clearance.mjs`, L10 `fan-mixed`:** two lines of different look (edge `type` in a build;
  stroke, dash and marker on a page) merged into one run at a shared node now warn; same-look fans stay
  quiet. WARN only. `--selftest` 46 → 51/51. On the shipped audit page: 136 → 141 warnings, all 5
  new ones `fan-mixed`; A14 build counts 196/103 → 201/105.
- **Router `rev: 5`, opt-in:** rev 4 plus a cost on `fan-mixed`. Origin A/B over 60 views (rev 4 → 5):
  4 direct moves, 21 ripple, 3 unexplained; crossings 61 → 63; L11 25 → 30. A blind review of 11 pairs
  by two reviewers preferred rev 4 on 6, rev 5 on 3, split on 2, so the owner kept `rev: 4` as the
  default. A build that pins a revision below the default prints one notice per process per pinned
  revision, naming the first view that pins it; bytes unchanged.
- **Rules:** audience-fit R16 (two kinds of line never share one run) and a notation-precision §2
  bullet; rev 4 does not avoid it, so a warned fan is fixed by hand or by opting into rev 5.
- **diagram-authoring Step 0, dependency self-check:** before the mode router it reads
  `representation-models.md` and `view-integrity-checks.md`; if either cannot be read it stops and
  names the missing file. `AGENTS.md`'s install table now says to upgrade the pair with the skill.
- **BUILD-SPEC §8, custom config root:** `~/.claude/` stands for the config root; with
  `CLAUDE_CONFIG_DIR` set, read every `~/.claude/` (the install table included) as that root.
- **archdiag `m1.mjs`:** receipt regression skips a build whose page's envelope is `retired: true`
  and names it (origin maintenance; needs the origin environment).
- **archdiag `envelope.mjs`:** a coverage declaration against an older view set prints a note, no
  longer a warning (a newer view set alone is no reason to re-verify an unchanged view; re-declare at
  the next re-verification); new `covers.external` for an outside system audited for study, which gets
  no view-set notice. Envelopes without it keep their bytes. Self-test `SELFTEST PASS` (A15).
- **Design-axes principles:** the reader-premise table gains two cells, end point and vocabulary
  (the latter points at a reader-vocabulary file that stays at the origin, listed as unshipped).
- **Page template:** tables scroll sideways and long cells wrap below 760 px width. The self-portrait
  audit page (`docs/self-portrait/self-audit.html`) got a narrow-screen line by hand on `main` after
  v1.4.0 (commit `7670cea`); its drawing is unchanged.
- **Outbound edits** (BUILD-SPEC §9, item 1): an exchange contact's item id on the fan-mixed report and
  the owner's notes-vault name in a design-axes provenance line are removed from the shipped copies.
- **Unshipped references:** 84 → 86 (`verify/unshipped_paths.txt`; two new citations in shipped text).
- **Enforcement map:** four new rows (fan-mixed, pin notice, Step 0, R16); 14 `file:line` refs moved.

## v1.4.0 — 2026-11-11

Tracer evidence: an edge can be observed, not only inferred. Fixed at the origin and copied by the
refresh script. The audit page's bytes change (its footnote names the moved example folder; new
sha256 `8439fe9b…`); the owner view and flowchart specimen keep theirs. 13 of 13 controls ok.

- **Gap report `basis: tracer`** (`view-integrity-checks.md` §3 «Tracer evidence»): plant a synthetic
  record with a unique per-run marker into an isolated copy of the pipeline, run it, grep the stores
  the edge reaches. Valid only with same-shape data, isolation (live stores fingerprinted before and
  after) and declared transforms; one marker and one mutant per filter, and a filter that cannot be
  disabled from outside is reported as observed, not calibrated. The "found where nothing is drawn"
  outcome is defined but not yet exercised. `reality-gap` now covers both directions (the environment
  has a flow the drawing lacks, or a drawn flow is not observed). Process only: no control here.
- **diagram-authoring Step 0:** a doubted edge (through a filter, truncation or condition, or a store
  node standing for two stores) gets a tracer run; the build record lists each as `tracer-run` or
  `tracer-skipped`. First use: an origin memory-pipeline audit, where one store node hid that a search
  reads the digests only.
- **Example pages moved** from `reference-impl/outputs/diagram-authoring/` to
  `reference-impl/view-pages/diagram-authoring/`, following the origin's move; docs, the image build
  script and the controls point at the new path. The self-portrait stays pinned at v1.0.0 and keeps
  the old path.
- **Other origin syncs:** design-axes principles (one more project path: drive-root replacements in
  that file 6 → 7, 14 in all; the declared edits stay seven),
  carrier-playbook, archdiag README/MAINTENANCE/m1 and the afgate README follow the path move.
- **Unshipped references:** 56 → 84 (`verify/unshipped_paths.txt`, regenerated; the path census now
  indexes the origin's `view-pages/`).

## v1.3.0 — 2026-11-07

A line stays near its relation: two new clearance classes and router revision 4 by default. Fixed at
the origin and copied by the refresh script; example page bytes unchanged (A1/A2, 13 of 13 controls ok).

- **archdiag `clearance.mjs`:** L16 out-of-frame — a line with both ends in one box that runs outside
  it, or a line outside every box that moves away from its target (an edge on a directed cycle that
  heads back against the main flow is exempt); L17 detour-ratio — drawn length > 3 × the ends'
  Manhattan distance, floor 80 px. WARN only. `--selftest` 46/46.
- **Router `rev: 4` (new default):** `rev: 3` plus costs for L16/L17 and 0.5 per px beyond the ends'
  Manhattan distance; the rev-3 title-anchor guard now applies from rev 3 up. A view that overflows its
  `declaredCrossings` reports `crossing-over-declared` — no silent fallback to an older revision.
  Origin A/B over 50 views: warnings 72 → 67 (L16 8 → 2, L17 1 → 0), crossings 57 → 58, length
  −4712 px. Pages that pin an older revision keep their bytes.
- **`rev-ab.mjs` (new, origin maintenance tool):** rebuilds every build at two revisions, reports
  per-view metrics and an explained-change check (each changed edge must carry a warning class that
  explains it), and draws a red/blue overlay; `--selftest` 7/7 (origin-run, not a control here). The
  A/B harness needs `m1.mjs --list` and so runs only in the origin; the self-test needs neither. `m1.mjs` now covers every build that imports any archdiag module.
- **Skills:** audience-fit gains R15 (a line stays near its relation; the closing sweep uses
  L16/L17); diagram-authoring notation-precision §2 gains the same rule.
- **Unshipped references:** 52 → 56 (`verify/unshipped_paths.txt`; new MAINTENANCE log lines cite
  origin proposals and a hook).
- **Declared edits:** a seventh (spec §9): the maintainer's share folder in MAINTENANCE step M7.
- **Acceptance:** A14 counts 194/97 → 196/103 and A17 31/31, 134 → 46/46, 136, both from the new
  classes on a page issued before them.
- **Closed:** the v1.2.0 known gap (a line that detours outside every box raised nothing).

## v1.2.0 — 2026-11-07

Line clearance as one shared module, router revision 3 by default, and audit pages that know which
view set they were checked against. Fixed at the origin and copied by the refresh script; example
page bytes unchanged (A1/A2, 13 of 13 controls ok).

- **archdiag `clearance.mjs` (new):** classes L4 and L8–L15 — a line riding a container border (L4)
  or a node border (L12), inside a foreign group box, over a container title, near a foreign node,
  parallel and too close to another line, opposite flow on a shared track, back toward its own
  endpoints, through a gap too narrow for its lines (L14), and a label that could belong to two
  lines (L15). One module feeds three callers: `layout.mjs` (`layout WARN`, every revision), the
  router's soft costs (L8–L13, `rev: 3`), and a page CLI (`node tools/archdiag/clearance.mjs
  <page.html>`, `--selftest` 31/31). WARN only.
- **Router `rev: 3` (new default):** `rev: 2` plus soft costs for L8–L13. Pages
  that pin an older revision keep their bytes. Origin A/B on one audit page, layout held fixed: 17
  clearance warnings under rev 2, 0 under rev 3.
- **View-set versioning:** `archview.viewSet` records the audit view set a page was declared against;
  an older or absent set warns at build and in the origin's freshness report until re-declared.
- **diagram-authoring:** structure, module and org-chart asks are its own (C4 with containment); a
  reader's question picks lead views (structure plus one task flow) that audience-fit redraws; audit
  builds read audited sources frozen at a commit (carrier-playbook).
- **Acceptance:** new A17 (clearance selftest, a clear page at 0, a pre-clearance page warns).
  A14's counts rise from 59/21 to 194/97 because the audit page predates the new classes.
- **Known gap, not fixed:** a line that detours outside every box raises no warning (an origin
  proposal is open).

## v1.1.0 — 2026-11-05

A default visual vocabulary for reader diagrams, field-tested on this README's own workflow figure.
Fixed at the origin and copied by the refresh script; example page bytes unchanged (A1/A2, 12 of 12
controls ok).

- **audience-fit presentational views, R14 (new):** when the original and the host page offer no
  visual vocabulary, a meaning-only default applies — one accent reading path with numbered steps and
  a step list under the figure; at most four edge kinds, each told apart by colour and line style, the
  legend listing only kinds drawn; name and role in two text registers; neighbouring nodes at least one
  node width apart and edge labels 14px clear of segment ends. Anything that encodes nothing is cut.
- **R7:** no pictures at all — no icons, logos, brand marks or pictograms, product logos included.
- **R11:** a group box is derived from its members' bounds plus one fixed pad; one nesting level.
- **README / README.en workflow figure:** the auto-laid mermaid flow is redrawn under R14
  (`docs/assets/pipeline.build.mjs`, `--lang en` for the English edition), with a seven-step list
  under it; the mermaid stays as a collapsed text edition and gains the afgate send-back edge the
  figure shows. The script asserts geometry (borders, terminal runs, edges through nodes, parallel
  gaps, spacing, chip clearance, group containment) with four known-bad controls;
  `build_assets.py --only pipeline --selftest` adds an in-browser text-fit check (a capsule's round
  ends do not count as usable width) with its own control.
- **Also refreshed from origin:** wording updates in `diagram-authoring/SKILL.md`,
  `de-ai-flavor.md`, `figure-self-read.md` and `part-principles.md` (spec §9 drive-root count 12 → 13).
- **Not shipped:** the origin's new §18 of `part-principles.md` (the owner's personal writing-voice
  notes) and the `de-ai-flavor.md` pointer to it; declared as spec §9 item 6.

## v1.0.2 — 2026-11-01

Fixes from an outside read-only review of v1.0.1, a follow-up code audit and two clean-context review
rounds. Fixed at the origin and copied by the refresh script; example page bytes unchanged (A1/A2).

- **Docs:** `docs/EVIDENCE.md` "Enforcement map" lists every method rule with the file:line that
  enforces it or "process only"; `AGENTS.md` opens with facts about the repo; `llms.txt` has a
  read-only route; README and `docs/DEVELOPER.md` route their limits to the map.
- **afgate `values`:** numbers glued to Chinese text and full-width digits are read; thousands
  separators only in groups of three; half-up rounding to 6 places; exponent digits not significant;
  dates checked on their own (a date the original lacks WARNs `unmatched-date`); a date's year explains
  a number by identity; a sign moved into words WARNs `sign-moved`; only the main text above the
  provenance marker is read, `--no-apparatus` is honoured and an early marker WARNs; overflowing
  transforms no longer crash or explain everything.
- **afgate `voice`:** a plain 8+ digit number is not a hash; upper-case hashes need 32+ characters;
  matches are ASCII-bounded so text glued to Chinese is still caught; multi-dot and Chinese file names
  are paths; URLs and library names (`Node.js`, `three.js`) are not; builder words match whole words
  and plurals.
- **afgate `scope`:** a quantifier the original uses and the reader edition drops is listed (INFO);
  hedges (不一定, 不固定, 不總是) and 所有權 are not universals.
- **afgate CLI:** exit 3 = could not run (Python older than 3.10, missing or UTF-16 file, bad
  `--allow`, usage error); 2 stays FAIL. Self-test 22 → 52 checks.
- **archdiag:** ids are HTML-escaped in attributes; the schema refuses a whitespace view id, missing
  or non-array `edges`/`containers`, null entries, non-positive container sizes and unknown sides; a
  dangling edge names itself instead of a `TypeError`; `pageHtml` checks its document fields;
  `stripOverlay` drops overlay edges; envelope `verifiedAt` must be a calendar date; `anchors` lists
  files NUL-separated with a larger buffer; `topology` CLI exits 3 when a file, page or view could not
  be measured. Flow self-test 39 → 58 cases.
- **audience-fit skill (origin update):** de-ai-flavor gains check 12 (paragraph job and lead outline);
  the claim-strength ladder is spelled as in `honest-data-readability.md`. The two writing-norm notes it
  cites are not shipped (`verify/unshipped_paths.txt`, 50 → 52).
- Known gaps that remain are listed under "Not claimed" in `docs/EVIDENCE.md`.

## v1.0.1 — 2026-11-01

Documentation only; nothing under `reference-impl/` or `verify/` changed.

- `docs/self-portrait/`: the repository drawn by its own method. `probe_refs.py` reads the references
  between the 44 shipped text files (`refs.json`); `self-audit.html` traces every edge to a file and
  line resolved at a pinned commit, with a gap report; `self-owner-view.html` is its reader edition
  (afgate 0 FAIL, WARN only; run in `afgate_run.txt`). This pair is the README hero image.
- README rebuilt as an overview: hero image (the self-portrait pair), a picture grid of the
  capabilities (tab-cycling GIF, flowchart, line hop, owner view), a mermaid flow, a reading-route table,
  author links.
- `README.en.md` English mirror with a language switch on both.
- `docs/DEVELOPER.md` takes the technical sections (structure tree, component and workflow diagrams,
  module map, environment, verify, deliberate design, limits, manual acceptance).
- `llms.txt` machine-readable index; `AGENTS.md` names it and the developer doc.
- `docs/assets/build_assets.py` regenerates every README image from the shipped example pages.

## v1.0.0 — 2026-11-01

First release as a public repository. Continues the folder-and-zip editions below; same structure,
renamed entry files (`00_先讀我.md` → `README.md`, `01_BUILD-SPEC.md` → `docs/BUILD-SPEC.md`,
`02_evidence.md` → `docs/EVIDENCE.md`) plus `AGENTS.md`.

- **Flowchart notation** in archdiag: node kinds `term` / `decision` / `note`, edge `annot`, decision
  edges anchored on diamond vertices (router clamp, build assert, in-page check #11).
- **Line hops by default**: crossings that are not joins draw a small semicircle; real joins get a
  junction dot; a bare "+" raises `layout WARN L7`. `crossingStyle: 'plain'` pins pre-hop pages.
- Audit coverage set gains a flowchart per branching or retrying procedure.
- audience-fit presentational views gain R13 (a crossing never reads as a join) and reuse the same hop
  plan for hand-drawn SVG (`hopEdges`).
- Shipped audit page re-issued with hops (sha256 `5dad793e…`); a flowchart specimen page added.
- Acceptance: new A16 (flowchart + hops); 12 machine controls, all `ok`.
- Added reference files: the example's measurement record, the vendored-code provenance analysis,
  `rules/verification-ladder.md`, the UI decision-point contract.
- `THIRD_PARTY_NOTICES.md` carries the MIT notices for vendored and adapted material.
- Five declared edits (spec §9): third-party names and ids, one session id, the drive root of the
  origin's project folder (tool project names kept), the home path, research-project origins written
  as neutral provenance.

## Earlier editions (folder + zip, not on GitHub)

- **2026-10-24** — router rev 2 default (issued pages pin rev 1), layout warnings, archview envelope,
  evidence anchors, `m1.mjs`, afgate `terms`/`sums`/`style`; controls A14, A15.
- **2026-10-19** — topology-readability warnings (`topology.mjs`); control A13.
- **2026-10-11** — first standalone edition: spec, evidence, reference implementation, controls
  A1–A5, A7, A10, A11.
