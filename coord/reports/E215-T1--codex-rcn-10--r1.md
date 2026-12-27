# E215-T1 — OpenStarbound Zstandard recon

Scope: OpenStarbound checkout `0644f066c341b582c7e2b62b9be500d6dff1a939`; Windows x64 Blood CLI `0.0.23`. No source changes or installs. Probes and their build outputs are under `C:/Users/freska/AppData/Local/Temp/opencode/e215-spike`.

## 1. All OpenStarbound call sites and parameters

Paths in the next two tables are relative to `OpenStarbound/source`. The case-insensitive `zstd|zst|libzstd` search found one direct libzstd translation unit, `core/StarZSTDCompression.cpp`; Lua `Kzstr` hits are unrelated. A second search traced `CompressionStream`, `DecompressionStream`, and `embedAndCompressData`, including callers with no zstd spelling. `CMakeLists.txt:511,526` requires the zstd config package and prefers `zstd::libzstd_shared` if that target exists, otherwise `zstd::libzstd_static`; `vcpkg.json:13` and `OpenStarbound/nix/package.nix:21,102` declare the dependency. The checkout has no `pkg/` directory or bundled `zstd.h`/zstd library found (including `lib/`, `source/extern/`, and ignored filenames). The linked version in an actual OpenStarbound release binary was not checked.

| Site | Direct calls and behavior |
| --- | --- |
| `core/StarZSTDCompression.cpp:6–12` | `ZSTD_createCStream()`; `ZSTD_CCtx_setParameter(ctx, ZSTD_c_enableLongDistanceMatching, 1)` and `(ctx, ZSTD_c_windowLog, 24)`; `ZSTD_initCStream(ctx, 2)`; destructor `ZSTD_freeCStream(ctx)`. |
| `core/StarZSTDCompression.cpp:14–37` | `ZSTD_CStreamOutSize()` for output increments; `ZSTD_compressStream2(ctx, &outBuffer, &inBuffer, ZSTD_e_flush)`; `ZSTD_isError(ret)` / `ZSTD_getErrorName(ret)` throws `IOException`. Appends output, grows capacity when full, and loops until flush returns zero and all input is consumed. |
| `core/StarZSTDCompression.cpp:57–62` | `ZSTD_createDStream()`; `ZSTD_DCtx_setParameter(ctx, ZSTD_d_windowLogMax, 25)`; `ZSTD_initDStream(ctx)`; destructor `ZSTD_freeDStream(ctx)`. |
| `core/StarZSTDCompression.cpp:64–86` | `ZSTD_DStreamOutSize()` for output increments; `ZSTD_decompressStream(ctx, &outBuffer, &inBuffer)`; `ZSTD_isError(ret)` / `ZSTD_getErrorName(ret)` throws `IOException`. Appends output, grows when full, and stops when input is consumed and output has room, **not** when the frame ends. |
| `core/StarZSTDCompression.cpp:105–134`; `core/StarZSTDCompression.hpp:40–50` | Nonempty input: `ZSTD_compressBound(inLen)` then `ZSTD_compress(dst, bound, src, inLen, compressionLevel)`, default argument `0` (library default, upstream normally level 3); error via `ZSTD_isError` / `ZSTD_getErrorName`, then shrink to bytes written. Empty input returns no bytes, not a valid zero-content frame. Overloads delegate. |
| `core/StarZSTDCompression.cpp:137–162` | `ZSTD_getFrameContentSize(src, inLen)`; `ZSTD_CONTENTSIZE_ERROR` or `ZSTD_CONTENTSIZE_UNKNOWN` throws `IOException("Cannot determine ZSTD decompressed size")`. Allocate exactly the advertised size, then `ZSTD_decompress(dst, frameContentSize, src, inLen)`; error via `ZSTD_isError` / `ZSTD_getErrorName`, otherwise resize to actual bytes. No explicit cap, allocation guard, or returned-size equality check in this wrapper. |

Stream context allocation, parameter/init status, and free status are not checked at the constructor/destructor sites. Neither `ZSTD_e_end` nor any dictionary API is used. Stream wrapper overloads at `core/StarZSTDCompression.cpp:40–54,89–102` delegate to the two buffer loops.

