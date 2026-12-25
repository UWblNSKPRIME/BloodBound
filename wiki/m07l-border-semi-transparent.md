# M07l Border semi-transparent exactness (E40)

Source: game/StarImageProcessing.cpp:623-674 (BorderImageOperation),
StarColor.cpp (rgba:78, toLinear/fromLinear:594-616, mix:630, toRgba:314).

## Key fact about the parser
imageOperationFromString:border/outline (cpp:207-218) always sets
includeTransparent=false. But processImageOperation still evaluates
pixel[3]!=0 && includeTransparent branches for programmatically built
operations. The port now models both paths exactly.

## Ported
- imgop_border_mix_norm(s,e,percent): Color::mix in normalized [0,1]
  space: s/255 + (e/255 - s/255)*clamp(percent,0,1). (percent here is
  (dist-1)/(2*pixels-1), already within [0,1].)
- imgop_border_semi_pixel(p, st, en, percent, outline_only):
  - outlineOnly: rgb = mix; alpha = (1-pa)*min(pa,0.5)*2 (cpp:650-652).
  - else: colorA = colorA + pixelA*(1-colorA); pixelF and color both
    convertToLinear; color = color.mix(pixelF, pixelA); convertToSRGB;
    alpha= colorA (cpp:654-662). Byte conversion is ToRgba:
    round(clamp(x,0,1)*255) via existing color_chan_byte.
- imgop_apply_border gained a found flag (original dist<INT_MAX check,
  cpp:646) since dist==INT_MAX can also occur when the only opaque
  neighbour is at Manhattan distance 2*pixels; semi branch selected by
  p.a != 0 (cpp:648) inside the still-entry if(pixel[3]==0 ||
  includeTransparent && [3]!=255) guard — with includeTransparent=false
  the semi sub-branch is unreachable through parsing, and the factored
  helper is unit-tested directly.

## Covered by test "M07l border semi-transparent exact"
- outlineOnly alpha shaping: pa=128/255 -> 127, pa=64/255 -> 96,
  pa=255 -> 0; rgb straight mix at percent 0 and 1.
- non-outline linear mix: white a=128 over black mix -> 188;
  black a=128 over red a=0 mix -> r=187,a=128.
- outline integration on a 1x1 opaque image: centre cleared, ring red.

## Deferred
RecentColors 256-entry memo and replace bitmap fast paths (performance
only, result-identical) — unchanged from M07i.
