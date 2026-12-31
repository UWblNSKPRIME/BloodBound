# E225-T1 — midori-imp-e225b — r1

**Status: sandbox draft complete for E225b (TextPainter metrics / wrap / commands / glyph quads); ready for ORC integration.** E225b is implemented in `/tmp/midori/e225b/parts/impl1.blood` (1,213 lines, 68 `priv fn tp_*`, 10 `priv struct Tp*`, 8 `priv const TP_*`) + `tests1.blood` (476 lines, 12 test helpers, 7 test blocks under `bloodbound.E225b`). Probe against `main.blood` snapshot `73e92d9ac992f7e3636c55a8e8679b3327438bc4f4f0202b47b329afe8691738` (142,333 lines): `blood check probe.blood` -> `ok: check`; targeted `-k 'bloodbound.E225b'` -> `passed=7 failed=0`. Collision scan: 98 top-level names, 0 collisions; `main.blood` had 0 existing `tp_`/`Tp` top-level symbols. Integration into `main.blood`, wiki, gates and independent verification remain ORC's.

## Read

- Original (`OpenStarbound/source`, read-only, never modified):
  - `rendering/StarTextPainter.hpp:1-106` (full: `FontMode` `:12`, `fontModeToColor` `:17-19`, `TextPositioning` `:23-42`, `TextPainter` declarations `:46-104`).
  - `rendering/StarTextPainter.cpp:1-541` (full: `TextPositioning` ctors/toJson/translated `:6-35`; ctor `:37-46`; render*/determine* `:48-88`; `glyphWidth`/`stringWidth` `:90-127`; `processWrapText` `:129-228`; `wrapTextViews` `:230-247`; `wrapText` `:249-269`; setters `:271-315`; `reloadFonts` `:317-335`; `cleanup` `:337-339`; `applyCommands` `:341-372`; `modifyDirectives` `:374-382`; `doRenderText` `:384-411`; `doRenderLine` `:413-455`; `doRenderGlyph` `:457-503`; `renderPrimitives` `:505-513`; `renderGlyph` `:515-525`; `loadFont` `:527-539`).
  - `core/StarText.hpp:1-44`, `core/StarText.cpp:1-81` (`TextStyle` defaults `:14-26`, escape constants `:28-37`, `processText` `:46-78`).
  - `core/StarFont.hpp:1-51`, `core/StarFont.cpp:1-170` (`setPixelSize` `:58-67`, `width` `:77-87`, `render` `:105-163`, `exists` `:165-168`).
  - `rendering/StarAnchorTypes.hpp:1-21`, `.cpp:1-14` (name maps).
  - `rendering/StarFontTextureGroup.hpp:1-58`, `.cpp:1-134` (seam shape only: `switchFont` `:16-26`, `addFont` `:32-34`, `clearFonts` `:36-39`, `setFixedFonts` `:41-48`, `glyphTexture` `:50-107`, `glyphWidth` `:117-121`, `getFontForCharacter` `:123-131`).
  - Supporting reads: `core/StarColor.cpp:221-231,253-285,314-316` (`Color(String)`, `toRgba` rounding), `core/StarJson.cpp:344-600,1026-1036` (get/opt/optUInt/ptr), `core/StarJsonExtra.cpp:30-39` (`jsonToVec2F`), `core/StarRect.hpp:272-336,368-391` (`Box()` zero, `withSize`, `combine`), `core/StarVector.hpp:308-313,325` (`Vector::round` -> `std::round`), `core/StarMaybe.hpp:56-64` (`value()` default), `core/StarMathCommon.hpp:297-306` (`floatToByte`/`byteToFloat`), `core/StarStringView.cpp:152-166,356-376` (`forEachSplitView`, char-indexed `substr`).
