# M06c — StarJson: opt* семейство по ключу, optArray/optObject

Оригинал: `StarJson.cpp` no-arg opt* :264-315, opt* по ключу :527-590, объявления `StarJson.hpp:112-120,176-184`.

## Семантика
- Все варианты используют гард `if (p && *p)`: отсутствующий ключ или Null-значение -> пустой Maybe (тут None).
- Присутствующее не-Null значение конвертируется (несоответствие типа -> None).
- Неверный тип контейнера: `ptr(key)` бросает -> None.
- no-arg `optArray`/`optObject`: Null -> None, свой тип -> Some, чужой -> None (конверсия toArray/toObject бросает в оригинале).
