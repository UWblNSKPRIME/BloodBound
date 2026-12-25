# E80 M20f: NetTile + RenderTile wire codecs

## Sources read (original)
- `OpenStarbound/source/game/StarWorldTiles.cpp` — NetTile read 151-201, write 203-242; RenderTile read/write 244-284.
- `StarWorldTiles.hpp` struct layout (NetTile 110-130, RenderTile 166-195, ClientTile 93-105).
- Field widths and sentinel constants as in E79 (MaterialId u16, ModId u16, BiomeIndex u8, LiquidId u8, DungeonId u16).

## Ported
- `NetTile` value struct + `nt_write`/`nt_read` in the exact operator order (cpp:151-242):
  background then foreground; `EmptyMaterialId` (65535) serializes as a single u16be 0 with
  hue/variant/mod defaulted on read; `NoModId` (65535) serializes as a single u16be 0;
  collision/blockBiome/envBiome u8s; liquid id u8, level f32be only when liquid != EmptyLiquidId (0);
  dungeonId as VLQ-U.
- `RenderTile` value struct + `rt_write`/`rt_read`: fixed 20-byte form in the cpp:244-284 order
  (fg material, fg hue, fg mod, fg mod hue, fg variant, fg damage level, fg damage type,
  then bg fields, liquid id u8, liquid level u8). Damage type is stored as the raw
  `TileDamageType : u8` enum byte.
- Short/truncated input reads return `None` (the original throws on stream exhaustion).

## Deferred / model divergences
- `PredictedTile` (hpp:133-161) and `ClientTile` (hpp:93-105) not ported here.
- Tile-damage status semantics (damagePercentage etc.) stay with the damage module;
  only the wire bytes are modelled.

## Test
`test "E80 NetTile RenderTile wire"` — empty tile (11 bytes: two zero material ids,
two zero mod ids, collision/2 biomes/liquid id, 1-byte VLQ dungeon) round-trips;
full tile with a real mod and liquid level (22 bytes) round-trips with the NoMod
sentinel restored; truncated reads refused; RenderTile fixed 20-byte round-trip.

Gate: 143/143 tests, `blood check`, release build, priv-fn audit 0 unreferenced.