- Blood (`main.blood` snapshot `73e92d9a…`, 142,333 lines; parts were developed against snapshot `93afb2b9…` and re-verified on `73e92d9a…`):
  - E225a integrated: `rd_map_key_err` `:130621`, `rd_texture_make` `:130693`, `rd_quad_tex_min` `:130772`, `rd_renderer_render` `:131046`, `RdRenderer`/`RdPrimitive`/`RdQuad`/`RdTexture`/`RdRectF`/`LV2`, `rd_prim_quad`, `rd_rectf`, `rd_rectf_with_size`, `rd_rectf_xmin/ymin/xmax/ymax/width`, `rd_v2`, `rd_v2_eq`, `rd_renderer_immediate`.
  - Reused existing models: `TextStyleM`/`tstyle_default` (`:44786-44801`), `FontM`/`font_load`/`font_set_pixel_size`/`font_width`/`font_exists` (`:39747-39785`), `color_from_name`/`color_red`/`color_green`/`color_blue`/`color_alpha`/`color_set_alpha_f`/`color_alpha_f` (`:256-489`), `spt_vec2f`/`spt_to_string`/`spt_arr2_f64` (`:54440-54530`), `star_json_get_key`/`star_json_opt_key`/`star_json_opt_uint`/`star_json_type_name` (`:7610-7893`), `bytes_of_str`/`slice_bytes`/`utf8_or_empty`/`starts_with_str` (`:4168,4415,4426,4468`), `star_chars_vec`/`star_str_from_chars` (`:7245-7255`), `fmin32`/`fmax32`/`byte_to_float`/`float_to_byte_f32`/`num_i64_str` (`:109-116,3591`).
- Wiki/reports: `coord/reports/E225-T1--midori-imp-e225--r1.md` (wave split for E225b: `core/StarText.hpp:11-40`, `core/StarText.cpp:6-79`, `core/StarFont.hpp:9-51`, `.cpp:10-170`, `rendering/StarAnchorTypes.*`, `rendering/StarTextPainter.hpp:12-106`, `.cpp:6-31,48-88,90-127,129-228,230-273,275-315,341-382,384-455,457-525`), `coord/reports/E225-T1--freecode-rcn-03--r1.md` §1.5/§6 (vectors V8-V13), `docs/WORKFLOW.md`, `AGENTS.md`.

## What changed (patch proposal)

Append `/tmp/midori/e225b/parts/impl1.blood` (`:1-1213`) and `/tmp/midori/e225b/parts/tests1.blood` (`:1-476`) at the end of `main.blood` (no existing lines change; Blood forward references). SHA256: `impl1.blood` `697c85a9fee79edfad0d19377728e435cee90a2aae753b5036dd1f3d7eac4654`; `tests1.blood` `dba7845572946caed3dc03d60908a2a85263beca83e665366d9dc922ee9d5a4a`; probe `3e2097d724f464f832514c8faad4e5ce1e753da518376e1823e361bd7ad040b3` (base snapshot `73e92d9a…`).

New symbols: 8 `priv const TP_*` (anchor / font mode codes), 10 `priv struct Tp*` (`TpTextPositioning`, `TpGlyphTex`, `TpAdv`, `TpFontEntry`, `TpGlyphSlot`, `TpFontGroup`, `TpPainter`, `TpTextEvent`, `TpWrapCall`, `TpCharOff`), 68 `priv fn tp_*`; test-local `tp_test_*` helpers (12) and 7 test blocks `bloodbound.E225b ...`.

