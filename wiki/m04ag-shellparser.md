# E149 / M04ag — ShellParser model

Shell command tokenizer ported from original OpenStarbound `StarShellParser.hpp`/`.cpp` over the existing M05c UTF-8 core.

## Sources read

- `StarShellParser.hpp:1-64`, `StarShellParser.cpp:1-209` (full).
- `hexStringToUtf32` and surrogate helpers: `StarUnicode.cpp:286-362` (lead 55296-56319, trail 56320-57343, pair = 65536 + (lead-55296)*1024 + (trail-56320)).

## Model

- Code points `Vec<u32>` via existing `utf8_decode_char_at` (invalid byte -> U+FFFD width 1; decoder difference vs the original Char iterator noted); tokens re-encoded via `utf8_encode_char`.
- Explicit cursor (`ShpState { cps, cur, quoted }`) with `shp_next`/`shp_previous` because cursor movement matters for the pairing quirk.
- `shp_word`/`shp_word_loop`/`shp_word_char`/`shp_word_plain` transcribe `ShellParser::word()` (cpp:38-79): leading spaces skipped, space in a word ends it, quotes open/close and are dropped, escaped letters bypass both checks.
- `shp_parse_backslash` (cpp:117-170): switch on next char; end-of-input yields backslash; unknown escape yields the char itself.
- `shp_parse_unicode` (cpp:172-202): collects at most 4 hex digits while current is not space; 0 digits returns `u`, non-hex early-returns replacement, count != 4 returns replacement.
- Surrogate pairing (cpp:149-166) transcribed as written, including the odd path where a non-`u` second escape leaves the cursor one step back and returns replacement.
- Tokens wrapped in `ShpToks` because `Vec<Vec<u32>>` as a fn-param type hit a Blood parser limitation in this position.

## Bug-compatible behaviours preserved

- Trailing spaces yield an extra empty token: `tokenize` appends `word()` while `notDone()`, and `word()` returning `""` after skipping spaces still appends. Test: `"  a   b  "` -> `[a, b, ""]` (3 tokens).
- `\u` with fewer than 4 digits, or a non-hex digit, yields U+FFFD immediately (no consumption beyond the offending char).

## Test

`bloodbound.E149 shellparser model` — plain words, spacing incl. the trailing-empty-token quirk, single/double quotes, other-quote-inside-quote literal, escaped space/newline/tab/NUL, `\uXXXX`, unknown escape, unclosed quote, UTF-8 round-trip.

Inputs containing backslash escapes are built from code points + `shp_encode_cps`, because Blood string literals reject `\ ` and interpret `\u`/`\n`/`\t` themselves.

