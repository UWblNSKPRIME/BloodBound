# M17b - ItemDatabase catalog + recipes subset

Sources: `OpenStarbound/source/game/StarItemDatabase.hpp/.cpp`, `StarItemRecipe.hpp`.

## ItemType map
Enum order Generic=0..AugmentItem (cpp enum has 26 entries incl. GrapplingHook; the cpp `ItemTypeNames` name table has 25 entries and no grapplinghook). This port follows the NAME TABLE (authoritative for string round-trips): `item_type_name`/ `item_type_tag` cover generic, liquid, material, object, currency, miningtool, flashlight, wiretool, beamminingtool, harvestingtool, tillingtool, paintingbeamtool, headarmor, chestarmor, legsarmor, backarmor, consumable, blueprint, codex, inspectiontool, instrument, thrownitem, unlockitem, activeitem, augmentitem. Unknown -> -1 / "".

## Catalog (ItemData)
- `ItemDataE{typ,name,friendly,tags,file,curr_type,curr_value}` + `idb_add`: duplicate name rejected with None (cpp throws in addItemSet).
- `idb_entry_from_config(typ,cfg,file)`: itemName required/nonempty, shortdescription -> friendly, itemTags string list, currencyType/currencyValue read for CurrencyItem folding.
- Queries: has/type/isType/friendly/tags/file/allNames - None when missing (cpp itemData throws).

## Recipes
- `Recipe{inputs,output,curr_ins,groups,duration,match_params}`. Counts stored as f64 in ScDef.val to reuse the count-map shape; u64 via to_u64().
- `idb_parse_recipe`: currencyInputs object folded in first; each input that is a CurrencyItem in the db folds currencyValue*count into currencyInputs and is REMOVED from inputs (cpp parseRecipe). Duration default 0 (cpp reads /items/defaultParameters.config:defaultCraftDuration - deferred, asset-dependent). matchInputParameters default false.
- Descriptor specs: string "name count", or object {item/name, count, parameters}. Parameters kept as the canonical "{}" key (M17 convention) - `idb_desc_from_json`.
- `idb_normalize_bag`: count==0 skipped; always adds (name,{}) key; adds (name,params) key when params != {}. Mirrors cpp normalizeBag dual-key insertion.
- `idb_get_count`: exact uses descriptor as-is, non-exact uses (name,{},1).
- `idb_can_make`: every currencyInput and input covered (matchInputParameters switches singular vs name-only keys).
- `idb_max_craftable`: min over inputs/currencies of available/needed; 0 when an input key is absent or a currency is 0.
- `idb_recipes_from_subset`: allowed-types gate - pass when allowed empty, recipe groups empty, or intersection non-empty.
- `idb_precise_recipe`: among craftable recipes in the group, the one whose inputs cover EVERY bag item type, with largest total input count. Empty bag trivially matches all.
- `idb_recipe_eq`: structural equality over inputs/output/currencies/groups/duration/match_params.
- guiFilterString: lowercase(name+friendly+description) with separators removed (spaces, comma, dot, ?, *, backslash, slash, pipe, tab).

## Deferred (documented)
- Item instantiation, builder Lua scripts, item cache, aging - no Lua engine/assets in this port.
- scanItems/addItemSet filesystem scanning, object/codex/blueprint synthetic items - catalog built from explicit configs here.
- outputRarity: needs an instantiated item; left unset (0).
- Descriptor parameters beyond the {} key: M17 stores params as a stable string key; object-form parameters other than presence are not re-encoded.

## Tests
stone material entry (tags rock, friendly Stone, file path); duplicate rejected; itemTypeName/tag round-trip + unknown; pixel currency entry; recipe parse folds 3 pixels x5 + explicit 10 = 25, stone input kept, duration 1.5, group plumbing; hasRecipeToMake + recipesForOutput; normalizeBag count; canMake false at 20, true at 25; maxCraftable 1; subset filters by allowed type; precise recipe found for group plumbing, None for unknown group; gui filter; sc_stat_positive coverage.

Instantiation pipeline + cache ported in M17f (wiki/m17f-item-instantiation.md); concrete Item subclasses/script init/Rebuilder storage/filesystem scan remain deferred.
