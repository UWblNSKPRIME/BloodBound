# M25a — playable-release harness (`scripts/playable.mjs`), P0a baseline

Plan: `docs/playable-release-plan.md` §P0. Harness: `scripts/playable.mjs` — one command per phase scenario; every run writes one directory under `D:/Projects/BloodStarBound/.playable-runs/<runId>/`.

## Interface

`bun scripts/playable.mjs <baseline|title|session|enter|release> [--seed N] [--out DIR] [--skip-gates] [--timeout-ms N]`

- `baseline` (scenario r1) runs the P0a checks in order and writes `manifest.json`, `results.json`, `report.md` and `logs/<check>.log`.
- `title`, `session`, `enter`, `release` are honest stubs: they exit 2 with `сценарий ещё не создан` until their phase creates them.

## Baseline checks (P0a)

| id | command | pass rule |
|---|---|---|
| `gate.check` | `blood check main.blood` (0.0.28, lock wrapper) | exit 0, `ok: check` |
| `gate.tests` | `blood test --engine native main.blood` | exit 0, `failed=0` (counts recorded) |
| `gate.lint` | `blood lint main.blood` | `0 : error lint` lines (exit 1 from warnings allowed) |
| `gate.build` | `blood build --release --opt 2 -o bloodbound.exe` | `built` in output |
| `profile.clean` | `bloodbound.exe --check --clean --steam D:/Steam/...` | exit 0, `OK N sources` (2 sources, no workshop, no auto mods) |
| `profile.workshop` | `bloodbound.exe --workshop D:/Steam/steamapps/workshop/content/211820` | exit 0, `OK 102 sources` + `Loaded /interface/title/starbound.png`; the source list is captured into `manifest.json` |
| `profile.missing-pak` | `bloodbound.exe --check --clean --pak <absent>.pak` | non-zero exit and `BloodBound error - Missing …` (failure is diagnosed, no earlier success carried over) |

Every run records: run id, scenario revision, seed, timestamps, environment (bun, platform, blood binary and cache, steam and workshop dirs), hashes of `main.blood` (lines + sha256), `package.blood`, `workspace.blood`, `coord/tasks.json`, `coord/status-board.md`, exe before and after, and the ordered source manifest from the workshop profile.

## First recorded run (2026-12-31, seed 42)

Run `20261231T195748Z-42`: all 7 checks pass. `main.blood` 152 327 lines, sha256 `4de15227…`; full suite 671/671; lint 0 error lines; exe rebuilt `3184d02c…` (1 036 288 bytes); workshop profile 102 sources.

## Environment overrides

`BLOOD_EXE`, `BLOOD_CACHE_DIR`, `BLOOD_RUN` (lock wrapper), `BLOODBOUND_STEAM`, `BLOODBOUND_WORKSHOP`, `PLAYABLE_RUNS` (artifact root, default under `D:/Projects/BloodStarBound/.playable-runs`).

## Not yet covered (P0b and later)

- Reference inputs/outputs for the triad "asset after patches, session entry, sector after write" (P0b) — needs the scenarios that `title`/`session`/`enter`/`persist` will drive in P1–P4.
- Owner decisions D1–D7 and OWN-1…OWN-4; without them the plan keeps G1–G9 goals and the current acceptance criteria.
