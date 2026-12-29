# Пайплайн REA-порта OpenStarbound → BloodBound

## 0. Назначение

Воспроизводимо переносить один модуль C++ OpenStarbound в Blood с доказательством паритета, не редактируя оригинал, и закрывать его только после независимого `ACCEPT`.

**Вход:** карточка задачи `E###-T#`, исходники OpenStarbound, текущий `BloodBound/main.blood`, ассеты Starbound/Workshop.
**Выход:** код + тесты в `main.blood`, wiki-страница, coord-записи, пересобранный дашборд, коммит(ы) и push, отчёт верификатора `ACCEPT`.

Рабочие пути в этом стенде:

| Назначение | Путь |
|---|---|
| Корень репозитория | `D:\Projects\BloodStarBound` |
| Код и рабочая директория | `D:\Projects\BloodStarBound\BloodBound` |
| Оригинал, только чтение | `D:\Projects\BloodStarBound\OpenStarbound\source` |
| Основной код | `BloodBound\main.blood` |
| Ассеты игры | `D:\Steam\steamapps\common\Starbound\assets\packed.pak` |
| Workshop | `D:\Steam\steamapps\workshop\content\211820` |
| Отчёты агентов | `BloodBound\coord\reports\` |
| Дашборд | `BloodBound\coord\dashboard\`, `http://localhost:7317` |
| Временные файлы | `C:\Users\freska\AppData\Local\Temp\opencode\...` |
| Кэш компилятора Blood (проект) | `D:\Projects\BloodStarBound\.blood-cache` (вне git, не коммитить) |

---

## 1. Роли и право записи

| Роль | Что делает | Что может писать |
|---|---|---|
| **ORC** — оркестратор | Назначает задачи, вливает код, гоняет gate, ведёт coord, коммитит и пушит | `main.blood`, `wiki/*`, `coord/*`, git |
| **RCN** — разведка | Читает оригинал, фиксирует контракт и краевые случаи | Только свой отчёт |
| **IMP** — реализация | Готовит код/тесты в sandbox или worktree | Свой отчёт; в основной checkout не пишет |
| **VER** — верификатор | Независимо сверяет код с оригиналом и пересчитывает векторы | Только свой отчёт |
| **DASH** | Чинит/улучшает панель | Только `coord/dashboard/*` |

Жёсткие правила:

1. Один писатель на файл. В `main.blood` писатель всегда ORC.
2. RCN/IMP/VER не выполняют git-операции и не правят чужие файлы.
3. Автор реализации не может быть единственным верификатором.
4. Неопределённый символ не выдумывается: он выносится в `Deferred` или заменяется явно описанным injected seam.
5. Оригинал `OpenStarbound/source` не изменяется никогда.

---

## 2. Инструменты и параметры

| Инструмент | Использование |
|---|---|
| `delegate_task` | Запуск внешнего агента. В этом проекте: `provider: "codex"`, `model: "gpt-6.3-astra"`, `tuning: {effort: "medium"}`, `background: true`, `timeout_seconds` 2400–3600. Обязательны `title` и самодостаточный `task`. |
| `message_subagent` | Продолжение той же сессии после `REJECT`/уточнений; передавать `task_id`, новый `client_request_id`, `background: true`. |
| `inspect_subagent` | Дешёвая проверка состояния/результата без долгого ожидания. |
| `wait_for_subagent` | Ожидание результата; параметр `task_ids` — **массив**, при нескольких задачах можно `wait_all`. |
| `execute` | Файлы и shell-сценарии. Код — plain JavaScript, без TypeScript-аннотаций. Для файлов: `Bun.file`, `Bun.write`; для точечных правок: `tools.edit`, `tools.read`, `tools.write`, `tools.shell`. |
| `tools.shell` | PowerShell. Всегда задавать `workdir`. Долгие команды могут уйти в фон — дождаться `<background-result>`, не запускать дубликат. |
| `web_*` | Только при необходимости внешней документации; не источник истины для порта. |

