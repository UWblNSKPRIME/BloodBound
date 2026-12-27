# E218/M05r — Runtime I/O: SBAsset6, порядок модов, PNG, CLI-предпросмотр (WIP)

Статус: **in_progress (WIP)**. Коммиты: `9666d0f` (базовый WIP), `c473a8d` (исправления по верификации E218-T2). Независимая проверка `coord/reports/E218-T2--codex-ver-03--r1.md`: вердикт **REJECT** для WIP; базовые SBAsset6, DFS и переворот PNG подтверждены статически, часть блокеров закрыта в `c473a8d`, остальные — в `coord/tasks.json` (E218-T1, in_progress).

Originals: `base/StarPackedAssetSource.cpp` (17-19, 52-108, 159-166), `core/StarDataStream.cpp/.hpp` (12; 354-389), `core/StarVlqEncoding.hpp` (41-51, 86-98), `core/StarJson.cpp` (917-973), `game/StarRoot.cpp` (306-312, 392-394, 615-745), `base/StarAssets.cpp` (149-150, 327-424), `base/StarDirectoryAssetSource.cpp` (11-20, 25-27, 75-93), `client/StarClientApplication.cpp` (871-886), `core/StarImage.cpp` (56-118), `base/StarAssets.cpp` (1086-1089). Recon: `coord/reports/E218-T1--codex-rcn-13--r1.md`.

## Реализовано в main.blood (63412-64390)

- **SBAsset6** (63413-63570): `lp_be64`, `lp_vlq` (7-битные группы, знак в младшем бите), `lp_string`, `lp_json` (вложенность до 64, теги), `lp_index` (INDEX, карта путь->(pos,len), корень без тега), `lp_load`/`lp_range`/`live_read` — ограниченное чтение диапазона. Защитные пределы: хвост индекса <= 128 МиБ, <= 1 000 000 записей, ассет <= 256 МиБ, глубина metadata <= 64, <= 65 536 элементов на контейнер; переполнение VLQ отклоняется.
- **Порядок модов** (63626-63790): `live_dep_list`, `live_source` (metadata: name, version, priority, requires/includes), `live_order` — optional includes раньше requires, DFS с обнаружением циклов; больший или равный приоритет заменяет дубликат, сортировка по float-приоритету, затем имени/пути; безымянные не склеиваются. Проверка версии opensb_base 0.1.16.
- **Сканирование/оверлей** (63807-63900): `live_scan` (отсев `.`/`_`, каталоги и .pak, `_metadata` первым), `live_open`, `live_local` (каталог: проверка безопасности пути, stat, лимит 256 МиБ), `live_asset` (обратный обход `order`, поздний источник побеждает), `live_merge` (объектное слияние с удалением null).
- **PNG** (64290-64367): ограниченный декодер non-interlaced подмножества (палитра, серый 1/2/4, tRNS, 16-bit старший байт, RGB24/RGBA32, разворот снизу вверх), лимиты входа 64 МиБ, стороны 32768, площадь 16 777 216, inflate <= 67 141 632 байта.
- **CLI** (64182-64243): `live_args`, `live_json` (JSON-патчи `.patch`/`.patch.lua`/`.patch0..9` + слияние), `live_present`.

## Исправлено по E218-T2 (`c473a8d`)

1. **Коллизия регистра в pak** (63516): запись в карту по lowercase-ключу теперь всегда перезаписывается — при последовательности `/A`, `/a` побеждает последний ключ (как в StarPackedAssetSource.cpp:92-94 + StarAssets.cpp:370-372), а не первый.
2. **CLI подтверждал недекодируемые данные** (64279-64285): `live_present` теперь декодирует выбранный backdrop PNG (`live_png`) до печати `Loaded` и возвращает ошибку `Failed to decode image <path>` при `.None`. Проверено на реальных ассетах: `Loaded /interface/title/starbound.png`.

## Блокеры из E218-T2 (остаются — WIP)

1. **Workshop**: `live_scan` для workshop берёт только `<id>/contents.pak`, теряя `other.pak` и каталоги с `_metadata`; неактивные подписки не отфильтрованы по `subscribedContentIds()`. Порядок: настроенные каталоги -> Workshop -> ручные пути; отсутствующий каталог пропускается, а не роняет `Fs.list`.
2. **Каталоги и регистр**: `live_local` читает `$path$query` по регистру ФС и позволяет прочитать `/_metadata` как ассет в обход исключений; нужно индексировать разрешённые реальные пути.
3. **Adam7/interlace** отвергается (`data[28] != 0`), в оригинале `png_read_image` его поддерживает; лимиты — отдельные ограничения, ошибки лимита и формата не различаются.
4. **Дескриптор pak**: `defer close_quiet` + повторное открытие по диапазонам допускают чтение подменённого файла; нужно держать дескриптор на время жизни индекса.
5. **Порядок применения патчей и postLoad**: фиксированные суффиксы вместо порядка `assetPaths()`, нет `.patchlist`, `scripts/opensb/assets/postload.lua` не исполняется в `live_open` -> `live_json` (согласуется с E216).
6. `--mods` сейчас сканируется после Workshop, а ручные пути в оригинале идут после каталогов; фиксированная пара `[pack, opensb]` — политика preview, не общее правило Root.

## Тесты

`bloodbound.E218 SBAsset6 index and range checks` (63580), `SBAsset6 metadata nesting and malformed VLQs` (63600), `live_order includes before requires...` (63753), `live_order duplicate replacement...` (63763), `live_order rejects cycles...` (63773), `filesystem safety and nulling merge` (63890), `PNG packed rows and bottom-up orientation` (64368), `PNG limits reject excessive expansion and dimensions` (64382). Полный гейт: 293/293 native, lint 0 errors, release ok; `bloodbound.exe --workshop D:/Steam/steamapps/workshop/content/211820` -> 100 workshop `.pak` + base + opensb, `OK 102 sources`.

## Отложено

WorldStorage, потоки/синхронизация, ModStorage adapter (E218-T1 полный объём), загрузка и кэш Assets (descriptor map, reload), live-перечитывание при смене файла, обработка ошибок ФС на D:-путях в интеграционных тестах.
