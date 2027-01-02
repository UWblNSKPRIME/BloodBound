# M29b — Perf-2: no per-call P14Gl clones and a bounded GL tape

Integrated 2027-01-02: `main.blood` 173 422 → 173 901 — 13 replaced bodies plus 22 new `pf2_*`/`Pf2*` definitions and 4 test blocks `bloodbound.Perf2`. Draft `coord/reports/PLAN--midori-imp-perf2--r1.md`; ORC report `PLAN--orc-perf2--r1.md`.

- Tail 1 (title ramp): `p14_gl_call` clones once and the tape is bounded — `pf2_tape_push` keeps the newest 512 entries and drops 64 at a time when full, so the tape no longer grows across frames. `p14_gl_call_count`/`p14_gl_call_first` keep their meaning over the retained window.
- In-place cores `pf2_*` operate on `mut g: P14Gl` (clear, scissor, bind, draw quad/tri, raster by texture index, read pixels) with the original pixel arithmetic unchanged; `pf2_title_frame_mut` mutates `t.gl` in place and puts no `P14Gl` in the frame; `pf2_p1bc_step` + the replaced `p1bc_run_loop` drive the loop with one state owner. The old value-style `p14_gl_*`, `p1b_title_frame`, `p1bc_step` stay for the existing tests.
- Tail 2 (sector streaming): the replaced `wlt_*`, `p3t_*`, `wly_*` bodies remove the clones on the tile-prepare path; `p3s_fill_sector` and `p3t_fill_sector` are tile-for-tile identical.
- Verified: `pf2_title_frame_mut` gives the same digest/size/pixels as `p1b_title_frame`, 120 frames keep the tape ≤512 without changing the digest, `bloodbound.Perf2` 4/4.

## Measurements

Before (author): title p50 141–163 ms, sector p50 118–132 ms, cold 13 s. The after-run is pending a release `--opt 2` build on the loaded machine and will be added here.

## Gates (blood 0.0.30, `SDL_VIDEODRIVER=dummy`)

| Gate | Result |
|---|---|
| `blood check main.blood` | ok |
| targeted `bloodbound.Perf` | 9/9 (Perf 5 + Perf2 4) |
| targeted `bloodbound.P1bc` | 5/5 |
| full suite | 803/803, failed=0 |
| lint / release build / preview | 0 `: error lint` · ok · `OK 102 sources` |
| `playable.mjs title --skip-gates` | 5/5 |
