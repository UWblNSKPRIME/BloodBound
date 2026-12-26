# E196/M04b1 — OrderedMapWrapper (StarOrderedMap.hpp) + mapMerge/mapsEqual (StarAlgorithm.hpp:112-141)

Originals read in full: `core/StarOrderedMap.hpp` (658 lines); helpers `core/StarAlgorithm.hpp:112-141` (`mapMerge`, `mapsEqual`), `core/StarOutputProxy.hpp` (outputAny -> raw `operator<<` text for String keys/values).

## Data model

- `OrderedMapWrapper<Map, Key, Value, Allocator, MapArgs...>`: `m_map` lookup + `m_order` linked list of `pair<Key const, Value>`. Iteration, `keyAt`/`valueAt`/`indexOf`, `first*`, `takeFirst`, `toFront`/`toBack`, `insert(pos,v)` and both `sort` variants all follow `m_order`, while `size()`/`contains`/`find` use `m_map`. Model: `OmapM{entries: Vec<(str,str)>}` — insertion order vector is the single source of truth; template parameters fixed to `Key=str, Value=str`.
- Upstream bugs / quirks preserved or documented:
  - `pairs()` (StarOrderedMap.hpp:214-218) appends `p.second` (the value) into `List<pair<key_type,mapped_type>>`; model `omap_pairs` returns real `(key, value)` pairs.
  - `take()` (397-409) does `m_map.erase(i)` and then `m_order.erase(i->second)` on the erased map iterator (use-after-erase UB); model removes and returns the value.
  - `first()` (551-556) reuses the `takeFirst()` empty-map message `"OrderedMap::takeFirst() called on empty OrderedMap"`; model keeps that exact text for both.
  - `removeFirst()` = `erase(begin())` has no empty check (UB on empty list); model leaves an empty map unchanged.
  - `firstKey()`/`firstValue()` dereference `begin()` without check; not modelled (precondition: non-empty).
  - `erase(iterator)` takes a valid iterator; `omap_erase_at` leaves out-of-range indices unchanged.
  - `take(key)` missing and `get`/`keyOf`/`keyAt`/`valueAt`/`toBack`/`toFront` missing throw `MapException` with the verbatim texts below.
- `omap_str_lt`: `std::string::operator<` is byte lexicographic on `unsigned char` values; implemented over `bytes_of_str`.

## Functions (prefix omap_)

- `omap_from(pairs)`: range/initializer_list/copy ctor and `operator=`: `insert` each pair in order; duplicates keep first position and first value (insert does not overwrite).
- `omap_get(m,k) -> (value, err)`: err `"Key '{k}' not found in OrderedMap::get()"`. `omap_value(m,k,d)`: returns `d` (default `""`) when missing. `omap_maybe -> Option<str>`. `omap_contains`, `omap_size`, `omap_empty`, `omap_index_of -> Option<u64>`.
- `omap_default_insert(m,k) -> (state, value)`: `operator[]` — missing key default-inserts `(k, "")` at back and returns the stored value; existing key returns its value unchanged.
- `omap_keys`, `omap_values`, `omap_pairs` (order). `omap_key_of -> (key, err)` first matching value in order, err `"Value '{v}' not found in OrderedMap::keyOf()"`; `omap_keys_of -> Vec<str>` all matching keys.
- `omap_insert(m,k,v) -> (state, inserted)`: new key appended at back (true); existing key returns `(unchanged, false)` keeping order and value. `omap_insert_front`: same but new key at front.
- `omap_add(m,k,v) -> (state, err)`: duplicate -> `"Entry with key '{k}' already present."`.
- `omap_set(m,k,v) -> state`: existing key updates value in place (order kept), missing appends (StarOrderedMap.hpp:367-375).
- `omap_merge(m, other, overwrite) -> (state, noCommonKeys)`: `mapMerge` — for each pair of `other` in order: missing key inserted at back; existing key sets `noCommonKeys=false` and, only if `overwrite`, replaces the value in place (order untouched).
- `omap_remove(m,k) -> (state, bool)`; `omap_erase_key -> (state, 1/0)`; `omap_erase_at(ix)`; `omap_take -> (state, Option<str>, err)` err `"Key '{k}' not found in OrderedMap::take()"`; `omap_maybe_take -> (state, Option<(str,str)>)`.
- `omap_take_first -> (state, Option<(str,str)>, err)` err `"OrderedMap::takeFirst() called on empty OrderedMap"`; `omap_first -> (Option<(str,str)>, err)` same error text; `omap_remove_first -> state`.
- `omap_key_at(m,i) -> (key, err)` err `"index {i} out of range in OrderedMap::at()"`; `omap_value_at(m,i) -> (value, err)` err `"index {i} out of range in OrderedMap::valueAt()"`. `i < 0` is out of range (upstream size_t wraps).
- `omap_insert_at(m,pos,k,v) -> state`: `insert(pos, v)` where `pos` is the index of the element to insert before (`len`/negative = end). New key inserted at `pos`. Existing key: value replaced, node spliced before `pos`; if `ix == pos` the splice is a no-op (position kept); computed as `at = ix < pos ? pos-1 : pos` after removing the old node — verified with 6 cases.
- `omap_to_back(m,k) -> (state, err)` err `"Key not found in OrderedMap::toBack('{k}')"`; `omap_to_front` err `"Key not found in OrderedMap::toFront('{k}')"`. `omap_clear`.
- `omap_sort_by_key` / `omap_sort_by_value`: `std::list::sort` is stable; manual stable insertion sort with strict `<` on key / value; equal elements keep relative order (test: `b=2,a=1,c=1` by value -> `a,c,b`).
- `omap_eq(a,b)`: `operator==` = `mapsEqual`: equal size and every key of `a` exists in `b` with equal value; order-independent (test compares `a=1,b=2` with `b=2,a=1`).

Gate: 259/259 native, check ok, build ok, audit 41 names 0 unref.
