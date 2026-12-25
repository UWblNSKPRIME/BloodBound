# M06i — FormattedJson: детект whitespace-стиля при вставке

Источник: core/StarFormattedJson.cpp (detectWhitespace, insertWhitespace, insertWithWhitespace, insertWithCommaAndFormatting, objectInsert, array insert/append). Закрывает пробел M06g («whitespace-style detection on insert NOT ported» в wiki/m06g-formatted-json.md).

## Что портировано
- `FjStyle{before_key, before_colon, before_value, before_comma}` и `fj_detect_style(elems, insert_loc, array)`: опорная точка — ближайший ValueElement (слева, иначе справа); пустой контейнер — конкатенация всего имеющегося whitespace (+ "  ", если есть перенос строки); для объекта берутся пробелы перед запятой, значением, двоеточием и ключом из соседнего элемента; для массива — перед запятой и значением.
- `fj_insert_with_comma(elems, loc, array, items)` — :234-258: точка вставки после предыдущего значения; prependComma/appendComma по пустому/непустому; каждый элемент вставляется со своим whitespace из стиля.
- Операции: `fj_set_key_styled` (objectInsert в конец; существующий ключ заменяет значение без стиля — как в оригинале), `fj_prepend_key_styled`, `fj_array_append_styled`, `fj_array_insert_styled`. Базовые bare-версии из M06g сохранены.

## Тесты
`M06i formatted json whitespace insert`: объект "{\n  \"a\": 1,\n  \"b\": 2\n}" + set "c"=3 → repr равен "{\n  \"a\": 1,\n  \"b\": 2,\n  \"c\": 3\n}"; массив "[\n  1,\n  2\n]" append 3 и insert в начало 3 дают тот же стиль; prepend в объект добавляет ключ.

## Границы
- Элементный поток — Vec<FjElem> (теги 0/1/2/3/4), стиль считается по соседним элементам того же потока, как в оригинале.
- Вставка перед ключом (insertBefore) и после значения (insertAfter) объектами не портированы — только set(prepend/append)/array insert/append.
