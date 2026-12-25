# M06j — FormattedJson insertBefore/insertAfter

Источник: core/StarFormattedJson.cpp:264-276, objectInsert (:455-469). Закрывает границу M06i.

- fj_find_key_index / fj_find_value_index_after_key — поиск якоря в потоке FjElem без словаря m_objectEntryLocations (пара first/second в оригинале — индексы ключа и его значения).
- fj_insert_before_key(f,key,value,beforeKey): якорь = индекс ключа beforeKey (:267), нет ключа -> None (оригинал бросает JsonException); существующий key — замена значения (objectInsert :459-464); иначе вставка с запятой и whitespace-стилем через fj_insert_with_comma M06i.
- fj_insert_after_key: якорь = индекс значения afterKey + 1 (:274-275 second+1).

Тесты M06j: объект a,b; insertBefore x перед b -> порядок a,x,b и repr со стилем; insertAfter y после a -> a,y,b; после последнего b; перед первым a; отсутствующий якорь -> None.