| Site | Application usage |
| --- | --- |
| `core/StarPathEmbed.cpp:12–21`; `core/scripting/StarUtilityLuaBindings.cpp:189–199`; `base/scripting/StarImageLuaBindings.cpp:39–55` | `embedAndCompressData` calls one-shot `ZstdCompression::compress(data)` at default level. Lua writers select the method for `embedData`, `embedJson`, image PNG bytes, and optional embedded binary JSON frame metadata. |
| `base/StarAssets.cpp:1246–1294,1296–1322` | `Assets::loadEmbeddedData` checks remote-asset permission on path entry, decodes Base64, and calls one-shot `ZstdCompression::decompress(base64Data)` for method `zstd`. Returns bytes, reads PNG, or reads DataStream JSON; image frames can recurse, wrapping failures as `AssetException`. The zstd switch itself does not catch `IOException`. |
| `game/StarDungeonTMXPart.cpp:159–195,442` | Tiled map JSON asset: if `compression == "zstd"`, `TMXTileLayer` Base64-decodes the `data` string and calls one-shot `ZstdCompression::decompress(base64Data)`. No corresponding zstd writer was found. Unknown compression and wrong tile count throw `StarException`; zstd errors propagate from the wrapper. |
| `game/StarNetPacketSocket.hpp:90–96`; `game/StarNetPacketSocket.cpp:149–164,275–335` | Per socket, one encoder and one decoder. TCP: `m_compressionStream.compress(m_outputBuffer, m_compressedOutputBuffer)` at `:284`; `m_decompressionStream.decompress(readBuffer, readAmount, m_inputBuffer)` at `:325`. Read/write `IOException`s cause socket shutdown. |
| `game/StarNetPacketSocket.cpp:361–377,418–445,477–491` | P2P: `m_compressionStream.compress(outBuffer.takeData())` at `:376`; `m_decompressionStream.decompress(*message)` at `:485`. P2P read catches `StarException` and resets the socket; packet-parser `IOException`s also reset it. The P2P send/compression call itself has no local catch. |
| `game/StarRootLoader.cpp:86`; `game/StarNetPackets.cpp:95–98`; `game/StarUniverseServer.cpp:2107–2144`; `game/StarUniverseClient.cpp:142–160` | Default server compression is `Zstd`. Server sends protocol response before enabling the negotiated stream for non-legacy clients; unrecognized server configuration resolves to `None`. Client enables `Zstd` from negotiation, rejects an unknown advertised mode, or defaults to zstd for an older extended-protocol server without the compression field. Legacy mode does not use this stream. |

## 2. Compressed-block formats and sizes

- **Common wire format:** Standard Zstandard frames, magic `28 b5 2f fd`; descriptor and optional window, dictionary ID, and content-size fields; one or more blocks with a three-byte header (last bit, type, size); optional four-byte content checksum. Maximum block size is the smaller of window size and 128 KiB. Raw block payload size is the header size value; RLE payload is one byte and expands to that value. No custom OpenStarbound zstd header and no configured dictionary. Format reference: RFC 8878 §3.1 and §3.1.1 (RFC Editor). API reference: facebook/zstd `v1.5.7`, `lib/zstd.h`.
- **Embedded asset paths:** `/opensb_data;<bin|json|image>;zstd;<Base64URL>`; output omits Base64 padding (`core/StarEncode.cpp:66–73,100–122`). An image needs `;framespath;<path>` or `;frames;json;[compression;]<data>`; frame JSON can independently be zstd. Nonempty writes are a complete one-shot frame with known content size, default level, no explicit window override and no checksum with default libzstd. Read-side size is the first frame's advertised content size; this is not an aggregate-size implementation for concatenated frames. The missing-frame result for empty writes is asymmetric with the read path. See the asset and wrapper sites in §1.
- **Tiled tile-layer data:** Base64 text in the JSON `data` field encloses a complete zstd frame with known size (required by this reader). Decoded data is row-order little-endian `u32` GIDs; flip bits are masked. Nominal length is `4 * width * height` bytes. The implementation checks the number of complete GIDs **after** allocating and decompressing, so 1–3 trailing bytes can go unnoticed; no preallocation cap comes from dimensions. Producer level, checksum, and window are not specified by the reader (`game/StarDungeonTMXPart.cpp:159–195`).
- **Network:** Continuous independent stream in each direction. Flushes do not finish frames, and the code never emits `ZSTD_e_end` at close. The 1.5.7 probe of the same init sequence verified level 2, long-distance matching enabled, window log 24 = 16 MiB; the decode policy is log 25 = 32 MiB. `contentSizeFlag` remains 1 internally, but no source size is pledged, so the observed stream header has **no content-size field**; checksum flag is 0. Those effective settings were checked with the local DLL, not against an OpenStarbound release binary. On TCP the decompressed records are `u8 packet type | signed VLQ payload length | payload` (`game/StarNetPackets.hpp:29`; `game/StarNetPacketSocket.cpp:149–164,213–245`); stream-mode sender uses positive lengths, negative means inner zlib to the parser. TCP may split a frame anywhere and reads at most 1024 bytes per receive, not per frame (`:317–328`). P2P sends one flushed segment per same-type group; decompressed message is `u8 packet type | bool inner-compressed (false) | serialized payloads` (`:361–377,418–441`). P2P message boundaries are not zstd frame boundaries.
- **Limits:** TCP parser caps each declared record payload at 64 MiB and the batch loop at 131,072 packets; the 64 MiB is also passed into the inner **zlib** decoder. These checks occur after outer zstd output is appended, not on total zstd output or queued data. The stream wrapper has no total output cap; the P2P read/parser shown has no equivalent explicit cap. `_OutSize` values are library-recommended scratch increments, not application limits (`core/StarZSTDCompression.cpp:14–37,64–86`; `game/StarNetPacketSocket.cpp:207–265,418–445,477–491`).
- **Not zstd:** World storage records use `compressData` / `uncompressData` (`game/StarWorldStorage.cpp:446,461,473,487,504,547,558,568,586,590`), as does the celestial chunk reader (`game/StarCelestialDatabase.cpp:417`). Those functions use zlib-ng (`core/StarCompression.cpp:24,67`); so does legacy inner-packet compression (`game/StarNetPacketSocket.cpp:186,243,399,430`). No zstd codec was found in the `SBAsset6` pack container; it reads indexed byte ranges (`base/StarPackedAssetSource.cpp:17,75,105,165`). This does not preclude a packed asset's own contents containing zstd.

