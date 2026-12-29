# BloodBound — design principles

Rules that let an agent decide the way the owner would. This file is the source of truth; the skill is `.agents/skills/design-principles/SKILL.md`.
All entries are `accepted` by the owner (2026-12-29).

## P1. The OpenStarbound original is the only source of truth; every claim cites the file and lines actually read

- Why: parity with the C++ is the goal; a guess about original behaviour is indistinguishable from a bug and only surfaces at verification.
- Cost: you must read the original and cite `file:line`; unread behaviour is marked `Deferred`/`Injected` instead of being filled in by intuition.
- Source: `AGENTS.md`; `docs/WORKFLOW.md` §3, §6; `coord/reports/E220-T1--ver-e220f-*.md`.
- Status: accepted

## P2. `main.blood` has one writer (ORC); RCN/IMP/VER write only their own reports and parts

- Why: parallel edits of one file lose changes and break the verified snapshot; a verifier must read an immovable SHA.
- Cost: integration and fixes serialize through ORC; parts arrive from sandboxes and must be merged.
- Source: `docs/WORKFLOW.md` §3; `coord/action-log.jsonl` (E220f r8/r9 rows).
- Status: accepted

## P3. Value model first; external effects go through explicit injected seams

- Why: the Lua VM, assets, world/collisions, network, rendering and audio are huge; their absence must not block verifiable logic, and outcomes must be deterministic.
- Cost: the model does not run the whole game; real assets and Lua are only checked in integration waves (E220h, E226/E231).
- Source: `wiki/m15e-object-lua-wire.md`, `wiki/m15f-controllers-monster.md` (Deferred/Injected); `docs/WORKFLOW.md` §6.
- Status: accepted

## P4. A wave closes only after an independent ACCEPT; the implementation author cannot be the only verifier

- Why: an author cannot see their own divergences from the original; another agent found E220f blockers B1/B2.
- Cost: every wave needs a separate verifier run plus time for fixes and re-verification.
- Source: `docs/WORKFLOW.md` §6 step 8–9; `coord/reports/E220-T1--ver-e220f-controllers--r1.md`, `--ver-e220f-ctrl--r2.md`, `--ver-e220f-mon--r2.md`.
- Status: accepted

## P5. Every change ends with gates and recorded gate artifacts

- Why: without one gate set (check, full tests, lint 0 errors, release, preview) regressions and broken builds pass unnoticed.
- Cost: each cycle costs minutes of runs; lint and build need discipline.
- Source: `AGENTS.md`; `docs/WORKFLOW.md` §6 step 5; `wiki/m15f-controllers-monster.md` verification section; `coord/reports/E220-T1--orc-impl--r9.md`.
- Status: accepted

## P6. Divergences from C++ are documented honestly, and original quirks are reproduced rather than silently fixed

- Why: the value model must match the original, bugs included; a hidden difference cannot be told apart from an error at the next verification.
- Cost: wiki and reports get longer; some quirks (f64 vs f32, insertion order, lenient JSON) must be listed explicitly.
- Source: `wiki/m15f-controllers-monster.md` "Divergences / Deferred / Injected"; `coord/reports/E220-T1--orc-impl--r9.md` (B1/B2); `coord/reports/E220-T1--ver-e220f-monster--r1.md` (quirks in `mon_damage_sources`, `FlatHashTable`).
- Status: accepted

## P7. Reuse existing helpers and keep the file count small; new code gets a unique prefix

- Why: `main.blood` already holds thousands of functions; duplication breaks the single source of behaviour and tests, while prefixes give an unambiguous trace to C++ classes.
- Cost: you must search for existing functions and pick free prefixes (`stcv_` instead of the taken `stc_`).
- Source: `wiki/m15f-controllers-monster.md` §1–4 (prefixes `mo_`/`stcv_`/`mvc_`/`amc_`/`mon_`); `docs/WORKFLOW.md` §3.
- Status: accepted

## P8. The original is read-only; the toolchain and installs live on D: only

- Why: the original is the reference for comparison; installing on `C:` breaks reproducibility and violates the environment rules.
- Cost: some tools are unavailable or need workarounds (Blood cache on `D:`, `blood.exe` from `D:`).
- Source: `AGENTS.md`; `docs/WORKFLOW.md` §2, §4; `coord/action-log.jsonl` (Codex CLI 403 and workarounds).
- Status: accepted