Формат идемпотентного ключа:

```text
<task_id>-<agent_id>-r<N>
Пример: E211-T2-codex-ver-07-r4
```

Повтор после сбоя сети/таймаута — с **тем же** ключом. Новая итерация после вердикта — `r<N+1>`.

### Особенности стенда

Перед командами Blood в новом shell обновить окружение:

```powershell
'BLOOD_CC','VCToolsInstallDir','WindowsSdkDir','WindowsSDKVersion','UniversalCRTSdkDir','LIB','INCLUDE' |
  ForEach-Object { [Environment]::SetEnvironmentVariable($_, [Environment]::GetEnvironmentVariable($_,'User'), 'Process') }
```

Кэш компилятора Blood для этого проекта вынесен на `D:` — `D:\Projects\BloodStarBound\.blood-cache` (вне `C:` и вне git-дерева). Его включает функция `blood` из профиля PowerShell `D:\SystemInf\WindowsPowerShell\profile.ps1`: только когда текущая папка внутри `D:\Projects\BloodStarBound`, она на время вызова выставляет `BLOOD_CACHE_DIR=<корень>\.blood-cache` и запускает `blood.exe`; общий кэш остальных проектов не меняется. Замер на E220d: первый запуск 21,56 с, повторный 5,82 с (использованы все 39 кэшированных объектов).

- Уже открытые терминалы нужно перезапустить, чтобы загрузился профиль.
- Прямой запуск `blood.exe` по полному пути и `powershell -NoProfile` обходят функцию и берут общий кэш; агентские запуски через `tools.shell` (прямой `blood.exe`) должны сами задавать `$env:BLOOD_CACHE_DIR = 'D:\Projects\BloodStarBound\.blood-cache'`, либо вызывать `blood <args>`.
- Каталог `.blood-cache` — машинный кэш: не коммитить и не чистить без причины; на `C:` ничего не устанавливать.

- Не запускать два тяжёлых процесса `blood check`/`blood test` параллельно.
- `blood lint` может завершиться кодом 1 только из-за warnings. Считать ошибки так:

```powershell
cmd /c "blood lint main.blood > C:\Users\freska\AppData\Local\Temp\opencode\lint.log 2>&1"
# затем: число строк с ": error lint" должно быть 0
```

- PowerShell может записывать redirect в UTF-16LE; для логов использовать `cmd /c "... > log 2>&1"`.
- Сообщения `NativeCommandError` от нативного `blood` без ненулевого exit code — шум, не сбой.
- В `execute` для Blood-строк с кавычками удобен `String.raw`; для markdown-backtick — `String.fromCharCode(96)`.

---

## 3. Входной контракт задачи

До старта ORC проверяет:

- [ ] В `coord/tasks.json` есть карточка: `id`, `deps`, `status`, `acceptance`, `artifacts`.
- [ ] Все `deps` в `done`, либо явно принят Deferred-контракт.
- [ ] Известны точные диапазоны оригинала `file:line`, а не только имя файла.
- [ ] Прочитаны wiki предыдущего модуля и последние отчёты по задаче.
- [ ] Зафиксирован HEAD; рабочее дерево не содержит чужих незакоммиченных правок и временных файлов.
- [ ] Для VER выбрана сессия/агент, не являющийся автором реализации.

Если чего-то нет — задача не начинается; статус `blocked` с `blocked_reason`.

---

## 4. Пошаговый алгоритм

### Шаг 1. Claim и онбординг

**ORC:** переводит `todo → claimed`, назначает `owner/provider/model`, ставит `heartbeat`, `updated_at`, пишет `claim` в `coord/action-log.jsonl`.

**Агент:** читает `AGENTS.md`, `PLAN.md`, свою карточку, оригинал; подтверждает `agent_id`, роль, `client_request_id`, план и критерии.

