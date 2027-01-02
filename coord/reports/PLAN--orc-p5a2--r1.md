# PLAN — orc P5a-2 — r1 (remaining assets.* host ops)

**Integrated**: `main.blood` 172 400–173 362 — `p5a2_*` (2 tests `bloodbound.P5a2`) with the three wiring edits per `coord/reports/PLAN--midori-imp-p5a2--r1.md` (prelude table, host fallback, `--mods-plan` → `p5a2_mods_session`); wiki `wiki/m31c-assets-host-ops.md`. P5a-3 is not in main, so the P5a2Mem threading item did not apply.

**Gates** (blood 0.0.30, `SDL_VIDEODRIVER=dummy`, lock wrapper): check ok; `bloodbound.P5a2` 2/2; full **799/799** failed=0; lint 0 `: error lint`; release build ok; preview `OK 102 sources`; `playable.mjs mods --matrix g1` 7/7 mods, 8/8 scenarios.

**Measured regression to note**: `bloodbound.exe --mods-plan --clean` takes about 6m30s and stops at `assets.parseJson` (line 63 of the `opensb` postLoad script); with P5a-1 alone it took seconds. Two runs of the full suite under parallel load timed out 1 and 4 tests; a solo run is 799/799 in 81 s.
