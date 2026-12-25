# M06g — FormattedJson (whitespace/comment-preserving element stream)

Source of truth: `OpenStarbound/source/core/StarFormattedJson.hpp/.cpp`, test `formatted_json_test.cpp`.

## Model
`Fj` = {type tag, std.json.Value, optional raw formatting, element list}. Element tags: 0 value, 1 object-key, 2 whitespace, 3 colon, 4 comma. Value elements embed a nested `Fj` (recursive).

## Ported (subset)
- `fj_parse_top(s, top_only)`: hand tokenizer preserving whitespace and `//`/`/* */` comments as whitespace elements (M06d's Star extension grammar: comments are whitespace, `007`/`1.` numbers). `top_only` = parseJson (object/array only). Original throws -> `Option` None.
- `fj_from_value`: builds elements from a Value with bare `{"k":v,...}` layout (cpp does this via JsonStreamer into the builder stream; no whitespace elements).
- `fj_get_key/fj_get_index/fj_size/fj_contains/fj_key_order`.
- `fj_repr`: scalar -> raw formatting if present else Value encode; container -> concatenation of elements in order (whitespace preserved).
- Mutators: `fj_set_key` (update in place if key exists — order unchanged, cpp test vector), `fj_prepend_key`, `fj_erase_key`, `fj_array_append/set/erase`. Comma handling mirrors cpp `removeValueFromArray`: erased value's following comma (+ whitespace) removed, or preceding comma if it was last.

## Deviations (documented)
- Whitespace-style detection on insert (`detectWhitespace`/`insertWithCommaAndFormatting` — guesses indentation from a neighbouring entry) NOT ported: inserted entries use bare key/colon/value. Existing formatting is still preserved verbatim.
- `insertBefore/insertAfter` (key-anchored) not ported; `prepend`+`set` cover the cpp test's key-order expectations.
- `toFormattedDouble/toFormattedInt
` collapse to `fj_repr` on scalars.
- Scalar formatting kept for parsed values (numbers/strings/bools/null as raw text); strings' formatting stores the decoded value (re-encode on repr is faithful for simple strings).

## Tests
Cpp parse vector (comments, `:` spacing, nested array): get("foo")="bar", get("wat").get("thing")[1]=27; parse(" ") -> None, parseJson("123") -> None; from-value round-trip encode equality; set/prepend key order; erase; array append/set/erase.
