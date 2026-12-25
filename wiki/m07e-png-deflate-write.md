# M07e — PNG запись с DEFLATE-сжатием, проверка adler32, полные трансформации чтения

Источники: core/StarImage.cpp writePng (610-673), readPng (25-119).

## Запись
- png_zlib_deflate(raw): zlib 78 9C + DEFLATE fixed-Huffman + greedy LZ77 (хэш 3-байт, окно 32K, цепочки до 128 проб, матч 3..258) + adler32 трейлер.
- png_write теперь пишет сжатый IDAT вместо stored-блоков; round-trip png_read(png_write(img)) сохраняет пиксели.
- Расхождение (задокументировано): байт-в-байт выход отличается от libpng (оригинал: zlib level default + PNG_FILTER_TYPE_DEFAULT, StarImage.cpp:657-659, без явных set_compression/filter/gamma); фильтр строк 0. Требуется только читаемость внешними декодерами.

## Adler
- png_inflate_zlib сверяет трейлер BE32 с png_adler32(raw); несовпадение -> None. Оригинал отклоняет через libpng/zlib (StarImage.cpp:51-54 setjmp -> ImageException). Битый CRC чанков портом не сверяется (задокументировано).

## Чтение типов (readPng трансформации StarImage.cpp:72-108)
- png_read парсит IHDR (bd, ct), собирает PLTE и tRNS; unfilter с входным bpp/stride (16-бит: ch*2; <8 бит упаковано побитово, bpp=1).
- png_expand_pixels: strip-16 = старший байт (png_set_strip_16, :98-101); gray -> RGB репликация; gray 1/2/4 -> *255/*85/*17 (png_set_expand_gray_1_2_4_to_8, :79-82); palette -> RGB по PLTE (:72-76); tRNS: gray/RGB сравнение полных значений (16-бит трейлер сравнивается со сэмплами до strip), palette альфа из tRNS; выход только pf RGB24/RGBA32.
- Метаданные: tRNS у ct 0/2/3 -> pf=RGBA32; bd 1/2/4 допущены (как в оригинале после трансформаций валиден только 8-бит выход).

## Тесты
test "M07e png deflate write + adler + types": adler mismatch -> None; deflate round-trip 2000 байт с матчами; png_write/read round-trip; 16-бит RGB strip; palette; gray 1-бит; RGB+tRNS -> альфа 0; gray-alpha 16-бит.
