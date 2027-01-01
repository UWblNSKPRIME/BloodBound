# P3a-1 — BLOO-54 (midori-imp) — r1

**Draft ready.** Sector tile grid, `wlt_get_block_info` fill and tile quads on the E12r tape:
`blood check` ok, targeted `bloodbound.P3a1` 5/5, 0 collisions, 0 comment findings.

## 1. What / where

Parts (outside the repo tree, written by this thread):

| File | Lines | Content |
|---|---|---|
| `/tmp/midori/p3a1/parts/impl1.blood` | 362 | prefix `p3t_`/`P3t*`: chunk tile grid, block-info fill, render tile + tile quads, camera transform, tape emission |
| `/tmp/midori/p3a1/parts/tests1.blood` | 316 | 5 tests `bloodbound.P3a1 …` |

Append order for ORC: `impl1.blood` then `tests1.blood` at the end of `main.blood`
(probe `probe.blood` = 158 111 + 362 + 316 = 158 789 lines). No manifest change, no new C file.

Sources read: `game/StarWorldGeneration.cpp` prepareTiles 783-840; `game/StarWorldTiles.hpp`
16-57 (WorldTile), 59-89 (ServerTile); `game/StarTilePainter.cpp` transform 150-168, terrain
chunk 170-197, quads 260-330; `game/StarTileSectorArray.hpp` (1-120); `game/StarGameTypes.hpp`
111-118 (`TilePixels = 8`, `WorldSectorSize = 32`); `rendering/StarTilePainter.hpp:27`
(`RenderChunkSize = 16`); `game/StarWorldClient.cpp:689-708` (RenderTile); `game/StarWorldTemplate.cpp`
392-410 (biome hue shifts); `game/StarMaterialTypes.hpp` 9-84 (sentinels, `isRealMaterial`/`isRealMod`);
`game/StarMaterialDatabase.cpp:519-528` (`supportsMod`).

### Structures

| Item | Shape | Original |
|---|---|---|
| `P3tChunk` | `{ sector: WsSector, tiles: Vec<ServerTile> }`, 32×32 = 1024 entries, index `ly*32+lx` (y-major) | sector chunk of `TileSectorArray<ServerTile, WorldSectorSize>` |
| `P3tGrid` | `{ w, h, default_tile: ServerTile, chunks: Vec<P3tChunk> }` | `TileSectorArray` loaded-sector map |
| grid ops | `p3t_grid_new/size/default_tile/wrap_x/sector_for/sector_valid/chunk_index/sector_loaded/load_default/load_chunk/unload/loaded_sectors/tile_loaded/tile/set_tile` | `TileSectorArray.hpp` methods |
| `P3tMatDb` | `{ mods_off: Vec<u16> }` — injected material ids with `supportsMods=false` | `MaterialDatabase::supportsMod` |
| `P3tAtlas` / `P3tAtlasEntry` | `{ tex: RdTexture, entries }`; entry `{ material, u0, v0, u1, v1, occludes }` | `MaterialRenderProfile` + piece crop |
| `P3tLayerColors` | `{ background, foreground }` RGBA | `rendering.config` layer colours |

Tile reuse: the existing E79 `ServerTile` is the tile value (no new tile struct); `stv_default()` is
the chunk default (NullMaterialId on both layers). `RenderTile` from E80 (`rt_*`) is the render view.

### Fill (template → tile)

`p3t_fill_rect(t, db, grid, rect)` / `p3t_fill_sector(t, db, grid, sector)`:
- clamps the rect to `[0,w)×[0,h)`, loads every touched sector with default tiles
  (`ws_sectors_for_region` → `p3t_grid_load_default`), then loops x outer / y inner.
- per tile `p3t_prepare_tile` = `prepareTiles` cpp:798-836: `wlt_block_info(t,x,y)` →
  `blockBiomeIndex`, `environmentBiomeIndex`, `biomeTransition`; on a `NullMaterialId` layer sets
  the material, colour variant 0 and `p3t_hue_material` (cpp:392-400) for the main block; a mod
  is kept only when `p3t_supports_mod` (mod `NoModId` always, non-real material/mod refused,
  disabled material refused) and takes `p3t_hue_mod` (cpp:402-410, the four grass mod ids);
  `fg != Empty` clears the liquid, else ocean (`oceanLiquid != 0 && y < oceanLiquidLevel`)
  becomes `liq_store_endless` when the background is empty and `liq_store_filled(…, 1.0, pressure)`
  when `encloseLiquids`.
