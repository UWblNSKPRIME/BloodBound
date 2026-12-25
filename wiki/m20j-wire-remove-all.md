# E87 M20b-tail: removeNodeConnection removes ALL occurrences

## Sources read (original)
- `OpenStarbound/source/game/StarObject.cpp` — Object::removeNodeConnection 846-857 (calls `list.remove(nodeConnection)` on the node connection list).
- `OpenStarbound/source/core/StarList.hpp` — ListMixin::remove 543-555: erases EVERY element equal to e, returns the count removed.
- `OpenStarbound/source/game/StarWireProcessor.cpp` — loadNetwork doLoad 104-117 (drop-on-failure per connection).

## Ported
- `wire_remove_conn_all(row, target) -> (new_row, removed_count)`: filters out every occurrence of target (List::remove semantics).
- `wire_do_load` now uses the all-occurrences form for both inbound and outbound drops; the per-attempt dropped records (`dropped_from`/`dropped_to`) are still appended per failed connection, matching the original iteration.
- `wire_remove_conn` (first occurrence only) is kept for compatibility but no longer used by loadNetwork.

## Notes
- M20b deferred note "removeNodeConnection multi-occurrence semantics beyond first" is closed: the original removes all occurrences on the first failed attempt.

## Test
`test "E87 wire remove all occurrences"` — helper removes 3 of 5 (count returned), no-match is identity; loadNetwork integration: row [99,1,99] with dead 99 ends as [1] with 2 dropped records.

Gate: 150/150 tests, `blood check`, release build, priv-fn audit 0 unreferenced.
