# M05u — E218c live asset load path (pord planner, pak descriptor lifetime, directory index)

Integrated 2026-12-31 (ORC r5): `main.blood` 151806–152327. Report `coord/reports/E218-T1--orc-impl--r5.md`; draft `E218-T1--midori-imp-e218c--r1.md`.

## What the live path does now

- `live_open` opens `.pak` sources through `pakh_open(path, true)` and keeps the descriptor for the lifetime of the source (`LiveIndex.fd_raw`); directory sources get their file index (`entries`) at open time via `wsd_dir_walk`.
- `live_local` reads pak members through `pakh_read` over a `PakhIndex` view rebuilt from the stored handle; `live_args` closes every handle at exit (`e218c_live_close`).
- `live_json_v2` builds a `PordReg` with `pord_add_source` per source (target, its `.patch`/`.patch.lua`/`.patch0..9` candidates, metadata load scripts, every `.patchlist` file and the patches they list) and applies it with `pord_apply_json`.
- `pord_apply_json` takes `E218cRefs`: `.Pred(f)` keeps the E218 unit tests, `.Live(assets)` resolves patch-array references against the live asset layer.

## Tests

6 blocks `bloodbound.E218c`: pak patch plan, descriptor survives replacement, `.patchlist` and patch-array refs, directory source with a load plan seam, directory `.patchlist` indexed at open, large-directory `live_json` under one second.

## Deferred

Load scripts are planned (`E218cLiveLoads.plan`, `executed: false`) but not run; `assets.add/patch/erase` memory sources are not exposed to the Lua host yet.