- `p3t_mod_from_block`: E223b `WLT_NO_MOD_ID` (0) → tile `NoModId` (65535) (see Divergence).

### Tiles → RdRenderer tape

- `p3t_render_tile(ServerTile) -> RenderTile` (StarWorldClient.cpp:689-708): materials/mods/hues/
  variants, `liq_id`/`liq_level = float_to_byte_f32(level, false)`, damage bytes 0 (Protected).
- `p3t_material_quad(tex, entry, x, y, color)` = `rd_quad_tex_uv` with the world-space tile square
  `(x,y)–(x+1,y+1)` and the crop in texture pixels as uv (StarTilePainter.cpp:302-311), `param1 = 1.0`.
- `p3t_terrain_buffer(grid, rect, atlas, colors)` = `RdRenderBuffer`; pass 1 emits background
  quads (skipped when the foreground entry `occludes`, StarTilePainter.cpp:182-184), pass 2 emits
  foreground quads; materials missing from the atlas emit nothing.
  `p3t_render_chunk_buffer(grid, cx, cy, …)` uses the 16×16 `RenderChunkSize` rect.
- `p3t_view_transform(worldMin, screen, scale)` = `T(screen) · S(TilePixels·pixelRatio) · T(−worldMin)`
  (StarTilePainter.cpp:158-161).
- `p3t_render_rect(r, grid, atlas, colors, rect, transform)` = `rd_renderer_render_buffer` +
  `rd_renderer_flush_default`, i.e. one `RD_TAPE_BUFFER` batch with the camera transform.

## 2. Comparison

| Item | Original | Blood | Result |
|---|---|---|---|
| chunk layout | 32×32 sector array | `P3tChunk` 1024 `ServerTile`, y-major | equal |
| x wrap / y plain | `sectorFor` 174-175 | `ws_sector_for` reused | equal |
| prepareTiles | cpp:798-836 | `p3t_prepare_tile` field-for-field | equal |
| ocean liquid | endless / filled / none | same three branches | equal |
| mod filter | `supportsMod` cpp:519-528 | `p3t_supports_mod` + injected table | equal (table injected) |
| hue shifts | cpp:392-410 | `p3t_hue_material` / `p3t_hue_mod` | equal |
| tile quad | cpp TilePainter 302-311 | `p3t_material_quad` | equal |
| camera transform | TilePainter 158-161 | `p3t_view_transform` | equal |
| layer order | QuadZLevel map | background then foreground fixed | Divergence (zLevel deferred) |
| material profile | MaterialDatabase | `P3tAtlas` entry (crop + occludes) | Injected |

## 3. Independent recomputations (in-test vectors)

Fixture: 20×50 terrestrial template built over the E223b `wlt_t_wterr_f()` params with its own
biome factory (alpha 100 hue 7, beta 200 hue 9 with sub blocks 201/202, ores 300/301 and grass mod
300, coreB 400 hue 11, atmoB 500 hue 13).

