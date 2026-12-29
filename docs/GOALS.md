# BloodBound — цели проекта и подсистем

Как мы понимаем, что работа удалась. Формат и правила — навык `project-goals` (`.agents/skills/project-goals/SKILL.md`).
Все цели ниже в статусе `proposed` до подтверждения владельцем.

## G1. Порт OpenStarbound → BloodBound доведён до паритета по модулям и закрыт независимым ACCEPT (project)

- Measure: доля задач `coord/tasks.json` в статусе `done`, для которых в `coord/reports/` есть ACCEPT-отчёт верификатора.
- How to measure: `python -c "import json;d=json.load(open('coord/tasks.json',encoding='utf-8'));print(sum(1 for t in d['tasks'] if t.get('status')=='done'), len(d['tasks']))"` и `grep -l 'ACCEPT' coord/reports/*`.
- Now: 26/39 задач done, 4 in_progress, 9 todo; 84 отчёта в `coord/reports/` (2026-12-29).
- Target: 39/39 задач done с независимым ACCEPT (owner-approved).
- Guardrail: ни одна задача не закрывается без независимого ACCEPT; полный прогон `blood test --engine native main.blood` не падает ниже текущего значения.
- Serves: —
- Status: proposed

## G2. Каждое изменение проходит гейты: check ok, full tests pass, lint 0 errors, release build ok, preview OK (project)

- Measure: число пройденных гейтов из 5 на каждом коммите в `main.blood`.
- How to measure: `blood check main.blood`; `blood test --engine native main.blood`; `blood lint main.blood | grep -c ': error lint'`; `blood build --release --opt 2 -o bloodbound.exe`; `./bloodbound.exe --workshop D:/Steam/steamapps/workshop/content/211820`.
- Now: E220f r9 — 5/5: check ok, full 439/439, lint 0 errors (25 634 warning), release ok (bloodbound.exe 1 255 424 Б, SHA256 `c007d439…`), preview exit 0, OK 102 sources (2026-12-29).
- Target: 5/5 на каждом коммите в `main.blood`.
- Guardrail: `: error lint` остаётся 0; SHA256 `bloodbound.exe` меняется только при намеренном изменении кода (иначе DCE); число источников preview не падает.
- Serves: G1
- Status: proposed

## G3. Каждая волна даёт value-модель с тестами, wiki-страницей и отчётом (subsystem: value-модели main.blood)

- Measure: тест-блоки, строки `main.blood` и wiki-страницы на волну; отсутствие ослабленных существующих тестов.
- How to measure: `grep -c '^test ' main.blood`; `wc -l main.blood`; `ls wiki | wc -l`; `git diff <base>..<head> -- main.blood` (существующие assert не удаляются/не ослабляются).
- Now: 439 тест-блоков, 94 242 строки `main.blood`, 278 wiki-страниц (2026-12-29).
- Target: 100% волн имеют код + тесты + wiki + отчёт; 0 ослабленных тестов.
- Guardrail: `main.blood` остаётся одним файлом; новые функции получают уникальный префикс; переиспользуются существующие хелперы.
- Serves: G1
- Status: proposed

## G4. Волна закрывается только после ACCEPT верификатора, который не является автором реализации (subsystem: независимая проверка)

- Measure: доля закрытых волн с независимым ACCEPT-отчётом; наличие регрессий на каждый REJECT-блокер.
- How to measure: `coord/tasks.json` (`deferred`, `notes`) + `coord/reports/*ver-*` + `coord/action-log.jsonl` (`action=accept`).
- Now: E220a–f закрыты с независимым ACCEPT (E220f — `ver-e220f-ctrl r2` и `ver-e220f-mon r2`, 2026-12-29); 174 записи в `coord/action-log.jsonl` (2026-12-29).
- Target: 100% закрытых волн с независимым ACCEPT; 100% REJECT-блокеров закрыты регрессионным тестом.
- Guardrail: автор реализации не может быть единственным верификатором; REJECT фиксируется контрпримером до исправления.
- Serves: G1
- Status: proposed

## G5. Coord, статус-борд, action-log и дашборд совпадают с git HEAD (subsystem: coord/дашборд)

- Measure: расхождение счётчиков дашборда с coord-файлами и HEAD; успешность `dash-check`.
- How to measure: `bun coord/dashboard/build.mjs`; `bun dash-check.mjs coord/dashboard/index.html`; сравнить `HEAD` и счётчики в выводе с `git rev-parse --short HEAD` и `coord/tasks.json`.
- Now: дашборд — tasks 26/39, wiki 278, reports 84, HEAD `459fdaf`; `dash-check` ok (2026-12-29).
- Target: 0 расхождений после каждого coord-коммита.
- Guardrail: `coord/action-log.jsonl` только append; дашборд пересобирается в каждом coord-коммите.
- Serves: G1
- Status: proposed

## G6. Release-сборка BloodBound запускается на реальных ассетах Starbound/Workshop (subsystem: runtime/preview)

- Measure: код выхода, число загруженных источников, наличие `title.config` и `starbound.png`.
- How to measure: `blood build --release --opt 2 -o bloodbound.exe`; `./bloodbound.exe --workshop D:/Steam/steamapps/workshop/content/211820`.
- Now: exit 0, `OK 102 sources`, `resolved /interface/windowconfig/title.config`, `Loaded /interface/title/starbound.png` (2026-12-29).
- Target: exit 0 и `OK 102 sources` на каждом коммите.
- Guardrail: число источников не уменьшается; SHA256 `bloodbound.exe` стабилен при DCE.
- Serves: G1
- Status: proposed

## G7. У проекта есть актуальный навык проверки и карта фич (subsystem: проверяемость)

- Measure: наличие `.agents/skills/verify-bloodbound/SKILL.md` и `features/*.md`; дата последнего прохода `maintain-verification-skill`.
- How to measure: `ls .agents/skills/verify-bloodbound/features`; запуск навыка проверки (doctor + одна фича) и прохода обслуживания.
- Now: навык и карта фич созданы 2026-12-29; первый проход обслуживания — unknown (не выполнялся).
- Target: проход обслуживания после каждой закрытой волны.
- Guardrail: карта фич не отстаёт от `main.blood` больше чем на одну волну.
- Serves: G4
- Status: proposed