| Item | Original | Blood (sandbox `impl1.blood`) | Result |
|---|---|---|---|
| Anchor maps | `HorizontalAnchorNames`/`VerticalAnchorNames` (`StarAnchorTypes.cpp:5-13`), case-insensitive `getLeft` (`StarBiMap.hpp:121-125`), missing key `Key '<k>' not found in Map::get()` (`StarMap.hpp:184`) | `TP_HANCHOR_*`/`TP_VANCHOR_*`; `tp_anchor_h_name/parse`, `tp_anchor_v_name/parse` (reuses `rd_map_key_err`) | match |
| `fontModeToColor` | Shadow -> `Color::Black`, else `Color::Clear` (`StarTextPainter.cpp:17-19`) | `tp_fontmode_to_color` -> `(0,0,0,255)` / `(0,0,0,0)` | match |
| `TextPositioning` ctor/sub/translated | pos (0,0), Left, Bottom, empty Maybes; `translated` adds pos (`:6-14,33-35`) | `tp_positioning_new/positioning/translated` | match |
| `TextPositioning(Json)` | `position` required via `opt().apply(jsonToVec2F).value()` (missing/null -> Json null -> `Json not an array of size 2 in jsonToVec2F`); anchors `getString(k, def)` default `"left"`/`"top"` (Null -> def, non-string -> `Cannot convert from <t> to string`); `optUInt` wraps/truncates to `unsigned`; missing/null -> None; non-number -> `Improper conversion to unsigned int from <t>` (`:16-22`) | `tp_positioning_from_json` implements the same order/errors; u32 truncation via `& 0xFFFFFFFF` | match (top-default quirk reproduced) |
| `toJson` | keys `position` (`[x,y]`), `horizontalAnchor`, `verticalAnchor`, `wrapWidth` (null when None); `charLimit` omitted (`:24-31`) | `tp_positioning_to_json` builds ordered `std.json.Value.Object`; same 4 keys; charLimit not serialized | match (quirk) |
| Glyph width | `glyphWidth(c)` -> `FontTextureGroup::glyphWidth` = `getFontForCharacter`, `setPixelSize(fontSize)`, `Font::width` (`StarTextPainter.cpp:90-92`, `StarFontTextureGroup.cpp:117-121`, `StarFont.cpp:58-87`) | injected advances per (font, char) through `FontM` `font_set_pixel_size`/`font_width`; fallback when active font lacks the glyph and fallback is set | match (FreeType/emoji Deferred) |
| `stringWidth` | empty -> 0; font/setFont commands (`reset`/`set`/`font=`) split on `,`; width per char; `charLimit` counts chars (`:94-127`) | `tp_string_width` over `tp_text_events` + `tp_font_cmds`; same command semantics; returns active font side effect in painter | match |
| `processWrapText` | escape scan (`AllEsc`/`AllEscEnd`), command skip, `\n`/`\v` split, split on `' '`/`'\t'`, wrap when `lw+cw > wrapWidth`, long-word split at iterator, `finished` flag, callback false aborts (`:129-228`) | `tp_process_wrap_text` on code points with byte offsets; `stop_after` models the callback return; `TpWrapCall{text,line,start,end}` | match |
| `wrapTextViews`/`wrapText` | view merge on same line+contiguous; text result pushes on line change and at end if current non-empty (`:230-269`) | `tp_wrap_text_views`, `tp_wrap_text` (`\n` -> views `[""]`, text `[]`; `\nab` -> both `["","ab"]`) | match |
| Style setters | `fontSize/setFontSize/setLineSpacing/setMode/setFontColor/setProcessingDirectives/setFont/setTextStyle/clearTextStyle` (`:271-315`) | `tp_font_size`, `tp_set_*`, `tp_clear_text_style` (directives string assignment only; border `includeTransparent` is E225d) | match |
| `applyCommands` | `reset`/`set`/`shadow`/`shadow=`/`noshadow`/`font=`/`directives=`/`backdirectives=`/else `Color(name)` with alpha `a*saved_a/255` then `toRgba`; Color/Json failures ignored (`:341-372`) | `tp_apply_commands`/`tp_apply_command`; same order; alpha `f32 a * saved[3] / 255` then `color_*` rounding; invalid colors leave state | match |
| `doRenderGlyph` | newline/cr/vtab -> `RectF()`; h/v offsets; shadow alpha `uint8(color[3]*byteToFloat(shadow[3]))`, then `floatToByte(alpha*(1.5-0.5*alpha))`; shadow at `(0,-2)`, back pass, front pass routed to buffers or immediate (`:457-503`) | `tp_do_render_glyph` with same formula (u8 truncation and floatToByte non-clamped) and destinations 0/1/2/3 | match |
| `renderGlyph` | `!fontSize` return; colored glyph forces color RGB 255; `Vec2F::round(screenPos + offset*scale)`; `RenderQuad(tex, min, scale, color, 0.0f)` (`:515-525`) | `tp_render_glyph_prim` via `rd_quad_tex_min` + `std.f32.round` | match |
| `renderPrimitives` | shadow, back, front appended to `immediatePrimitives()` (`:505-513`) | `tp_render_primitives` (same order) | match |
| `doRenderLine` | reload poll; right/mid shift via `stringWidth` (`floor(w/2)`); events in order; `charLimit` decrement before char; stops at 0 (`:413-455`) | `tp_do_render_line` | match |
| `doRenderText` | empty -> `RectF(pos,pos)`; height `(lines-1)*lineSpacing*fontSize+fontSize` (f32 -> int); Bottom/Mid y shift; per-line `pos.y -= fontSize*lineSpacing`; restore settings + `switchFont` (`:384-411`) | `tp_do_render_text`; zero-line input documented Divergence | match |

