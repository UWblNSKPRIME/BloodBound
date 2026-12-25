# M06m FormattedJson tail (E39)

Source: core/StarFormattedJson.cpp:387-419 (typeName, toFormattedDouble,
toFormattedInt, repr, printJson); lowercase type names from
core/StarJson.cpp:30-49.

## Ported (after fj_insert_after_key, before the M06j test)

| Blood | Original |
|---|---|
| fj_type_name_fj | typeName(): null/object/array/string/bool/int/float by Fj.typ code |
| fj_is_type(f, typ) | isType |
| fj_to_formatted_double | toFormattedDouble: Float only; formatting string if present, else Json repr; wrong type -> None (original throws) |
| fj_to_formatted_int | toFormattedInt: Int only; same rule |
| fj_print_json | printJson: Object/Array only, else None; returns repr |

## Notes
- fomatting is already preserved by the M06g parser: numbers and strings
  parsed from text carry their raw token in Fj.formatting, so 1.50 stays
  "1.50" (negative zero / trailing zeros preserved, matching the
  m_formatting contract); programmatically built values (fj_from_value)
  have formatting=None and fall back to encode(val), like toJson().repr().
- Coverage verified against the whole StarFormattedJson.cpp (675 lines):
  get/erase/insert/set/append/objectInsert and the JsonStreamer use the
  already-ported M06g/M06i/M06j ops; no other public surface is missing.
- The stale M06g header comment ("whitespace-style detection NOT ported")
  is corrected.

## Deferred
None for FormattedJson.
