# M26b — P3a-2 terrain generation from a WltParams template

Integrated 2027-01-02: `main.blood` 159 445–160 324 (`p3g_*`/`P3g*`, 64 names, 0 collisions, 5 test blocks `bloodbound.P3g`). Draft `coord/reports/PLAN--midori-imp-p3a2--r1.md`; ORC report `PLAN--orc-p3a2--r1.md`.

- `P3gWorld` = template (`WltTemplate`) + `P3tMatDb` + `P3gMatDb` + `P3tGrid` + per-sector generation levels. `p3g_world_from_params` builds `WltParams` → `WorldTemplate` and a `world_w × world_h` grid; `p3g_world_generate_sector` / `_region` / `_all` run levels `cur+1 … min(target, Finalize)` once per sector, recording each level (`StarWorldStorage.cpp:620-660`).
- Level 1 BaseTiles: `p3g_gen_base_tiles` reuses `p3t_fill_sector`, so the template → `wlt_block_info` path is not bypassed (`StarWorldGeneration.cpp:670-686`).
- Level 2 MicroDungeons is a marker only — the dungeon generator is E223c (Deferred).
- Level 3 CaveLiquid: `p3g_gen_cave_liquid` follows `generateCaveLiquid` (`StarWorldGeneration.cpp:895-1019`) — seeds from `caveLiquidSeedDensity`, fill inside the sector ±31, collision/damage/background/foreign-liquid filter, clustering and `levelCluster`, pressure `1+L−y`, `encloseLiquids`.
- Level 4 Finalize: `p3g_gen_finalize` is the `prepareSector` tile loop (`:1035-1060`) — infinite-ocean pressure, background `source` removal, biome placeholders, grass and ceiling mods from the E211 `BiomeM` placeables with `staticRandomFloat`, collision from `P3gMatDb`.
- Selectors run through the E207 template arena: constant, flatSurface, perlin/billow/ridgedMulti, max, minmax, mix, rotate, cache; surface by `Σ wᵢ·selectorᵢ > 0` (`regionBlending` 20), caves by `fgCaveSelector`. `p3g_column_surface` returns the topmost non-empty foreground tile in a column.

## Deferred / Injected (from the draft)

Injected: `P3gMatDb` (material → collision kind; empty = None, unknown = Block), biome placeables from `BiomeM`.
Deferred: MicroDungeons (E223c), biome item and plant placement (`:1072-1130`), sector generation queue and neighbour step-down, five terrain selector types (E223f), asteroid/floating-dungeon layouts, world save/load (P4).
Divergence: `replaceBiomeBlocks` runs only its missing-biome branch; `p3g_column_surface` returns −1 at an unloaded sector; seed frequency `< 1` yields no seeds; `p3g_determine_liquid_level` wraps x through `pmod(world_w)` while the point sets stay unwrapped.

## Gates (blood 0.0.28, `SDL_VIDEODRIVER=dummy`)

| Gate | Result |
|---|---|
| `blood check main.blood` | ok |
| targeted `bloodbound.P3g` | 5/5 |
| full suite | 718/718, failed=0 |
| lint / release build / preview | 0 `: error lint` · ok · `OK 102 sources` |
| check-comments / `playable.mjs parts` | 0 findings |
