# E225-T1 (E225b) — midori-ver-drafts — r2

**Verdict: ACCEPT.** E225b (`1766a66`, lines `142341..144030`) is integrated code-identical to the reported draft, its 7 tests pass on the wave-3 snapshot, and the text-painter metrics/commands/glyph code matches `rendering/StarTextPainter.cpp` on the spots that matter (commands, anchors, shadow alpha, glyph rounding, buffer order).

## State verified

- Commit `1766a66`; `git show 1766a66:main.blood` = 144,030 lines (LF blob SHA-256 `d70c223a2f71802327c5a394ab614509122eaabd3ecdf34c826629640b1e2037`; ORC's `d9bd376f…` is the CRLF working copy — same line count).
- E225b block `142341..144030` (1,690 lines): impl `142341..143553`, tests `143636..144030`; draft `/tmp/midori/e225b/parts/impl1.blood` (1,213 lines, SHA-256 `697c85a9…4654`) + `tests1.blood` (476 lines, SHA-256 `dba78455…5a4a`). Non-comment code lines 1,543 = 1,543 identical.

## Read: original vs integrated

| Item | Original | Blood | Result |
|---|---|---|---|
| `glyphWidth` | `StarTextPainter.cpp:90-92` + `StarFontTextureGroup.cpp:117-121` (`setPixelSize(fontSize)` then `Font::width`) | `tp_glyph_width` `142653` | Match (advances injected per font/char; FreeType is Deferred). |
| `stringWidth` | `:94-127`: empty → 0; font commands split on `,`: `reset` restores `setFont`, `set` saves current, `font=` switches; per-char width with `charLimit` decrement | `tp_string_width` `142961-143015`, `tp_apply_command` | Match; commands run through the same `,` split and `charLimit` counts rendered chars. |
| `applyCommands` | `:341-372`: `reset` restores `m_savedRenderSettings` + switch font; `set` saves; `shadow` (len 6) → black, `shadow=` → `Color(substr(7))`; `noshadow` → clear; `font=`; `directives=`; `backdirectives=`; else `Color(name)` with `setAlphaF(alpha * saved.a / 255)` then `toRgba`; Color/Json failures ignored | `tp_apply_command` `142961-143015` | Exact branch order and texts; alpha math is `(a * saved_alpha) / 255` in f32 then `toRgba` rounding; invalid colours leave state unchanged. |
| `doRenderText` | `:384-411`: empty → `RectF(pos,pos)`; `m_savedRenderSettings = m_renderSettings`; height `(lines-1)*lineSpacing*fontSize + fontSize`; Bottom/VMid shifts; loop lines with `pos[1] -= fontSize*lineSpacing`; restore settings and switch font | `tp_do_render_text` `143460-143518` | Match, including the saved-settings assignment (so a later `reset` inside text restores the pre-call settings). |
| `doRenderLine` | `:413-455`: reload tracker; Right shift `-stringWidth(substr(0,charLimit))`, HMid `-floor(width/2)`; per char decrement `charLimit` before glyph, stop at 0; `pos[0] += glyphBounds.width()`; commands via `applyCommands`; **does not touch `m_savedRenderSettings`** | `tp_do_render_line` `143395-143459` | Match; the line path leaves `saved_settings` untouched (checked directly). |
| `doRenderGlyph` | `:457-503`: `\n`/`\v`/`\r` → empty rect; right `-width`, mid `-floor(width/2)`; vmid `-floor(fontSize/2)`, top `-fontSize`; shadow alpha `u8(color.a * byteToFloat(shadow.a))`, then `floatToByte(alpha*(1.5-0.5*alpha))`; shadow at `(0,-2)` with back directives if present; back pass; front pass routed to buffers when shadow/back else immediate | `tp_do_render_glyph` `143317-143394` | Match, including the u8 truncation (`to_u8`), non-clamping `floatToByte(..., false)` and the `(hasShadow || hasBack)` destination rule (`0/1/2/3`). |
| `renderGlyph` / `renderPrimitives` | `:505-525`: colored glyph forces RGB 255; `Vec2F::round(screenPos + offset*scale)` (half away from zero); buffers appended shadow → back → front | `tp_render_glyph_prim` `143281-143316`, `tp_render_primitives` `143369-143394` | Match. |

## Commands

Probe `/tmp/midori/ver-drafts/r4/probe_w3/` = committed wave-3 `main.blood` + package files.

| Command | Result |
|---|---|
| `check probe.blood` | `ok: check`, exit 0 |
| `test --engine native probe.blood -k 'bloodbound.E225b' -k 'bloodbound.E221b'` | `picked=15 executed=15 passed=15 failed=0` (E225b 7/7) |

## Deferred (unchanged)

FreeType glyph rasterisation/textures, directives' border `includeTransparent` (E225d), effects scripts.

## Next step

No change requested for E225b.
