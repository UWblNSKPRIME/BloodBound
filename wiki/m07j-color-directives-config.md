# M07j — colorDirectivesFromConfig (E36)

Source: core/StarImageProcessing.cpp:14-34.

## Ported
- imgop_color_directives_from_config(arr): iterates the JSON array; string
  entries pass through unchanged; object entries become palette-swap
  directives via M07i imgop_palette_swap_directive (hex map ->
  ?replace;from=to), values read with toString semantics (non-string
  values -> "" here, original Json::toString would throw on some types —
  documented); any other entry type -> Option None (original throws
  "Malformed color directives list." StarImageProcessing.cpp:23).

## Deferred
None for this function; the old imgop_color_directives pass-through stub is
kept for compatibility and covered by the same test.
