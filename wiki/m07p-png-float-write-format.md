# E106 M07p: PNG write float-format conversion fix

## Sources read (original)
- `OpenStarbound/source/core/StarImage.cpp:610-622` writePng: formats other than RGB24/RGBA32 are converted first; outFormat defaults to RGB24, only BGRA32 and RGBA_F map to RGBA32.
- `OpenStarbound/source/core/StarImage.cpp:649-659` IHDR bit depth 8, color type RGB(2)/RGBA(6).
- `OpenStarbound/source/core/StarImage.hpp:10-21,166-203` PixelFormat values and isFormatFloat (RGB_F/RGBA_F).

## Fix
- `png_write` pf_out mapping corrected: pf 1 (RGBA32) -> 1, pf 3 (BGRA32) -> 1, pf 5 (RGBA_F) -> 1, everything else -> 0 (RGB24). Previously pf 4 (RGB_F) incorrectly mapped to RGBA32 and pf 5 fell through to RGB24.
- No dedicated float scaling buffer exists in the original (checkpoint note resolved: write path is always 8-bit via conversion); read path already strips 16-bit to 8-bit like the original (StarImage.cpp:96-101).

## Test
`test "E106 png float write format"` - pf5 image encodes with color type 6 (RGBA), pf4 image with color type 2 (RGB).

Gate: 169/169 tests, `blood check`, release build, priv-fn audit 0 unreferenced.