**Выход:** агент работает только в разрешённой области; ORC переводит задачу в `in_progress`.

### Шаг 2. Recon, если контракт не полон

**Вход:** оригинальные `.hpp/.cpp`.
**Действия RCN:**

1. Прочитать оригинал самостоятельно.
2. Выписать поведение: порядок вызовов, defaults, ошибки, типы, переполнения, RNG-порядок.
3. Дать краевые случаи и независимые тестовые векторы.
4. Отдельно перечислить неразрешимые зависимости как `Deferred/Injected`.

**Выход:** `coord/reports/<task>--<agent>--r1.md` с обязательным разделом «Прочитано в оригинале: file:lines».

**Ветвление:** если recon уже полон — шаг пропускается, но ORC/VER всё равно читают оригинал сами.

### Шаг 3. Реализация в sandbox

**Вход:** контракт recon, текущий `main.blood`, доступные helper-функции.
**Действия IMP/ORC:**

1. Писать черновик только в sandbox/worktree.
2. Сохранять семантику оригинала, включая неочевидное:
   - порядок чтения JSON-ключей;
   - required vs default/null;
   - signed/unsigned и переполнение;
   - порядок RNG-бросков;
   - точные строки ошибок.
3. Для отсутствующих подсистем использовать заглушки-швы с комментарием `Injected ... seam`, не имитируя скрытно полноценную систему.
4. Добавить тесты A–E: нормальный путь, ошибки, границы, round-trip, регрессия.
5. Векторы считать независимо: Bun `BigInt(...) % 2n**64n`, отдельный C++ `static_assert` с оригинальным заголовком или ручной пересчёт.

**Выход:** блок кода + тесты, отчёт IMP с patch proposal.

### Шаг 4. Локальная проверка черновика

```powershell
blood check <sandbox-file>.blood
blood test '<точное имя нового теста>' --engine native
```

**Ветвление:**

- Ошибка компиляции/типов → исправить черновик, не трогая `main.blood`.
- Тест не сходится → сначала проверить независимый вектор, затем код; не подгонять ожидание под фактический вывод.
- Sandbox разошёлся с реальным `main.blood` → переносить **только свой блок**, не весь файл.

### Шаг 5. Интеграция ORC

1. Найти все вызываемые helper-ы в реальном `main.blood` (`rg -n`).
2. Добавить блок в конец или в предусмотренное место.
3. Удалить временные файлы из репозитория.
4. При расхождении sandbox/main не копировать старые участки поверх новых.

**Выход:** изменённый `main.blood`.

### Шаг 6. Полный gate

Выполнять из `BloodBound` после обновления окружения:

```powershell
blood check main.blood
blood test '<точное имя каждого нового теста>' --engine native
blood test --engine native main.blood
cmd /c "blood lint main.blood > C:\Users\freska\AppData\Local\Temp\opencode\<task>-lint.log 2>&1"
blood build --release --opt 2 -o bloodbound.exe
.\bloodbound.exe --workshop D:/Steam/steamapps/workshop/content/211820
```

Критерии:

| Проверка | Ожидание |
|---|---|
| `blood check` | `ok: check` |
| Точечные тесты | все новые тесты passed |
| Полный прогон | все тесты passed; число растёт с модулями (на `014128f` это 307/307) |
| Lint | 0 строк `: error lint`; warnings допустимы, exit 1 сам по себе не блокер |
| Release build | успешный `bloodbound.exe` |
| Preview | `OK 102 sources`, `resolved /interface/windowconfig/title.config`, `Loaded /interface/title/starbound.png`, exit 0 |

**Ветвление:** любой красный обязательный пункт → коммит запрещён; сохранить лог, причину и следующий шаг в отчёте/журнале.

### Шаг 7. Коммит кода

```powershell
git add main.blood
git commit -m "<task> <rN>: <кратко семантика и тесты>"
git push
```

