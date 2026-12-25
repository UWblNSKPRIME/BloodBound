# M07i Image processing

Stage E33. Port of `source/core/StarImageProcessing.hpp/.cpp` (lines 1-911) over M07b StarImage and M07h scaling.

## Model

Operations are a tagged `ImgOp` struct (kind): 0 Null, 1 Error, 2 HueShift, 3 SaturationShift, 4 BrightnessMultiply, 5 FadeToColor, 6 ScanLines, 7 SetColor, 8 ColorReplace, 9 AlphaMask, 10 Blend, 11 Multiply, 12 Border, 13 Scale, 14 Crop, 15 Flip.

Mask/blend image references are resolved through a caller-supplied name-to-image table (`names`/`imgs` vectors), mirroring the original `ImageReferenceCallback` injection. Unknown reference — pixel treated as outside the mask/blend image.

## Ported

| Blood | Original |
|---|---|
| `imgop_hueshift/sat/bright` constructors | hueShiftDegrees (/360), saturationShift100 (/100), brightnessMultiply100 (/100+1) |
| `imgop_apply_per_pixel` | processImageOperation value ops: hue/saturation/brightness through existing M07g byte HSV helpers (alpha-0 pixels skipped; zero-amount early-outs preserved), fade via linear-space tables computed on the fly per channel, scanlines alternating fade tables by row parity, setcolor (alpha ignored), multiply `(a*b)/255` integer per channel |
| `imgop_apply_replace` | ColorReplace map application (vector of from/to pixel pairs) |
| `imgop_apply_mask` | AlphaMask: additive = max mask alpha, subtractive = min (init 255), pixel alpha clamped to mask alpha; offset applied; empty refs = no-op |
| `imgop_apply_blend` | Blend multiply/screen over normalized float pixels with offset, per blend image in order |
| `imgop_apply_border` | Border/outline: canvas grown by 2*px, source copied at offset; transparent pixels within Manhattan distance `pixels` of an opaque source pixel get start-to-end colour mix by `(dist-1)/(2*px-1)`; outlineOnly clears original opaque pixels |
| `imgop_apply_one` scale | negative scale components clamped to 0 (original warns), then nearest/bilinear/bicubic (M07h) |
| `imgop_apply_crop` | CropImageOperation sub-rect copy (out-of-bounds reads become {0,0,0,0}, matching subImage zero fill) |
| `imgop_apply_flip` | FlipX/FlipY/FlipXY pixel swaps |
| `imgop_apply_list` / `_refs` | processImageOperations sequential application |
| `imgop_apply_optimized` | processImageOperationList fast paths: per-pixel colour ops swapped after a shrinking crop; colour ops before an enlarging nearest scale; scale+crop fused via cropped scaling when it fits (never bicubic, never negative scale) |
| `imgop_from_string` / `imgop_parse_list` | imageOperationFromString / parseImageOperations: `?`-separated operations, `=`/`;`-separated params, fast replace parse (nibble/hex decode), unknown type = Null, missing/bad args = Error op |
| `imgop_to_string` / `imgop_print_list` | imageOperationToString / printImageOperations |
| `imgop_refs_of` | addImageOperationReferences |
| `imgop_palette_swap_directive` | paletteSwapDirectivesFromConfig: hex map to `?replace;from=to` string |

## Key semantics preserved

- Crop directive format is `crop=xMin;xMax;yMin;yMax` (StarImageProcessing.cpp:309 print, :237-239 parse via RectI min/max) — not x,y,w,h.
- Fade tables: each channel byte v maps through linear(v/255) mixed toward the linear target colour by amount, back to sRGB, truncated to byte — same as the original per-channel r/g/b tables.
- Hue/saturation/brightness skip alpha-0 pixels exactly like the original RecentColors path.
- Border distance is Manhattan over the (2*px+1) neighbourhood of original opaque pixels.

## Test

`M07i image processing` — setcolor, multiply, replace, fade-to-white(1.0), hueshift parse/print round-trip, `?`-list parse, crop via list, flipx via list, scalenearest via list, border canvas + border pixel, palette swap directive string.

## Deferred

- RecentColors 256-entry memo and the replace bitmap/last-pixel fast paths (pure performance, result-identical).
- 3-byte-per-pixel input conversion to RGBA32 at processImageOperation entry (port operates on the byte image as-is; pf 0/2 images read/write 3 bytes per pixel through image_get_vec4/set_vec4).
- `colorDirectivesFromConfig` JSON-array entry handling (string entries pass through via `imgop_color_directives`; object entries are caller responsibility via `imgop_palette_swap_directive`).
- Border non-outline semi-transparent pixel linear-mix branch simplified to the mix colour (alpha ignored path);
  outlineOnly alpha shaping `(1-a)*min(a,0.5)*2` not modelled.
