# M04w — SpatialHash2D model (E139)

Source: `OpenStarbound/source/core/StarSpatialHash2d.hpp` (335 lines),
read in full before porting.

## Model

`ShMap` keeps the original dual structure: an entry map (insertion-ordered
list of `ShEntry { key, value, rects }`) plus a sector map of sector
coordinate -> entry-index sets. Keys are `str`, values `i64`, rects are the
existing `RectD`; the sector size is a plain `f64`. Sector membership is
managed exactly like the original: `getSectors` is the half-open range
[floor(min/ss), ceil(max/ss)) per axis, null rects are skipped by
add/remove/query, and empty sector sets are erased.

## Ported surface

- Map reads: `sh_size`, `sh_contains`, `sh_get` (None where the original
  throws), `sh_value` (default 0 when absent, :146-154), `sh_keys`,
  `sh_values` (:104-116).
- Set family: `sh_set_pos`/`sh_set_rect`/`sh_set_rects` and the value-forms
  `sh_set_pos_val`/`sh_set_rect_val`/`sh_set_rects_val`. All route through
  `sh_upsert`, mirroring `updateSpatial` (:325-332): remove old spatial
  registration, replace rects, re-add; the value-forms assign the value
  first (:249-255), the others keep the existing value.
- `sh_remove_key` (:257-267) returns `.Some(value)` / `.None` and rebuilds
  the entry list (indices shift; sector membership is removed first).
- `sh_set_sector_size` (:269-275) clears the sector map and re-adds every
  entry under the new size.
- Query: `sh_query_indices`/`sh_query_values` implement `forEach`
  (:177-221): walk sectors of each non-null query rect, collect entries
  whose any rect intersects the query, sort indices, skip adjacent
  duplicates — so an entry spanning sectors or matched by several query
  rects is reported exactly once. The original sorts raw pointers; here
  insertion indices give the same dedup.

## Tests

`bloodbound.E139 spatialhash2d model`: inserts at two sectors, near/far/big
queries, multi-rect queries, position overwrite moving an entry out of a
sector (value preserved), sector-size change to 3.0 reindexing, removal
returning Some/None, null-rect entry invisible to queries, and the
pos/rects value-forms.

Gate at commit: 202/202 tests, check ok, release build ok, 49 block fns
with no unreferenced priv helpers.
