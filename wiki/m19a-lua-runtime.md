# E216/M19a — Spike Lua VM + StarLua core (WIP)

Статус: **in_progress (WIP)**. r2 (2026-12-29, commit `8a1cd50`): the primary `.patch.lua` runtime is now the original Lua 5.3.6 through C FFI (`vendor/lua53` + shim, coroutine host bridge); see `wiki/m19p-lua53-c-runtime.md`. `pkg/lua` stays as fallback and long-term pure-Blood VM. Коммиты: `9666d0f` (базовый WIP), `c473a8d` (исправления по верификации E216-T2). Независимая проверка `coord/reports/E216-T2--codex-ver-02--r1.md`: вердикт **REJECT** для заявленной совместимости WIP (список блокеров ниже); после исправлений `c473a8d` часть пунктов закрыта, остальные перенесены в `coord/tasks.json` (E216-T1, in_progress).

Originals: `OpenStarbound/extern/lua` (Lua 5.3.6: `llex.c`, `lparser.c`, `lvm.c`, `lstrlib.c`, `lbaselib.c`, `ltablib.c`), `base/StarAssets.cpp` (327-424: регистрация источников/патчей, 1105-1118 Image, 1132-1215 применение Lua-патчей и патчей JSON), `core/StarJsonPatch.cpp` (47-145), `core/StarJson.cpp` (854-856, 1051-1066), `core/scripting/StarUtilityLuaBindings.cpp` (46-47, 131), ассеты `OpenStarbound/assets/opensb` (`interface/windowconfig/*.patch.lua`, `scripts/opensb/assets/postload.lua`). Recon: `coord/reports/E216-T1--codex-rcn-11--r1.md`, `E217-T1--codex-rcn-12--r1.md`.

## Реализовано

### pkg/lua (адаптированная Lua 5.3-совместимая VM на Blood)

| файл | строк | содержание |
|---|---|---|
| `lexer.blood` | 496 | лексер (числа сейчас f64, см. блокеры) |
| `parser.blood` | 1384 | парсер: varargs/nil-результаты, `...` вне вариативной функции запрещён |
| `vm.blood` | 2053 | VM: вызовы, замыкания, метатаблицы, `__eq` и т.д. |
| `types.blood` | 1386 | значения/таблицы/строки, `Value` |
| `stdlib.blood` | 1239 | базовые функции: pcall/xpcall, table.*, sort (stable merge), rawlen/rawget и др. |
| `format.blood` | 897 | string.format |
| `pattern.blood` | 890 | string-паттерны |
| `package.blood` | 1 | подключение пакета |

### main.blood: live Lua/JSON patch + предпросмотр (63412-64390)

- `live_to_lua` / `live_from_lua` / `live_lua_decode` (63910-63994) — конвертация JSON <-> Lua с бюджетом и глубиной, сохранением `nil`-дыр (`jsize`, `jresize`, `jremove`).
- `live_lua_sources` (63995), `live_patch_prelude` (64042-64126): глобальные `sb` (`makeRandomSource` -> `RandSrc` из `rs_new(seconds)`, `logInfo`, json-хелперы `jsonMerge/jsonQuery/jsonEqual`) и `os` (`time`).
- `live_lua_patch(doc, path, source, seconds)` (64127-64140): исполнить `patch(t, path)`; `nil` сохраняет документ; ошибка/цикл -> `lua.Error`.
- `live_args` (64182-64243): CLI предпросмотра `--check/--steam/--pak/--opensb/--mods/--steam-mods/--workshop/--clean/--json`; `--check` валидирует источники + `/interface/windowconfig/title.config`, без него — `live_present` (декодирует выбранный backdrop PNG и печатает `Loaded <path>`).

## Исправлено по E216-T2 (`c473a8d`)

1. **JsonPatch `test` без `value`** (StarJsonPatch.cpp:74-91): сначала проверяется существование пути (`jp_find`), затем наличие `value`. Отсутствие пути: `inverse` -> успех, иначе провал; путь есть без `value`: `inverse` -> провал, иначе успех. Регресс-тесты в `M06f jsonpatch` (9622-9668).
2. **`table.sort` валидация компаратора** (ltablib.c:413): проверка типа 2-го аргумента только при `n > 1`; `table.sort({}, false)` больше не ошибка. Тест `bloodbound.E216 verification fixes table sort` (64171).

## Блокеры из E216-T2 (остаются — WIP, не совместим с реальными .patch.lua)

1. Зависимости штатных Lua-патчей: нет `assets.exists` / `assets.json` / `pushGlobalContext("assets", ...)`; `sb.makeRandomSource()` без аргумента. Без них `finale.cinematic.patch.lua`, `charcreation.config.patch.lua` не работают.
2. Назначения и порядок: в live-режиме перебираются фиксированные суффиксы (`.patch`, `.patch.lua`, `.patch0..9`), нет `.patchlist`, `onLoad`/`postLoad`, регистрации из Lua; `scripts/opensb/assets/postload.lua` не исполняется.
3. Состояние/ошибки чтения: контекст не кэшируется по источнику/пути; при IOException патч пропускается только для отсутствующего файла.
4. Вложенные группы/откат: `[[test],[add]]` на `{}` и строки-ссылки в JSON-патчах реализованы не полностью.
5. Целые: литералы > 2^53 теряют точность (числа ведутся как f64).
6. `string.format` `%q` для не-строк и `%a/%A`; класс `%g`/`%G` в паттернах.
7. `__eq` выбирается у обоих операндов только при равенстве; `xpcall` теряет аргументы; `error` с уровнем.
8. `table.sort`/`table.concat` должны использовать доступ с метаметодами (luaL_len/lua_geti) вместо raw.
9. Image-патчи (`original:process`, `image:copyInto`) — отдельный путь (StarAssets.cpp:1105-1118).
10. Ограничения чтения SBAsset6 (1M записей, индекс 128 МиБ, файл 256 МиБ) — задокументированы, нужны граничные тесты.

## Тесты

`bloodbound.E216 live_lua_patch roundtrip nil arrays and paths` (64143), `... seeded random and errors` (64153), `... json helpers` (64164), `bloodbound.E216 verification fixes table sort` (64171), плюс `M06f jsonpatch` (9622-9668). Полный гейт: 293/293 native, lint 0 errors, release ok; `bloodbound.exe --workshop ...` на Steam-ассетах: `OK 102 sources, resolved /interface/windowconfig/title.config`, `Loaded /interface/title/starbound.png`.
