# E155 / M04am — SignalHandler + MiniDump + Curve25519 + UTF16 + Version

Five small core tails ported from original OpenStarbound: the fatal-signal handler model, the Windows minidump declaration, the Curve25519 wrapper surface, the UTF-16 Windows string conversions, and the generated version strings.

## Sources read

- `StarSignalHandler.hpp:1-35`, `StarSignalHandler_unix.cpp:1-93`, `StarSignalHandler_windows.cpp:1-200` (all full).
- `StarMiniDump.hpp:1-12` (full; the `.cpp` bodies are Windows DbgHelp calls, modelled as availability only).
- `StarCurve25519.hpp:1-24`, `StarCurve25519.cpp:1-48` (full).
- `StarString_windows.hpp:1-14`, `StarString_windows.cpp:1-35` (full).
- `StarVersion.hpp:1-15`, `StarVersion.cpp.in:1-11` (full).
- Nothing ported for `StarPch.hpp` (pure include list) and `StarNetElementSystem.hpp` (typedef only) — no code to port.

## What was ported

- `SigHandler` value (flags + singleton-constructed bit): `sigh_new`, `sigh_set_fatal`/`sigh_set_interrupt`, accessors, `sigh_fire_interrupt`, `sigh_destroy`, and the second-construction guard returning the original message `"Singleton SignalHandler has been constructed twice!"`. OS registration (signal()/vectored handlers/console ctrl) is modelled as pure state; the same flag semantics apply on both platforms.
- Unix `sigh_fatal_kind`: signum 11->"Segfault Encountered!", 4->"Illegal Instruction Encountered!", 8->"Floating Point Exception Encountered!", 7->"Bus Error Encountered!" (unix:42-51), others unhandled.
- Windows SEH text: `sigh_seh_mode` (0 Read / 1 Write / 8 Execute / other `Mode(n)`, win:62-69), `sigh_access_violation_msg` (win:70-73), `sigh_fatal_msg` + per-parameter suffix (win:76-81), and `sigh_exc_class` classifying exception codes into the ordered branch groups of `vectoredExceptionHandler` (win:110-154): 1 stack overflow, 2 access violation, 3 illegal/privileged instruction, 4 float exceptions, 5 int divide-by-zero, 6 int overflow, 7 generic error, 0 continue search.
- MiniDump: `md_write_minidump_available` (declaration exists on Windows, StarMiniDump.hpp:10) and `md_dump_would_run`; the dump body (DbgHelp) and the once-only `dumpWritten` guard in `handleFatalError` (win:54-58) are documented, not executed.
- Curve25519 wrapper: size constants 32/32/64/64; `c25519_clamp_secret` transcribes the secret clamping from `KeySet()` (cpp:18-20: byte0 &=248, byte31 &=127 then |=64) so 200-byte key -> last byte 72; `c25519_verify_result`/`c25519_sign_result` are identity pass-throughs because the real key derivation/sign/verify live in the vendored curve25519/ed25519 C library (`ed25519_CreateKeyPair`/`SignMessage`/`VerifySignature`, cpp:22/38/43) whose bodies are not ported.
- UTF-16 conversions over i32 units (WCHAR on Windows): `utf16_len_units` (count to NUL), `utf16_to_string` (null -> "", NUL-terminated, surrogate-pair joining, unpaired surrogate -> U+FFFD; BMP units encode themselves), `string_to_utf16` (codepoints via E149 decoder, invalid -> U+FFFD, astral -> surrogate pairs, NUL appended; `has_sink` models the unique_ptr allocation outcome).
- Version strings from the generated template: OpenStar `"0.1.16"`, Star `"1.4.4"`; the `${STAR_SOURCE_IDENTIFIER}` / `${STAR_SYSTEM} ${STAR_ARCHITECTURE}` placeholders are returned verbatim (build-time substitution documented, not performed).

## Test

`bloodbound.E155 signalhandler minidump curve25519 utf16 version model` — handler flags/destroy/duplicate-guard, unix fatal kinds, SEH mode/access-violation/fatal message formats, exception-code classes, secret clamping, key sizes, UTF-16 round-trip including an astral pair and NUL handling, version strings.

