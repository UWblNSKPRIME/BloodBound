# M07n RecentColors memo (E42)

Source: game/StarImageProcessing.cpp:360-387 (RecentColors),
:393-400 (saturation), :537-541 (hue), :548-553 (brightness).

## Ported
- RecentColors { ins, outs }: 256 entries keyed by
  (pack(pixel) * 2654435761) >> 24 (Knuth multiplicative hash, top byte);
  pack = r | g<<8 | b<<16 | a<<24, unpack inverse. Entry in==0 means
  empty (alpha-0 pixels never reach apply, matching the original note).
- The wrapping multiply lives in recent_hash_idx annotated
  @overflow(wrap) (function-level attribute in Blood), matching C++
  unsigned wraparound.
- recent_apply_hue/sat/val(r, p, amt) -> (RecentColors, Pix4B): on a
  miss, compute via the existing M07g byte helpers
  (color_hue_shift_bytes / color_shift_saturation_bytes /
  color_scale_value_bytes) exactly as the original lambdas call
  Color::hueShiftVec4B / shiftSaturationVec4B / scaleValueVec4B, store
  packed out, set in=key; on a hit return the memoised pixel. The memo
  is pure (returned updated copy) instead of a mutable field.
- imgop_apply_per_pixel kinds 2/3/4 now thread a fresh memo through the
  pixel loop (one per operation, as in the original), guarded by the
  same p.a != 0 check and the same zero-amount early-outs.

Result-identical to the unmemoised M07i path by construction; the test
asserts memoised == direct helper output and that repeated colours in
one image map identically across all three operations.

## Deferred
None for image processing: the M07i deferred list is now fully closed
(3bpp E37, colorDirectives E36, border E40, replace chain E41, memo E42).
