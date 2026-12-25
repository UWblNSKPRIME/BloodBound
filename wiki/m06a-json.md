# M06a — StarJson слой поверх std.json.Value

Оригинал: `OpenStarbound/source/core/StarJson.hpp` (Type enum :31-49), `StarJson.cpp`.

## Перенесено
- typeName (:30-50): "float"/"bool"/"int"/"string"/"array"/"object"/default "null"; typeFromName (:11-28) — неизвестное имя -> None (оригинал бросает JsonException).
- Конверсии (:181-234): Int<->Float только через C-cast (toInt от Float — усечение к нулю, не точный парсинг); остальные типы -> None вместо исключения.
- opt* (:264-315): Null -> None, иначе обычная конверсия; opt() — сам объект если не Null.
- operator== числовая ветка (:52-74): Float vs Int сравнивает и toDouble, и toInt (2 == 2.0, но 2.9 != 2).

## Отличие представления
Blood `std.json.Value` хранит числа одним Number-текстом (без отдельных Int/Float). "Int-ность" = as_i64 успешен на тексте; from_i64/from_f64 помечают происхождение. Это адаптация представления, не семантики.

## Отложено (M06b+)
- parse/parseSequence/parseJson входные точки (различия парсера Star vs std).
- JsonPatch (JSON Patch), JsonPath, StarFormattedJson, JsonBuilder.
- get(index/key) с default-ами — после решения по представлению массивов/объектов.