## Independent recomputations

Vectors recomputed independently with Python (`/tmp/midori/e225b/oracle.py`, f32 via `struct`; output `logs/oracle.log`, `logs/oracle2.log`) from the C++ formulas, then asserted in `tests1.blood`. No expected value was copied from Blood.

| Input | Expected (C++ formula) | Blood actual | Method |
|---|---|---|---|
| mono widths a/b/c/d/space/tab = 8/6/4/8/4/4; big a/b/c = 16/16/12 | `(adv+32768)/65536` (`StarFont.cpp:83`) | matches (`tp_glyph_width`) | oracle table |
| `stringWidth` "ab", limit 0/1/2 | 14 / 8 / 14 | 14 / 8 / 14 | oracle + assert |
| `stringWidth` "a^font=big;b" (font mono) | 8 + 16 = 24, active font `big` | 24, active `big` | oracle + assert |
| `stringWidth` "a^set;b^font=big;c^reset;d" | 8 + 6 + 12 + 8 = 34, active `mono` (`set` only saves; reset restores `setFont = mono`) | 34, active `mono` | oracle + assert |
| `stringWidth` "a^#ff0000;b" | 14 (color command has no width) | 14 | oracle + assert |
| fallback: active `partial` (a), fallback `fallback` (b=20) | glyphWidth a=8, b=20 | 8, 20 | assert |
| wrap `"ab cd"` None / 12 / 10 | views `["ab cd"]` / `["a","b","cd"]` / `["a","b","c","d"]` | same; text same | oracle + assert |
| wrap `"ab\tcd"` 12, `"aaaa"` 10, `"aaa bbb"` 20 | `["a","b","cd"]`, 4x`"a"`, `["aa","a","bbb"]` | same | oracle + assert |
| wrap `"ab\ncd"`, `"ab\vcd"`, `"ab\n"`, `"\nab"`, `"\n"`, `""` | `["ab","cd"]`, `["ab","cd"]`, `["ab"]`, `["","ab"]`, views `[""]`/text `[]`, `[]`/`[]` | same | oracle + assert |
| wrap `"a^font=big;bb"` None / 12 | `["a^font=big;bb"]` / `["a^font=big;","b","b"]` | same (raw codes kept in slices) | oracle + assert |
| callback abort (`stop_after` 0/1/2 on `"ab\ncd"`) | calls 1/false, 2/false, 2/true | same | assert |
| shadow alpha (shadow a, color a) | (255,255)->255; (200,128)->130 | 130 on quad `(0,0,0,130)` | oracle f32 + assert |
| multi-line heights 2 lines, fs 8, ls 1.3 / 2.0 | 18 (y shift 10, step 10.4) / 24 (shift 16, step 16) | bounds y min 99.6 / max 118; ls2: 100..124 | oracle + assert |
| `renderLine("ab", (10,20) left/bottom)` | quads a@(11,20) tex 11 6x8, b@(19,20) tex 12 5x8; bounds (10,20)-(24,28) | matches (`round(18.5)=19`) | oracle + assert |
| anchors at x=100 right / mid | bounds (86,20)-(100,28) / (93,20)-(107,28) | matches | assert |
| vertical anchors line: top / mid at y=20 | bounds (10,12)-(24,20) / (10,16)-(24,24) | matches | assert |
| `determineTextSize("ab\ncd", (10,100))` bottom / mid / top | (10,99.6)-(24,118) / (10,90.6)-(24,109) / (10,81.6)-(24,100) | matches (mid/top include per-glyph vOffset) | oracle + assert |
| charLimit 3 across lines `"ab\ncd"` | 3 quads, bend at line 2 (10,100); bounds (10,99.6)-(24,118) | matches | assert |
| charLimit 2 across lines | stops after line 1; 2 quads; bounds (10,110)-(24,118) | matches | assert |
| right anchor + charLimit 1 (`"ab"`) | pos.x = 100-8; bounds (92,20)-(100,28) | matches | assert |
| glyph rounding negative: pos (-3,5), offset (0.5,0.25) | `round(-2.5) = -3` | quad min (-3,5) | oracle + assert |
| command ordering quirk `"a^shadow;b^noshadow;c"` | immediate `[a, c, b_shadow, b_front]` (buffers appended at `renderPrimitives`) | 4 quads: a, c, shadow@(19,18), front@(19,20) | assert |
| `render_line` color command with settings alpha 128 | saved settings untouched by `renderLine` -> red alpha 255; `renderText` saves -> red alpha 128 | matches | assert |
| `renderText` `"a^set;b^#ff0000;c^reset;d"` (alpha 128) | colors white, white, red(128), white(128) | matches | assert |
| directives keys: `directives=src`, `backDirectives=back`, shadow+back | back tex 31, front tex 21, shadow tex 31 (order shadow, back, front) | matches | assert |
| colored glyph 'b' (color 10,20,30,128) | quad color (255,255,255,128) | matches | assert |
| JSON `{"position":[10.5,20.25],"horizontalAnchor":"Mid","verticalAnchor":"bottom","wrapWidth":80,"charLimit":7}` | ok; pos, anchors, Some(80)/Some(7) | matches | assert |
| JSON `{"position":[1,2]}` | h left, v TOP (default quirk), None/None | matches | assert |
| JSON errors: `{}`, `position:null`, `[1]`, `[1,"x"]`, anchor `bogus`, anchor `5`, `wrapWidth:"x"`, input `5` | verbatim texts (`Json not an array of size 2 in jsonToVec2F`, `Improper conversion to double from string`, `Key 'bogus' not found in Map::get()`, `Cannot convert from int to string`, `Improper conversion to unsigned int from string`, `Cannot call get with key on Json type int, must be Object type`) | matches | assert |
| JSON `wrapWidth: 4294967297` | `Some(1)` (u32 truncation) | matches | assert |
| toJson keys/order | `{"position":[1.0,2.0],"horizontalAnchor":"mid","verticalAnchor":"top","wrapWidth":60` prefix; `wrapWidth` Null when None; `charLimit` absent | matches | assert |

