# M05c — StarUnicode byte core: decode/encode/sanitize

Source: StarUnicode.cpp utf8Length/isValidUtf8 (6-176), utf8DecodeChar (177-244), utf8EncodeChar (246-283); STAR_UTF32_REPLACEMENT_CHAR 0xFFFD (StarUnicode.hpp:13); String::sanitize (StarString.cpp:277-283 iterates codepoints).

Blood port works on finite byte slices (remain = bytes left, never NPos), so stopOnNull branch never fires — documented.

- `utf8_decode_char_at(bs,pos) -> (Option<u32 cp>, u64 consumed)`: exact original cascade — ASCII; remain==1 -> (FFFD,1); 2-byte needs cp>=0x80 else (FFFD,1); remain==2 -> (FFFD,1); 3-byte needs cp>=0x800 and NOT surrogate; remain==3 -> (FFFD,1); 4-byte needs 0x10000<=cp<=0x10FFFF; else (FFFD,1). Overlong/surrogate/truncated all consume exactly 1 byte (resync per byte), unlike Blood std lossy grouping — this per-byte resync is the point of the port.
- `utf8_encode_char(cp)`: cp>0x10FFFF or surrogate -> FFFD encoding; tiers <=0x7F/0x7FF/0xFFFF/else with masks 0x1F/0x3F/0x0F/0x07 as original. `utf8_encode_repl` = EF BF BD.
- `utf8_sanitize_bytes`: decode->encode loop (String::sanitize semantics over bytes). `utf8_sanitize_str` for str via bytes.of_str + jp_seg_str.
- `utf8_is_valid_bytes`: true iff no (FFFD,1) step occurs — NOTE a genuine encoded U+FFFD consumes 3 bytes and counts valid, matching original isValidUtf8 structure (sanitize==input test in string_test.cpp:219).

Tests: ASCII, 2-byte e-acute, 3-byte star (E2 98 85), 4-byte emoji round-trips; 0xFF, overlong C0 80, surrogate ED A0 80, truncated E2 86 all -> (FFFD,1); encode surrogate/too-big -> FFFD bytes; sanitize produces valid output.
