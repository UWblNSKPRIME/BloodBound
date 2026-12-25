# E159 / M04aq — NetImpl + UtilityLuaBindings

The platform socket/address glue model and the Lua utility-callback semantics ported from original OpenStarbound: error strings/codes and native length as values, formatLua specifier handling, static-random hashing over typed pushes, and embed entry points over the E151 machinery.

## Sources read

- `StarNetImpl.hpp:1-164` (full).
- `StarUtilityLuaBindings.hpp:1-27`, `StarUtilityLuaBindings.cpp:1-259` (full).
- `StarXXHash.hpp:59-129` (push primitive definitions).

## What was ported

- `netimpl_*` (StarNetImpl): `netErrorString` format `"{} - {}"` (hpp:59/66) as `netimpl_error_string`; `netErrorConnectionReset` — Windows WSAECONNRESET 10054 / WSAENETRESET 10058, unix ECONNRESET 104 / ETIMEDOUT 110 (hpp:70-76); `netErrorInterrupt` — Windows WSAEINTR 10004 / WSAEWOULDBLOCK 10035, unix EAGAIN 11 / EINTR 4 (hpp:78-84); `invalidSocketDescriptor` — Windows `== INVALID_SOCKET (-1)`, unix `< 0` (hpp:131-139); `setSockOpt` failure text `"setSockOpt failed to set {}, {}: {}"` (hpp:146-154); invalid-mode throws `"Invalid network mode for setAddressFromNative"` / `"...setNativeFromAddress"` (hpp:99/127); native sockaddr lengths IPv4 16 / IPv6 28 (hpp:107/117). Winsock/POSIX syscalls, the WindowsSocketInitializer, and sockaddr byte layout are OS bodies and stay injected.
- `ulb_format_lua` (cpp:75-110): `%` at end -> `"No specifier following '%'"`, `%%` -> literal %, `%s` -> next arg (missing -> empty via the LuaNil pop), any other specifier -> `"Improper lua log format specifier {}"` (modelled with code -2; the offending char is documented). Byte-wise walk over the UTF-8 bytes reproduces the char-iterator behaviour for ASCII formats.
- `ulb_hash_values_*` (cpp:136-153 + StarXXHash.hpp:66-98): typed pushes append little-endian bytes of the value (bool 1 byte, i64 8 bytes LE, f64 8 bytes LE bits, string raw UTF-8 bytes) into the XXH64 stream; the port's one-shot `xxh64(data, 0)` equals the streamed digest. Unhashable Lua types throw in the original ("Unhashable lua type passed to staticRandomXX binding") — the model only accepts the four hashable value kinds.
- `ulb_static_random_i32` = `(int32_t)h` wrap (cpp:155-156), `ulb_static_random_i32_range` with `denom = UINT64_MAX / (max-min+1)` and the bound message (cpp:158-164), `ulb_static_random_double` = `(h & 0x7fffffffffffffff) / 2^63` (cpp:166-169), `ulb_static_random_double_range` (cpp:171-176).
- `ulb_callback_names` lists every registered name in cpp:115-132 order plus the `jsonFromString` SE-compat copy (cpp:134) and the later registrations (cpp:155-204): 28 names. `ulb_nrand` is the `stdev.value(1.0)`/`mean.value(0)` defaulting over the E152 Box-Muller (cpp:209-211) — the gauss pair is injected. `ulb_interpolate_sin_ease` dispatches on float-convertible first value (cpp:245-252) over the existing `sin_ease_f64`; the Vec2F branch is documented (second-value passthrough in the model). `ulb_embed_data/text/json` build the `/opensb_data;{bin|json|text};` prefix (cpp:189-204) over E151 `pe_embed_and_compress`/`pe_escape_text`; EmbedCompression method lookup failure is the model's code -1. `makeUuid`/`parseJson`/`printJson`/`print`/`millisecondsSinceEpoch`/`makePromise`/`makeRandomSource`/`makePerlinSource` and the RandomSource/PerlinF Lua methods table (cpp:18-73) ride on already-ported surfaces and are documented, not re-registered.

## Test

`bloodbound.E159 netimpl utilityluabindings model` — error-string format, reset/interrupt code tables for both families, invalid-socket rules, sockopt failure text, invalid-mode messages, native lengths, formatLua %%/%s/missing-arg/error paths, typed-hash determinism, int32 wrap, range bound messages, double scaling, callback-name list (len 28, jsonFromString alias, embedText tail), embed bin/text/json prefixes incl. Gzip-unsupported, nrand defaults, sin-ease dispatch.

