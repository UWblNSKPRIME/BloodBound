# World generation modules

Terrain selectors, spawner, ambient, biome placement, displacement, worm and karst caves, zstd adapter and collision helpers are ported as value models with injected assets and RNG.

## Sub-features

- `world-force-modstorage` ForceRegions (E205) and ModStorage (E206).
- `world-terrain` LruCache/HashLruCache + TerrainSelector (E207).
- `world-spawner` Spawner + SpawnerFacade (E208).
- `world-ambient` AmbientTrackGroup/AmbientManager (E209).
- `world-biome` BiomePlacement (E211) and Parallax (E210).
- `world-caves` DisplacementSelector (E212), WormCave (E213), KarstCave (E214).
- `world-zstd` zstd adapter (E215).
- `world-collision` collisionSeparate/collisionMove/candidates/tick snapshot (E219a–d).
- `world-layout` WorldLayout value core (E223a, 17 tests, prefix `bloodbound.E223a`).

## How to get to it (user POV)

- Sections in `main.blood` (2026-12-31 snapshot, HEAD `db25684`): E205 `58266`, E206 `59257`, E207 `60122`, E208 `61358`, E209 `65013`, E210 `65799`, E211 `67357`, E212 `70103`, E213 `70775`, E214 `71106`, E215 `71456-71615`, E219a `71617`, E219b `71894`, E219d `72469`, E223a WorldLayout `126445-129206`. Search `// ----- E` / `// ===== E` if they moved.
- Wiki pages: `wiki/m04b8-force-regions.md`, `wiki/m04b9-modstorage.md`, `wiki/m13f-terrain-selectors.md`, `wiki/m13g-spawner.md`, `wiki/m13h-ambient.md`, `wiki/m13i-parallax.md`, `wiki/m13j-biomeplacement.md`, `wiki/m13k-displacement.md`, `wiki/m13n-wormcave.md`, `wiki/m13o-karstcave.md`, `wiki/m25e-zstd-compressed.md`, `wiki/m14r-*.md`, `wiki/m13u-world-layout.md`.

## Driving it with shell

Preconditions:

- `doctor.sh` ended with `ok: check`.

- **Run one module's tests.** Run `blood.exe test --engine native main.blood -k 'bloodbound.E212'` (DisplacementSelector). Output ends with `failed=0` and `passed` equal to `picked` (3 tests on the 2026-12-29 snapshot); record the actual numbers.
- **Run a group.** Run `blood.exe test --engine native main.blood -k 'bloodbound.E20'` (E200–E209) or `-k 'bloodbound.E21'` (E210–E219); record `picked`/`passed` and require `failed=0`.
- **Run WorldLayout.** Run `blood.exe test --engine native main.blood -k 'bloodbound.E223a'`; the 2026-12-31 snapshot has 17 blocks, require `failed=0`.
- **Check the sections exist.** Run `grep -n '^// ===== E20[5-9]\\|^// ===== E21' main.blood` and confirm the headers are present.

## Gotchas

- Tests for E212–E214 pin exact RNG vectors; do not change the RNG helpers (`rs_*`, `srand_*`, `xxh64`) without rerunning them.
- E215 zstd tests use a separate libzstd round trip; keep the check self-contained.
- E219 collision tests use injected collision polygons; world/entity candidate construction is deferred and covered in the entities feature.
- Asset-dependent selectors take their inputs as injected JSON; missing asset files are not a failure of this feature.
