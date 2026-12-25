# M24c logf fmt format (E49)

Sources: core/StarFormat.hpp:15-45 (strf -> fmt::format, errors
rethrown as FormatException; toString = fmt::to_string),
core/StarLogging.hpp:161-191 (Logger::logf/debug/info/warn/error
format then dispatch to sinks with level <= msg level).
M24b deferred Logger::logf/typed helpers closed here (typed helpers
are level wrappers over log_logf in the port).

## Ported (fmtlib subset)
- fmt_format(fmt, args): {} positional args in order, {{ and }}
  escapes, {:spec} specs.
- Spec grammar: [fill]align (^ < >), sign (+ ' ' -), zero-pad,
  width, .precision, type f/d/s/x. Defaults: numbers right-aligned,
  strings left-aligned; sign ' ' pads positive numbers with a space;
  zero-pad keeps the sign outside the padding.
- Float 'f': default precision 6 (fmt), round-half-away at the digit
  level then truncate/pad the fraction of std.text.show(mag).
  Documented divergence: fmt uses exact decimal rounding of the
  binary value; ties/midpoints can differ in the last digit.
- Args are typed atoms FmtArg { kind, s, i, f, b } (mirrors the M19
  LuaVal scalar tags); hex 'x' for ints.
- log_logf(sinks, level, fmt, args, ts) = format + log_dispatch, so
  the loggable master gate and per-sink level guards of M24b apply.

## Deferred (unchanged)
Mutex, file sinks, real clock (injected now), exact fmt decimal
rounding beyond the documented subset.