Запрещены `push --force`, `commit --amend` для уже опубликованной истории и коммит временных файлов.

### Шаг 8. Wiki, plan, coord, dashboard

1. Создать/обновить `wiki/m##-<module>.md`:
   - карта `main.blood` с актуальными строками;
   - семантика и ссылки на оригинал;
   - deferred/injected;
   - тесты и векторы;
   - раздел верификации: вердикты, коммиты, gate.
2. Обновить строку этапа в `wiki/00-plan-modules.md`.
3. Обновить `coord/tasks.json`, `coord/agents.json`, `coord/status-board.md`, append-only `coord/action-log.jsonl`.
4. Пересобрать и проверить снимок:

```powershell
bun coord/dashboard/build.mjs
bun C:\Users\freska\AppData\Local\Temp\opencode\dash-check.mjs coord/dashboard/index.html
```

5. Закоммитить wiki/coord/dashboard вместе с отчётом верификатора, если он уже есть; push.

### Шаг 9. Независимая верификация

Запуск VER:

- новая сессия: `delegate_task`, `provider: codex`, `model: gpt-6.3-astra`, `tuning.effort: medium`, `background: true`;
- повторная итерация: `message_subagent` в прежнюю сессию, `client_request_id = ...-r<N>`.

Brief VER обязан содержать:

1. HEAD и диапазон кода.
2. Что именно изменилось после прошлого раунда.
3. Оригинальные `file:line` для сверки.
4. Обязательные независимые векторы, включая границы/переполнение.
5. Путь отчёта `coord/reports/<task>--<verifier>--r<N>.md`.
6. Запрет править код и другие файлы.
7. Требование вердикта `ACCEPT` или `REJECT` с таблицей `file:line`, ожидание/факт.

### Шаг 10. Ветвление по вердикту

**ACCEPT:**

1. ORC читает отчёт, убеждается, что gate зелёный и все блокеры закрыты.
2. `review → done`; в `tasks.json` проставляются `commit`, `artifacts` с wiki.
3. Обновляются `agents.json`, `status-board.md`, action-log (`accept`, `commit`).
4. Пересобирается dashboard; коммит + push.
5. Только после этого начинается следующий модуль.

**REJECT:**

1. Зафиксировать вердикт в action-log, задачу вернуть `in_progress`.
2. Для каждого блокера выписать минимальный контрпример: вход, ожидание, факт, строки оригинала и Blood.
3. Исправить новым коммитом; не переписывать историю.
4. Расширить тесты именно контрпримерами.
5. Повторить gate, wiki/coord/dashboard, запустить `r<N+1>`.

---

## 5. Обработка ошибок и особые случаи

| Ситуация | Действие |
|---|---|
| `model is not available`, пустой каталог моделей, таймаут запуска | `list_delegation_targets`; повторить с тем же `client_request_id`, backoff 15/30/60/120 с, максимум 5 попыток; затем `blocked` и запись в журнал |
| Codex-сессия упала, но resumable | Продолжить через `message_subagent`/`delegate_task` с новым `rN`; не плодить параллельные дубликаты |
| Gate красный | Не коммитить. Лог → причина → минимальный фикс → самый дешёвый релевантный чек → полный gate |
| `blood lint` exit 1 | Считать только `: error lint`; warnings не блокируют |
| Тест «упал», но вывод совпал | Проверить кодировку лога/NativeCommandError и точный exit code |
| Расхождение независимого вектора и кода | Приоритет у независимого пересчёта/оригинала; код чинится, ожидание не подгоняется |
| Нужен символ, которого нет в Blood | Не изобретать API; injected seam + Deferred с указанием оригинального файла |
| Sandbox содержит старую базу | Переносить только диапазон своего модуля; проверить зависимости через `rg` |
| Агент написал вне разрешённых файлов | Не включать в коммит; ORC разбирает diff, при необходимости откатывает только чужие правки |
| Heartbeat старше 30 минут | Lease считается истёкшим: `blocked`/`todo`, сохранить отчёт, новый запуск с новым `rN` |
| Секрет попал в вывод | Не копировать, заменить `[REDACTED]`, сообщить ORC |
| Дашборд не открывается | Проверить listener 7317; `build.mjs`; запустить `serve.mjs` скрытым `Start-Process`; проверить `/`, `/api/data`, `/raw`; watchdog не должен плодить экземпляры |
| Пользователь просит другую задачу посреди цикла | Не терять состояние: зафиксировать текущий шаг в coord, затем переключиться |

