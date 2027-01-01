---
layer: share-repo evidence
audience: agent (builder) and human
version: 1.8.1
---

# Evidence — what is measured, what each rule came from, which rules code enforces, what is not claimed

Dates are the origin environment's local dates. "Measured for this release" = run on 2027-01-02
against the files exactly as shipped (transcript: `verify/controls_run.txt`). M14 to M16 are earlier runs, each at the version or date it names, not repeated. "Origin record" = stated
in a shipped file, cited by path; not re-run here. Evidence rung of every control here: 0 (example
inputs, each two-sided with both asserted values printed; `rules/verification-ladder.md`).

## Measured for this release

- **M1 Regeneration.** Two of the three example pages rebuild from `reference-impl/` byte-identical
  to the shipped files (sha256 `3b773da1…7e78` owner view, `068db0d1…31a1` flowchart specimen; full
  hashes in `verify/controls_run.txt`). The audit page does not (since v1.6.0): the shipped file
  `989f5b0f…fc57` is the origin's frozen edition, issued before the in-figure viewer, and a rebuild
  with the shipped library now emits `6e2bb45c…91f2`, the same drawing plus the viewer (zoom bar,
  gestures, its script and style). The README audit animation is still cut from the shipped page, so
  it shows no zoom bar. A1, A14 and A16 print rebuild hashes only (never the shipped file's), so they carry the new one. The
  flowchart specimen changed hash in v1.6.0 (was `2754419b…ac65`) because the origin re-issued it with
  the viewer; in v1.5.0 the audit page and the specimen changed hash (were `8439fe9b…3053` and
  `2c92bacb…285c`) only because the page
  template gained one narrow-screen style line (`@media (max-width: 760px)`: tables scroll and long
  cells wrap); the drawing is unchanged. In v1.4.0 the audit page's hash changed (was `5dad793e…077f`)
  because its footnote names the example folder, which moved to `view-pages/`. Line hops remain the
  one rendering difference from the 2026-10-24 edition: pinning `crossingStyle: 'plain'` gives 2 bare
  crossings and its own hash (`d60e39f6…` in v1.6.0, which carries the viewer; `eb74d79f…` in v1.5.0;
  before the folder move it equalled that edition's `b1377243…`) (A16). Without `tools/archdiag` the build
  exits 1 (`ERR_MODULE_NOT_FOUND`). v1.7.0 changes none of these hashes: none of the three pages uses the
  new marks.
- **M2 Determinism.** Two runs give the same hash; changing one node label changes it.
- **M3 Build failures on determinable defects.** Unknown `actor` → `SCHEMA FAILED`; a marker renamed
  out of `DEFS` → `DEFS FAILED`; a dangling edge target → exit 1 with a router message naming the view,
  the edge and the missing id (since v1.0.2; before, a `TypeError`).
- **M4 Contrast table.** `tokens.mjs --check`: 0 text FAIL, 1 graphics WARN (absent-edge stroke under
  the 3:1 graphics target); setting a title colour equal to a fill → exit 2.
- **M5 Router on the audit page** (`route stats` line): 5 views, every edge routed (17/17, 16/16, 14/14,
  19/19, 23/23), crossings within declared (1 of 2, 1 of 1).
- **M6 afgate.** `--selftest` calibration PASS (67 `[ok]` lines, both sides, including a check that
  `terms`, `sums`, `style` never FAIL; 30 were added in v1.0.2, one or more per fixed defect; 15 in v1.7.0 for the defects of the 2026-12-24 outside review). On the shipped owner view `voice` exits 1 (WARN only, no FAIL);
  with a file path injected into a reader paragraph it exits 2.
- **M7 Screening.** Shipped text holds no personal names from the maintainer's known-names list, no
  e-mail, no home-directory or local drive paths of the maintainer's machine (the `anchors.mjs`
  self-test uses made-up ones such as `D:/w/f.py`), no session ids, no exchange-folder names. The screen
  runs with a planted positive control in the same invocation (a drive path, a home path, an e-mail
  and every excluded name on the list must all fire: at least 3 plus the number of excluded names;
  this run: 15 hits, 5 excluded names) and then reports 0 hits on the repo. The screen and its
  name list are the maintainer's and not shipped. The declared edits are in spec §9.
- **M8 Unshipped references.** 111 origin paths are listed as mentioned but not shipped
  (`verify/unshipped_paths.txt`: `verify/list_unshipped.py` plus the maintainer's path census, which
  since v1.4.0 also indexes the origin's `view-pages/`; files that do ship are left out since v1.7.0,
  before that about five were listed by mistake). v1.3.0 listed
  56. The count is higher than the
  2026-10-24 edition's 43 because four reference files were added and they cite further records; v1.0.2
  adds two writing-norm notes the audience-fit skill now cites (de-ai-flavor check 12 states its
  three tests inline).
- **M9 Topology warnings (spec A13).** `topology.mjs --selftest` calibration PASS. Shipped audit page:
  exit 0, 0 WARN, and its build logs 0 `topology WARN`. Every node moved into one column: exit 1, 5
  `single-line` WARN. One pill renamed `包含`: 1 `contain-edge` WARN. Origin-side calibration, not
  re-runnable here: a reader's page with 36 views drew 28 WARN, on exactly its 22 one-column views and
  on none of its 13 sequence and timeline views.
- **M10 Layout warnings and router revision (spec A14).** The shipped audit build (pinned `rev: 1`)
  logs 201 `layout WARN` and still emits the A2 bytes. Switched to `rev: 2` it logs 105 and emits
  different bytes. v1.1.0 measured 59 and 21 (its transcript, not this run): the rise comes from
  v1.2.0's layout changes, which this page predates — the new line-clearance kinds L8–L15, L4 moved
  into `clearance.mjs` (now container borders), and L6 widened to every node kind (the 2026-10-24 edition measured 18 before hops). v1.2.0 measured 194 and 97; v1.3.0's
  L16/L17 bring it to 196 and 103, and v1.5.0's `fan-mixed` to 201 and 105.
- **M11 Envelope and anchors (spec A15).** Both self-tests print `SELFTEST PASS`. Neither runs inside
  the three example builds (they declare no archview), so the envelope's end-to-end path is
  origin-side only. The self-portrait build (`docs/self-portrait/self-audit.build.mjs:118`) calls
  `resolveAnchors` directly and fails on any unresolved anchor.
- **M12 Flowchart kinds and hops (spec A16).** `flow-selftest.mjs`: 118 `ok` cases, PASS (58 in v1.6.0; the rest
  cover the v1.7.0 marks: each mark's shape, schema refusals, L18 and L19 on both sides, a label that keeps
  its line's turns, ends and hops in sight, the must-look tag clear of every other text; kinds,
  decision-vertex anchoring at router, build assert and in-page check #11, hop plan, junction dots;
  since v1.0.2 also id escaping, malformed-input refusals, overlay stripping, envelope dates and the
  topology CLI's exit 3).
  Audit page as shipped: 0 `L7 bare-crossing`. Pinned plain: 2 `L7` (`tsm` t5×t7, `txd` d5×d9) and the
  old page bytes.
- **M13 Line clearance (spec A17, new in v1.2.0).** `clearance.mjs --selftest`: 53/53 cases (31 until v1.2.0; 2 added in v1.7.0; L16/L17 added 15; the
  L10 `fan-mixed` cases added 5 in v1.5.0), each
  class with a known-bad and a known-good input. Page CLI on the flowchart specimen (drawn clear):
  exit 0, 0 warnings. On the audit page (issued before the classes existed): exit 1, 141 warnings (134 in v1.2.0,
  136 in v1.4.0), page untouched. The 5 new ones are `fan-mixed`: counted by class from the page
  CLI's and the `rev: 1` build's own output on 2026-11-18 (5 each); the transcript keeps only the
  totals. A14's build counts move from 196/103 to 201/105. Origin-side, not re-runnable here: router rev 3 on an origin audit page with the
  layout held fixed, 17 clearance warnings under rev 2 → 0 under rev 3; of 33 origin pages measured,
  8 clean, 16 warn (issued, not redrawn), 9 not measurable by the CLI. Router rev 4 (v1.3.0),
  origin A/B over 50 views (`rev-ab.mjs`, rev 3 → 4): warnings 72 → 67 (L16 8 → 2, L17 1 → 0),
  crossings 57 → 58, total line length −4712 px; a blind review by separate reviewers preferred
  rev 4 on the known-bad pages and split on three, which the owner kept at rev 4.
  Router rev 5 (v1.5.0, opt-in), origin A/B over 60 views (rev 4 → 5): 4 edges moved directly, 21 by
  ripple, 3 unexplained; crossings 61 → 63, L11 warnings 25 → 30. A blind review of 11 pairs by two
  separate reviewers preferred rev 4 on 6, rev 5 on 3, split on 2; the owner kept rev 4 as the default.

- **M14 The marks in a browser (v1.7.0).** The README figure `docs/assets/marks.png` is drawn by
  `docs/assets/marks.build.mjs` with the shipped library: the in-page geometry check reports PASS (5 nodes,
  4 edges, 190 label pairs) in headless Chrome 159 on Windows 11. An earlier draft of the must-look tag
  failed that check on wide text (4 `label-overlap` on a probe page, 0 after the fix); the self-test carries
  the case.

- **M15 Plugin install and first drawing (v1.8.0).** On Windows 11, Claude Code 2.1.358, an empty
  `CLAUDE_CONFIG_DIR`, and git told to fetch this repository's address from a local copy of it (so the line was
  tried before it was public): `/plugin install`'s command-line twin with `--marketplace
  WizerdBaChe/diagram-audience-fit` installs both skills, `tools/archdiag/` and the gate. Then a headless session (Claude
  Sonnet) was given the installed folder, three made-up files and the README's example sentence. Before the
  skills said "build with that library" it drew both pages by hand-written SVG (1 run of 1); after, both pages
  came from the pack's `tools/archdiag` and their in-page check reports PASS (2 runs of 2); with the section's
  final wording a third run again built on the library, named once in `LIB`. Negative side: the same skills without
  `tools/` → no file written and the missing library named, once when asked to draw with the library and once, on the
  final wording, with the README's sentence (2 of 2). These runs had the maintainer's own global rules loaded and
  were handed the plugin folder, so they show what a session can do with it, not how every session behaves.
  Nobody but the model looked at the pages drawn.
- **M16 The README hero.** `docs/assets/three_readers.py --selftest`: both languages 0 fit FAIL and in-page
  geometry PASS on panel 2; steps too long for their box → FAIL. The owner accepted the layout and the title on
  2027-01-01 from the Chinese picture; the English one was read by the model only.

## Origin records behind the rules (read the cited file for the full account)

- **Environment as the audit source; `reality-gap`.** An audit of a shared design layer (2026-10-11)
  used the design document as its source and drew the three runners it named; the main loop that
  actually produced two formal videos was never drawn. → `skills/diagram-authoring/SKILL.md` Step 0;
  `view-integrity-checks.md` §3.
- **Coverage declaration.** An audit (2026-09-03) drew statecharts but no lifecycle view and said
  nothing; the next round had to rebuild that layer. → SKILL.md "Coverage declaration".
- **One library, one check script.** Per-file copies of the self-check drifted within one day. →
  `tools/archdiag/README.md` "Why it exists".
- **Re-draw, not a card grid.** An outside reader's agent cloned a layered card-grid layout that had
  already been rejected; 70–72 % of nodes per page carried the same label. →
  `skills/audience-fit/references/presentational-view.md`.
- **Crossings hop (R13, notation-precision §2).** Bare "+" crossings read as joins on dense audit
  views; hops became the default on 2026-11-01 after the issued pages were first pinned plain, then
  re-issued. → `tools/archdiag/MAINTENANCE.md` 2026-10-29 … 2026-11-01 logs.
- **Default visual vocabulary (R14, 2026-11-05).** Borrowed as concepts only (no code or text) from an
  outside architecture-diagram skill's reading-path and spacing conventions; its icons and logos were
  deliberately not taken (R7). First field test: the README workflow figure. The figure's own read
  found a defect class the first text-fit check had no object for (text on a capsule's round ends);
  the check gained that class and was confirmed to fire on the defective build before the fix. →
  `docs/assets/pipeline.build.mjs`, `docs/assets/build_assets.py`.
- **Who sets a line going; must look (v1.7.0).** An outside system map marked each line with its pusher and
  drew 72 readable lines for 41 distinct moves. Tried on two drawings of an origin site first: marking all
  14 lines read as noise, so the majority is said once in the caption. The owner accepted the look on those
  trial pictures (2027-01-01; the tags then sat a few px lower); drawings issued before are not redrawn. → `tools/archdiag/MAINTENANCE.md`
  2027-01-01 logs, `skills/diagram-authoring/references/notation-precision.md` §1.
- **afgate apparatus split.** The first `voice` run on an accepted owner view raised 6 FAILs, all
  inside the provenance block and aggregation table the skill itself mandates; `voice` now rules only
  on the main text. → `tools/audience-fit-gate/README.md`.
- **Example measurement.** How the shipped audit page was measured and accepted at the origin. →
  `view-pages/diagram-authoring/mfp-audit-f3-measurement.md`.
- **Vendored geometry.** What was borrowed from the MIT-licensed upstream and what was not. →
  `outputs/skill-reviews/archify-integration-analysis-2026-08-28.md`, `THIRD_PARTY_NOTICES.md`.

## Enforcement map — which rules a program enforces, which only the workflow asks for

A rule stated in a SKILL.md or in `docs/DEVELOPER.md` is not enforced by code unless this table says
so. "Process only" means the agent is asked to follow it and nothing in the shipped code fails when it
does not. Line numbers are at this release's commit (paths under `reference-impl/`).

| rule | enforced by | what the code checks — and what it does not |
|---|---|---|
| every node and edge carries a source (`ev`) | code: `tools/archdiag/schema.mjs:80`, `:124` (build fails) | that `ev` is a non-empty string; not that the source exists or supports the element; containers are not checked; `[assumed]` is not recognised |
| a source anchor points at a real file and line range | code, opt-in: `tools/archdiag/anchors.mjs:198`, enabled by `archview.anchors` (`index.mjs:73`) | the path exists at the pinned commit and the range is inside the file; not that the line supports the edge; the three example pages do not enable it, the self-portrait build calls `resolveAnchors` directly (`docs/self-portrait/self-audit.build.mjs:118`) |
| diagram authoring stops and names a missing method file (`representation-models.md`, `view-integrity-checks.md`) before drawing | process only: `skills/diagram-authoring/SKILL.md:47` (Step 0 dependency self-check, v1.5.0) | — |
| a skill installed without its library stops before drawing; the figure its maker checks is built with the library (v1.8.0) | process only: `skills/diagram-authoring/SKILL.md:25`, `skills/audience-fit/SKILL.md:19` | — (tried, M15) |
| an untraced element is tagged `[assumed]` and gets a gap row | process only: `skills/diagram-authoring/SKILL.md:86` (Step 0) | — |
| a reference with two or more candidates draws no edge, only a gap row | process only: `skills/diagram-authoring/SKILL.md:131` | — |
| the drawing session does not sign its own gap table | process only: `skills/diagram-authoring/SKILL.md:195` | — |
| a doubted edge (through a filter, truncation or condition, or a store node standing for two stores) gets a tracer run, listed as `tracer-run` or `tracer-skipped` | process only: `skills/diagram-authoring/SKILL.md:113` | — (no control here; see "Not claimed") |
| same input, same bytes | code: no clock or randomness in the page bytes, LF normalised (`tools/archdiag/index.mjs:55`), sorted iteration in the router (`route.mjs:213`, `:239`); checked by control A1 in `verify/run_controls.py`, not by the build | reproducibility; not that the drawing is correct; the sidecar envelope does carry a clock stamp (`envelope.mjs:290`) |
| sha256 receipt | code: printed to the terminal (`tools/archdiag/index.mjs:129`) | not written into the page; the sidecar's `fingerprint` is `none` (`envelope.mjs:301`); verifying means rebuilding and comparing |
| at most 3 declared crossings per view | code: `tools/archdiag/schema.mjs:56` (build fails) | the declared count; over 3 means split the view |
| no overlap outranks fewer crossings | code, router `rev: 2` and later (default `rev: 4` since v1.3.0): `tools/archdiag/route.mjs:87` (shared-track penalty 1500 > crossing 1200) | edges without a common endpoint; the shipped audit page pins `rev: 1` (spec §3) |
| a line keeps clear of foreign group boxes, titles, nodes, other lines and its own endpoints | code, warn: `tools/archdiag/clearance.mjs:123` (classes L4, L8–L17, via `layout.mjs:132`); router `rev: 3`/`rev: 4` prices them (`route.mjs:433`, `:440`) | geometry of the drawn segments only; a line that leaves its own box or detours outside every box warns as L16/L17 since v1.3.0; pages that pin an older router revision keep their bytes and warn |
| two lines of different look never merge into one run at a shared node (`fan-mixed`, v1.5.0) | code, warn: `tools/archdiag/clearance.mjs:283` (L10; look = edge `type` in a build, stroke, dash and marker on a page); only router `rev: 5`, opt-in, prices it (`route.mjs:448`) | merged length near a common endpoint only; the default `rev: 4` does not avoid it, so a warned fan is fixed by hand or by opting into `rev: 5`; an edge without a type keeps the older same-fan exemption |
| a page that pins an older router revision says so when built | code, notice: `tools/archdiag/route.mjs:298` (stderr, page bytes unchanged) | one line per process per pinned revision, naming the first view that pins it; it does not change the pin |
| a junction dot only where two edges share an endpoint | code: `tools/archdiag/hops.mjs:123` | edges declared without `from`/`to` skip the shared-endpoint test (`hops.mjs:123-124`) |
| readability findings warn, never fail a build | code: `tools/archdiag/index.mjs:51-54` (logged, page bytes unchanged) | the standalone `topology.mjs` CLI exits 1 on any warning and 3 when a file, page or view could not be measured (`topology.mjs:233`); wiring it into CI is your call |
| a coverage declaration is present and well formed | code, shape only: `tools/archdiag/envelope.mjs:79-127` (when a page declares `archview`) | the keys (`covers.external` since v1.5.0, for an outside system audited for study), the `verifiedAt` format and that it is a calendar date; a declaration against an older view set prints a note, a warning until v1.4.0 (`envelope.mjs:45`); not that the coverage is complete or true |
| a reader edition invents no number | code, screen: afgate `values` (`tools/audience-fit-gate/afgate.py:313`) | only numbers with 3+ significant digits, in the main text above the provenance marker; a number explained by any original number passes, wherever it stands (`accounted()`, `:286`); a date the original lacks WARNs, never FAILs |
| a reader edition does not widen scope | code, warn: afgate `scope` (`afgate.py:437-478`) | flags a universal quantifier the original never used; a quantifier the original uses and the reader edition drops is listed as INFO, document-level; whether that is a narrowed claim is a human reading |
| a reader edition keeps every limitation | report only: afgate `limits` (`afgate.py:379`) | lists the original's limitation lines; a human rules |
| a reader edition carries no builder apparatus (paths, hashes, run ids) | code: afgate `voice` FAIL outside the provenance block (`afgate.py:199`, verdict at `:215`) | pattern match; known false positives are listed under "Not claimed" |
| a reader edition ships as a pair with its original | process only: spec A12 (review) | — |
| an audit build reads the audited sources frozen at a commit, never the live tree | process only: `skills/diagram-authoring/references/carrier-playbook.md:147` | — (the example builds read nothing from an audited repo) |
| structure, module and org-chart asks are drawn by diagram authoring as a containment view | process only: `skills/diagram-authoring/SKILL.md:63` | — |
| a reader's question picks the lead views (structure plus one task flow) the reader edition opens with | process only: `skills/audience-fit/SKILL.md:105` | — |
| a reader diagram with no inherited vocabulary follows R14 (one numbered accent path, ≤ 4 dual-coded edge kinds, two text registers, gap ≥ one node width) and draws no icons (R7) | process only: `skills/audience-fit/references/presentational-view.md:144`, `:74` | the README workflow figure alone is checked by its own script: spacing and chip clearance (`docs/assets/pipeline.build.mjs:181`, `:198`), borders, terminal runs, edges through nodes, parallel gaps (`asserts()`, `:153`), text fit incl. capsule ends (`docs/assets/build_assets.py:114`); no shared tool enforces R14 on other diagrams |
| a reader diagram does not let two kinds of line share one run (R16, v1.5.0) | process only: `skills/audience-fit/references/presentational-view.md:178` | the archdiag `fan-mixed` warning above covers diagrams built with archdiag; nothing checks other carriers |
| a built page lets the reader zoom and pan a figure without losing page scroll (v1.6.0) | code, browser behaviour: `tools/archdiag/emit.mjs:300` (the viewer script, default on); checked on built pages by `tools/archdiag/viewer-check.mjs` | not run by `verify/run_controls.py` (it needs Playwright at an unshipped path) and not run for this release; the shipped flowchart page carries the viewer, the shipped audit page does not |
| a rebuild at another output path rewrites the envelope; a case-only path difference on Windows does not (v1.6.0) | code: `tools/archdiag/envelope.mjs:286`, two-sided in `tools/archdiag/envelope-output-selftest.mjs` | the stored string only; whether a reader's tooling reads an envelope beside its output is outside this repo |
| a successor view's declaration replaces older views without a cycle or a second successor (v1.6.0) | code: `tools/archdiag/envelope.mjs:161` (`checkSuperseded`, before the page is written) and `:184` (`markSuperseded`) | the declaration's shape and the envelopes beside the page; nothing checks that the older view is really obsolete |
| a must-look mark says what goes wrong when nobody looks; a reason for a person stands only on a person's line (v1.7.0) | code: `tools/archdiag/schema.mjs` (the `must`, `seen`, `why` checks; build fails) | that the text is there; not that it is true, nor that nothing later would catch the error |
| at most three must-look tags in a view, marks that do not repeat on most lines or boxes, one move drawn once (v1.7.0) | code, warn: `tools/archdiag/layout.mjs` L18, L19 | counts on the model; which three matter most is a human choice |
| an important figure states why this view and not another in four lines (v1.7.0) | process only: `skills/diagram-authoring/references/representation-models.md` | — |
| a drawing delivered under diagram authoring carries every Step 0–6 artifact, and an audit drawing's ideal is drawn first from the requirements alone (v1.6.0) | process only: `skills/diagram-authoring/SKILL.md:75` and `:110` | nothing fails when a quick render is presented as this skill's output; the audit-mode procedure is `skills/diagram-authoring/references/audit-ideal-first.md` |

## Not claimed

- Appearance: no example page in this repo was visually re-checked for this release (the README marks figure was read by
  the model; the owner accepted the look of the marks on other drawings, 2027-01-01: who sets a line going as drawn by the
  library, must look, why and seen on an overlay trial, not yet as the library draws them); the origin's
  human gates applied to the originals only. The README workflow figure (zh-TW) was seen and accepted
  by the owner on 2026-11-05; its English edition was read by the model only.
- Other platforms or runtimes: only Windows 11, Node 24.22.1, Python 3.12.7 were run; the plugin on Claude Code
  2.1.358 only.
- That an AI answers better from the written data than from a picture: never tested, and the README does not say it.
- That a colleague understands the redrawn page: the README title is a promise of purpose; no reader test was run.
- The `/plugin install` line typed in a session, the VS Code extension, and what an update does to a build script that
  names the plugin folder: not run.
- `m1.mjs` was not run from this repo: it needs the origin's envelope discovery (not shipped).
- The in-page geometry check (spec A6) was not executed in a browser for this release, and neither was
  `viewer-check.mjs`; the in-page check was run on the README hero and marks figures (M14, M16). The origin's own browser record for the viewer (19 pages pass, 2026-11-28, in the
  shipped `tools/archdiag/MAINTENANCE.md`) is origin evidence, not a run here. The README audit
  animation is cut from the shipped audit page, which has no viewer, so nothing here shows the zoom bar
  working.
- The example audit is of one product of the origin environment; its findings say nothing about yours.
- Tracer evidence (`basis: tracer`, v1.4.0) is a method only here: no control in `verify/` exercises it,
  and its one worked run (a memory pipeline in the origin environment) is cited but not shipped. Its
  "found where nothing is drawn" outcome is defined and has not been observed anywhere yet.
- afgate, known and not fixed in v1.0.2 (design-level; the correctness defects an outside read-only
  review and a follow-up audit found are fixed, see `CHANGELOG.md`): fenced code in Markdown is not
  read at all; the provenance split is the first line naming a marker, so a body sentence using one
  of those words starts the exempt zone (an early marker now WARNs `apparatus-early`); `limits` has no
  marker of its own; `scope` compares quantifiers across whole files, not per claim, and takes the
  companion first; `sums` does not rule on its tolerance choice (colspan, nested subtotals and line numbers
  on HTML input are fixed since v1.7.0). Python 3.10 is the minimum the gate's
  syntax needs (older exits 3); only 3.12 was run.
- archdiag, known and not fixed in v1.0.2: `anchors.mjs` assumes
  POSIX-style paths in `ev`; README's token table and some literal hex colours are not cross-checked
  against `tokens.mjs`; `deltaMarkdown` does not escape `|` in ids; nodes may overlap (the schema checks
  sizes, not placement); the anchors self-test does not exercise the `ls-tree -z` listing or the
  enlarged output buffer.

## Decisions behind the design (keep unless the new owner decides otherwise)

1. A diagram whose source model is lost is a screenshot: regeneration source ships with every
   precision diagram.
2. Machines verify structure and geometry; a human verifies appearance; neither substitutes for the
   other.
3. A gate rules only on what it can determine; everything else is reported.
4. A reader edition changes the reader, never the findings, numbers or limits.
5. No overlap outranks fewer crossings; crossings that remain hop.
