# E232-T1 — midori-ver-drafts — r1

**Verdict: ACCEPT.** The three verification skills delivered for E232-T1 — `.agents/skills/verify-bloodbound/` (verification skill), `.agents/skills/formal-verify-movement-tick/` (formal property verification) and `.agents/skills/statechart-e220h/` (TLA+/TLC statechart) — are present in the repository, their entry commands run on the current checkout and produce the documented results: doctor `ok: check`, the 532-case movement-tick property check `532/532 PASS`, and the six TLC checks with the ordered configs holding and the two fault configs producing their counterexamples.

## State verified

- Repo HEAD `8d61617`; working tree has two in-flight files (`main.blood`, `scripts/playable.mjs`) which the scripts read as-is; `main.blood` 152,336 lines (working copy), toolchain blood 0.0.28.
- Skills in `.agents/skills/`: `verify-bloodbound/` (SKILL.md, 11 feature files incl. `README.md`, 10 scripts), `formal-verify-movement-tick/` (SKILL.md, `oracle/tick_oracle.cpp`, `scripts/{check.sh,gen_cases.mjs,make_probe.mjs,report_failures.mjs}`), `statechart-e220h/` (SKILL.md, `E220h.tla`, 6 `.cfg`, 3 view modules, `run-all.sh`, charts, reports).
- Prior reports for the card: `E232-T1--midori-verify-skill--r1.md` (PASS, skill + scripts), `E232-T1--midori-verify-skill-maint--r1.md` (CHANGED, maintenance pass at `db25684`), `E232-T1--midori-formal-verify--r1.md` (property check 532/532), `E232-T1--midori-formal-maint--r1.md`, `E232-T1--midori-bandage--r1.md`, `E232-T1--midori-blood-anything--r1.md`, `E232-T1--freecode-rcn-04--r1.md`.

## Commands run in this pass

| Command (from `BloodBound/`) | Result |
|---|---|
| `bash .agents/skills/verify-bloodbound/scripts/doctor.sh` | exit 0; HEAD `8d61617`, 2 changed paths, `main.blood` 152,336 lines, `blood 0.0.28 (#905363dd)`, bun/node/python/g++/lock wrapper/original/workshop/preview binary all present, 10 scripts listed, ends `ok: check` |
| `PATH=/d/Apps/LLVM/bin:$PATH bash .agents/skills/formal-verify-movement-tick/scripts/check.sh` | exit 0; `gen_cases: 532 cases`, `make_probe: 532 tests`, `ok listed=0 picked=532 executed=532 passed=532 failed=0 skipped=0 refused=0`, `check: PASS (property holds on all generated cases)` (33 s warm) |
| `sh .agents/skills/statechart-e220h/run-all.sh /tmp/midori/statechart/rerun-vd` | exit 0; ordered 196 states (chart 196), ordered-strong 4,050 states, replication 28 states, roles 7 states (rules hold); reorder fault 32,065 states → counterexample for `NoUpdateWithoutCreate` (7 steps); stale-reconnect fault 14,782 states → counterexample for `Convergence`; six output folders written |
| `bun scripts/check-workflow.mjs` | `ok: workflow check (0 errors, 3 warnings)` |

The statechart toolchain resolves from the pinned locations in the skill (`D:\Projects\BloodStarBound\.tools\tla\tla2tools.jar`, Temurin 17, `statechart.ts` in the user skill), so the skill is runnable as documented on this machine.

## Notes (non-blocking)

- The verify-bloodbound feature map is a snapshot: `features/gates-and-tests.md` records 581 tests at `db25684` (2026-12-31), current HEAD has 671. The maintenance skill already treats this as per-wave refresh work; the commands themselves read `main.blood` fresh, so nothing breaks.
- `bun scripts/check-workflow.mjs` warnings are bookkeeping (4 done tasks without a commit, 22 done tasks without verifier reports in `artifacts`, 171 legacy action-log rows); this pass's reports address three of the 22.
- The formal property covers the no-collision movement tick only (the documented scope); collision geometry and the live world are outside it.

## Next step

No change requested for E232-T1.
