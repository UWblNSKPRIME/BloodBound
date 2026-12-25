# E86 M17f-tail: itemShared seed-from-built-parameters

## Sources read (original)
- `OpenStarbound/source/game/StarItemDatabase.cpp` — itemShared 226-243 (cache key adjustment line 238: `get<2>(entry) = item->parameters().optUInt("seed")`).

## Ported
- `idb_item_seed_of(item)`: optUInt("seed") read back from the built item parameters (JSON-encoded SItem.params parsed on read).
- `idb_item_shared(cache, db, d, level, seed, ...)`: lookup with the requested (level, seed); on miss instantiate via `idb_instantiate`; then store under the EFFECTIVE seed read from the built parameters — the requested seed is used only for the first lookup (cpp:232 vs 238-241).
- Empty descriptor (count 0 / null) returns None without touching the cache (cpp:227-228).

## Notes
- M17f deferred note "itemShared seed-from-built-parameters adjustment (cpp:238) beyond the injected outcome" is now closed.
- In this port the seed reaches built parameters through the descriptor params (item_config_build params), which is exactly the surface the buildscript rewrites in the original.

## Test
`test "E86 itemShared seed"` — requested 42 vs built 777: stored under 777, not found under 42, hit on second call with 777; no-seed stored/found under None; empty descriptor untouched.

Gate: 149/149 tests, `blood check`, release build, priv-fn audit 0 unreferenced.