---

## 6. Минимальный шаблон отчёта VER

```markdown
# <task> — <verifier> — r<N>

**Вердикт: ACCEPT / REJECT.** <Одна фраза: закрыт ли модуль.>

## Прочитано
- Оригинал: file:lines
- Blood: main.blood:lines
- Wiki/отчёты: paths

## Сверка
| Пункт | Оригинал | Blood | Результат |
|---|---|---|---|

## Независимые пересчёты
| Вход | Ожидание | Факт Blood | Метод |
|---|---|---|---|

## Команды
| Команда | Результат |
|---|---|

## Deferred / риски
...

## Следующий шаг
...
```

Для IMP/RCN структура та же, но вместо вердикта — patch proposal, список изменённых диапазонов и критерии приёмки.

---

## 7. Критерии качества / Definition of Done

Модуль закрыт только если одновременно:

- [ ] Каждая портированная семантика подтверждена цитатой оригинала `file:line`.
- [ ] Есть тесты нормального пути, ошибок, границ и независимых векторов; overflow/знаковость проверены отдельно.
- [ ] `blood check` ok; точечные и полный прогоны зелёные.
- [ ] Lint: 0 errors; release build успешен; preview с Workshop даёт ожидаемые строки и exit 0.
- [ ] VER вынес `ACCEPT`, приложив независимые пересчёты, а не только чтение кода автора.
- [ ] Wiki содержит карту актуальных строк, deferred, тесты, историю вердиктов и gate.
- [ ] `tasks.json` = `done`, `commit` и wiki указаны в `artifacts`; action-log, agents, status-board обновлены.
- [ ] Dashboard пересобран и прошёл проверку клиентских скриптов.
- [ ] Коммит(ы) запушены; временные файлы не попали в репозиторий.
- [ ] Все расхождения явно названы: `Deferred`, `Injected`, `Divergence`, а не скрыты.

---

## 8. Ограничения

- Ничего не устанавливать на `C:`; использовать существующий LLVM/MSVC/Windows SDK на `D:`.
- Не менять `OpenStarbound/source`, игровые ассеты и чужие репозитории.
- Не хранить и не запрашивать секреты в чате, промптах, отчётах, командах и именах файлов.
- Не делать git-операции от имени RCN/IMP/VER.
- Не запускать параллельно несколько писателей или тяжёлых Blood-процессов.
- Не заявлять о проверке того, что не запускалось; визуальный/GUI результат без скриншота не считается подтверждённым.
- Ответы пользователю — на его языке; перед tool-вызовами короткий статус, финал: что изменилось, как проверить, что осталось.

---

## 9. Copy-paste промпт для другой модели

```text
Роль: <RCN|IMP|VER>, agent_id=<id>, задача=<E###-T#>, client_request_id=<task-agent-rN>.
Репозиторий: D:\Projects\BloodStarBound. Код: BloodBound/main.blood.
Оригинал только чтение: OpenStarbound/source.

Разрешено писать ТОЛЬКО: <точный путь отчёта или sandbox/worktree>.
Запрещено: править main.blood, coord-реестры, wiki, чужие отчёты; git; установка ПО.

Обязательно прочитай: <оригинал file:lines>, <wiki>, <предыдущий отчёт>.
Задача: <конкретный контракт>.
Критерии приёмки: <список>.
Независимые векторы: <вход -> ожидание>.
Неопределённые символы не выдумывай: Deferred/Injected с обоснованием.

Если ты VER: вердикт ACCEPT/REJECT, таблица file:line, независимый пересчёт,
минимальный контрпример при REJECT. Код не правь.
Если ты IMP: patch proposal + тесты; перенос в main.blood делает ORC.

Формат: отчёт по шаблону; heartbeat/промежуточный статус каждые 10–30 минут;
при блокере остановись и сообщи, не додумывай.
```

