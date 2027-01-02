# M31b — P5b-1 mod matrix harness (`playable.mjs mods --matrix g1`, `--mods-run DIR`)

Integrated 2027-01-02: `main.blood` 171 925–172 395 (`p5b1_*`, 3 test blocks `bloodbound.P5b1`) plus the `--mods-run DIR` wiring in `live_args`; `scripts/playable.mjs` replaced with the P5b-1 harness (879 lines). Draft `coord/reports/PLAN--midori-imp-p5b1--r1.md`; ORC report `PLAN--orc-p5b1--r1.md`.

- `--mods-run DIR` reads `DIR/request.json` and runs one mod matrix scenario against the live asset view and the load plan, writing `DIR/<step>.log`. `scripts/playable.mjs mods --matrix g1` builds the fixed set under the harness run directory (never the Steam profile), drives the exe for each mod and scenario and prints one JSON record per mod: id, version, hash, dependencies, order, scenario, expected, actual, clean, original, errors, saved, savedSlot, passed — plus two fractions (`mods: N/M passed; scenarios: P/S passed`).
- First matrix on the repo exe (run `20270102T151923Z-42-mods`): **mods 7/7, scenarios 8/8** — `g1.jsonpatch`, `g1.luapatch`, `g1.image`, `g1.load`, `g1.world`, `g1.depbase`, `g1.dep` (dependency chain order 1 then 2).
- The harness now honours `BLOODBOUND_ROOT` / `BLOODBOUND_EXE` overrides for probing another tree.

## Deferred / Injected (from the draft)

Deferred to P5b-2: the real approved mod list and joint profiles, the `pkg/lua` load-script example with the P5a-2 `assets.*` ops, item/object script mods through the entity context, reference runs of the original game.
Injected: `LiveAssets` as the asset view, the Lua 5.3 host bridge for load scripts, `p3l_run` for world scripts, `p4u_store_*` for the saved effect, fixtures in the harness run directory.

## Gates (blood 0.0.30, `SDL_VIDEODRIVER=dummy`)

| Gate | Result |
|---|---|
| `blood check main.blood` | ok |
| targeted `bloodbound.P5b1` | 3/3 |
| full suite | 797/797, failed=0 |
| lint / release build / preview | 0 `: error lint` · ok · `OK 102 sources` |
| `playable.mjs mods --matrix g1` | 7/7 mods, 8/8 scenarios |
