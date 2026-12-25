# E83 M20i: ClientTile + PredictedTile

## Sources read (original)
- `OpenStarbound/source/game/StarWorldTiles.hpp` — WorldTile fields 14-57; ClientTile 93-105; PredictedTile 133-161 (apply template 149-160); WorldTile ctor 199-214; ClientTile ctor/assignment 282-297.
- `StarWorldTiles.cpp` — PredictedTile::operator bool 135-149.
- `StarWorldClient.cpp` — tileGetterFunction apply+liquid merge 2071-2083; collision init predicted override 72-80; liquid packet removes predicted entry 1099-1101; tile-damage packet writes damage status into ClientTile 1034-1038.

## Ported
- `ClientTile` as `ClientTile`: WorldTile material/biome/dungeon/collision fields, two TileDamageStatus kept as (pct,factor) f32 pairs (the E81 status itself stays the wire type), background/foregroundLightTransparent (default true), liquid as (id, f32 level), gravity f32. No wire codec exists in the original for ClientTile — it is runtime state.
- `ct_default` mirrors the ctor chain: NullMaterialId (65534) materials, NoMod (65535) mods, Null collision (0), NoDungeon (65535), light-transparent true, gravity 0.
- `stv_to_ct`: ServerTile -> ClientTile field carry (liquid id/level from LiquidStore); rootSource and objectCollision dropped (never on ClientTile); damage starts reset.
- `nt_to_ct`: NetTile material apply onto a base ClientTile keeping its damage/gravity/light-transparency (how WorldClient writes received NetTiles).
- `PredTile` (PredictedTile): time i64 plus Option fields for all ten material slots, Option<(u8,f32)> liquid, Option<u8> collision. `pt_present` = operator bool (cpp:135-149).
- `pt_apply` = the apply template (hpp:149-160) in original order; note color variants are deliberately NOT applied by the original template — preserved and tested.
- `pt_apply_liquid` = the getter merge (WorldClient.cpp:2075-2082): same liquid id adds levels, different id replaces.

## Deferred / model divergences
- No DataStream codec for ClientTile/PredictedTile (none in original).
- m_predictedTiles HashMap<Vec2I, PredictedTile> itself (timeout eviction, packet removals) stays with WorldClient; the per-tile value semantics are ported here.
- TileDamageStatus inside ClientTile modelled as (pct, factor) pairs instead of the full E81 struct in this struct literal.

## Test
`test "E83 ClientTile+PredictedTile"` — defaults, ServerTile->ClientTile carry, NetTile apply preserving damage/gravity, predicted presence/apply (variant passthrough), liquid merge same/different id.

Gate: 146/146 tests, `blood check`, release build, priv-fn audit 0 unreferenced.
