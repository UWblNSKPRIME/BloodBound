# E128 M04l: OrderedMap + LruCache model

## Sources read (original)
- `OpenStarbound/source/core/StarOrderedMap.hpp:9-156` OrderedMapWrapper declaration: order list + key map, keys/values/pairs, contains/get/value/maybe/ptr, insert/insertFront/add/set/merge/remove/take/maybeTake, indexOf/keyAt/valueAt, takeFirst/removeFirst/first/firstKey/firstValue, insert-at-position (splice), toBack/toFront, sort/sortByKey/sortByValue.
- `OpenStarbound/source/core/StarOrderedMap.hpp:197-646` implementations, including the throw texts (Key not found in OrderedMap::get/take/toBack/toFront, index out of range...) and the pairs() bug at :214-219 which appends p.second (values) instead of pairs.
- `OpenStarbound/source/core/StarLruCache.hpp:62-144` LruCacheBase: maxSize clamped to at least 1, setMaxSize trims from front, ptr marks accessed (toBack), set refreshes existing to back, get trims to maxSize-1 BEFORE lookup then inserts/produces, removeWhere via eraseWhere, clear.

## Port
- Single concrete instantiation: str -> i64 over an order list (Vec<OmPair>), functional clone-on-write updates.
- `om_*` mirrors the wrapper surface (insert returns (map, inserted?) like pair<iterator,bool>; add/set/remove/take/maybeTake; toBack/toFront; insert_at with splice semantics; merge with overwrite flag returning clean=false when a key existed and was not overwritten; sort_by_key; key_of/keys_of).
- `om_pairs_values_bugcompat` reproduces the pairs() bug (returns values).
- `LruCacheS` + `lru_*` mirror LruCacheBase over the OrderedMap model: clamp-to-1, front-trim on setMaxSize, ptr-toBack on hit, get() trim-before-lookup (producer value passed in as data; make-on-miss is caller-side), remove_where modelled with an equality filter on values (the C++ predicate is a closure).
- C++ exceptions (MapException throws) are modelled as None/unchanged returns (documented in code).

## Test
`test "E128 ordered map lru cache"` - insert/dedup flags, set/add, keys/values/pairs-bug, index/key/value-at, toBack/toFront, takeFirst/take/maybeTake, merge both modes, insert-at, sort-by-key, remove, front-insert/first-value, keys_of, plus LRU clamp, get-trim-before-lookup, ptr refresh, setMaxSize trim, removeWhere, clear, remove.

Gate: 191/191 tests, blood check, release build, priv-fn audit 0 unreferenced.
