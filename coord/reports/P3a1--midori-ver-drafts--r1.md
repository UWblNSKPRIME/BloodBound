# P3a-1 — midori-ver-drafts — r1 (sector tile grid, template fill, tile quads)

**Verdict: ACCEPT.** The P3a-1 block appended at `bc3de5f` is code-identical to the author draft, append-only in `main.blood` (679 insertions, no manifest/vendor edits), the 5 `bloodbound.P3a1` tests pass on a probe of the committed blob, the full suite is 708/708 headless, and the sector grid, the `prepareTiles` body, the hue shifts and the terrain quad buffer match `StarWorldGeneration.cpp`, `StarWorldTemplate.cpp` and `StarTilePainter.cpp`.

## State verified

- Commit `bc3de5f`; LF blob `a734145e3509b92bc77cf70d39bc9ca1c22abd244b9f04ac1b52fc5ac11e84be`, 158,790 lines (ORC's `6301b716…` is the CRLF copy).
- Block `158112..158790` (679 lines; 614 non-comment code lines) equals `/tmp/midori/p3a1/parts/impl1.blood` + `tests1.blood`; `git diff 6025cf4 bc3de5f -- main.blood` = 679 insertions, 0 deletions; `package.blood` / `vendor/` untouched.
- 62 declarations, each defined once, 0 collisions with the preceding text (ORC quotes 57 `p3t_*`/`P3t*` names).
- 5 tests: sector grid chunks; block info fill; ocean liquid fill; render tile and camera transform; tile render tape.

## Commands (all `SDL_VIDEODRIVER=dummy SDL_AUDIODRIVER=dummy`, lock wrapper, probe of the committed blob)

| Command | Result |
|---|---|
| `blood check probe.blood` | `ok: check`, exit 0 |
| `test --engine native probe.blood -k 'bloodbound.P3a1'` | `ok listed=0 picked=5 executed=5 passed=5 failed=0 skipped=0 refused=0` |
| full suite `test --engine native probe.blood` | `ok listed=0 picked=708 executed=708 passed=708 failed=0 skipped=0 refused=0` |

## Read: original vs integrated

| Item | Original | Blood | Result |
|---|---|---|---|
| Sector size / tile pixels | `StarGameTypes.hpp:111-118`: `WorldSectorSize` 32, `TilePixels` 8 | `P3T_SECTOR_SIZE` 32, `P3T_TILE_PIXELS` 8; chunk `32×32` = 1,024 tiles (`p3t_chunk_index` row-major, test pins 19,3→115 and 31,31→1023) | Match. |
| Grid semantics | sector array with x wrap | `p3t_grid_*`: `ws_pmod` x wrap (‑1 → 19), unloaded/invalid sector → default tile (`fg`/`bg` 65534 = Null, mod 65535 = NoMod), load/unload/set return copies | Match; test 1 covers wrap, duplicate load, unload of absent sector, set on unloaded sector. |
| `prepareTiles` body | `StarWorldGeneration.cpp:798-836`: `planet->blockInfo(x, y)`; biome fields; `foreground == NullMaterialId` → set fg, `DefaultMaterialColorVariant`, material hue shift, mod only if `supportsMod`; same for background; if `foreground != EmptyMaterialId` clear liquid, else ocean liquid when `oceanLiquid != Empty` and `y < oceanLiquidLevel` (endless when `background == Empty`, else filled when `encloseLiquids`) | `p3t_prepare_tile` | Match: `P3T_MAT_NULL` 65534 / `P3T_MAT_EMPTY` 65535, `fg_var`/`bg_var` 0, hue via `p3t_hue_material`/`p3t_hue_mod`, `liq_store_endless`/`filled` with pressure `level - y`. |
| Hue shifts | `StarWorldTemplate.cpp:392-410`: material hue only for the biome main block; mod hue for the biome's grass/ceiling mods | `p3t_hue_material`, `p3t_hue_mod` | Match. |
| Mod filter | `MaterialDatabase::supportsMod` | `p3t_supports_mod` (NoMod always true; non-real material/mod false; `P3tMatDb` can disable mods per material) | Match for the injected model. |
| `RenderTile` | `StarWorldClient.cpp:689-708` (damage fields) | `p3t_render_tile` (damage 0/Protected, `float_to_byte_f32` liquid level) | Match; damage Deferred. |
| Terrain chunk build | `StarTilePainter.cpp:168-190`: fg and midground primitives first, background only when not occluded | `p3t_terrain_buffer`: background pass skipped when the foreground atlas entry occludes, then foreground pass, row-major per rect | Match for the modelled layers; Divergence (documented): fixed layer order (no `zLevel`), midground not modelled. |
| Terrain quad | `StarTilePainter.cpp:302-311`: world-space unit tile square with the crop | `p3t_material_quad` (1×1 world quad, uv from the atlas entry, `rd_quad_tex_uv`) | Match. |
| Camera transform | `StarTilePainter.cpp:150-168`: `translate(-worldMin)`, `scale(TilePixels * pixelRatio)`, `translate(tileMinScreen)` | `p3t_view_transform` = `T(screen) * S(scale) * T(-worldMin)` | Match (composition order verified). |
| Render call | `renderTerrainChunks`: `renderBuffer` per buffer then `flush` | `p3t_render_rect` → `rd_renderer_render_buffer` + `rd_renderer_flush_default` | Match. |

## Injected / Deferred / Divergence (as reported, confirmed in the block header)

- Injected: `P3tAtlas` (material crops + occludes) and `P3tLayerColors` replace the `MaterialDatabase`/texture atlas; `P3tMatDb` models `supportsMod`.
- Deferred: tile damage/light, liquid quad, texture group atlas, neighbour piece matching, chunk hash cache.
- Divergence: layer order is background then foreground (no material `zLevel`); `WLT_NO_MOD_ID` (0) maps to tile `NoModId` (65535).

## Notes (non-blocking)

- All tests are pure models on E79/E223b/E12r seams; no window, device or file is touched.
- Not re-run by me: lint, release build, `playable.mjs`, preview, `check-comments`.

## Next step

No change requested for P3a-1.
