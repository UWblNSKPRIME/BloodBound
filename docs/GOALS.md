# BloodBound — project and subsystem goals

How we know the work succeeded. Format and rules: the `project-goals` skill (`.agents/skills/project-goals/SKILL.md`).
All entries are `accepted` by the owner (2026-12-29).
Main goals (owner, 2026-12-29): **G1 mod compatibility** and **G2 multiplayer**. Every other goal serves them.

## G1. Mods written for OpenStarbound/Starbound run in BloodBound unchanged (project, main goal)

- Measure: share of the tested mod set that loads and behaves as in OpenStarbound: `.patch.lua` patches apply in the original order, Lua scripts run on the original Lua 5.3.6 runtime (C FFI), assets/JSON/image patches match the C++ behaviour.
- How to measure: run `./bloodbound.exe --workshop D:/Steam/steamapps/workshop/content/211820` against a fixed mod list; record loaded mods, applied `.patch.lua` patches and Lua errors per mod; keep the list (name, version, outcome) in the wiki.
- Now: no mod compatibility suite yet; Lua 5.3.6 via C FFI spike starts 2026-12-29; preview loads 102 sources from the Workshop directory.
- Target: a documented set of real mods runs without script errors, and `.patch.lua` mods that fail on `pkg/lua` pass on the C Lua 5.3.6 runtime.
- Guardrail: never special-case a mod; fix the runtime or the binding. No mod compatibility regression between waves.
- Serves: — (main goal)
- Status: accepted

## G2. Multiplayer parity: server/client world sync, entity replication and remote players work as in OpenStarbound (project, main goal)

- Measure: share of multiplayer paths ported and exercised (world send/receive, entity networking, remote player state, chat/commands) and whether a client and a server on the same build stay in sync.
- How to measure: run a local two-process session (server + client) and record exchanged packets and world state; `coord/tasks.json` cards for networking; `blood test` counts for the net modules.
- Now: not started — multiplayer modules are not ported yet and there is no two-process test harness.
- Target: a local client connects to a local server and sees the same world and entities; networking modules closed by independent ACCEPT.
- Guardrail: no divergence from OpenStarbound's network protocol; scripts and assets behave identically on both sides.
- Serves: — (main goal)
- Status: accepted

## G3. The OpenStarbound -> BloodBound port reaches module parity and is closed by independent ACCEPT (project)

- Measure: share of `coord/tasks.json` tasks in status `done` that have an ACCEPT verifier report in `coord/reports/`.
- How to measure: `python -c "import json;d=json.load(open('coord/tasks.json',encoding='utf-8'));print(sum(1 for t in d['tasks'] if t.get('status')=='done'), len(d['tasks']))"` and `grep -l 'ACCEPT' coord/reports/*`.
- Now: 26/39 tasks done, 4 in_progress, 9 todo; 84 reports in `coord/reports/` (2026-12-29).
- Target: 39/39 tasks done with independent ACCEPT (owner-approved).
- Guardrail: no task closes without an independent ACCEPT; the full `blood test --engine native main.blood` run never drops below the current value.
- Serves: —
- Status: accepted

## G4. Every change passes the gates: check ok, full tests pass, lint 0 errors, release build ok, preview OK (project)

- Measure: gates passed out of 5 on every commit to `main.blood`.
- How to measure: `blood check main.blood`; `blood test --engine native main.blood`; `blood lint main.blood | grep -c ': error lint'`; `blood build --release --opt 2 -o bloodbound.exe`; `./bloodbound.exe --workshop D:/Steam/steamapps/workshop/content/211820`.
- Now: E220f r9 — 5/5: check ok, full 439/439, lint 0 errors (25 634 warnings), release ok (bloodbound.exe 1 255 424 B, SHA256 `c007d439…`), preview exit 0, OK 102 sources (2026-12-29).
- Target: 5/5 on every commit to `main.blood`.
- Guardrail: `: error lint` stays 0; `bloodbound.exe` SHA256 changes only for an intended code change (otherwise DCE); preview source count does not drop.
- Serves: G3
- Status: accepted

