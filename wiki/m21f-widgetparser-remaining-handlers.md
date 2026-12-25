# E114 M21f: WidgetParser remaining handlers

## Sources read (original)
- `OpenStarbound/source/windowing/StarWidgetParsing.cpp:292-377` radioGroupHandler (per-button fallback chains + NoButton default).
- `OpenStarbound/source/windowing/StarWidgetParsing.cpp:379-392` portraitHandler.
- `OpenStarbound/source/windowing/StarWidgetParsing.cpp:563-582` listHandler, `:628-662` tabSetHandler, `:753-769` stackHandler, `:771-791` scrollAreaHandler.
- `OpenStarbound/source/game/StarGameTypes.cpp:43-50` PortraitModeNames + `StarGameTypes.hpp:77-84` enum order; `StarButtonGroup.hpp:17` NoButton=-1.

## Port
- `wp_portrait_mode` / `wp_portrait_apply` (mode only when present, scale default 1).
- `wp_radio_btn` / `wp_radiogroup_apply`: group-level image defaults with per-button fallback (cpp:330-337), id default NoButton, disabled/selected/fontSize/text/pressedOffset presence flags; toggleMode + required buttons array + callback existence.
- `wp_list_apply`: schema required, callback value()-lookup semantics (absent ok), fillDown/columns defaults.
- `wp_tabset_apply`: base/hover required, pressed defaults to hover, *Selected default to unselected counterparts (pressedSel defaults to hoverSel cpp:639-640), optional text offset/spacing, tabs (tabName/tabTitle/children presence).
- `wp_scrollarea_apply` (buttons/thumbs/children presence, scroll flags, updatesChildren default false), `wp_stack_apply` (optional stack array count).

## Test
`test "E114 widget parser remaining handlers"` - portrait modes + defaults, radio group fallbacks (group images, NoButton, pressedOffset), list schema/columns/callback, tabset fallback chains + tabs, scrollArea flags, stack count.

Gate: 177/177 tests, `blood check`, release build, priv-fn audit 0 unreferenced.
