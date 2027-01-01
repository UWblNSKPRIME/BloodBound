# M25a — playable-release harness (`scripts/playable.mjs`), P0a baseline

Plan: `docs/playable-release-plan.md` §P0. Harness: `scripts/playable.mjs` — one command per phase scenario; every run writes one directory under `D:/Projects/BloodStarBound/.playable-runs/<runId>/`.

## Interface

`bun scripts/playable.mjs parts <file>...` — comment hygiene for sandbox parts before an append (same scan as the repo gate).

`bun scripts/playable.mjs <baseline|title|session|enter|release> [--seed N] [--out DIR] [--skip-gates] [--timeout-ms N]`

- `baseline` (scenario r1) runs the P0a checks in order and writes `manifest.json`, `results.json`, `report.md` and `logs/<check>.log`.
- `title` (scenario r2): `entry.noargs` (windowed launch diagnostic, exit 2 until P1a-2), `entry.help`, `entry.preview` (`--check --workshop …`), `title.run` (`bloodbound.exe --title-run <runDir>/title --workshop …` → `BloodBound: title session frames=9 saved=9 exit=0 state=Quit`), `title.frames` (kind `frames`, no process: 9 PNG 800×600 in `<runDir>/title/frames`, `000`/`001` differ, `008` equals `007`, frame 1/2 crc differ, `diff 2` box inside the window and non-empty, `diff 3` and `diff 9 none` present, and the journal lines `hover/press/activate singleplayer`, `state SinglePlayerSelectCharacter`, `title_back`, `activate quit`, `state Quit`, `Application: quit requested/stopped gracefully`). Run `20270101T131341Z-42`: all 5 checks pass, `title.run` 23 s.
- `session`, `enter`, `release` are honest stubs: they exit 2 with `сценарий ещё не создан` until their phase creates them.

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
| `reference.title-config` | `bloodbound.exe --json /interface/windowconfig/title.config --workshop …` | exit 0, one JSON document; its sha256 and byte length go into `manifest.json` → `references` and the document itself into `references/` (P0b: asset after patches) |

Every run records: run id, scenario revision, seed, timestamps, environment (bun, platform, blood binary and cache, steam and workshop dirs), hashes of `main.blood` (lines + sha256), `package.blood`, `workspace.blood`, `coord/tasks.json`, `coord/status-board.md`, exe before and after, and the ordered source manifest from the workshop profile.

## First recorded run (2026-12-31, seed 42)

Run `20261231T200355Z-42` (8 checks, with the reference): `title.config` after patches = 1 844 B, sha256 `af878ccb4b6fe558…`; command to repeat: `bloodbound.exe --json /interface/windowconfig/title.config --workshop D:/Steam/steamapps/workshop/content/211820`. Earlier run `20261231T195748Z-42` (7 checks) passed as well. `main.blood` 152 327 lines, sha256 `4de15227…`; full suite 671/671; lint 0 error lines; exe rebuilt `3184d02c…` (1 036 288 bytes); workshop profile 102 sources.

## Environment overrides

`BLOOD_EXE`, `BLOOD_CACHE_DIR`, `BLOOD_RUN` (lock wrapper), `BLOODBOUND_STEAM`, `BLOODBOUND_WORKSHOP`, `PLAYABLE_RUNS` (artifact root, default under `D:/Projects/BloodStarBound/.playable-runs`).

## Not yet covered (P0b and later)

- Reference inputs/outputs for the triad "asset after patches, session entry, sector after write" (P0b) — needs the scenarios that `title`/`session`/`enter`/`persist` will drive in P1–P4.
- Owner decisions D1–D7 and OWN-1…OWN-4; without them the plan keeps G1–G9 goals and the current acceptance criteria.
