# M05b — VLQ и lenient base64/hex (StarVlqEncoding, StarEncode)

## Перенесено
- VLQ-U (StarVlqEncoding.hpp:17-35): 7-битные чанки, старшим первым, бит продолжения 0x80; длина сканированием битов.
- VLQ-I (:52-62, :76-91): знак в младшем бите, отрицательные ((-(v+1))<<1)|1 — представим -2^63; чтения ограничены min(10, maxBytes), без терминатора -> None (NPos в оригинале).
- Lenient base64 decode (StarEncode.cpp:145-197): стоп на '=' или не-алфавите; оба алфавита (std и url); частичная группа 2/3 -> 1/2 байта. Blood std.enc.base64 строгий (Malformed) — семантика Star другая, портирована отдельно.
- hexDecode-lossy (StarEncode.cpp:17-45): невалидный char -> nibble 0, нечётный хвост игнорируется.
- Encode-стороны: lowercase hex и base64 через std.enc (совпадают с StarEncode.cpp:5-15).

## Границы проверены
VLQ 0/127/128/max u64 (10 байт), -1/-64, INT64_MIN round-trip, cap maxBytes=1 -> fail, base64-url "-_8=" -> [251,255], стоп на мусоре, hex "0a0Azz1" -> [10,10,0].