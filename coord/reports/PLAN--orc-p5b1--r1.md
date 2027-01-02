# PLAN — orc P5b-1 — r1 (mod matrix harness)

**Integrated**: `main.blood` 171 925–172 395 — `p5b1_*` (3 tests `bloodbound.P5b1`) plus the `--mods-run DIR` wiring in `live_args` (the value option sits in the value branch next to `--persist-run`, since `--mods-swap` from the held P5a-3 is not in main); `scripts/playable.mjs` replaced with the P5b-1 harness per `coord/reports/PLAN--midori-imp-p5b1--r1.md`; wiki `wiki/m31b-mod-matrix-harness.md`.

**Gates** (blood 0.0.30, `SDL_VIDEODRIVER=dummy`, lock wrapper): check ok; `bloodbound.P5b1` 3/3; full **797/797** failed=0; lint 0 `: error lint`; release build ok; preview `OK 102 sources`; check-comments 0; `bun scripts/playable.mjs mods --matrix g1` → **mods 7/7, scenarios 8/8** (run `20270102T151923Z-42-mods`).

**Next**: P5a-2 r2 (the `assets.*` superset + the `by_extension` fix), P5a-3 r2 bounded diagnostics, P5b-2 fixed mod set.
