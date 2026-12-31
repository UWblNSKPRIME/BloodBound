# M12r2 — TextPainter metrics, wrap, commands and glyph quads (E225b)

Appended to `main.blood` at 142 341–144 030 (impl 142 341–143 554, tests 143 636–144 030). Draft by BLOO-36 (`coord/reports/E225-T1--midori-imp-e225b--r1.md`), `tp_*` / `Tp*` / `TP_*` names, 86 new symbols, 0 collisions against `main.blood`.

## Originals ported

- `rendering/StarTextPainter.hpp:1-106`, `rendering/StarTextPainter.cpp:1-541` — `TextPositioning` ctor/`toJson`/translated, `TextPainter` ctor, `determine*`/`render*`, `glyphWidth`/`stringWidth`, `processWrapText`, command parsing and glyph quad emission.
- `core/StarText.hpp:1-44`, `core/StarText.cpp:1-81` — `TextStyle` defaults, escape constants, `processText`.
- `core/StarFont.hpp:1-51`, `core/StarFont.cpp:1-170` — `setPixelSize`, `width`, `render`, `exists`.
- `rendering/StarAnchorTypes.hpp/.cpp`, `rendering/StarFontTextureGroup.hpp/.cpp` (seam shape only), `core/StarColor.cpp:221-231,253-285,314-316`, `core/StarJson.cpp:344-600,1026-1036`, `core/StarJsonExtra.cpp:30-39`.

## Tests

7 blocks `bloodbound.E225b ...` (anchors positioning and json; glyph/string width and fonts; set/font/reset widths; renderLine savedSettings; "\n" view vs text; mid/top vOffset; shadow alpha; round half-away-from-zero; shadow/noshadow buffer order).

## Gates (ORC, blood 0.0.28, cache `.blood-0.0.28\cache`)

| Gate | Result |
|---|---|
| `blood check main.blood` | ok |
| targeted `bloodbound.E225b` | 7/7 |
| full suite | 632/632 passed, failed=0 |
| `blood lint main.blood` | 0 `: error lint` |
| release build | ok, SHA-256 `610a2adc…` |
| preview | exit 0, `OK 102 sources` |

## Deferred

Later E225 waves (font texture group rendering, text renderer integration) and live wiring of the font atlas remain open with E225-T1.