## Commands

All heavy runs went through the machine-wide slot wrapper (no git, no installs; original read-only). Slot 1 was held by another agent's long batch for part of the work; slot 2 was used.

| Command | Result |
|---|---|
| `cp BloodBound/{package.blood,workspace.blood} probe/ && cp -r BloodBound/{pkg,vendor} probe/` + `cp BloodBound/main.blood base_main2.blood` + `cp base_main2.blood probe/probe.blood && cat parts/impl1.blood parts/tests1.blood >> probe/probe.blood` | snapshot `73e92d9a…` (142,333 lines) + parts = `probe.blood` 144,022 lines; `probe/` has one `.blood` file at root (`r2` added `vendor/` for the lua53 FFI link, as in E225a) |
| collision scan: each top-level name of parts vs `main.blood` (`grep -cE "^(priv )?(fn\|struct\|const\|enum) <name>\b"`) | 98 names, 0 collisions; 0 existing `tp_*`/`Tp*` top-level symbols in `main.blood` |
| `cd probe && bash /c/Users/freska/.capy/artifacts/captain-midori/scripts/blood-run.sh "/d/Projects/BloodStarBound/.blood-0.0.28/bin/blood.exe" check probe.blood` | `ok: check` (exit 0; `logs/check6.log`) |
| `cd probe && bash ... blood.exe test --engine native probe.blood -k 'bloodbound.E225b'` | `ok listed=0 picked=7 executed=7 passed=7 failed=0 skipped=0 refused=0` (exit 0; `logs/test4.log`) |
| `python3 oracle.py`, `python3 oracle_extra.py` (in `/tmp/midori/e225b`) | vectors printed (`logs/oracle.log`, `logs/oracle2.log`) and asserted in tests |
| earlier dev runs | `logs/check1.log` (`.to_u64` on u64 refused, 10), `logs/check3.log` (fixed), `logs/check4.log`/`check5.log` `ok: check`, `logs/test1.log` 2/7, `logs/test2.log` 6/7, `logs/test3.log` 7/7 — all on the earlier `93afb2b9…` snapshot; final `check6`/`test4` on `73e92d9a…` |

