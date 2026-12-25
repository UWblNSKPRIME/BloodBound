# M04y — FlatHashTable/Map/Set model (E141)

Source: `OpenStarbound/source/core/StarFlatHashTable.hpp` (555 lines),
read in full before porting. `StarFlatHashMap.hpp` / `StarFlatHashSet.hpp`
are thin wrappers over the table and are modelled by `FhMapSI`/`FhSetS`.

## Model

`FhTable { buckets: Vec<FhBucket>, filled }` mirrors the original buckets:
each bucket carries a state (0 empty / 1 end / 2 filled) plus its hash word.
The usable capacity is `buckets.len() - 1` (last bucket is the End sentinel),
`hashBucket(h) = h & (size-2)`, `bucketError(cur,tgt) = hashBucket(cur-tgt)`.
Keys are `str`, values `i64`; the hash is the port xxHash64 of the key bytes.
Iterators are bucket indices (-1 = end); iteration scans non-empty buckets.

## Ported surface

- Bucket states (:12-14,:173-218): `fh_empty_bucket`, `fh_end_bucket`,
  `fh_filled_bucket`, `fh_is_empty`/`fh_is_end`/`fh_is_filled`.
- Capacity (:99-100,:516-552): `fh_check_capacity` grows from `MinCapacity 8`,
  doubling while `(filled+add)/newSize > 0.7`, allocates `newSize+1` with an
  End bucket, re-inserts everything. `fh_reserve` (:451-455).
- `fh_insert` (:342-380): grows at fill > 0.7, Robin Hood displacement — when
  the incoming error exceeds the occupant error, swap value+hash and continue
  with the displaced entry target; returns (table, index, inserted).
- `fh_find` (:423-449): stops at end when `findError > entryError` or on an
  empty bucket. `fh_get`/`fh_contains` are the wrapper forms.
- `fh_erase_at`/`fh_erase_key` (:382-409): backward-shift — fill the hole from
  following entries with error > 0, empty the tail, decrement filled.
- `fh_clear` (:332-340) empties all but the End bucket; `fh_begin`/`fh_end`/
  `fh_next` scan iterators (:300-320,:492-504); `fh_keys_in_order`/
  `fh_values_in_order` materialise iteration.
- `fh_table_eq`/`fh_table_ne` (:462-484): note the original compares in
  bucket order, so equality is order-dependent — preserved.
- Wrappers: `FhMapSI` (`fhm_insert/get/contains/erase/size/keys/values`) and
  `FhSetS` (`fhs_insert/contains/erase`) over the shared table.

## Tests

`bloodbound.E141 flathash model`: empty-table reads, insert + duplicate
rejection (value unchanged), growth across 8 entries with all keys readable,
erase with backward-shift keeping neighbours findable, clear, reserve(100)
capacity, map/set wrapper round-trips, and order-dependent table equality.

Gate at commit: 204/204 tests, check ok, release build ok, 55 block fns
with no unreferenced priv helpers.
