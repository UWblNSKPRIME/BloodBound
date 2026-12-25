# E130 M04n: TtlCache model

## Sources read (original)
- `OpenStarbound/source/core/StarTtlCache.hpp:79-198` TtlCacheBase over LruCache<Key, pair<int64_t, Value>>: set stamps monotonicMilliseconds + randInt(-smear, smear); ptr refreshes toBack and stamp iff ttlUpdateEnabled; get uses pair(0, produced) then stamps iff first==0 or update enabled; cleanup: refreshFilter match stamps currentTime and survives, otherwise now-stamp > ttl removes; maxSize default NPos (unbounded).

## Port
- `TtcCache` (str -> (stamp, i64) entries in LRU order) + `ttc_*` mirror the base: stamp = now + clamped jitter (time/smear injected), ptr touch-back with optional restamp, get trim-to-maxSize-minus-1 before lookup with stamp==0 forced restamp, cleanup with optional refresh-value filter and strict > ttl removal, values/keys/currentSize, ttl/smear/update accessors, setMaxSize front-trim, remove/removeWhere/clear.
- Inner LRU behaviour reuses the E128 ordered-list model (front = least recently used).

## Test
`test "E130 ttl cache model"` - defaults, set stamp with clamped jitter, ptr refresh with/without update enabled, get miss/hit stamping, cleanup boundary (exactly ttl survives; +1 over removes; filter match refreshed), values/keys order, removeWhere, remove, setters, clear.

Gate: 193/193 tests, blood check, release build, priv-fn audit 0 unreferenced.
