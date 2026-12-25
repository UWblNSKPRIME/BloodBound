# M06h — Json query / setPath / erasePath

Источник: `OpenStarbound/source/core/StarJson.hpp:186-228`, `StarJson.cpp:589-748,756-762`, `StarJsonPath.hpp/.cpp`, `test/json_test.cpp:54-59`.

## Что портировано

Тонкие обёртки поверх M06e (`jp_parse_query` + `jp_find`/`jp_set`/`jp_remove`), без нового рекурсивного кода: механика pathApply/genericObjectArrayOp уже повторена jp_*.

- `star_json_query(doc,path)` — бросающий аналог: ошибка парсинга или обхода → None; найденное (включая Null) → Some.
- `star_json_query_or(doc,path,def)` — None только при ошибке парсинга; отсутствующее → Some(def); присутствующий Null → Some(Null) (cpp:625-629 без проверки на null — нюанс сохранён).
- `star_json_opt_query` — ошибка парсинга / отсутствует / значение Null → None («never return a null value», hpp:210-212).
- `star_json_opt_query_int/uint/double/bool/string/array/object` — поверх существующих `star_json_opt_*`.
- `star_json_query_*_or` (типизированные) — ошибка парсинга → None; отсутствует или Null → Some(def); неверный тип → None (cpp:631-685).
- `star_json_set_query` / `star_json_erase_query` — `jp_set`/`jp_remove` с query-парсингом; промежуточные узлы НЕ создаются (только финальный ключ объекта), `==size` append, `a.-` голый сегмент append, `""` → значение целиком / Null при erase.

f32-вариантов оригинала (`queryFloat`/`optQueryFloat`) нет — только f64 (задокументировано).

## Расхождения

- Переполнение индекса: оригинал принимает out-of-range как валидное огромное число (StarLexicalCast.hpp:18-19); наш `jp_parse_usize` → None. Исход Option тот же, расходится только текст ошибки.
- `jp_parse_usize("")` уже возвращал None (проверено перечитыванием кода) — баг из REA-отчёта не подтвердился; `a[]` корректно None.
- Configuration::setPath (запрет `configurationVersion`, Null→erase) — семантика Configuration, не Json; в M06h не перенесена.

## Тесты

`test "M06h json query"` — 14 векторов REA-карты + канонический `test/json_test.cpp:54-59` (setPath sub.field/sub.field2, erasePath → `{"a":"a","sub":{"field":1}}`).
