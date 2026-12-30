# E223a / M13u — WorldLayout value core

Status: **implemented, awaiting independent verification** (ORC integration r1 2026-12-30). Draft by BLOO-12 (`E223-T1--midori-imp-e223--r1.md`), comment-cleaned by BLOO-20 (`E223-T1--midori-comments--r1.md`), draft-verified ACCEPT by BLOO-19 (`E223-T1--midori-ver-drafts--r1.md`). Report: `coord/reports/E223-T1--orc-impl--r1.md`.

Originals: `game/StarWorldLayout.hpp` (15-176), `game/StarWorldLayout.cpp` (12-985), `core/StarStaticRandom.hpp` (19-93), `core/StarXXHash.hpp` (59-124), `core/StarPerlin.hpp` (183-203), `core/StarJson.cpp` (170-234, 426-503, 526-531, 750-754, 1026-1036), `core/StarJsonExtra.cpp` (45-58, 166-183), `core/StarMathCommon.hpp` (150-152), `core/StarList.hpp` (634-641, 744-747), `core/StarAlgorithm.hpp` (178-190), `core/StarMaybe.hpp` (290-295), `core/StarRandom.hpp` (132-138), `game/StarBiome.cpp` (15-31).

Wave split (E223-T1 / M13r): E223a (this wave, `Wly*`/`wly_*`), E223b WorldParameters/WorldTemplate, E223c DungeonGenerator core, E223d WorldGeneration integration, E223e TMX/Image part readers + real databases, E223f unified terrain selector arena.

## Line map (`main.blood`, 129 204 lines)

| Part | Code | Tests |
|---|---|---|
| `Wly*`/`wly_*` WorldLayout value core | `126445-128247` | 17 blocks `128249-129204` |

## Semantics covered

- `WorldRegionLiquids`/`WorldRegion` JSON, `BlockNoise` (build/fromJson/toJson/apply), `WorldLayout` JSON load/store roundtrip.
- `getWeighting`, `findContainingCell`/`leftCell`/`rightCell`/`findLayerAndCell`, registry accessors.
- `expandRegionInLayer`, previewAdd/previewExpand/expandBiomeRegion, `setLayerEnvironmentBiome`, `buildRegion`, `addLayer` (single + terrestrial multi-region), `finalize`.
- `buildTerrestrialLayout`/`buildAsteroidsLayout`/`buildFloatingDungeonLayout`, `addBiomeRegion`.

## Injected / deferred / divergences

- **Injected seams (`WlyEnv`)**: terrain database (E207 `TlrDb`/`TlrTree`), biome factory recipes (E211 `BiomeM`), selector types via seam (E212–E214).
- **Deferred**: WorldParameters/WorldTemplate (E223b), DungeonGenerator (E223c), WorldGeneration (E223d), TMX/Image part readers and real databases (E223e), unified terrain selector arena (E223f), asset loading.

## Tests

17 blocks `bloodbound.E223a ...`: static random and layer offset; block noise build apply json; json extra conversions; region and layout json; cell lookup and weighting; weighting blending zero; expand region in layer; preview add and expand; expand biome region; set layer environment biome; build region selectors and errors; terrestrial layout; add layer boundaries and errors; asteroids layout; floating dungeon layout; add biome region; layout roundtrip and errors.

## Gates (ORC, 2026-12-30, r1)

| Gate | Result |
|---|---|
| `blood check main.blood` | `ok: check` |
| Targeted `-k 'bloodbound.E223a'` | 17/17 passed |
| Full `blood test --engine native main.blood` | 564/564 passed |
| `blood lint main.blood` | 0 `: error lint`, 35 270 warnings (exit 1 from warnings) |
| `blood build --release --opt 2 -o bloodbound.exe` | ok, SHA256 `7393ec9e1d9cea36af5b3ef6bac4a2dd94c3968e12fc35368ac5ad1eca338c5c` (unchanged — DCE) |
| `./bloodbound.exe --workshop D:/Steam/steamapps/workshop/content/211820` | exit 0, `OK 102 sources`, `Loaded /interface/title/starbound.png` |

Snapshot: `main.blood` 129 204 lines, SHA256 `a23c5ff98e58d7fb13f4f82e9cd3dddac05bf768c7f87d8709388a906aacadb9`.

## Verification

- Draft verification: `coord/reports/E223-T1--midori-ver-drafts--r1.md` (ACCEPT, 0 blockers).
- Independent wave verification: pending.
