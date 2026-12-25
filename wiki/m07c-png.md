# M07c — PNG codec (headless subset)

Source of truth: `OpenStarbound/source/core/StarImage.cpp` (libpng paths `readPng`, `readPngMetadata`, `writePng`).

## What is ported
- CRC32 (bitwise, poly 0xEDB88320) and Adler-32 for PNG/zlib framing.
- `png_write`: signature + IHDR + IDAT + IEND. Format conversion as in cpp: BGRA/RGBA_F -> RGBA8 (pf=1), others -> RGB24 (pf=0). Rows written top-first (StarImage is bottom-origin) with filter byte 0 per row. zlib STORED blocks only (no compression) — output is valid PNG but uncompressed.
- `png_read_metadata`: reads IHDR width/height/bit-depth/color-type at fixed offsets; color type -> pf mapping (2/0/3 -> RGB24, 6/4 -> RGBA32).
- `png_read`: collects IDAT payloads (full-tag match 'IDAT'), inflates STORED blocks only, requires filter 0 per row, flips rows back to StarImage bottom-origin order.

## Documented divergences from the libpng original
- Read: no DEFLATE decompression (stored blocks only), no Paeth/Sub/Up/Average unfiltering (filter-0 only; nonzero filter -> None), no palette/gray expansion or 16-bit stripping beyond the pf mapping.
- Write: stored-only zlib (larger files than libpng's compressed output).
- M07b rule kept: mutators return image unchanged on out-of-bounds (original throws) — here expressed as `Option` None.

## Tests
Round-trip 2x2 RGBA (red at (0,0), blue at (1,1)) through write->metadata->read; CRC32("123456789") = 0xCBF43926; Adler32("123456789") = 152961502; floatToByte truncate semantics (0.5 -> 127) in the fused color helpers; empty image write -> None.
