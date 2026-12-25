# M06b — StarJson: доступ по индексу/ключу, size(), contains()

Оригинал: StarJson.cpp size :318-325, contains :327-332, get(index) :334-424, get(key) :426-525, ptr :1016-1036.

## Семантика оригинала
- size() бросает на не-массиве/не-объекте; contains(key) бросает на не-объекте -> тут None/false.
- ptr(index) бросает на не-массиве, nullptr при OOR; ptr(key): наоборот.
- get с default по индексу: default только при OOR; существующий элемент (даже Null) идёт в конверсию -> None, НЕ default.
- get с default по ключу: if (p && *p) — default при отсутствии ИЛИ Null-значении.
- Неверный тип контейнера: ptr() бросает ещё до default -> тут None.

## Реализация
Поверх Value.at_view/get_view (last-key-wins; оригинал — map, дублей нет) и конвертеров M06a.
