# PLAN — orc Perf-2 — r1

**Applied**: Perf-2 per `coord/reports/PLAN--midori-imp-perf2--r1.md` — 13 replacements by name (`wly_get_weighting`, `wly_add_layer_weighting`, `wlt_biome_at`, `wlt_selector_get`, `wlt_get_block_info`, `p3t_hue_material`, `p3t_hue_mod`, `p3t_prepare_tile`, `p3t_fill_rect`, `p3t_fill_sector`, `p3t_grid_tile`, `p14_gl_call`, `p1bc_run_loop`), 22 new `pf2_*`/`Pf2*` definitions appended, then `tests1.blood` (4 blocks `bloodbound.Perf2`). `main.blood` 173 422 → 173 901 (+552/−73); wiki `wiki/m29b-perf-fixes.md`.

**Gates** (blood 0.0.30, `SDL_VIDEODRIVER=dummy`, lock wrapper, solo): check ok; `bloodbound.Perf` 9/9; `bloodbound.P1bc` 5/5; full **803/803** failed=0; lint 0 `: error lint`; release build ok; preview `OK 102 sources`; `playable.mjs title --skip-gates` 5/5 (run `20270102T170000Z-42`).

**Pending**: the after-measurement of the two tails (needs a release `--opt 2` build on an idle machine) — will be appended to the wiki.
