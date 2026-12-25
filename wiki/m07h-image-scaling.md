# M07h Image scaling

Stage E32. Port of `source/core/StarImageScaling.hpp/.cpp` (lines 1-200) over the M07b `StarImage` / `Pix4B` / `Pix4F` layer.

## Ported

| Blood | Original |
|---|---|
| `img_scaled_size` | `scaledSize` — max(1, round(size*scale)) per axis |
| `img_scale_nearest` / window / cropped | `scaleNearest` — dest copies src at clamp(round(pos/scale)) per axis with real division; empty src fills zeros |
| `img_bilinear_pixel` / `img_scale_bilinear` / cropped | `bilinearPixel` — pos, floor integer part, fractional part, nested lerp over 4 clamped neighbours |
| `img_bicubic_pixel` / `img_scale_bicubic` | `bicubicPixel` — cubic4 rows then columns over the 4x4 neighbourhood ix-1..ix+2, clamped to [0,255] before byte conversion |
| `img_scaled_crop_fits` | `scaledCropFits` bounds check |

## Key semantics preserved

- Byte conversion of a float pixel is truncation (clamp [0,255], then cast) in the original (`Vec4B(Vec4F)` copies via std::copy / static_cast, StarArray.hpp:131-134; StarVector.hpp:338-340). The port uses `img_byte_trunc`, NOT the project normalized-[0,1] conversion.
- Bicubic neighbourhood is centred on the pixel: samples at ix-1, ix, ix+1, ix+2 per axis (clamped read), cubic4 at fractional fx, rows first, then the column cubic4.
- The cubic4 Horner form matches the original expression order.
- Cropped variants compute exactly the pixels of the full-scale image inside the window (offset applied before per-pixel sampling).
- Nearest uses real division pos/scale then round (original volatile note), not an integer reciprocal approximation.

## Test

`M07h image scaling` — nearest 1x/2x, bilinear centre/corner pixels (blue channel at (1,1) is 25: only one source pixel has blue 100), nearest/bilinear crops, scaledCropFits true/false cases, bicubic identity (scale 1) and mid-edge value, empty-source and tiny-scale cases.

## Deferred

Float-format (pf 4/5) scaling goes through the same per-pixel helpers via `img_clamp_f_of` but returns byte pixels written back through `image_set_vec4` (which converts for float formats); a dedicated float-output scaling buffer is not modelled. Downscale quality matches the original point-sampling filters — no area averaging, matching upstream.
