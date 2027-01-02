# M31a — P5a-1 live mod load plan over the opened sources (`--mods-plan`)

Integrated 2027-01-02: `main.blood` 168 727–169 238 (`p5a1_*`, 3 test blocks `bloodbound.P5a1`) plus the `--mods-plan` wiring in `live_args` (locals, help line, option parse, the session branch after `seconds`). Draft `coord/reports/PLAN--midori-imp-p5a1--r1.md`; ORC report `PLAN--orc-p5a1--r1.md`.

- `--mods-plan` runs the mod load plan over the sources the exe opened (`--mods`, `--workshop`, `--steam-mods`, `--clean`) and prints the result line. The plan is the unmodified `pord_plan_loads` value core: `onLoad` for each source as it is added, then `postLoad` as a second pass (`StarAssets.cpp:150-151,417-424`); each script runs through the real Lua 5.3 host with the `_bb` prelude and the six existing `assets.*` ops.
- `p5a1_mods_session(assets, seconds)` returns `BloodBound: mods plan ok sources=… calls=… scripts=… errors=… exit=…`; script errors are reported per script and do not stop the plan.
- Measured on the real workshop profile: `sources=102 calls=1 scripts=1 errors=1 exit=0` — the single `opensb` postLoad script fails on `assets.image`, which P5a-2 adds.
- Executor seam: `pord_run`/`pord_exec_call` take a bare function that cannot capture `LiveAssets`, so `p5a1_run` walks the `pord_plan_loads` plan and mirrors `pord_run`'s interleave with a context-carrying executor.

## Deferred / Divergence (from the draft)

Deferred to P5a-2: `assets.add`, `assets.patch`, `assets.erase`, `assets.source`, `assets.assetSources`, configuration paths; an unknown op fails with Lua's own `attempt to call a nil value`. Deferred to P5a-3: pak replacement and `.patchlist` conflict diagnostics. Divergence: one Lua state per group carries the `_bb` helpers in addition to the original `sb`/`assets` tables; chunk names are the exact asset paths.

## Gates (blood 0.0.30, `SDL_VIDEODRIVER=dummy`)

| Gate | Result |
|---|---|
| `blood check main.blood` | ok |
| targeted `bloodbound.P5a1` | 3/3 |
| full suite | 780/780, failed=0 |
| lint / release build / preview | 0 `: error lint` · ok · `OK 102 sources` |
| `bloodbound.exe --mods-plan --workshop …` | `mods plan ok sources=102 calls=1 scripts=1 errors=1 exit=0` |
