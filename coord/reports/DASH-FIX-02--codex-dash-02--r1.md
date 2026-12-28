# DASH-FIX-02 — проверка BloodBound, 28 декабря 2026

**Итог: дашборд исправен, правок не потребовалось**. Исходники не менял. Пересобрал генерируемый `coord/dashboard/index.html`. Сервер оставлен на http://localhost:7317.

## Сборка и клиент

Из `D:\Projects\BloodStarBound\BloodBound`:

- `bun coord/dashboard/build.mjs` — успешно, 22/39 задач, 19/36 этапов завершены.
- `bun C:\Users\freska\AppData\Local\Temp\opencode\dash-check.mjs coord/dashboard/index.html` — JSON прочитан, один исполняемый скрипт из двух тегов разобран.
- `node -` (Node 22.22.2): отдельно извлёк inline JS и проверил `new Function(match[1])`. Синтаксических ошибок нет. `stageMap` отсутствует в клиенте; локальная карта в `collect.mjs` нужна для группировки.
- `python -` с Playwright и установленным Chrome 159.0.8154.113 (`channel='chrome'`, headless). В `renderTasks` пары `{t,s}` проходят `all.filter(match)` с проверкой `x.s.stage`. Сверил ID и порядок строк с данными снимка для всех пяти фильтров без этапа и на каждом из 36 этапов, включая сброс и пустые выборки. Всего 185 комбинаций. Этап выбирается карточкой.
- `all=39`, `active=2`, `todo=15`, `ready=6`, `done=22`. Независимо сверил `depsPending` с завершёнными ID и `externalDone`; 9 задач в очереди ждут зависимостей. Раскрыл все 39 карточек: 26 отметок pending, 46 артефактов. 32 ссылки, остальные 14 — текст. `rawLink` разрешает `wiki/` и `coord/` кроме `coord/dashboard/` только в HTTP(S).
- Отрисованы 5 следующих шагов, 46 агентов, 47 отчётов, первые 40 из 264 страниц wiki. Поиск wiki проверен на пустой выдаче и `  M13J-BIOMEPLACEMENT  ` (одно совпадение). Через 15 с получен успешный `/api/data`, обновилась отметка времени, сохранены фильтр ready, этап, открытая задача и результат поиска. В `file:` — 39 задач без raw-ссылок. Ошибок JS не было.

## HTTP и кодировка

`bun -` с `fetch` до добавления этого отчёта: `/` и `/api/data` — 200. `counters.total=39`, `counters.done=22`, сумма длин `stages[].tasks=39`, верхнего `tasks` нет. `stages=36`, `reports=47`, `nextSteps=5`, `agents=46`, `leaseTtlMin=30`. Этот файл сам добавляет один отчёт.

- 200: `/raw?p=wiki/m13j-biomeplacement.md`, `/raw?p=coord/reports/E211-T2--codex-ver-07--r4.md`.
- 404: `/raw?p=../main.blood`, `/raw?p=main.blood`, `/raw?p=coord/dashboard/serve.mjs`.
- `Bun.file(...).bytes()` и строгий `TextDecoder` для `serve.mjs`: 2808 байт, валидный UTF-8, U+FFFD нет, «← к панели» читается правильно.

## Watchdog и запуск

`Get-NetTCPConnection`, `Get-CimInstance Win32_Process` и PID-файлы совпали: единственный слушатель 127.0.0.1:7317 — `bun.exe coord/dashboard/serve.mjs` PID 27904, родитель 12532. `WaitOne(0)` на `Local\BloodBoundDashboard7317` вернул False: повторный запуск выйдет до создания сервера. Проверка порта из скрипта тоже обнаружила занятый порт.

Среда заблокировала команды повторного запуска и принудительной остановки, поэтому новый сбой не имитировал. Реальный рестарт подтверждают `watchdog.log` и время создания текущего процесса: 12:17:23 МСК PID 28084 завершился с кодом −1, в 12:17:25 тот же watchdog запустил PID 27904. При коде 0 скрипт штатно завершается.

PID и логи: `C:\Users\freska\AppData\Local\Temp\opencode\bloodbound-dashboard\` (`server.pid`, `watchdog.pid`, `watchdog.log`, `server.log`, `server.err.log`). При остановленном watchdog и свободном порте запустить из корня BloodBound: `powershell.exe -NoProfile -File .\coord\dashboard\start-dashboard.ps1`. При работающем watchdog после сверки `server.pid`, родителя, команды и слушателя для перезапуска достаточно завершить только этот процесс Bun с ненулевым кодом; через 2–3 с проверить новый PID и HTTP 200. Для обновления данных рестарт не нужен.
