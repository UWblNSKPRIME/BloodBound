# M07h Image scaling

Stage E32, closed out by E199. Port of `source/core/StarImageScaling.hpp/.cpp` (lines 1-162) over the M07b `StarImage` / `Pix4B` / `Pix4F` layer.

## Ported

| Blood | Original |
|---|---|
| `img_scaled_size` | `scaledSize` (StarImageScaling.cpp:9-14) — max(1, round(size*scale)) per axis, round = std::round (StarMathCommon.hpp:28, StarVector.hpp:308-312) |
| `img_nearest_col` | per-column/row index of `scaleNearestWindow` (cpp:41,43): clamp(round(pos/scale), 0, max) |
| `img_scale_nearest` / `img_scale_nearest_window` / `img_scale_nearest_cropped` | `scaleNearestWindow` (cpp:20-56): empty src fills zeros; indices per column/row; raw copy |
| `img_clamp_f_of` / `img_lerp_f` / `img_pix_from_f` | `bilinearPixel` (cpp:58-66): pos=vdiv((x,y),scale), floor part, fractional part, nested lerp(`f0*(1-t)+f1*t`, StarInterpolation.hpp:32-35) over 4 clamped neighbours |
| `img_scale_bilinear` / `img_bilinear_pixel` | `scaleBilinear` (cpp:73-83), `scaleBilinearCropped` (cpp:98-108) |
| `img_cubic4_scalar` / `img_cubic4_f` | `cubic4` (StarInterpolation.hpp:61-67), literal operation order |
| `img_bicubic_pixel` / `img_scale_bicubic` | `scaleBicubic` (cpp:110-160): 4 rows of cubic4 along X then one cubic4 along Y, clamp [0,255] |
| `img_scaled_crop_fits` | `scaledCropFits` (cpp:85-90) |

## Key semantics preserved

- **Bicubic neighbourhood** is `ipart+0..+3` on both axes (cpp:124-146), NOT a centred `ix-1..ix+2` window; each sample is `Image::clamp`-ed to the image edge (StarImage.cpp:493-501). At scale 1 with `cubic4(0,...)=f1` this samples `src(x+1,y+1)` clamped.
- **cubic4 / lerp literal forms**: `img_cubic4_scalar` evaluates `f1 + (f2 - f0 + (f0*2 - f1*5 + f2*4 - f3 + ((f1-f2)*3 + f3 - f0)*x)*x)*x*0.5` with the original grouping (StarInterpolation.hpp:61-67); `img_lerp_f` uses `a*(1-t)+b*t` (StarInterpolation.hpp:32-35). Both in f32.
- **`Vec4F(srcImage.clamp(...))`** goes through the byte accessor `Image::clamp` → `Vec4B` (StarImage.cpp:493-501) then `Vec4F(Vec4B)`: float pixels are quantised `uint8(clamp(f*255,0,255))` first (StarImage.cpp:410-422), RGB_F alpha reads 1.0, empty image gives {0,0,0,0}. `img_clamp_f_of` therefore always goes `image_clamp_pix` → `img_pix_to_f`.
- **Nearest copies raw bytes** (`memcpy` of `bytesPerPixel`, cpp:45-54): for float formats (pf 4 RGB_F / 5 RGBA_F) the raw fdata values are copied unchanged (no clamp, no quantisation), RGB_F stays 3 channels; byte formats go through `image_get_vec4`/`image_set_vec4`. Empty float src fills 0.0 in all channels.
- **Bilinear / bicubic output** is `Vec4B`: truncation `img_byte_trunc` (clamp [0,255] then cast, matching `Vec4B(clamp(...))` cpp:150-155 and `Vec4B(Vec4F)` StarArray.hpp:129-133) — not the project normalised conversion.
- **Nearest position** uses a real f32 division followed by round (ties away from zero); vector with sx=3/19.5 guards against a reciprocal-multiply rewrite (original keeps `volatile float scaleX/scaleY`, cpp:31-37).
- Cropped variants compute exactly the pixels of the full-scale image inside the window (offset applied before sampling); negative window origin is an upstream precondition (StarImageScaling.hpp:12-15) — the port clamps nearest and does not test outside it.

## Tests

- `M07h image scaling` — nearest 1x/2x, bilinear centre/corner (blue at (1,1) is 25), crops, scaledCropFits, bicubic scale 1 (all pixels `src(1,1)=(100,100,100,255)`) and scale (2,1) `(1,0)=(106,100,106,255)`, empty/tiny sources.
- `M07h image scaling parity` (E199) — bicubic overshoot/clamp on 4-pixel ramps, 3x2 bicubic lattice (incl. (5,3) where all 16 samples clamp to `src(2,1)=(170,180,190)`), bilinear lerp f32 vectors, nearest float raw copy (RGBA_F and RGB_F, full and cropped; columns use round so 2x1 scale 2 maps to source columns [0,1,1,1]), bilinear/bicubic float via byte-quantised clamp, empty float source, nearest real-division vector sx=3/19.5 → r [0,6,13,20,26,33], cropped == window of full image invariant.

## Deferred / accepted divergences

- No dedicated float-output scaling buffer is needed: nearest copies raw fdata, bilinear/bicubic write through the byte `Vec4B` path exactly as upstream (float-output item closed by E199).
- Bilinear `Vec4B(Vec4F)` in the original is a bare `static_cast` (UB above 255 if rounding overshoots); the port clamps — accepted safe divergence.
- Fast-math reciprocal-multiply for nearest is guarded only by the real-division vector test (compiler flags not audited).
- Per-pixel `.clone()` in the loops is a performance matter, not parity; left as a separate optimisation candidate.
- Downscale quality matches the original point-sampling filters — no area averaging.

## Verification

E199-T1 audit by `opencode-imp-01` (`coord/reports/E199-T1--opencode-imp-01--r1.md`); two report vectors were corrected against the original while applying the patch (bicubic (5,3) clamps to (170,180,190), nearest columns round(0.5)=1). Gate at commit: `blood test --engine native` 265/265, `blood check` ok, `blood lint` 0 errors, release build ok.
