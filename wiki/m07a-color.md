# M07a — StarColor (color core)

Source: OpenStarbound/source/core/StarColor.hpp/.cpp (REA map ses_d5320182bffeO9V3Yu4ydBMMzk).

## Ported
- Storage: raw f32 [R,G,B,A], no clamp on store (rgbaf StarColor.cpp:61-72); byte ctor divides by 255 (:74-85).
- Default = (0,0,0,0) transparent (:219), not opaque black.
- Byte getters round(clamp(x,0,1)*255) (:253-267) — asymmetric vs free floatToByte truncation (StarMathCommon.hpp:297-302): 0.5f -> 128 vs 127 (tested).
- isClear alphaF==0 (:249-251); equality exact (:576-582).
- fromHex via hexToVec4B (:749-774): len 3/4 nibbles expanded, 6=RRGGBB, 8=RRGGBBAA; other -> None (orig throws); non-hex char -> 0 (:17-65 StarEncode). toHex 3 bytes iff alpha byte 255 else 4, lowercase, no # (:589-592).
- fromUint32/toUint32 AARRGGBB (:87-94,301-308).
- 20 named colors (:9-51) + case-insensitive lookup (:52-73,221-231); '#' prefix = hex; unknown -> None.
- hsva (:144-201) clamp inputs, s==0 gray, h*6==6->0; toHsva (:330-372); hue/saturation/value (:374-396); setHue/Saturation/Value clamp (:552-565); hueShift pfmod (:567-569).
- temperature (:96-125) clamp 1000-40000, /100, Tanner-Helland log/pow in f64 like orig. Tests: 1000K->(255,68,0), 3000K->(255,177,110), 5000K->(255,228,206), 20000K->(171,198,255) (color_test.cpp:10-39).
- sRGB toLinear/fromLinear (:527-541) pinned float ops copied verbatim (MSVC fast-math last-bit note :524-526).
- mix (:630-632) lerp clamp(amount) incl alpha; multiply all 4 (:634-636); fade (*=(1-v) then clamp :571-574); + componentwise no clamp (:638-640); * piecewise (:642-644).
- BUG preserved: contrasting/complementary (+120/+180 on [0,1] hue, :618-628) -> setHue clamps to 1.0, hsva maps h*6==6 to sector 0, so hue()==0 after (tested consciously).

## Deferred
- Fused byte variants hueShiftVec4B/shiftSaturationVec4B/scaleValueVec4B (:508-522,654-747) — high float-parity sensitivity, M07c candidate.
- operator<< stream output.

Gate: blood test 22/22, check ok, lint advice-only (pre-existing needless_clone).
