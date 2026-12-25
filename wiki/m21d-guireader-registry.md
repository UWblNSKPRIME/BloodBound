# E110 M21d: GuiReader widget-type registry + pane handlers

## Sources read (original)
- `OpenStarbound/source/windowing/StarGuiReader.cpp:7-26` GuiReader ctor: 14 registrations (background, button, itemslot, itemgrid, list, panefeature, radioGroup, spinner, slider, textbox, title, stack, tabSet, scrollArea).
- `OpenStarbound/source/windowing/StarGuiReader.cpp:28-86` titleHandler / paneFeatureHandler / backgroundHandler (all require m_pane).
- `OpenStarbound/source/windowing/StarWidgetParsing.cpp:34-50` WidgetParser ctor: 11 default non-interactive registrations.
- `OpenStarbound/source/windowing/StarWidgetParsing.cpp:85-117` constructor dispatch: object required, `type`+`name` required, `include` expansion, unknown type throws.
- `OpenStarbound/source/windowing/StarPane.cpp:13-24` PaneAnchorNames wire names (none/bottomLeft/.../center).

## Port
- `gp_registry_default_types` / `gp_registry_gui_types` / `gp_registry_all_types` (25 total), `gp_registry_has`, `gp_is_pane_only` (title/panefeature/background).
- `gp_construct` mirrors addWidget validation (object + type + name, unknown/include/paneless-pane-type -> None instead of throw; live WidgetPtr construction is renderer-side and out of scope).
- `gp_title_apply`, `gp_panefeature_apply` (anchor code via PaneAnchorNames, offset only when present, positionLocked), `gp_background_apply` (fileHeader/fileBody/fileFooter) - config semantics of the three GuiReader handlers over Json.

## Test
`test "E110 gui reader registry and pane handlers"` - 25 registered types, anchor codes, construct accept/reject (pane gate), title/panefeature/background config extraction incl. defaults.

Gate: 173/173 tests, `blood check`, release build, priv-fn audit 0 unreferenced.
