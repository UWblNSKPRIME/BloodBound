# E90 M04e: Maybe operator<, hash and ostream output

## Sources read (original)
- `OpenStarbound/source/core/StarMaybe.hpp` — operator==/!= 250-262, operator< 264-271 (both valid: contents; Nothing vs valid: true; else false), operator<< 381-387 (`Just (v)` / `Nothing`), hash<Maybe<T>> 389-395 (Nothing -> 0, else hasher(contents)).

## Ported
- `maybe_eq_str` / `maybe_ne_{f64,i64,str}`: complement the pre-existing maybe_eq_f64/maybe_eq_i64 (M04a).
- `maybe_lt_{f64,i64,str}`: exact cpp:264-271 semantics (Nothing orders before any Just, including Just(0) / Just("")).
- `maybe_hash_{f64,i64,str}`: Nothing -> 0, Just -> injected hasher(contents) (std::hash<T> has no Blood counterpart; identity/bits/length hashers supplied for tests).
- `maybe_stream_{f64,i64,str,v2}`: `Just (v)` / `Nothing` forms, numbers through E89 ostream_g6, V2 through v2_to_stream_str (nested parens preserved).

## Notes
- M04c deferred note "hash<Maybe<T>>, operator<, ostream/formatter output" is closed for the ported specializations. Move/converting constructors remain without a Blood analog (no explicit-move surface).

## Test
`test "E90 maybe compare hash stream"` — lt: Nothing<Just(0)/Just("")/Just(-5), equal Just not less, Just<Nothing false; eq/ne across Some/None mixes; hash: None->0, i64 identity (incl. -1 wrapping), f64 bit pattern of 1.0, str length; stream forms incl. nested V2.

Gate: 153/153 tests, `blood check`, release build, priv-fn audit 0 unreferenced.
