# DOCS — midori-noproce — r1

Status: ready for ORC. Patch: `C:/Users/freska/AppData/Local/Temp/midori/noproce/patches/DOCS--midori-noproce--r1.patch` (apply from `BloodBound/`, `git apply --check` passes).

## What changed and where

| File | Before (B) | After (B) | Removed / replaced |
|---|---:|---:|---|
| `AGENTS.md` | 3415 | 2021 | Skill-use list and duplicated "where to go" entries deleted (each `SKILL.md` carries its own `description`); gates, toolchain, policy and stop rules kept compact. Budget `agents-budget` 2400 B added. |
| `README.md` | 8570 | 5768 | "Current state" snapshot deleted (stale: 138 157 lines / 597 tests / 35/39 / 591/591; live state is `coord/status-board.md` and `bun scripts/check-workflow.mjs --json`); duplicated role list and wave loop replaced by a pointer to `docs/WORKFLOW.md`; dangling `blood-dropin-opt` skill mention removed; skill enumeration in the layout table replaced by a directory rule; toolchain path made concrete (`blood-0.0.28`). |
| `docs/WORKFLOW.md` | 19163 | 15494 | §9 rule list deleted (restated `scripts/check-workflow.mjs`, which is now the single source; error messages carry the fix); §12 loop pseudocode deleted (duplicate of §6); §14 deleted (duplicate of the README details map); old shared `.blood-cache` path updated to the 0.0.28 cache. |
| `.agents/skills/verify-bloodbound/SKILL.md` | 9078 | 8768 | Doctor paragraph trimmed to its outcome (`ok: check`); compiler/cache updated to 0.0.28. |
| `.agents/skills/verify-bloodbound/features/README.md` | 3901 | 3904 | Compiler/cache updated to 0.0.28. |
| `.agents/skills/verify-bloodbound/features/gates-and-tests.md` | 3809 | 3819 | Compiler/cache updated to 0.0.28. |
| `.agents/skills/verify-bloodbound/features/verification-scripts.md` | 5064 | 5060 | Compiler path updated to 0.0.28. |
| `.agents/skills/verify-bloodbound/scripts/lib.sh` | 1523 | 1519 | Default `BLOOD` points at 0.0.28. |
| `.agents/skills/verify-bloodbound/scripts/doctor.sh` | 2004 | 2008 | Default `BLOOD` and cache point at 0.0.28. |
| `scripts/check-workflow.mjs` | 13716 | 15750 | New rules: `agents-budget`, `toolchain` (stale compiler path in agent docs, defaults in `lib.sh`/`doctor.sh`), `skill-scripts` (verify skill script table resolves). |
| `scripts/test-check-workflow.mjs` | 8807 | 9774 | Four new mutations, one per new rule. |

Untouched after classification: `PIPELINE.md` (286 B, pointer already enforced by `pipeline-pointer`), `docs/PRINCIPLES.md` (4196 B, judgment + provenance), `docs/agents-md-ab.md` (2492 B, A/B evidence), `docs/playable-release-plan.md` (49611 B, dated plan), `PLAN.md` (95051 B, historical), `coord/plan-structure.md` (18159 B, DASH brief), `coord/dashboard/README.md` (9022 B, DASH-owned, has uncommitted edits), `coord/status-board.md` (69324 B, ORC-owned), `wiki/**` (295 files, 1 275 179 B, provenance preserved), `.agents/skills/**` other skills (judgment; 10 byte-identical copies of user-scope skills left in place).

## Verification numbers

Applied to a copy of the repo at `C:/Users/freska/AppData/Local/Temp/midori/noproce/repo`:

- `bun scripts/check-workflow.mjs` -> `ok: workflow check (0 errors, 3 warnings)` (the 3 warnings pre-exist on the current state).
- `bun scripts/test-check-workflow.mjs` -> `ok: 26 mutations caught, baseline clean` (22 existing + 4 new; each new rule fails with `error <rule-id>:` on its seeded violation: `agents-budget`, `toolchain` x2, `skill-scripts`).
- Before the AGENTS.md rewrite the patched checker reported `error agents-budget: AGENTS.md is 3415 bytes (budget 2400)`.
- `git apply --check` of the combined patch against the live checkout: ok.

## Remaining / Deferred

- `docs/GOALS.md` (7440 B): "Now:" snapshots (dated 2026-12-29, e.g. 26/39, 439/439) are stale but owner-approved; needs ORC/owner refresh or deletion, owner check first.
- `coord/status-board.md` (69324 B): Russian hand prose mixing several slices (e.g. exe sha vs plan); ORC-owned, only the dashboard test line and "Следующие шаги" are read structurally. Recommend regenerating from `tasks.json` + dashboard.
- `coord/dashboard/README.md` (9022 B): restates `page.mjs` panels; DASH-owned and has live edits by another thread, so untouched.
- `verify-bloodbound/` is owned by verify-skill (BLOO-21); the toolchain update touches its SKILL, features and scripts — confirm with BLOO-21/ORC.
- Remaining prose after Step 2 is policy/process guardrails (roles, gates, stop rules, report template) that no check can catch; Step 3 blinded ablation was not run — scope it only if the owner wants the process doc itself tested.

## Next step

ORC applies `patches/DOCS--midori-noproce--r1.patch`, runs `bun scripts/check-workflow.mjs` and `bun scripts/test-check-workflow.mjs`, then commits docs/scripts with `wiki/coord/status-board.md` untouched by this patch.