Full suite was not run (optional for a draft; ORC runs it on integration).

## Deferred / risks

**Injected seams in E225b (explicit):**
- `FontTextureGroup` (`rendering/StarFontTextureGroup.cpp:16-131`) is replaced by registrations on the painter: `tp_add_font(name, FontM, advances)`, `tp_set_fixed_fonts(default, fallback, emoji)`, `tp_register_glyph(font, char, size, directives, texture, colored, offset)`. Glyph width still runs `FontM` (`font_set_pixel_size` + `font_width` with injected 16.16 `linearHoriAdvance`; missing advance = 0). FreeType rasterization, directive image operations (`Directives::loadOperations`, border `includeTransparent`, `StarTextPainter.cpp:374-382`), the glyph cache/TTL (`cleanup(int64_t)` is a no-op seam), the emoji font selection (`StarFontTextureGroup.cpp:123-131`) and `glyphTexturePtr` are Deferred to E225d.
- `reloadFonts` asset scan (ttf/woff2 `scanExtension`, `/interface.config:font.defaultFont|fallbackFont|emojiFont`, `loadFont` alphaThreshold, `StarTextPainter.cpp:317-335,527-539`) is Deferred; the reload tracker is injected as `tp_trigger_reload` polling `reload_triggered` in `doRenderLine`. On trigger the model clears fonts/glyph slots/fixed indices (`clearFonts` + `cleanup(0)` observed). Divergence: C++ `clearFonts` leaves `m_activeFont`/`m_fontName` and the old default shared_ptr alive; the value model has no kept font.
- Missing glyph texture returns an empty marker (id 0, 0x0, offset 0) rather than dereferencing a real texture group.