| Input | Expected | Blood actual | Method |
|---|---|---|---|
| core (3,2) | fg 65535, bg 400, hue 11, liquid 2 level 1.0 pressure 13.0 source false | matches | fill assert vs hand rule |
| subsurface (3,15) | fg 65535, bg 201, bg_mod 300, bg_mod_hue 9, bg_hue 0, biome 6 | matches | fill assert |
| surface (3,25) | fg/bg 100, hue 7, no mod | matches | fill assert |
| atmosphere (3,42) | fg/bg 65535, no liquid | matches | fill assert |
| subsurface (3,10) | bg 201 + mod 300, no liquid (above core layer) | matches | boundary |
| enclose=false core (3,2) | fg/bg 65535, liquid 2 level 1.0 pressure 13.0 source true | matches | endless branch |
| open ocean (3,9) | source true, pressure 6.0 | matches | boundary |
| mods disabled for 201 | bg_mod stays 65535, hue 0 | matches | `p3t_mat_db_disable_mods` |
| `-1` x set/get | reads back (19,3); `p3t_chunk_index(19,3)=115` | matches | wrap |
| sector (0,1) unloaded | default tile until loaded, invalid sector ignored | matches | grid ops |
| `floatToByte(1.0)` | 255 | 255 | RenderTile |
| quads 3×2 surface | 12 (6 background then 6 foreground), uv (16,0)-(32,16), color bg/fg | matches | buffer |
| fg occludes | 6 quads, all foreground | matches | buffer |
| material missing | 0 quads → no tape batch | matches | buffer + tape |
| render chunk (0,1) | equals same rect buffer, 432 quads, first = (0,16) bg 201 | matches | chunk rect |
| transform (4,25)→(10,20), scale 8 | (7,27)→(34,36); (5,26) at scale 16 → (16,16) | matches | matrix apply |
| tape | 1 batch, source `RD_TAPE_BUFFER`, 12 prims, texture id 9 128×64 | matches | tape read |

## 4. Commands (probe, lock wrapper, compiler 0.0.28)

Probe: `/tmp/midori/p3a1/probe/` (`probe.blood` = `main.blood` + impl + tests, `package.blood`,
`pkg/`, `vendor/` copied from the p1a4 probe; `main.blood` SHA-256
`d2b8f163af77482f5641b82ff37a025a70d39ce45486516e8211ebfc083a957c`).

```bash
cd /tmp/midori/p3a1/probe
bash /c/Users/freska/.capy/artifacts/captain-midori/scripts/blood-run.sh \
  "/d/Projects/BloodStarBound/.blood-0.0.28/bin/blood.exe" check probe.blood
bash /c/Users/freska/.capy/artifacts/captain-midori/scripts/blood-run.sh \
  "/d/Projects/BloodStarBound/.blood-0.0.28/bin/blood.exe" test --engine native probe.blood -k 'bloodbound.P3a1'
```

| Gate | Result |
|---|---|
| `blood check probe.blood` | `ok: check` (exit 0) |
| Targeted `-k 'bloodbound.P3a1'` | `ok listed=0 picked=5 executed=5 passed=5 failed=0 skipped=0 refused=0` |
| Collision scan `grep -cE "p3t_\|P3t" main.blood` | 0 |
| `bun scripts/check-comments.mjs <parts>` | 0 findings (exit 0) |
| `bun scripts/playable.mjs parts <impl> <tests>` | `ok` both (exit 0) |
| Full suite / lint / release build | not run (optional for a draft) |

## 5. Deferred / injected / divergences

- **Injected**: material render profiles and tile crops (`P3tAtlas`: texture, crop rect, occludes);
  layer colours; material `supportsMods` table (`P3tMatDb.mods_off`).
- **Deferred**: tile damage (`fg_dmg_*`/`bg_dmg_*` stay Protected/0), liquid render quad, lighting,
  texture-group atlas upload, neighbour piece matching / `determineMatchingPieces`, chunk cache
  hash and TTL, biome mod list beyond the four grass mods, `RenderTile` client prediction.
- **Divergence**: layer order is fixed background then foreground (original z-orders by
  `QuadZLevel`); E223b `WLT_NO_MOD_ID` (0) is mapped to tile `NoModId` (65535) because E223b keeps
  the block-info sentinel at 0 while `ServerTile` uses 65535; `p3t_grid_tile` returns the default
  tile for unloaded sectors instead of asserting.
- Not modelled: `StarTileEntity`/plant and player control (P3b-1), terrain generation (P3a-2).

## 6. Next step

- ORC: append `impl1.blood` + `tests1.blood` to `main.blood` after the E223b block; check + full
  suite + release build. No manifest or C-source change is required.
- P3a-2 (terrain generation) can write its sector chunks through `p3t_grid_load_chunk` and reuse
  `p3t_terrain_buffer`/`p3t_render_rect` unchanged.