## G5. Every wave delivers a value model with tests, a wiki page and a report (subsystem: main.blood value models)

- Measure: test blocks, `main.blood` lines and wiki pages per wave; no weakened existing tests.
- How to measure: `grep -c '^test ' main.blood`; `wc -l main.blood`; `ls wiki | wc -l`; `git diff <base>..<head> -- main.blood` (no existing assert removed or weakened).
- Now: 439 test blocks, 94 242 lines in `main.blood`, 278 wiki pages (2026-12-29).
- Target: 100% of waves have code + tests + wiki + report; 0 weakened tests.
- Guardrail: `main.blood` stays a single file; new functions get a unique prefix; existing helpers are reused.
- Serves: G3
- Status: accepted

## G6. A wave closes only after ACCEPT from a verifier who is not the implementation author (subsystem: independent verification)

- Measure: share of closed waves with an independent ACCEPT report; regressions for every REJECT blocker.
- How to measure: `coord/tasks.json` (`deferred`, `notes`) + `coord/reports/*ver-*` + `coord/action-log.jsonl` (`action=accept`).
- Now: E220a–f closed with independent ACCEPT (E220f — `ver-e220f-ctrl r2` and `ver-e220f-mon r2`, 2026-12-29); 175 rows in `coord/action-log.jsonl` (2026-12-29).
- Target: 100% of closed waves with independent ACCEPT; 100% of REJECT blockers closed by a regression test.
- Guardrail: the author cannot be the only verifier; a REJECT gets a counterexample before the fix.
- Serves: G3
- Status: accepted

## G7. Coord, status board, action log and dashboard match git HEAD (subsystem: coord/dashboard)

- Measure: dashboard counter drift against coord files and HEAD; `dash-check` success.
- How to measure: `bun coord/dashboard/build.mjs`; `bun .agents/skills/verify-bloodbound/scripts/dash-check.mjs coord/dashboard/index.html`; compare the printed `HEAD` and counters with `git rev-parse --short HEAD` and `coord/tasks.json`.
- Now: dashboard — tasks 26/39, wiki 278, reports 84, HEAD `018bdc6`; `dash-check` ok (2026-12-29).
- Target: 0 drift after every coord commit.
- Guardrail: `coord/action-log.jsonl` is append-only; the dashboard is rebuilt in every coord commit.
- Serves: G3
- Status: accepted

## G8. The release BloodBound build runs on real Starbound/Workshop assets (subsystem: runtime/preview)

- Measure: exit code, loaded source count, presence of `title.config` and `starbound.png`.
- How to measure: `blood build --release --opt 2 -o bloodbound.exe`; `./bloodbound.exe --workshop D:/Steam/steamapps/workshop/content/211820`.
- Now: exit 0, `OK 102 sources`, `resolved /interface/windowconfig/title.config`, `Loaded /interface/title/starbound.png` (2026-12-29).
- Target: exit 0 and `OK 102 sources` on every commit.
- Guardrail: source count does not decrease; `bloodbound.exe` SHA256 stays stable under DCE.
- Serves: G3
- Status: accepted

## G9. The project has an up-to-date verification skill and feature map (subsystem: verifiability)

- Measure: presence of `.agents/skills/verify-bloodbound/SKILL.md` and `features/*.md`; date of the last `maintain-verification-skill` pass.
- How to measure: `ls .agents/skills/verify-bloodbound/features`; run the verification skill (doctor + one feature) and a maintenance pass.
- Now: skill and feature map created 2026-12-29; first maintenance pass — unknown (not run yet).
- Target: a maintenance pass after every closed wave.
- Guardrail: the feature map never lags `main.blood` by more than one wave.
- Serves: G6
- Status: accepted