---

## 10. Компактный псевдокод цикла

```text
for task in topological_order(deps):
    require deps_done and clean_tree
    claim(task)
    if contract_incomplete: recon(task) -> report
    draft = implement_in_sandbox(contract)
    targeted_tests(draft) or fix(draft)
    integrate(draft)                 # только ORC
    gate = check + targeted + full + lint0 + release + preview
    if gate red: record; fix; continue
    commit_code; push
    write_wiki; update_coord; build_dashboard; validate_dashboard
    verdict = verify_independently(task, rN)
    if verdict == ACCEPT:
        close_task; commit_coord; push
    else:
        record_reject; rN += 1; goto draft_with_counterexamples
```

---

## 11. Пример текущего состояния цикла

E211/M13j прошёл r1–r3 `REJECT`; исправление `014128f` получило r4 `ACCEPT` с независимым пересчётом `fast_float`. Следующий шаг — закрыть E211 в coord и влить подготовленный блок E212/M13k из sandbox, не копируя разошедшуюся базу целиком.

---

## 12. Навыки, цели, принципы, журнал решений и карта проверки

- **Проектные навыки** — `.agents/skills/` (версионируются в репозитории; список и когда применять — в `AGENTS.md`):
  - `verify-bloodbound` — навык проверки проекта: `SKILL.md`, `scripts/doctor.sh`, `scripts/dash-check.mjs`, карта фич `features/` (гейты и тесты, preview на Workshop-ассетах, дашборд, coord-состояние, value-модули, генерация мира, сущности/AI). Перед проверкой — `doctor.sh`, затем одна или несколько фич из `features/README.md`; доказательства — в `~/.capy/work/verify-bloodbound/<run-id>/`.
  - `create-verification-skill` и `maintain-verification-skill` — создание и обслуживание `verify-bloodbound`; проход обслуживания — после каждой закрытой волны, правит только каталог навыка.
  - `project-goals` — измеримые цели в `docs/GOALS.md` (G1–G7; все `proposed` до подтверждения владельцем).
  - `design-principles` — принципы решений в `docs/PRINCIPLES.md` (P1–P8; все `proposed`).
  - `show-me-your-work` — журнал решений `docs/decisions.tsv`; helper `scripts/log.sh <logfile> <phase> <decision> <why> <evidence> <result>`; одна строка на значимое решение, evidence — ссылка/путь.
  - `blast-radius` — перед правкой `main.blood` в общие типы/реестры/хелперы; ключевой факт безопасности доказывается запуском, а не текстом.
  - `benchmark-checklist` и `perf-evidence-report` — для любых замеров производительности.
  - `recall` — восстановление контекста при возобновлении долгого потока/волны.
  - `sharpen` — углубление широко сформулированной задачи до экспериментально проверяемых решений.
- **В цикле §10**: в начале волны — назвать цель из `docs/GOALS.md` и применимые принципы; перед правкой общих типов — `blast-radius`; после `write_wiki; update_coord` — строка в `docs/decisions.tsv`; перед закрытием волны — проверка по `verify-bloodbound` и обновление `features/` при изменениях; для замеров — `benchmark-checklist` + `perf-evidence-report`.
- **Статусы**: `proposed` в GOALS/PRINCIPLES не даёт права действовать без вопроса; `accepted`/`retired` присваивает только владелец.