**Documented divergences:**
- Errors are returned as `(bool, str)` instead of throwing `JsonException`/`ColorException`/`MapException`; texts are verbatim for the reachable paths. `toJson` invalid-anchor error uses the numeric value text (unreachable from valid constructors).
- Zero-line strings (only escape commands, e.g. `"^red;"`): `doRenderText` in C++ computes `height = (lines.size() - 1) * ...` with `size_t` underflow and a float->int UB conversion; the model applies no vertical shift and returns a zero-size rect at `pos` (settings still restored + `switchFont`).
- `wrapText`: `result.append(std::move(current))` leaves a moved-from `std::string` (unspecified in C++, empty on libstdc++/MSVC); the model clears it.
- `TextStyleM.line_spacing` is f64 (E176 model); height/step math narrows to f32 before arithmetic (`(n-1) * ls * fs + fs`, int truncation; `(height - fontSize) / 2` integer division). `wrapWidth`/`charLimit` are u32-truncated `Option<i64>` (`Maybe<unsigned>`).
- `FontM` reuse (E156): `font_set_pixel_size` updates `pixel_size` even when `loaded == false`, while C++ only writes `m_pixelSize` when `m_fontImpl` exists; a null/empty font buffer (`FontException`) yields width 0 and no glyph instead of throwing.
- No active font (`active_idx < 0`) yields width 0 and no glyph; C++ would dereference `m_activeFont`.
- Glyph texture lookup key uses the directive string; `Directives::hash` parity (XXH3 vs E170's stand-in) is E225d's cache-key decision.
- `renderText`/`renderLine` positional `charLimit` copy is discarded like C++ (the position's limit is never written back).

**Risks for ORC:** `main.blood` moved twice while this draft ran (captured at `73e92d9a…`, 142,333 lines) — re-run the collision scan and both gates after appending. `probe/` needs `vendor/` for native links. No FFI/GL: pure value code, DCE expected.

**Independent VER counterexample suggestions:** `"a^set;b^font=big;c^reset;d"` width (34 with mono; `set` only saves before `font=big`); `"\n"` views `[""]` vs wrapText `[]`; `"\nab"` keeps leading empty line; `"ab cd"` wrap 12 -> `["a","b","cd"]` (long-word split at iterator); tab as split point; escape-aware slicing `"a^font=big;bb"` wrap 12; shadow alpha `(200,128)->130`; `Vec2F::round` half away from zero (offset 0.5 at 18.0 -> 19; -2.5 -> -3); mid/top vertical anchors applying per-glyph vOffset inside multi-line bounds; charLimit crossing lines (stop after line end check); `renderLine` not saving `savedSettings` (color alpha scaling differs from `renderText`); `"a^shadow;b^noshadow;c"` buffer ordering `[a,c,b_shadow,b_front]`; shadow-with-back using `backDirectives` for the shadow pass; JSON `verticalAnchor` default `"top"` vs ctor `BottomAnchor`; `wrapWidth` u32 truncation; `toJson` omitting `charLimit`.

## Next step

ORC (BLOO-2): append `parts/impl1.blood` + `parts/tests1.blood` to `main.blood`, write the `wiki/m12r2-*.md` page (E225b), run gates (`blood check`, targeted `bloodbound.E225b` 7/7, full base+7, lint, release build, preview) and assign an independent VER (not the author) with the counterexamples above. Next wave per the split: E225c (Drawable/ImageMetadataDatabase/DrawablePainter) or E225d (FontTextureGroup/AssetTextureGroup + TextPainter binding) on top of E225b's seams.

### Reproduce

```bash
rm -rf /tmp/midori/e225b/probe && mkdir -p /tmp/midori/e225b/probe
cd /tmp/midori/e225b
cp /d/Projects/BloodStarBound/BloodBound/{package.blood,workspace.blood} probe/
cp -r /d/Projects/BloodStarBound/BloodBound/pkg /d/Projects/BloodStarBound/BloodBound/vendor probe/
cp /d/Projects/BloodStarBound/BloodBound/main.blood probe/probe.blood   # any snapshot >= 93afb2b9
test ! -f parts/impl1.blood && echo "missing parts" || cat parts/impl1.blood parts/tests1.blood >> probe/probe.blood
cd probe
bash /c/Users/freska/.capy/artifacts/captain-midori/scripts/blood-run.sh "/d/Projects/BloodStarBound/.blood-0.0.28/bin/blood.exe" check probe.blood
bash /c/Users/freska/.capy/artifacts/captain-midori/scripts/blood-run.sh "/d/Projects/BloodStarBound/.blood-0.0.28/bin/blood.exe" test --engine native probe.blood -k 'bloodbound.E225b'
```
