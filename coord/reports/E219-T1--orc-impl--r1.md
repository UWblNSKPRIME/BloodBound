# E219-T1 / E219d — ORC implementation report (r1)

orchestrator-01 (freecode, model free) · 2026-12-28 · status: implemented by ORC, ORC gates green, independent verification pending.

## What

Implemented E219d "real collision substeps in the master tick" in `main.blood` directly, because Codex agents were unavailable (codex-cli 0.180.0 gateway `https://api.keyruo.com/v1` answered 403 to `codex exec`; ver-14 and gap-26 blocked). Contract taken verbatim from `coord/reports/E219-T1--codex-gap-25--r1.md` (21 vectors, 6 test groups); E219a/E219b/E219c contracts and the legacy `move_tick_master` wrapper are unchanged.

## Integrated code (`main.blood:71879-72669`, LF)

- 71879-71896: header, `MvTickFrame { dt, world_g, liquid_pct }`, `MvTickScene`, `MvTickOut { state, selected_id, relative_position }`, `MvTickWork`.
- 71898-71923: f32 helpers `mv_lf*`, `mv_lfunit` (zero stays zero), `mv_limit_f32` (X pfmod, Y clamp to nextafter-down height), `mv_diff_f32` (X wrap in f32, `width == 0` direct subtraction).
- 71924-71946: `mv_clamp_speed_f32`, `mv_set_pos` (limit then wake on change), `mv_translate`, `mv_set_vel` (clamp then wake when |diff| > .0001).
- 71947-71972: `mv_cancel_axis_f32` (full-dt divisor), `mv_step_response` (sticky kind != 4 → sticking+stop; bounce → `adj*(1+bounce)` + stop flag; else axis cancel).
- 71974-72001: `mv_tick_body` (rotate f32 local vertices about origin, translate), `mv_find_slot` (exact ent+index in immutable present list, assert count <= 1).
- 72003-72020: `MvTickStep` + `mv_tick_step` — one fresh `mv_tick_body` → `mv_query_plan` → `mv_query_collisions` → `mv_collision_move` per executed substep; speed/vdir/ignore_platforms/C/P in f32.
- 72022-72178: `move_tick_master_snapshot` — frame-start carry (M:483-499), rest countdown/schedule (M:501-531), bypass (M:533-543), substep commit loop (M:562-621), sticking clear + new velocity (M:625-628), final local slot/relative (M:634-646), passive gravity/buoyancy/slope slide, rest test on saved originalMovement, friction, final `mv_set_vel` (M:648-693), widened `MvTickOut`.
- 72179-72232: test helpers (`e219d_*`).
- 72234-72669: 6 test blocks covering vectors 1-21:
  - `bloodbound.E219d body and fresh sweep` 72234-72314 (#1, #12, #19)
  - `bloodbound.E219d bypass rest wake` 72315-72390 (#3, #10, #17, #18)
  - `bloodbound.E219d flags limits and slope` 72391-72488 (#2, #7, #8, #15)
  - `bloodbound.E219d null stuck and stops` 72489-72559 (#4, #9, #16 + seeded sticking cleared on Slippery kind=4)
  - `bloodbound.E219d carrier lifecycle` 72560-72622 (#5, #6, #13, #14)
  - `bloodbound.E219d substep response` 72623-72669 (#11, #20, #21)

## Probe history (sandbox outside repo: %TEMP%\opencode\E219d\full)

- `probe.blood` = old `main.blood` + LF + snippet + tests. `blood check` ok; targeted `-k 'bloodbound.E219d'` 6/6; full 341/341.
- Fixes before green: loader rejects `let mut` → 16 replacements; carry delta corrected to `mv_diff_f32(surf_raw.x, s.surf_pos.x, width)` / `surf_raw.y - s.surf_pos.y` (C++ M:490 diffs raw surface position against stored surface position, not controller position); extracted `mv_tick_step`; test #9 expectation `resting` → `!resting` (v.x = 1 makes orig.x = .125); test #13 relative corrected to (-0.375, 0.75); test #14 second case uses incoming (17,9) with slot (17,3) present outside query.

## ORC gates on integrated main.blood (logs in %TEMP%\opencode\E219d\orc-gates)

- `blood check main.blood` → ok.
- `blood test --engine native main.blood -k 'bloodbound.E219'` → picked=22, passed=22, failed=0.
- `blood test --engine native main.blood` → 341/341 passed, failed=0.
- `blood lint main.blood` (cmd /c, log outside repo) → 0 lines `: error lint`; only pre-existing warnings/advice (exit 1 is due to warnings).
- `blood build --release --opt 2 -o bloodbound.exe` → ok, bloodbound.exe 1,255,424 bytes (ignored by .gitignore `*.exe`).
- `.\bloodbound.exe --workshop D:/Steam/steamapps/workshop/content/211820` → OK 102 sources, resolved /interface/windowconfig/title.config, Loaded /interface/title/starbound.png, exit 0.

## Divergences (documented in wiki/m14r-tick-snapshot.md)

- zero-speed bounce guard (C++ NaN → our vdir zero, rel unchanged, no stop);
- sticking bool instead of angle accumulation;
- flat present-only moving list cannot distinguish missing entity from missing index → both retain incoming resolved local slot;
- `frame.world_g` used for zeroG and tail gravity/rest instead of live `world()->gravity(position())`;
- `width == 0` direct subtraction in `mv_diff_f32` (E219c divergence pinned);
- duplicates assert in `mv_find_slot`; sparse indices preserved; incoming lookup covers slots outside the query.

## Not done / deferred

- Live world/entity queries, collision generator cache, live gravity/liquid sampling, moving-entity velocity history, cross-frame ID persistence, wiring into engine world tick/EntityFactory; real windowed client.
- Independent verification: not run (Codex CLI unavailable). Planned `codex-ver-15` with C++ oracle probe of the 21 vectors when the gateway recovers.