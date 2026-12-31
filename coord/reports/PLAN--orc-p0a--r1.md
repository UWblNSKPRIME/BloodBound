# PLAN — orc P0a — r1 (playable harness and baseline)

**Scope.** P0a of `docs/playable-release-plan.md`: one command that links every gate to one snapshot, plus the clean / workshop / isolated profiles.

**Delivered.** `scripts/playable.mjs` with the `baseline` scenario and honest stubs for `title`, `session`, `enter`, `release`. Wiki: `wiki/m25a-playable-harness.md`.

**First run** (`bun scripts/playable.mjs baseline --seed 42`, run dir `D:/Projects/BloodStarBound/.playable-runs/20261231T195748Z-42`):

| check | result |
|---|---|
| `gate.check` | pass — `ok: check` |
| `gate.tests` | pass — 671/671, failed=0 |
| `gate.lint` | pass — 0 `: error lint` (exit 1 from warnings allowed) |
| `gate.build` | pass — exe `3184d02c…`, 1 036 288 bytes |
| `profile.clean` | pass — `OK 2 sources` (no workshop, no auto mods) |
| `profile.workshop` | pass — `OK 102 sources`, `Loaded /interface/title/starbound.png` |
| `profile.missing-pak` | pass — exit 1, `BloodBound error - Missing …` |

Snapshot bound into `manifest.json`: `main.blood` 152 327 lines sha256 `4de15227…`, `package.blood`, `workspace.blood`, `coord/tasks.json`, `coord/status-board.md`, exe before/after, ordered 102-source manifest, seed 42, environment, timestamps.

**Open (P0b).** Reference inputs/outputs for the asset-patch / session-entry / sector-write triad and the 39-ID table → implementation → check → verdict for G3; owner decisions D1–D7 (G1/G2 scope, first platform, acceptance budgets) are not needed to keep building the harness.

**Verdict: PASS (baseline).**
