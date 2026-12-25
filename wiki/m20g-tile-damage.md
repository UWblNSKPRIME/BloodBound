# E81 M20g: TileDamage family

## Sources read (original)
- `OpenStarbound/source/game/StarTileDamage.hpp` (154 lines) — TileDamageType enum (18-33), TileDamage (38-48), TileDamageParameters (50-77), TileDamageStatus (79-110), EntityTileDamageStatus (112-135).
- `StarTileDamage.cpp` (331 lines) — tileAreaBrush 9-33, type names 35-43, isPenetrating 45-47, TileDamage wire 54-66, parameters ctor/accessors/sum/toJson/wire 68-164, status lifecycle 166-253, entity status 255-329.

## Ported
- `TileDamageType` tags Protected=0, Plantish=1, Blockish=2, Beamish=3, Explosive=4, Fire=5, Tilling=6 with the EnumMap names (`tdt_name`/`tdt_from_name`); `tdt_is_penetrating` = Explosive only (cpp:45-47).
- `TileDamage` wire: type u8 + amount f32be + harvestLevel u32be (9 bytes) — `td_write`/`td_read`.
- `TileDamageParameters` as `TileDmgParams`: factors as parallel (type,f32) vectors; wire = VLQ count + (u8,f32be) pairs, recovery f32be, requiredHarvestLevel u32be, maximumEffectTime f32be, totalHealth f32be (cpp:148-164). `tdp_damage_done` = factor*amount with missing factor = 0.
- `tdp_sum` (cpp:110-134): recovery/totalHealth add, harvestLevel/maximumEffectTime take max, shared factor = harmonic `H / (Ha/fa + Hb/fb)`; unshared factors pass through.
- `TileDamageStatus` as `TileDmgStatus`: reset/damage/recover lifecycle (cpp:166-207) incl. healthy/dead recover no-op and the <=0 reset to pct=0/factor=0/type=Protected; effect percentage = clamp(factor,0,1)*pct derived on read (cpp:251-253). Wire: pct f32be, factor f32be, harvested bool, source Vec2F (2x f32be), type u8 (18 bytes).
- Accessors `tds_healthy/damaged/protected/dead` (cpp:209-227).

## Deferred / model divergences
- `tileAreaBrush` (cpp:9-33) not ported here.
- The JSON config ctor and `toJson` (cpp:71-88, 136-146) not ported; parameters are built as values.
- `tdp_sum` union order is first-seen (a keys, then b keys) instead of std::map ascending;
  values are identical, only factor iteration order on the wire differs.
- `tdp_sum` with a zero factor on one side: the original harmonic form divides by zero
  (inf side) — the port falls back to the present side factor (documented in code).
- `EntityTileDamageStatus` (NetElementGroup over floats at base 0.001) not ported here;
  the group/interp machinery it needs already exists (M22f-l).

## Test
`test "E81 TileDamage family"` — type names + penetrating, TileDamage 9-byte round-trip,
parameters wire round-trip, damageDone, sum (harmonic 1/3 for the shared key,
pass-through 2.0 for the unshared), status lifecycle (delta 0.125, harvest flag,
effect clamp, recovery to 0.115, dead no-op), status wire round-trip (18 bytes).

Gate: 144/144 tests, `blood check`, release build, priv-fn audit 0 unreferenced.
