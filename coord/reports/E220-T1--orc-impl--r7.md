# E220-T1 · ORC impl r7 · E220e B1–B3 fixes per ver-e220e r1

- Дата: 2026-12-28 (UTC), исполнитель: orchestrator-01 (ORC, deepseek/deepseek-v4.1-flash-1214-ads). Codex CLI по-прежнему 403.
- Основание: отчёт независимого верификатора `coord/reports/E220-T1--ver-e220e--r1.md` (сессия `ver-e220e`, read-only, снимок `368b3ee`/`4a400e7`): **REJECT** по B1–B3; обязательные векторы 1–7 и 19/19 тестов E220e сошлись, дельта `368b3ee` к `eccde29` признана верной.
- Слайс: E220e Object + ObjectDatabase + Lua/Wire value core, исправления B1–B3.

## Что исправлено

| Блокер | Оригинал | Исправление в main.blood | Регрессия |
|---|---|---|---|
| **B1** `damageTeam.type=null` не сбрасывал `team` | `StarObjectDatabase.cpp:533-537` (readConfig: type/team), `StarObject.cpp:65-69` (ctor: при `type == Null` → `setTeam(EntityDamageTeam(TeamType::Environment))`, team 0), `StarDamageTypes.hpp:42` (`EntityDamageTeam(TeamType, TeamNumber team = 0)`) | `main.blood:77311-77314`: при `dmg_team_type == OJ_TEAM_NULL` → `dmg_team_type = OJ_TEAM_ENVIRONMENT` **и `dmg_team = 0u64`** | `bloodbound.E220e regression damage team null resets team and case insensitive type` 79844-79855: `{"type":"null","team":5}` → Environment, team 0; `{"type":"null"}` → team 0 |
| **B2** имя `damageTeam.type` сравнивалось с учётом регистра | `StarDamageTypes.hpp:36` (`EnumMap<TeamType> TeamTypeNames`), `StarBiMap.hpp:120-125,218-221` (`CaseInsensitiveStringHash/Compare`), `StarString.cpp:181-190` (`equalsIgnoreCase`), `StarDamageTypes.cpp:19-27` | `main.blood:76734-76744`: `oj_team_from_name` сравнивает через `ef_ci_eq` (ASCII-fold, как `CaseInsensitiveStringCompare`) | тот же тест: `"Enemy"` → 2, `"ENVIRONMENT"` → 6 (team 4 сохраняется), `"pAsSiVe"` → 4 |
| **B3** `direction:null` в ориентации давал `None` вместо `Some(Left)` | `StarObjectDatabase.cpp:264-265` (`contains("direction")` → `DirectionNames.getLeft(getString("direction","left"))`), `StarJson.cpp:327-332,505-510` (`getString(key, def)` при Null возвращает def), `StarGameTypes.cpp:9-12` (`DirectionNames` — `EnumMap`, без учёта регистра) | `main.blood:77022-77028`: ключа нет → `None`; ключ есть и `Null` → `Some(OJ_LEFT)`; строка → `ef_ci_eq` right/left; неизвестная строка — лояльно `Some(OJ_LEFT)` (в C++ `MapException`, задокументировано) | `bloodbound.E220e regression orientation direction null affinity` 79856-79876: `direction:null` → `Some(Left)` и `findValidOrientation` выбирает ориентацию 0; отсутствие → `None`; `"RiGhT"` → `Some(Right)`; `"up"` → лояльно `Some(Left)` |

## Изменения в main.blood

- `main.blood:76734-76744` — `oj_team_from_name` (B2) + комментарий.
- `main.blood:77019-77028` — `oj_o_dir_affinity` (B3) + комментарий о present-null/lenient unknown.
- `main.blood:77311-77314` — `oj_new` fallback `dmg_team = 0u64` (B1).
- `main.blood:79844-79876` — два новых тест-блока (B1/B2 и B3).
- Итог: файл **79 876** строк (было 79 836), SHA256 рабочего дерева (CRLF) `17d773510c48063f2088ebb9f21edc9130fc8eaaf15fc52be4b7488f1441b223`; git-блоб (LF) — см. коммит.
- Сдвиг строк: impl 76584-78327 (impl1 76584-77119, impl2 77121-77552, impl3 77554-78327), тесты 78329-79876 (21 блок).

## Гейты (2026-12-28, после r7)

- `blood check main.blood` → `ok: check` (exit 0).
- targeted `bloodbound.E220e` → picked=21, executed=21, passed=21, failed=0.
- full `blood test --engine native main.blood` → **393/393** (391 + 2), failed=0.
- `blood lint main.blood` → 0 строк `: error lint` (22 461 warning, exit 1 из-за warnings).
- `blood build --release --opt 2 -o bloodbound.exe` → `ok: built bloodbound.main -> bloodbound.exe` (1 255 424 Б, SHA256 `c007d439696266cb716ef43b4fe868d3f00d3fc1b86dd1720d061d4f24215816` — без изменений, DCE).
- preview `--workshop D:/Steam/steamapps/workshop/content/211820` → exit 0, `OK 102 sources`, `resolved /interface/windowconfig/title.config`, `Loaded /interface/title/starbound.png`.

## Документация

- `wiki/m15e-object-lua-wire.md`: обновлены `oj_team_from_name` (регистр), `oj_o_dir_affinity` (present-null/unknown), `oj_new` (`damageTeam` team reset), Deferred-список (периферийные поля `readConfig`), таблица тестов (21 блок, актуальные строки), раздел верификации (r6/r7, SHA CRLF vs LF) и раздел «Исправления r7».
- `wiki/00-plan-modules.md:378` — строка E220e дополнена r7.
- `coord/tasks.json`, `coord/agents.json`, `coord/status-board.md`, `coord/action-log.jsonl`, dashboard — обновлены.

## Следующий шаг

- Повторная независимая проверка `ver-e220e r2` по снимку r7 (B1–B3 + регрессии, гейты 21/21 и 393/393). До ACCEPT E220e не закрыт.
- Далее E220f (Monster/common controllers, `StarMonster.cpp:250-270,454-478`).
