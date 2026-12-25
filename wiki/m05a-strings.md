# M05a — Строки: пробелы в StarString/StarUnicode поверх Blood std

Оригинал: `OpenStarbound/source/core/StarString.hpp` (530 строк), `StarString.cpp` (1150), `StarUnicode.hpp/.cpp`. Карта — REA-саб-агент + прямые чтения.

## Ключевой факт
Blood std уже покрывает почти всё: ASCII-классы (`text/case.blood:7-50`), case-строки (`:534,540`), trim/split/beginsWith/endsWith, utf8-кодирование. Дублировать нельзя — внесены только пробелы.

## Перенесено (пробелы std)
- isSpace с BOM (:11-18 StarString.cpp; BOM/ZWNBSP 0xFEFF считается пробелом).
- joinWith (:49-66): дедупликация joiner — пустая сторона без joiner; `"foo?"+"?bar" -> "foo?bar"`.
- titleCase (:214-226): `capNext` изначально true, граница слова переопределена как ASCII-alpha (locale isalpha на кодпоинтах >127 неопределён — зафиксирован ASCII).
- rot13 (:285-296).
- reverse по кодпоинтам (:266-275), не по графемам.
- Surrogate-хелперы (StarUnicode.cpp:342-377): пара <-> кодпоинт; бросающие варианты оригинала -> явный None.
- hexStringFromUtf32 (:319-340): BMP 4 lower hex, астрал 8 (lead+trail); >0x10FFFF -> None.
- hexStringToUtf32 (:294-317): hexDecode (StarEncode.cpp:17-45) — невалидный символ -> nibble 0, нечётный хвост игнорируется, >4 байт -> None; left-pad big-endian; continuation при lead-surrogate prev.

## Отложено
- sanitize (на валидном Blood str тождественна; группировка replacement отличается от Unicode lossy).
- utf8DecodeChar per-byte семантика инвалида (Blood decode группирует иначе).
- Полный String-класс, StringView, lookupTags/regex (re2), split* (уже в std).