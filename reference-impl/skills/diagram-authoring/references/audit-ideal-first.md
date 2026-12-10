# Ideal first, then compare — audit-mode procedure

Load in audit mode (a reconstruction of an existing system), before the
reconstruction step of SKILL.md Workflow. Moved here from SKILL.md on
2026-12-01 to keep SKILL.md under its 300-line cap; the rule text is unchanged.

## Ideal first, then compare

Order: the ideal is drawn BEFORE the reconstruction, by a dispatched agent
given the requirements only (its tool calls show it read nothing else; a
session that already holds the implementation cannot draw it); then the
reconstructed actual is diffed against it. The actual alone finds broken
links; ideal vs actual also finds design gaps (a missing role, a wrong
boundary, a store with no owner).

The ideal is a set of CLAIMS, not the answer: each difference is adjudicated
both ways — fix-system only after the originating ruling of the current shape
is traced (`rules/source-of-truth.md`), fix-ideal with a one-line reason (first
run: 9 of 32 gaps were the ideal's own errors), or left to the user when both
sides hold.

Every difference is a gap row with `basis: ideal` and its verdict and reason in
a `disposition` column (fix-system / fix-ideal / user); only fix-system rows
carry `defect: design-gap` (`../../product-design-thinking/references/view-integrity-checks.md`
gap table). The ideal drawing, and the old pair below when it exists, are
delivered with the audit. Method and evidence:
`outputs/ideal-first-design-method-20261129/提案單_理想圖先行三方比對_20261129.md`
(user-raised; its product-design-thinking part is still a proposal).

When an older version exists (an earlier audit drawing or design document),
bring out BOTH its ideal and its actual and compare old ideal / old actual /
new ideal / new actual, so drift, repaired gaps and silently dropped intents
show.

Excuse answered: "the actual already shows the gaps" — a drawing of what runs
cannot show what was never built (user 2026-12-01, feedback sheet D4,
criterion 0f6f6a4d-2-1).
