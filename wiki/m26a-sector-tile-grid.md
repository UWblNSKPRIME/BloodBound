# M26a — P3a-1 sector tile grid, template fill and tile quads

Integrated 2027-01-01: `main.blood` 158 112–158 790. Draft `coord/reports/PLAN--midori-imp-p3a1--r1.md`; ORC report `PLAN--orc-p3a1--r1.md`.

- `P3tChunk` = 32×32 sector of the existing E79 `ServerTile`; `P3tGrid` load/unload/set/get over the `ws_sector_*` geometry with x-wrap; an unloaded sector reads the default tile.
- `p3t_fill_rect` / `p3t_fill_sector` fill every tile through `wlt_block_info` (per `StarWorldGeneration.cpp:783-840`: materials, variants, hue shifts by biome/module, mod filter, ocean liquid, automatic sector loading).
- Render: `p3t_terrain_buffer` emits the background layer first, then the foreground (foreground overrides and skips background), `p3t_render_chunk_buffer` at 16×16; `p3t_view_transform` (TilePixels 8); `p3t_render_rect` feeds an `RD_TAPE_BUFFER` batch into `RdRenderer`; `p3t_render_tile` maps `ServerTile` → `RenderTile`.
- 57 new names, 0 collisions; 5 test blocks `bloodbound.P3a1`.

## Deferred / Injected (from the draft)

Deferred: tile damage/light, liquid quads, texture-group atlas, neighbouring pieces, chunk hash cache.
Injected: `P3tAtlas` (crop + occludes), layer colours, `P3tMatDb supportsMods`.
Divergence: fixed layer order (no zLevel); `WLT_NO_MOD_ID` (0) maps to `NoModId` (65535).

## Gates (blood 0.0.28, `SDL_VIDEODRIVER=dummy`)

| Gate | Result |
|---|---|
| `blood check main.blood` | ok |
| targeted `bloodbound.P3a1` | 5/5 |
| full suite | 708/708 passed, failed=0 |
| `blood lint main.blood` | 0 `: error lint` |
| release build / preview | ok · `OK 102 sources` |
| check-comments | 0 findings |
