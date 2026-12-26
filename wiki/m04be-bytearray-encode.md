# E173 / M04be — StarByteArray + StarEncode exact models

Originals read in full: core/StarByteArray.hpp (259 lines) + StarByteArray.cpp (259 lines), core/StarEncode.hpp (25 lines) + StarEncode.cpp (242 lines).

## ByteArray (barr_*)

Value model over Vec<u8> plus an explicit capacity counter (barr_capacity) so the allocation-growth observable survives without real malloc/free:

- barr_reserve transcribes reserve (cpp:83-100): fresh allocation takes the exact requested capacity; growth of an existing buffer takes max(2*cap, need, 8).
- barr_resize(barr, size, fill): existing bytes preserved, grown region filled with fill (plain resize in the original leaves new bytes uninitialized; the port's plain form zero-fills - documented, only fill(size, f) guarantees content upstream). barr_resize_fill(size, f, has_f) keeps the equal-size early return (cpp:102-110).
- barr_clear = resize(0) keeping capacity (hpp:126-133); barr_reset drops data AND capacity (cpp:74-81).
- barr_from_cstr / barr_from_cstr_null: strlen-based, the null form includes and zeroes the terminator (cpp:6-15). barr_fill_new = ByteArray(size, c).
- barr_append_bytes / barr_append_byte: resize(m_size+len) then memcpy (hpp:135-147). barr_copy_to clamps to min(size, len); barr_copy_to_pos early-outs on len==0 or pos>=size and clamps to size-pos (hpp:169-184).
- barr_write_from grows to pos+len first (hpp:186-191).
- BUG-COMPATIBLE barr_sub: the else branch constructs ByteArray(m_data+b, min(m_size, b+s)) - the END index passed as the LENGTH argument (cpp:123-129), so sub(1,2) on a 4-byte array yields bytes [1..min(4,3)) = 2 bytes. barr_left = sub(0,s); barr_right clamps s>size to start 0 then sub(start, m_size).
- barr_trim_left/right, barr_diff_char (first differing index, cpp:160-171), barr_compare with the empty-prefix rules and unsigned-byte order (cpp:173-208); barr_lt/eq/ne wrap compare (cpp:241-251).
- barr_combine(op, extend): and/or/xor over the smaller array, extend appends the larger tail verbatim (hpp:193-214, cpp:210-220).
- barr_insert shifts right and rejects pos>size in this model (original starAsserts); barr_push_back, barr_at returns (value, ok, index-string) for the OutOfRangeException text "Out of range in ByteArray::at({})" (hpp:242-247).
- PLHasher hash (hpp:249-254) is deferred: only equality is observable in this port.

## Encode (enc_*)

- enc_hex_encode / enc_hex_encode_capped: lowercase hex, capped by min(len, outLen/2) bytes (cpp:5-15).
- enc_hex_decode_capped: pairs of nibbles, non-hex chars decode as 0 (cpp:17-44 lossy semantics; stricter hexDecode validation exists upstream in StarString paths but the buffer form is lossy). enc_nibble_decode_capped: one nibble per char (cpp:46-64).
- enc_b64_encode_capped(bs, outLen, useUrl): std alphabet with '=' padding or URL alphabet without padding; output stops exactly at outLen mid-quad (cpp:69-132). enc_b64_encode_str sizes the buffer len*4/3+3 (cpp:207-214).
- enc_b64_decode_capped: stops at '=' or the first non-alphabet byte, emits complete quads (cpp:147-197); tail group emits len-1 bytes. enc_b64_is_valid / enc_b64_value_of follow is_base64/decodeBase64Char (cpp:134-145): '-'->62, '_'->63, '+'->62, '/'->63.
- barr_to_string_hex is operator<<: "0x" + hexEncode (cpp:253-256).

Gate: blood test 236/236 (E173 single test covers capacity growth 4->8->30->60, resize/fill/clear/reset shapes, copy/writeFrom/sub including the sub-length quirk, compare/diffChar/combine/insert/at, hex and base64 encode/decode incl. URL alphabet, capped mid-quad stops, invalid-char stop). blood check/build ok.