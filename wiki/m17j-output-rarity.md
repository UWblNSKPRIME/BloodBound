# E91 M17j: outputRarity + guiFilterString in recipes

## Sources read (original)
- `OpenStarbound/source/game/StarItemDatabase.cpp` — parseRecipe rarity/filter block 374-377, makeRecipe 563-574 (itemShared(output) -> outputRarity + guiFilterString), guiFilterString 117-119: `(item->name() + friendlyName() + description()).toLower().splitAny(" ,.?*\+/|\t").join("")`.
- `OpenStarbound/source/game/StarGameTypes.hpp` — Rarity enum 87-93 (Common, Uncommon, Rare, Legendary, Essential).
- `OpenStarbound/source/game/StarGameTypes.cpp` — RarityNames 52-58.
- `OpenStarbound/source/game/StarItem.cpp` — rarity read in ctor:22 (`RarityNames.getLeft(instanceValue("rarity").toString())`), setRarity 227-229.
- `OpenStarbound/source/core/StarString.cpp` — splitAny 343-360 (separator chars dropped, empty tokens omitted).

## Ported
- `rarity_from_name` / `rarity_name`: exact enum/name mapping; unknown name -> Common (EnumMap throws in original; documented divergence).
- `ItemDataE` gained `rarity: i64` + `description: str`, read from the assets config in `idb_entry_from_config`, the object-synthetic entry, blueprint entries (rarity_name param + template description) and codex entries (merged defaultItemConfig + codex config).
- `Recipe` gained `output_rarity: i64` + `gui_filter: str`, filled by `idb_recipe_output_fields(db, output)` in both `idb_parse_recipe` and new `idb_make_recipe(inputs, output, duration, groups, db)`; unknown output item -> (0, "") (original leaves fields unset when itemShared returns null).
- `idb_gui_filter`/`idb_strip_filter` (pre-existing) reused: lowercases the concatenation and drops the splitAny separator set.

## Notes
- M17b deferred note "outputRarity: needs an instantiated item; left unset (0)" and the stale main.blood comment "rarity/filter skipped" are closed: rarity now comes from the registered assets config, which is exactly the `instanceValue("rarity")` the Item ctor reads before Lua builders run.
- Full builder-script rarity overrides (E35 outcomes) can still differ; parseRecipe uses itemShared on the built item, the port uses the entry rarity (documented).

## Test
`test "E91 outputRarity and guiFilter"` — rarity name/code round-trips for all five values + unknown->common, gui filter punctuation stripping, makeRecipe rare output (2, "ironswordironswordafineblade"), unknown output defaults, parseRecipe integration.

Gate: 154/154 tests, `blood check`, release build, priv-fn audit 0 unreferenced.