## 3. Blood runtime capabilities and verbatim results

`Get-Command blood`: `D:\Projects\RobloxExternal App\blood-runtime\bin\blood.exe`. `blood -V`:

```text
blood 0.0.23 (#5451f8f8, store vintage #ce5d0f30)
```

`blood --help` excerpt (verbatim):

```text
usage: blood [options] <verb> [args]
  new        create a package, library, or workspace (--lib, --workspace)
  check      typecheck & ownership
  test       run tests (-k, --list, --release, --guard, --asan/--tsan/--ubsan, --seed, --fuzz, --replay)
  build      compile binary, shared lib, wasm, or IR (-o, --dev, --opt, --lto, --pgo, --asan/--tsan/--ubsan)
  run        build and run an entry or .blood script (--release, -- ARGS...)
```

**Standard library:** No dependency or native zstd linkage needed. Local source: `blood/std/compress/zstd.blood:14,26–30,44–82`, `blood/std/compress/zstd/decode.blood:307,371`, `blood/std/compress/zstd/decode/stream.blood:356–370,513–528`, `blood/std/compress/zstd/encode.blood:193–198,264,299–319,478–537`. One-shot `decompress(input, max_out)` takes an explicit budget; `parse_frame_descriptor` supports inspecting metadata. Streaming supports push/flush, bounded decode steps, and strict window options. The default one-shot encoder emits a checksum, unlike OpenStarbound's default. The streaming encoder can disable it but clamps window log at 23 (8 MiB); `window_log: 24` in the probe actually emitted descriptor `0x68` (8 MiB). The decoder accepted an incoming log-24 frame and exposed output before the frame ended. The examples are raw-block smoke tests, not proof of parity for match-heavy data. `stdlib` probe, with `blood build -o stdlib.exe` followed by `./stdlib.exe`:

```text
ok: built e215std.main -> stdlib.exe
std.compress.zstd: abc round trip OK (16 frame bytes)
libzstd level-0 fixture: abc decoded OK
libzstd 16 MiB open stream: abc then def decoded before frame end
40 181 47 253 0 104 24 0 0 97 98 99 
24 0 0 100 101 102 
exit=0
```

**Packages and FFI:** `blood pkg` supports dependency management and `--allow-ffi`; `blood guide ffi` documents native `extern service` and manifest `Ffi { symbols: [...], windows: Link { c_sources, include_dirs, libs, lib_dirs, ... } }`. Reused the pattern from `blood/examples/c-library/{main,package}.blood`. No `@cImport` support found in the inspected compiler/docs, and none needed; no syntax probe for it. No checked-in `blood/pkg` zstd package found. `blood pkg info zstd` in the isolated probe establishes local absence only, not registry-wide absence:

```text
pkg: package 'zstd' not found in package.lock or workspace
exit=1
```

