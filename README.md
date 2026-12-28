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

## Окружение и кэш

- Кэш компилятора Blood для проекта: `D:\Projects\BloodStarBound\.blood-cache` (на `D:`, вне git).
- Включается функцией `blood` из профиля PowerShell `D:\SystemInf\WindowsPowerShell\profile.ps1`
  только при запуске из `D:\Projects\BloodStarBound`; остальные проекты используют общий кэш.
- После изменения профиля перезапустить терминал. Прямой запуск `blood.exe` или
  `powershell -NoProfile` идёт мимо настройки — тогда задать `BLOOD_CACHE_DIR` вручную.
- Подробнее: PIPELINE.md, раздел «Особенности стенда».
