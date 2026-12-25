# E151 / M04ai — PathEmbed + SecureRandom + Memory tail

Three small core tails ported from original OpenStarbound: asset-path data embedding, OS secure random, and the allocator selection table.

## Sources read

- `StarPathEmbed.hpp:1-23`, `StarPathEmbed.cpp:1-70` (full); `base64Encode` algorithm `StarEncode.cpp:71-132`.
- `StarSecureRandom.hpp:1-12`, `StarSecureRandom_windows.cpp:8-20`, `StarSecureRandom_unix.cpp:6-8`.
- `StarMemory.hpp:1-18`, `StarMemory.cpp:1-160`.

## PathEmbed

- Enum `EmbeddedCompressionMethod` names map: 0=None, 1=Gzip, 2=Zlib, 3=Zstd (`pe_method_name`/`pe_method_from_name`, unknown -> -1 model side).
- `embedEscapeText` (`pe_escape_text`, cpp:24-68): `%` -> `%%`, `:` -> `%c`, `?` -> `%q`, `;` -> `%s`, `/` -> `%b`, else literal; operates on UTF-8 bytes.
- `pe_b64_encode` transcribes `base64Encode` (StarEncode.cpp:71-132): standard vs URL alphabet, padding only in standard mode.
- `embedAndCompressData`: None -> base64url (no prefix); Gzip -> throws `"Compressing data in gzip is unsupported."` (modelled as code -1 + `pe_gzip_unsupported_msg`); Zlib -> `"zlib;" + base64url(compressData)` using existing `png_zlib_deflate`; Zstd -> `"zstd;" + base64url(ZstdCompression::compress)` using existing `zstd_compress` (Raw/RLE subset, as documented in E13/E14).

## SecureRandom

- `secureRandomBytes` uses OS facilities (Windows `CryptGenRandom`, unix `/dev/urandom`); modelled as injected byte pool: `sr_take_bytes` takes `size` bytes from the front, short pool -> ok=false with the windows throw text `"Could not read random bytes from source."` (`sr_fail_msg`).

## Memory

- Allocator selection table only (StarMemory.cpp:21-104): `mem_allocator_name` (plain/jemalloc/mimalloc/rpmalloc) and `mem_freed_with_size` (jemalloc/mimalloc use the sized free; rpmalloc ignores size despite the branch existing). No allocation modelled here.

## Test

`bloodbound.E151 pathembed securerandom memory model` — method names both ways, escape byte-exact (built from byte pushes because `%` in Blood string literals is format syntax), base64 Man/Ma/M in URL and standard modes, embed None/Gzip-code/Zlib/Zstd prefixes, secure pool take/short, allocator table.

