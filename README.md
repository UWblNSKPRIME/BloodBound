# BloodBound

Переписывание OpenStarbound на язык Blood по методике REA
(Reverse Engineer Anything, https://github.com/morluto/rea), адаптированной
к исходному коду: инвентаризация оригинала -> трассировка зависимостей ->
порт с байт-в-байт паритетом -> тесты -> отдельный коммит + wiki-страница.

- План модулей и порядок переписывания: wiki/00-plan-modules.md
- Каждая переписанная часть = один коммит + одна страница wiki/mNN-*.md
- Оригинал (не редактируется): D:\Projects\BloodStarBound\OpenStarbound\source
  и копия без ассетов D:\Projects\BloodStarBound\starbound-no-packed-assets\source

Универсальные оптимизации — только из инвариантов алгоритма, без допущений
о конкретной сцене/входе (скилл blood-dropin-opt). Drop-in совместимость:
те же публичные имена, формат данных, порядок операций и float-семантика.