# E84 M20g-tail: TileDamageParameters JSON ctor/toJson

## Sources read (original)
- `OpenStarbound/source/game/StarTileDamage.cpp` — JSON ctor 71-88; toJson 136-146.

## Ported
- `tdp_from_json(cfg, health_override, harvest_override)` (cpp:71-88): damageFactors object entries mapped by enum name (`tdt_from_name`); damageRecovery required; harvestLevel default 1; maximumEffectTime default 1.5; totalHealth default 1.0; overrides replace health/harvest when present.
- `tdp_to_json` (cpp:136-146): damageFactors (enum names as keys), damageRecovery, requiredHarvestLevel, maximumEffectTime, totalHealth.

## Deferred / model divergences
- Asset-path string configs (cpp:72-73) are injected already-resolved by the caller.
- Missing damageFactors/damageRecovery: original throws (getObject/getFloat); port yields empty/0.
- Unknown damage-factor names: original throws via EnumMap::getLeft; port skips the entry.
- Name asymmetry preserved: ctor reads `harvestLevel`, toJson writes `requiredHarvestLevel` (cpp:79 vs 142) — a round-trip therefore lands on the default 1. Tested.

## Test
`test "E84 TileDamageParameters JSON"` — full config, defaults, overrides, unknown-name skip, toJson->from_json round-trip incl. the harvestLevel asymmetry.

Gate: 147/147 tests, `blood check`, release build, priv-fn audit 0 unreferenced.
