# E153 / M04ak — RandomPoint + OutputProxy + LockFile

Three small core tails ported from original OpenStarbound: the deterministic 2D point generator, the print-anything proxy, and the file lock model.

## Sources read

- `StarRandomPoint.hpp:1-81` (full).
- `StarOutputProxy.hpp:1-66` (full).
- `StarLockFile.hpp:1-40`, `StarLockFile_unix.cpp:1-95`, `StarLockFile_windows.cpp:1-81`.

## Random2dPointGenerator

- `generate` (hpp:44-78): sector range `[floor(min/cell), ceil(max/cell)]` inclusive on both ends; a sector is skipped when the polygon does not intersect it (existing SAT `poly_sat_intersection`, field `intersects`); boundary-touching sectors without overlap are excluded — test area 100x100 at cell 10 yields 100 sectors, not 121.
- Per sector: `RandSrc` seeded by `staticRandomU64(seed, x, y)`, modelled as `xxh64(LE64(x) ++ LE64(y), seed)` (E129 documented staticRandomU64 as xxHash64 over pushed words).
- Count = inclusive `randInt(densityRange)` via `rs_randuint_range_checked`; points are `((x + randd01, y + randd01) * cellSize)` (hpp:68).
- The `PointData` callback is injected as a flat value list consumed in generation order (missing values default to 0); closures cannot be stored in Blood values.
- Sector cache modelled as an explicit list keyed by `(sx, sy)` (`rpg_find_sector`); HashTtlCache TTL eviction does not change generated results and is not modelled here.

## OutputProxy

- `outputAny` fallback text `<type {typeid} at address: {addr}>` (hpp:12-14) reproduced by `op_any_text` with injected type name/address (typeid/pointer values are compiler-specific).
- `OutputProxy` (hpp:47-59) holds a print function; modelled as a value holding the pre-rendered text (`op_proxy`/`op_render`).

## LockFile

- OS handle injected as availability/open flags plus an injected monotonic-ms clock. `lock(0)` = single try; `lock(<0)` on unix = blocking (one try in the model); `lock(>0)` retries sleeping `min(timeout/4, 25)` between tries until `elapsed > timeout` (strict, unix:73 / windows:60) — `lockfile_sleep_ms`, `lockfile_lock_retry`.
- Open failures return code -1 with `lockfile_open_err_msg` (`"Could not open lock file {name}"`; original throws `StarException` with an OS error suffix that is platform-specific and not modelled).
- `unlock` clears the handle (unix also unlinks the file; windows relies on DELETE_ON_CLOSE — both are OS side effects, modelled as flag clearing); move assignment leaves the source empty (unix:31-36); `isLocked` mirrors handle presence.

## Test

`bloodbound.E153 randompoint outputproxy lockfile model` — sector rect math, single-point sector bounds and determinism (same seed/x/y -> same point), degenerate density 0, full-area generation = 100 sectors, outputAny/proxy text, lock try-once/blocking/retry counts (timeout 100 -> 6 tries, 5 sleeps of 25 ms), sleep cap, unlock and move semantics.

