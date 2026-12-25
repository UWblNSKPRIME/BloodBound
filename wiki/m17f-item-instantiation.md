# M17f Item instantiation pipeline + cache (E53)

Source: game/StarItemDatabase.cpp:196-250 (itemConfig/itemShared/item/itemFile), :456-511 (createItem dispatch), :513-555 (tryCreateItem + perfectlygenericitem fallback); ItemDatabase.hpp:187-190 (ItemCacheEntry tuple).

## Ported (pure value pipeline over M17 SDesc/SItem)
- idb_instantiate(db, d, assets, custom, directory, outcomes, rebuild): perfectlygenericitem+genericItemStorage unwrap (cpp:518-519) -> itemConfig merge via item_config_build (assets merged with custom, cpp:200-204) + injected builder outcome (E35/M17d) -> dispatch by item type tag (cpp:456-511) -> setCount with normal clamp (item_set_count, overfill=false, cpp:521).
- CurrencyItem (tag 4) ignores parameters like the original ctor (format params = "{}"); unknown tag/name -> fallback.
- idb_pgi_fallback (cpp:537-549): perfectlygenericitem with {genericItemStorage = descriptor JSON minus count, shortdescription = original name, description = "Reinstall the parent mod to return this item to normal"}, count preserved. Missing perfectlygenericitem in db -> None (original throws).
- Rebuild outcome injected: Option<SDesc> callback replacement retried once via idb_instantiate_inner (cpp:524-534); without outcome the fallback path runs.
- Item cache: ItemCacheE{name,params,level Option<f64>,seed Option<u64>,item} keyed like tuple<ItemDescriptor, Maybe<float>, Maybe<uint64_t>> (descriptor = canonical name+params, count excluded); idb_cache_find/put (update-in-place on key hit).

## Deferred (documented)
Concrete Item subclasses and their script/Lua initialization, Rebuilder on-disk storage, HashTtlCache TTL eviction (plain Vec here), itemShared seed-from-built-parameters adjustment (cpp:238) beyond the injected outcome, filesystem scan (scanItems/addItemSet), aging.

## Test
"M17f item instantiation": stone instantiate (name/count/params), count clamp 5000->999, unknown name -> perfectlygenericitem fallback with shortdescription=ghostitem and genericItemStorage present, perfectlygenericitem unwrap to inner stone with outer count preserved, cache put/find hit + different-seed miss + None-level miss.

Filesystem scan + synthetic registration ported in M17g (wiki/m17g-asset-scan.md).
