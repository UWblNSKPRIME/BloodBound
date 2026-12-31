# PLAN — orc P0b — r1 (G3 audit table and what P0b can fix today)

**Delivered.** `scripts/g3-audit.mjs` → `docs/g3-verification-table.md`: every one of the 39 card ids mapped to its implementation artefacts, its verifier reports and a verdict read from the report header.

Current result: 10 ACCEPT, 2 REJECT (older verdicts later superseded), 2 unstated, 25 cards with no verifier report of their own (they predate the independent-verifier process). This is the honest gap list the plan asks for before G3 can be claimed.

**Triad status (P0b part 2).** Without the session scenarios only the first element exists today:

| element | status today | needs |
|---|---|---|
| asset after patches | covered by `profile.workshop` in `scripts/playable.mjs baseline` (`OK 102 sources`, resolved title config, ordered source manifest recorded) | reference copy of the resolved document + expected hash for one asset |
| session entry | not created | `session`/`enter` scenarios (P2/P3) |
| sector after write | not created | `persist` scenario (P4) |

**What P0b still needs from the owner.** Decisions D1–D7 (scope of G1/G2, first platform, acceptance budgets) and OWN-1…OWN-4 do not block the harness or the audit table; they block freezing the acceptance criteria in P8.

**Verdict.** G3 table produced; triad reference inputs open until the session/persist scenarios exist.
