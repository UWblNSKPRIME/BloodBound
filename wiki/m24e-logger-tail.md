# E116 M24e: Logger tail

## Sources read (original)
- `OpenStarbound/source/core/StarLogging.hpp:59-91` Logger statics (addSink/removeSink/stdoutSink/removeStdoutSink/log/loggable/refreshLoggable), `:74-81` debug/info/warn/error shorthands, `:160-171` logf lock+format.
- `OpenStarbound/source/core/StarLogging.cpp:5-10` LogLevelNames, `:45-88` addSink/removeSink/removeStdoutSink/log/loggable/refreshLoggable, `:90-93` defaults (stdout sink, loggable {false,true,true,true}), `:26-43` sink format lines, `:118-183` SpatialLogger caps usage.
- `OpenStarbound/source/core/StarLogging.hpp:116-118` MaximumLines/MaximumPoints = 200000, MaximumText = 10000.

## Port
- `log_remove_sink` mirrors removeSink cpp:51-55 (match by kind+filename; stdout sink filename is "" in the value model) with refreshLoggable implicit via dispatch-time table recompute.
- Level accessors `log_level_debug/info/warn/error` over the existing `log_lvl_*` codes and `LogLevelNames` strings.
- Shorthand dispatchers `log_debug_dispatch`/`log_info_dispatch`/`log_warn_dispatch`/`log_error_dispatch` mirroring the hpp:74-81 templates over `log_dispatch` (loggable gate + per-sink level check cpp:68-76).
- SpatialLogger cap accessors (200000 lines/points, 10000 text).
- Mutexes (s_mutex, per-sink m_logMutex, s_logMapMutex) remain omitted - single-threaded value model, as M24b; real file binding stays deferred (in-memory lines).

## Test
`test "E116 logger tail"` - level names, removeSink hit/miss, shorthand gates (debug suppressed at default Info, error reaches stdout+file with both format lines, info stdout-only), caps.

Stale-note hygiene: the E27 jump-section note "fly branches stay out of scope" was corrected - the fly branch was ported in E34/M14f (`actor_fly_apply`, StarActorMovementController.cpp:832-847).

Gate: 179/179 tests, `blood check`, release build, priv-fn audit 0 unreferenced.
