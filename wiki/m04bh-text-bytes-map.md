# E176 / M04bh — StarText + StarBytes + MapMixin models

Originals read in full: core/StarText.hpp (45 lines) + StarText.cpp (82 lines), core/StarBytes.hpp (107 lines), core/StarMap.hpp (319 lines).

## StarBytes (bytes_*)

ByteOrder enum as i64 codes (0=BigEndian, 1=LittleEndian, 2=NoConversion, hpp:7-11). Platform is little-endian (hpp:57-63).

- `bytes_swap_inplace` mirrors the in-place reversal loop swapping data[i] with data[len-1-i] for i < len/2 (hpp:65-73); `bytes_swap_copy` writes dest[len-1-i] = src[i] (hpp:75-80) — same resulting bytes.
- `bytes_to_order`/`bytes_from_order` (hpp:82-104): NoConversion and LittleEndian are identity on this platform; BigEndian swaps. Both directions are identical upstream (each swaps iff order != NoConversion && platform != order).

## StarText (text_*/tstyle_*)

Constants: DefaultFontSize = 8, DefaultLineSpacing = 1.3 (hpp:11-12); StartEsc = 0x1b, EndEsc = ';', CmdEsc = '^' (hpp:29-31).

- `text_is_escape_code(c)`: c == '^' || c == ESC (hpp:37).
- `text_strip_escapes` transcribes the RE2 pattern `\^[^;^]*;` (cpp:37) by hand: a '^' starts a run; characters other than '^' and ';' advance; a ';' closes and the whole run is dropped; a second '^' aborts the run and the opening '^' is emitted as literal content, rescanning from the next character. This matches RE2 leftmost semantics: stripping "^a^b;" yields "^a" (the opening '^' survives, then "^b;" is removed). Empty input returns empty (cpp:39-40).
- `text_process(text, include_sides, text_accept, cmd_accept)` returns (segments, commands, ok) and models the two callbacks as injected accept-flag streams (exhausted flags accept). Transcription of cpp:46-79: find first of {^, ESC}; jump to just after the last consecutive escape char (escape = find_first_not_of(AllEsc) - 1); find first of {^, ESC, ';'} from escape+1; if that char is not ';', restart the search at that position; otherwise emit the preceding text segment (only if non-empty — `if (escape && !textFunc(...))`), emit the command (with sides iff includeCommandSides; an empty command is NOT delivered), then continue on the remainder. A rejected text segment stops before the command; a rejected command stops after it was delivered. When no complete escape sequence remains, the rest is delivered as a final text segment. Tail `textFunc` rejection makes the overall result false.
- `TextStyleM` + `tstyle_default` (hpp:14-26: lineSpacing 1.3, color filled(255), shadow filled(0), fontSize 8, empty font/directives). `tstyle_from_string` models the String ctor (cpp:8-9). `tstyle_load_json` models loadJson (cpp:13-31) over pre-extracted optionals: null config is identity; each present field overrides (lineSpacing, color, shadow, fontSize, font, directives, backDirectives).

## MapMixin (map_*)

Sorted-Vec model (std::map ordering: keys ascending) over `Vec<MapPair>`, key = str, value = i64.

- `map_insert` returns (map, inserted?) — existing key keeps the OLD value (hpp:261-263 delegate to Base::insert).
- `map_add` throws-style triple with verbatim "Entry with key '{}' already present." (hpp:266-272); `map_set` overwrites or inserts (hpp:275-283).
- `map_get`/`map_take` missing-key messages verbatim: "Key '{}' not found in Map::get()" / "Map::take()" (hpp:162-194); `map_key_of`: "Value '{}' not found in Map::keyOf()" (hpp:232-239).
- `map_remove_values` erases every pair with the matching value, returns whether any were removed (hpp:147-159).
- `map_merge` delegates to mapMerge: returns false if any incoming key already existed and overwrite is false (that pair is skipped); overwrite replaces (hpp:285-289, same semantics as the E128 om_merge).
- `map_eq` mirrors operator== via mapsEqual (hpp:292-294).
- `map_to_string` mirrors printMap (hpp:297-307): `{ "k" : "v", ... }`, empty map prints `{  }`.

Gate: blood test 239/239 (E176 single test covers swap/to/from byte order, TextStyle defaults/string/loadJson incl. null identity, escape strip incl. the "^a" rescan case, processText segments/commands with and without sides plus both rejection points, and the full MapMixin surface incl. sorted order, merge overwrite modes and printMap). blood check/build ok.