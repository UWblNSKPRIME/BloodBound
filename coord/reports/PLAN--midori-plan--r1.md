# PLAN — midori-plan (BLOO-44) — r1

**Status: plan delivered (no code).** Owner-facing plan for the road to a fully playable release, plus a dashboard data/section proposal; verified against the repository and a live run of `bloodbound.exe`.

## Read

- `README.md`, `AGENTS.md`, `docs/GOALS.md`, `docs/WORKFLOW.md` (§1–§7), `coord/status-board.md`, `coord/tasks.json` (all 39 cards, statuses, notes for E221/E228–E232), `coord/dashboard/README.md`, `coord/dashboard/collect.mjs`, `coord/dashboard/page.mjs` (section list).
- `main.blood` (HEAD `5472d27` + 2 139 uncommitted lines in the shared checkout; not touched by me): `main()` `:6677`, `live_args` `:64359-64427`, `live_json_v2` `:137506-137646`, `live_lua53_patch_v2` `:137496`, `live_present` `:64434-64445`, `apng_*`/`pakh_*`/`wsd_*`/`pord_*` `:134587-135712`, E225a/b `:131054+`, E226 `:132235-132643`, E227a `:132645-134585`, E219 `:71304-73295`.
- Wiki: `wiki/00-plan-modules.md` (status), `wiki/m05t-asset-layer-deferred.md` (E218 deferred), `wiki/m23g-window-gpu-backend.md` (E226 deferred line 27).
- Reports: `E232-T1--freecode-rcn-04--r1.md` (Deferred audit), `E225-T1--midori-imp-e225b--r1.md`, `E226-T1--orc-impl--r1.md`, `E228/E229/E230/E231-T1--codex-rcn-20..23--r1.md`.
- Original: not re-read; facts about the original come from the cited wiki/reports only.

## Comparison: claimed state vs. verified state

| Item | Claim (status-board/tasks.json) | Verified | Result |
|---|---|---|---|
| Entry point | "release v0.1.0" | `main()` calls only `live_args` (`main.blood:6677`) | release is a runtime preview |
| Live features | — | CLI parse, asset-source scan (pak/workshop/mods), JSON merge + `.patch`/`.patch.lua` via Lua 5.3.6 FFI, title config resolve, one PNG decode | works |
| E228-T1 (UI screens) | `done` | only recon report `codex-rcn-20`; `MainInterface` occurrences in `main.blood`: 0 | recon only, no code |
| E229-T1 (network transport) | `done` | only recon `codex-rcn-21`; no live transport symbols | recon only |
| E230-T1 (Universe/World server+client) | `done` | only recon `codex-rcn-22`; `UniverseServer`/`UniverseClient` occurrences: 0 (only comment citations) | recon only |
| E231-T1 (application entry) | `done` | only recon `codex-rcn-23`; no `ClientApplication`/`MainApplication` implementation (comment lines only `:131699-131944`) | recon only |
| Other modules (E219–E227, E198–E215) | `done` with ACCEPT | value models + tests; release exe SHA unchanged on integration ("DCE") per reports/wiki | model-only, not in binary |
| Tests | 645/645 recorded | 656 `test "` blocks in current `main.blood`; suite not re-run (heavy) | not re-verified here |
| Deferred markers | — | 78 `Deferred`, 37 `Injected`, 4 `Divergence` in `main.blood` | present |

Gap found: `coord/tasks.json` marks E228–E231 `done` on recon reports; this is the root of the mismatch between the dashboard ("35/39 done") and the product (no window, no menu, no game loop).

## Independent recomputations / commands

| Command | Result |
|---|---|
| `./bloodbound.exe --help` | exit 0, "BloodBound \| Blood runtime preview", 9 options |
| `./bloodbound.exe --workshop D:/Steam/steamapps/workshop/content/211820` | exit 0, 102 sources listed, `resolved /interface/windowconfig/title.config`, `Loaded /interface/title/starbound.png` |
| `grep -c '^test ' main.blood` | 656 |
| `wc -l main.blood` | 148 340 (including 2 139 uncommitted lines) |
| `grep -n 'fn main' main.blood` | `:6677 pub fn main() ... live_args` |
| `grep -c 'MainInterface' main.blood` / `UniverseServer` | 0 / 0 |
| `ls coord/reports/*E22[89]* *E23[01]*` | only recon reports (`codex-rcn-20..23`), no impl reports |
| `ls /d/Steam/SDL3.dll` | present (3 099 800 bytes) |
| `git log -1` | `5472d27 wave 4: integrate E221c (custom bar/swap slot) + E227c (compressed audio) ... (645/645)` |

A combined `--check` + `--json` invocation timed out in this thread (two full pak loads > 123 s); `--check` output is already covered by the `--workshop` run above.

## Delivered files

- `/tmp/midori/plan/plan-do-igrabelnogo-reliza.md` — owner-facing plan (Russian): Definition of Playable D1–D9, verified "what exists", phases P0–P9 with acceptance, verification commands, estimates, dependencies/risks, owner decisions D1–D9, immediate work.
- `/tmp/midori/plan/dashboard-plan-structure.md` — `coord/plan.json` schema, dashboard sections, `collect.mjs`/`page.mjs`/`dash-check` changes for DASH (BLOO-9).
- This report.

## Deferred / risks

- The plan's estimates (10–16 weeks total) are team-level guesses, not measured.
- Worst unknowns: Blood FFI to SDL3/OpenGL (P1), worldgen live wiring (P4), multiplayer scope (P8), text rendering dependency (font rasterizer decision, D8).
- Owner decisions D1–D9 in §5 of the plan block P0/P9 scope; everything in §6 can start now.
- I did not modify `main.blood`, wiki, git, or `coord/tasks.json`.

## Next step

Captain Midori hands the plan to the owner for decisions D1–D9; ORC applies P0 (reopen E228–E231, add `scripts/playable-smoke.sh`, `coord/plan.json`); DASH adds the "Путь к релизу" section per `dashboard-plan-structure.md`.
