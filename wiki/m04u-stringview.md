# M04u — StringView model (E137)

Source: `OpenStarbound/source/core/StarStringView.hpp` (123 lines) +
`StarStringView.cpp` (460 lines), read in full before porting.

## Model

`StrView { bytes: Vec<u8>, start: i64, len: i64 }` is a non-owning view
model over owned bytes (Blood has no string views). Code-point access goes
through the existing `utf8_decode_char_at`; invalid bytes decode as
U+FFFD with width 1 (the original `U8ToU32Iterator` is not ported).
Case-insensitive compare folds ASCII letters only — no Unicode case tables
in the port. `NPos` is modelled as -1; original throws become
Option/empty results.

## Ported surface

- Construction (`sv_from_str`, `sv_from_bytes`), size/length, UTF-8 size and
  bytes, takeUtf8, isValid, empty. Operator access: `sv_char_at` (hpp:76-81)
  walks to the code point; `sv_at` (hpp:83-92) returns None past the end.
- Prefix/suffix checks in both char and view forms (hpp:38-49; cpp 18-42),
  `hasChar`/`hasCharOrWhitespace` (cpp 44-52).
- Search: `find`/`rfind` for char and substring, `contains`, `findFirstOf`,
  `findFirstNotOf` (cpp 54-182). All index results are code-point indices;
  -1 models `StringView::npos`.
- `findNextBoundary` (cpp 304-335) transcribed directly as a two-phase scan
  (skip non-space run, then space run) with the original early exits and the
  backwards `index+1` rule. Hand-traced against cpp: "foo bar baz" from
  index 11 backwards lands on 7 (space at 7 after stepping 10->9->8->7),
  and forward from 0 or 3 lands on 4.
- Comparison: `compare`, `compare` over a subrange, `equals`,
  `equalsIgnoreCase`, `eq`/`ne`/`lt` (hpp:100-113; cpp 221-266).
  Case sensitivity `cs 0/1` = sensitive/insensitive (hpp:12).
- `substr`, `split` on any-of delimiter chars (+ first-match `sv_find_bytes`),
  and `split` on a delimiter substring (hpp:55,70; cpp 268-302).
  UTF-8 byte substrings are built from code points (cpp 338-460).

## Tests

`bloodbound.E137 stringview model`: size/UTF-8 metrics, takes, char access,
prefix/suffix, find/rfind/contains on ASCII fixtures, boundary walks, base
ASCII split semantics. Boundary expectations verified by hand-trace of the
original loops, not by matching the port output.

Gate at commit: 200/200 tests, check ok, release build ok, 46 block fns
with no unreferenced priv helpers.
