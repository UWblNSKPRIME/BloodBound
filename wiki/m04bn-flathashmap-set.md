# E182 / M04bn — FlatHashMap + FlatHashSet surfaces

Originals read in full: core/StarFlatHashMap.hpp (543 lines) + core/StarFlatHashSet.hpp (495 lines).

## New model (fhmap_*, fhset_*)

E141 already ported the FlatHashTable core (fh_* at main.blood:36346: buckets, Robin-Hood probe, grow/reserve, erase-shift) plus the thinnest fhm_insert/get/contains/erase/size/keys/values and fhs_insert/contains/erase wrappers (main.blood:36496-36513). This block adds the remaining standard-container surface of both wrappers, following their delegation exactly:

- Values: FhMapFull / FhSetFull wrap the fh table (string keys, i64 values; set values are dummy 0 like the E141 fhs_* model).
- Ctors: fhmap_new/fhset_new (empty), fhmap_with_buckets/fhset_with_buckets(n) = reserve(n) on empty.
- Accessors: size/empty (delegates), reserve (delegates), clear (delegates).
- insert: (map, bucket-index, inserted?) triples from fh_insert; duplicate keys do not overwrite; the hint variants ignore the hint exactly like the originals (FlatHashMap::insert(const_iterator,...) forwards to plain insert, hpp:398-406; Set hpp:383-390); emplace = insert.
- Range insert: reserve(size + distance) first, then insert in order (hpp Map:408-414, Set:392-398).
- Assignment: copy-assign = clear + reserve(other.size()) + reinsert in iteration (bucket) order (Map hpp:318-324, Set hpp:304-310); init-assign = clear + range insert (Map hpp:333-337, Set hpp:319-323). fhmap_assign_from / fhset_assign_from / *_assign_init.
- at(): missing key -> ("no such key in FlatHashMap", false) (Map hpp:454-467 verbatim std::out_of_range text).
- operator[]: fhmap_bracket returns the existing value or default-inserts 0 and returns it (Map hpp:470-483).
- count/find; erase-by-key returns 0/1 (Map hpp:444-451 / Set hpp:428-435 find-then-erase); erase-by-iterator returns fh_next of the post-erase table at the returned index (fh_erase_at semantics).
- equal_range: found -> (find, next(find)); missing -> (end, end) (Map hpp:504-525 / Set hpp:456-477).
- Iterators as bucket indices: begin/end/next via fh_begin/fh_end/fh_next (-1 = end); fhmap_iter_value reads filled buckets (key, value, ok); fhset_iter_value projects (key, ok).
- Equality delegates to fh_table_eq/fh_table_ne (size + per-bucket key/value equality in bucket order).

Note: fhmap_set values use the E141 dummy-0 convention (the table stores i64 values; a set's value is never read).

Gate: blood test 245/245 (E182 single test covers empty/size, insert + duplicate-no-overwrite, at hit/miss verbatim text, bracket existing/default-insert, count/find hit/miss, equal_range found/missing, erase-iter, erase-key 1/0, eq/ne, range insert with dup key keeping first value, assign-from (content equal, bucket layout not asserted), assign-init, hint-ignored insert, emplace, with-buckets+reserve, clear, begin/iter-value/end sentinel; same surface for the set: insert dedup, equal_range, erase-key, range/assign/assign-init, hint, emplace, buckets/reserve, clear, begin/iter-value, keys, eq/ne, erase-iter). blood check/build ok.