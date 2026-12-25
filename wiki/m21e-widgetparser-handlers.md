# E113 M21e: WidgetParser handler config model

## Sources read (original)
- `OpenStarbound/source/windowing/StarWidgetParsing.cpp:123-202` buttonHandler, `:204-238` imageHandler, `:240-248` imageStretchHandler, `:250-290` spinnerHandler, `:292-377` radioGroupHandler, `:379-392` portraitHandler, `:394-448` textboxHandler, `:450-475` labelHandler, `:477-510` itemSlotHandler, `:512-561` itemGridHandler, `:563-582` listHandler, `:584-614` sliderHandler, `:616-626` largeCharPlateHandler, `:628-662` tabSetHandler, `:664-791` widget/container/layout/canvas/fuelGauge/progress/stack/scrollArea, `:793-818` common, `:820-837` parseImageStretchSet.
- `OpenStarbound/source/rendering/StarAnchorTypes.cpp:5-13` HorizontalAnchorNames (left/mid/right) + VerticalAnchorNames (bottom/mid/top); `StarAnchorTypes.hpp:7-19` enum orders.
- `OpenStarbound/source/windowing/StarGuiTypes.cpp:21-23` GuiDirectionNames (horizontal/vertical), `:9-19` otherDirection.
- `OpenStarbound/source/core/StarJsonExtra.cpp:166-183` jsonToRectI (4-array and nested 2-pair forms).
- `OpenStarbound/source/windowing/StarButtonGroup.hpp:17` NoButton = -1.

## Port
- Anchor/direction/textAlign code maps mirroring the enum maps; `wp_json_vec2i` (2-int array).
- `wp_common_apply` mirrors cpp:793-818 (rect wins over size/position, both rect forms; visible/focus/scissoring/mouseTransparent/data/zlevel). Children construction stays renderer-side.
- Handler config extraction: `wp_button_apply` (base required unless invisible, callback default = name must exist, textAlign default center + invalid rejected, disabled inverted), `wp_label_apply`, `wp_textbox_apply` (callback required, blur/enterKey/escapeKey callback lookups, textAlign default left), `wp_image_apply` (trim defaults to centered cpp:223-226), `wp_slider_apply` (gridImage required, showSpinner default true, range[3], jogImages, disabled inverted), `wp_progress_apply`, `wp_parse_stretch_set` (type repeat/stretch, other invalid), `wp_itemslot_callbacks` (".right"/".middle" suffix rule incl. "null" special case cpp:481-485), `wp_spinner_callbacks` (".up"/".down" required), `wp_layout_apply` (basic/flow/vertical + spacing/anchors), `wp_canvas_apply`.
- Callback-presence failures return None (original throws WidgetParserException); live WidgetPtr construction is renderer-side and out of scope.

## Test
`test "E113 widget parser handler configs"` - anchor/direction/textAlign codes, common rect/size/pos precedence incl. nested rect form, button/label/textbox/image/slider/progress/stretch/itemslot/spinner/layout/canvas config extraction with defaults and failure cases.

Gate: 176/176 tests, `blood check`, release build, priv-fn audit 0 unreferenced.