**Windows DLL:** No zstd-named file found directly in `C:/Windows/System32` or `C:/Windows/SysWOW64`, nor in the OpenStarbound checkout. Found Git for Windows' `C:/Program Files/Git/mingw64/bin/libzstd.dll`, including a separate Git libexec copy; also found Kdenlive's libzstd DLL, not tested. The probe called a Blood `extern service` bound to a C shim compiled by `windows: Link { c_sources: ["probe.c"] }`. The shim loads the Git DLL by absolute path using `LoadLibraryW`, resolves `ZSTD_versionNumber` with `GetProcAddress`, calls it, and frees the module. The first build without toolchain environment failed with `could not start clang.exe`. Retried using process-local `BLOOD_CC=D:\Apps\LLVM\bin\clang.exe`, LLVM on `PATH`, and `INCLUDE`/`LIB` from `D:\Apps\VCTools\msvc` plus SDK `10.0.26100.0` under `D:\Windows Kits\10`. No install. Existing app DLL dynamic loading is proven; direct linkage against a zstd import library via `Link.libs` and any no-shim Blood loader are unverified. `ffi` probe, `blood build -o ffi.exe` followed by `./ffi.exe`:

```text
ok: built e215ffi.main -> ffi.exe
Git libzstd ZSTD_versionNumber: 10507
exit=0
```

## 4. Recommended approach

Use the **existing pure-Blood stdlib codec**, not a new codec and not Git's DLL as a production dependency. Start with a small adapter for embedded assets and Tiled: validate known frame size before decode, apply a configurable output cap, and use checked `width * height * 4` for tile layers. Decide explicitly whether trailing bytes and empty writes need bug-for-bug compatibility. For network, keep one codec state per direction; flush at the source boundaries without finalizing per packet/message. Use a strict 32 MiB receive window and bound bytes emitted/queued per step; `DecodeOptions.max_out` is an aggregate decoder output budget, so a small fixed value would kill normal long-lived streams. TCP/P2P staging must preserve their distinct framing. Estimated 0.5–1 engineer-day for one-shot integration and tests; 1–3 additional days for stream integration and real peer tests. These are estimates, not measured effort.

The smaller outgoing window and lack of demonstrated libzstd level/LDM parity can affect compressed bytes, ratio, and CPU cost, not the standard frame contract. Before committing to stdlib networking, test large/compressed blocks, cross-flush history and TCP fragmentation, P2P batch boundaries, malicious windows/sizes, and both directions against a real OpenStarbound peer. If exact encoder behavior is required or interoperability fails, use a pinned/shipped libzstd via `extern service` and a narrow C shim for bounded one-shot and persistent streaming operations. Estimate 2–4 engineer-days for the shim, error/ownership coverage, and packaging on supported targets; don't depend on a Git/Windows install. A new pure-Blood implementation from scratch is unnecessary; budgeting it would be a multi-week effort, with entropy coding and stream correctness the main risks.

## 5. Test vectors

No checked-in zstd fixture found in OpenStarbound's tests/assets/docs by zstd labels, zstd file names, or the Base64 frame-magic prefix; `source/test/encode_test.cpp:25–33` tests Base64 only. Binary or unlabelled embedded vectors not found by those searches remain unverified. The following byte-exact smoke vectors were generated locally, **not** taken from OpenStarbound fixtures:

| Source and input | Output bytes (hex) | Meaning |
| --- | --- | --- |
| libzstd 1.5.7 `ZSTD_compress`, level 0, ASCII `abc` | `28 b5 2f fd 20 03 19 00 00 61 62 63` | 12-byte complete frame; size 3, no checksum. Blood decodes it. |
| libzstd 1.5.7, OpenStarbound init sequence, `flush("abc")` | `28 b5 2f fd 00 70 18 00 00 61 62 63` | 12 bytes; 16 MiB window, no content size, not a complete frame. Blood decodes it one byte at a time. |
| Same libzstd context, `flush("def")` | `18 00 00 64 65 66` | 6-byte continuation with no second magic/header. Blood produces `def` without requiring end-of-frame. |
| Blood encoder, requested log 24, checksum off, `flush("abc")` then `flush("def")` | `28 b5 2f fd 00 68 18 00 00 61 62 63` then `18 00 00 64 65 66` | 8 MiB-window header; local libzstd decodes both segments before frame end. |

`python vectors.py` output (verbatim; DLL invoked locally, including OpenStarbound-equivalent decoder init for the last two lines):

```text
level-0 abc: 12 28 b5 2f fd 20 03 19 00 00 61 62 63
level 2
windowLog 24
LDM 1
contentSizeFlag 1
checksumFlag 0
flush abc: 12 28 b5 2f fd 00 70 18 00 00 61 62 63
flush def: 6 18 00 00 64 65 66
Blood flush decoded by libzstd before frame end: abc
Blood flush decoded by libzstd before frame end: def
```
