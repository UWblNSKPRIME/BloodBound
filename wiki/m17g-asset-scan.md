# M17g Asset scan + synthetic items (E54)

Sources: game/StarItemDatabase.cpp:576-601 (addItemSet), :603-637 (addObjectDropItem), :639-674 (scanItems table), :687-699 (scanRecipes), :701-748 (addBlueprints), :750-783 (addCodexes).

## Ported (filesystem injected as ItemFileE{file,config} pairs)
- idb_itemset_table(): verbatim (type, extension) list from scanItems - item/liqitem/matitem/miningtool/flashlight/wiretool/beamaxe/tillingtool/painttool/harvestingtool/head/chest/legs/back/currency/consumable/blueprint/inspectiontool/instrument/thrownitem/unlock/activeitem/augment (tags per M17b item-type name table; ObjectItem/Codex have no extension scan in the original).
- idb_add_item_set: entries via idb_entry_from_config (itemName required etc.); any failure or duplicate name rejects the whole set with None (original throws ItemException).
- idb_scan_recipes: parse each file with idb_parse_recipe; failures skipped (original logs error, cpp:695-696), successes appended in order.
- idb_add_object_drop_item: ObjectItem entry from object config (objectName required, duplicate -> None); customConfig injections modelled (inventoryIcon default, itemName forced, tooltipKind="object", printable from presence of price, scripts removed) - the merged config itself is computed but the catalog entry only keeps name/friendly/tags/file (M17b ItemDataE shape), documented.
- idb_add_blueprints: "<output>-recipe" Blueprint entries (tag 17) from /blueprint.config templates with <item> replaced by the output item friendlyName; existing names skipped; missing base item/friendly -> skip (original itemShared would throw -> logged, cpp:744-746). Rarity name + price injected (from instantiated item in original); inventoryIcon injection computed via conf but not stored (same catalog-shape limitation).
- idb_add_codexes: "<id>-codex" Codex entries (tag 18) skipping name clashes (original warns, cpp:757-759); defaultItemConfig merge computed (not stored, catalog-shape limitation).
- Helpers: idb_asset_dir/idb_asset_base path splits, str_replace_all global replace.

## Test
"M17g asset scan and synthetic items": table len 23 + first/last, path split, set add + duplicate-set rejection, recipes valid+broken (1 kept), object drop (type 3, friendly, duplicate None), blueprint synthetic (has + type 17) + idempotent second call, codex synthetic (has + type 18), str_replace_all.

Aging scripts data now consumed by M17h (wiki/m17h-aging-augment.md).
