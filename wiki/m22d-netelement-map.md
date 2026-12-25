# M22d — NetElementMap subset (str -> f64)

Source: `OpenStarbound/source/core/StarNetElementContainers.hpp` `NetElementMapWrapper`.

## Model
Insertion-ordered key/value map (str -> f64 subset) + change log of {Set, Remove, Clear} stamped with the current net version. Log pruning: floor = max(current-100, 0) (`MaxChangeDataVersions=100`); entries older than the floor are dropped and `lastVersion` becomes the floor.

## Codec (byte-faithful to cpp)
- Change: u8 kind (0 Set, 1 Remove, 2 Clear); Set adds VLQ string key + f64 BE value; Remove adds key.
- Store: VlqU(count) + one Set change per pair.
- Delta: VlqU codes — 0 terminator (written iff anything was written), 1 = full store, 2 = single change. `fromVersion < lastVersion` (floor) falls back to code 1.
- `shouldWriteNetDelta`: from < floor, or any logged change with version >= from.

## Semantics
- `set`: records nothing when the new value equals the current one (cpp `set` requires `operator==`); `push`: always records.
- `apply`: Set upserts, Remove deletes if present, Clear empties; sets updated flag.
- Load: clears, replays changes, marks updated.

## Deviations (documented)
- Values are f64 subset (cpp is templated; instantiated here the way M22a instantiated NetElD).
- Interpolation NOT ported: cpp `readNetDelta` with interpolation enabled queues changes in a pending deque flushed by `tickNetInterpolation`; here changes apply immediately. `netStore`'s pending-count term therefore does not exist.
- Version context is an explicit u64 field (cpp: pointer to a NetElementVersion owned elsewhere) — `nem_set_version` models `initNetVersion` bumps.

## Tests
set-equal records nothing (2 changes), push records (3); remove drops key; store/load round-trip; versioned delta from current vs old; delta apply onto base; empty delta = (false, no bytes); floor fallback at version 200 -> lastVersion 100 -> code-1 full store applies.
