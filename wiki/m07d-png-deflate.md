# M07d — PNG full DEFLATE inflate + unfilter

Источник: сжатие IDAT в оригинале делает libpng/zlib (StarImage.cpp — PNG через libpng); здесь свой inflate по RFC1951 (stored/fixed/dynamic Huffman) + RFC1950 zlib-обёртка, разфильтрование строк PNG (None/Sub/Up/Average/Paeth).

## Что портировано

- `png_inflate_zlib` — zlib-контейнер: проверка первого байта 0x78, пропуск 2-байтового заголовка и 4-байтового adler32-хвостa (сам adler НЕ проверяется — задокументировано), тело — `png_inflate`.
- `InfBits` — LSB-first битовый читатель (DEFLATE биты идут от младшего; Huffman-коды читаются бит-за-битом старшим концом, как принято).
- `huff_build`/`huff_decode` — канонические коды: bl_count, first_code (сдвиг-раскрутка), offs в сортированном порядке символов, декод по мере роста длины.
- `inf_fixed_tables` — фиксированные длины RFC1951 (lit 288: 8/9/7/8; dist 30×5).
- `inf_read_tables` — динамические таблицы: HLIT/HDIST/HCLEN, порядок код-длин 16,17,18,0,8,7,9,6,10,5,11,4,12,3,13,2,14,1,15; повторы 16 (3-6, копирует предыдущую), 17 (3-10 нули), 18 (11-138 нули).
- `inf_blocks` — BFINAL/BTYPE; stored (выравнивание на границу байта, LEN/NLEN проверка), fixed/dynamic: литералы, EOB=256, матч (len-base+extra, dist-base+extra), копирование из истории с перекрытием; неверный dist > истории → None.
- `png_unfilter(raw,w,h,bpp)` — все 5 фильтров; предиктор Paeth; фильтр >4 → None; недостаточная длина → None. Работает в топ-порядок строк PNG; `png_read` теперь: inflate → unfilter → флип строк в bottom-origin `StarImage`. Запись по-прежнему stored-блоки (M07c).
- `png_read` читает реальные PNG с любым zlib-сжатием и любым фильтром (раньше только stored+filter0).

## Отложено

- Проверка adler32 в zlib-хвосте.
- Чтение 16-бит глубины с приведением к 8 битам (metadata хранит pf, данные берутся как есть).

## Тесты

`test "M07d png deflate"` (векторы сгенерированы zlib/Python, байт-в-байт):
- fixed-Huffman "hello" и "hello world hello" (с матчем len4/dist12 — индекс 11 это пробел, 12 — 'h');
- пустая строка (finish-блок без литералов);
- настоящий PNG 2×1 RGB с фильтром Sub (raw `01 FF0000 01FF00`): пиксели (255,0,0) и (0,255,0) после вычитания mod 256;
- динамический Huffman: 4938 байт текста zlib-уровня 9, длина и префикс "beta alpha epsilon d";
- `png_unfilter` на пустом входе → None.
