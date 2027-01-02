# M31c — P5a-2 remaining `assets.*` host ops for loading scripts

Integrated 2027-01-02: `main.blood` 172 400–173 362 (`p5a2_*`, 2 test blocks `bloodbound.P5a2`) plus three wiring edits: `p5a2_assets_lua()` appended to the `lua53x_prelude`, a `p5a2_host_ops` fallback in `lua53x_host` before the unknown-op error, and `--mods-plan` pointed at `p5a2_mods_session`. Draft `coord/reports/PLAN--midori-imp-p5a2--r1.md`; ORC report `PLAN--orc-p5a2--r1.md`.

- New load-context ops (`base/StarAssets.cpp:167-253,256-325`): `assets.byExtension`, `assets.scan`, `assets.image` (with `:size()`), `assets.frames`, `assets.getConfiguration`, `assets.setConfiguration`, `assets.getConfigurationPath`, `assets.setConfigurationPath`, and the load-only `add`/`patch`/`erase` backed by `P5a2Mem`. An unknown op still raises Lua 5.3's own `attempt to call a nil value (field '<name>')`.
- The r2 fix: `assets.by_extension` strips a leading `.` like `Assets::scanExtension` (`StarAssets.cpp:563-567`), covered by a `byExtension(".object")` test.
- Not in the original API and therefore not added: `assets.assetSources`, `assets.source`, `assets.addPath`.

## Measured on the real profile

`bloodbound.exe --mods-plan --clean` first took about 6m30s (the `opensb` postLoad script reaches line 63 and stops at `assets.parseJson`, which is still missing). The r3 fix removed the per-call clones of the 50 387-entry `LiveIndex.entries` and the O(n²) `Vec.contains` in `p5a2_all_paths` (direct `entries.lookup_str` + `read_exact_at`, borrowed assets, `std.Map` dedup, in-place `mem.current`): after it the clean plan is **2.97 s** and the real workshop profile (102 sources) **5.06 s**.

## Gates (blood 0.0.30, `SDL_VIDEODRIVER=dummy`)

| Gate | Result |
|---|---|
| `blood check main.blood` | ok |
| targeted `bloodbound.P5a2` | 2/2 |
| full suite | 799/799, failed=0 |
| lint / release build / preview | 0 `: error lint` · ok · `OK 102 sources` |
| `playable.mjs mods --matrix g1` | 7/7 mods, 8/8 scenarios |
