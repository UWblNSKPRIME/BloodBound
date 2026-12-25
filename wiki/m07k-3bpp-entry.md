# M07k — 3bpp entry conversion (E37)

Source: core/StarImageProcessing.cpp:528-531 (processImageOperation entry).

## Ported
imgop_apply_one now converts a 3-byte-per-pixel image at entry before any
operation: BGR24 (pf 2) -> BGRA32 (pf 3), RGB24 (pf 0) -> RGBA32 (pf 1),
via the existing M07b image_convert (byte-order preserving, alpha filled
with 255). This matches the original image.convert call, so operations
that read/write alpha behave identically on 3bpp inputs. The result image
carries the new pixel format, exactly like the original (the image is
converted in place).

SetColor writes alpha 255 (original sets pixel[3] from the op color only
when the color has alpha; our M07i setcolor payload keeps alpha 255),
so the converted alpha of a converted+setcolor image is 255.

## Deferred
None for this entry conversion.
