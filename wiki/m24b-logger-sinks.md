# M24b — Logger sink registry, routing, line formats

Source of truth: `OpenStarbound/source/core/StarLogging.hpp/.cpp` `LogSink`/`StdoutLogSink`/`FileLogSink`/`Logger`.

## Ported
- Sink kinds as data: kind 0 = stdout, 1 = file, plus level (default Info in cpp ctors), accumulated lines, filename + truncate flag for file sinks.
- `sink_set_level`: cpp `setLevel` also calls `refreshLoggable` — modeled by recomputing the table from the registry on each dispatch (table = `loggable_for_levels(sink levels)`, same cache semantics as M24).
- Routing (`Logger::log`): if `loggable(level)` is false, nothing is delivered; otherwise each sink with `level <= msgLevel` logs.
- Formats: stdout `[Level] msg\n`; file `[time] [Level] msg\n` with injected timestamp (cpp `Time::printCurrentDateAndTime("<hours>:<minutes>:<seconds>.<millis>")`).
- Registry value ops: default {`stdoutSink`} (initial table {F,T,T,T}), add, removeStdout (first stdout sink).

## Deviations (documented)
- File sink accumulates lines in memory instead of writing through `StarFile` (headless port rule: no FS side effects under test; real file binding belongs to a platform module).
- `Mutex` omitted (single-threaded model). Sink identity by pointer in cpp becomes structural kind+position here.
- `Logger::logf`/typed helpers (printf-style formatting) not ported — formatting is caller's job via Builder (cf. M22/M23).

## Tests
Default table {F,T,T,T}; Debug gated out; stdout format exact; file format exact with injected ts; per-sink level gate (Info reaches stdout only when file is Warn); removeStdout; setLevel(0) raises Debug to loggable.

Logger::logf + typed helpers ported in M24c (wiki/m24c-logf-fmt.md).
