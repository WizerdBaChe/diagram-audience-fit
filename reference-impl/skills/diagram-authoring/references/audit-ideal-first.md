# Ideal first, then compare — audits, and design rounds on a live system

Load before reconstructing an existing system, from any of three callers:
diagram-authoring audit mode (SKILL.md Step 0); a product-design-thinking Mode B
increment with a driver (it keeps lasting state, spans more than one module, or has
an outside consumer); or that skill's one look back after a new product's first
version runs. This file is the one copy of the procedure; the callers point here.

In a design round the requirements file is written from the pain, the core and the
boundaries, for the part this round touches, the increment included. How things work
today and the objects inherited from the old design stay out of it, or the ideal
copies the system it is compared with. The ideal is dispatched before any
reconstruction; actual and sweep cover that same part; every difference is settled
before a solution is shaped, and the rows only the user can settle go to the user
then.

## Ideal first, then compare

Three pictures, compared line by line. Each finds what the other two cannot
(first run, 32 gaps: 9 only through the ideal, 5 only through the sweep):

1. **Ideal** — drawn BEFORE the reconstruction, by a dispatched agent given one
   file: the requirements (what is wanted, the actors, the limits the user has
   ruled), with nothing in it about how the system works today. The brief
   forbids reading anything else, the system and earlier designs included; the
   agent's tool calls show it complied, and the record keeps their count. A session that
   already holds the implementation cannot draw it.
2. **Actual** — rebuilt from what runs, with an evidence anchor per element.
3. **Environment sweep** — grep each store and shared resource for its readers
   and writers (`view-integrity-checks.md` §3 `reality-gap`): it finds what both
   drawings left out.

The actual alone finds broken links; ideal vs actual also finds design gaps (a
missing role, a wrong boundary, a store with no owner).

**Map before comparing.** Number the elements of both drawings (`I-nn` ideal,
`A-nn` actual, ids local to the record) and write the mapping first. An
ambiguous mapping is a `data-gap` row, never a forced match.

**The ideal is a set of CLAIMS, not the answer:** each difference is adjudicated
both ways, with a one-line reason — fix-system only after the originating
ruling of the current shape is traced and named, or none was found
(`rules/source-of-truth.md`), and never against a user ruling still in force;
fix-ideal when the actual is right (first run: 9 of 32 gaps were the ideal's own
errors); or left to the user when both sides hold.

**Behaviour is measured, not compared.** The drawings compare structure only;
whether a flow runs or a record gets written needs a run or a count in the row.

Every ideal-vs-actual difference is a gap row with `basis: ideal` and the fields
`reflexion` and `disposition`; only its fix-system rows carry `defect:
design-gap`. A row only the sweep found is a `reality-gap` with `basis: env-grep`
and a `disposition`, no `reflexion`. The fields and
the count line are owned by `view-integrity-checks.md` §3. The ideal drawing,
and the old pair below when it exists, are delivered with the comparison. An
agent that drew none of it re-reads the table before it is used (`reviewer` and
the `unsigned:` list, same section).

In an audit, when an older version exists (an earlier drawing or design document),
bring out BOTH its ideal and its actual and compare old ideal / old actual /
new ideal / new actual, so drift, repaired gaps and silently dropped intents
show.

**Not for** an increment without a driver (user 2026-12-22: every small change
would trigger it, and each difference then goes back and forth), a plain defect
or broken-link hunt (the actual plus the generic integrity checks is enough),
nor when the intent cannot be written down (the ideal would have no basis). Say
which one applies in one line.

Excuse answered: "the actual already shows the gaps" — a drawing of what runs
cannot show what was never built (user 2026-12-01, feedback sheet D4).

Worked example: `outputs/vault-registry-design-20261129/` (00 requirements → 10
ideal → 20 actual → 40 gap table → 50 design). Method and evidence:
`outputs/ideal-first-design-method-20261129/提案單_理想圖先行三方比對_20261129.md`.
