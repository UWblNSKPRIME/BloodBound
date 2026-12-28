---
task: E215-T1
module: M25e
title: std.compress.zstd adapter — compressed frames/blocks and streaming
status: done (E215-T2 r1 ACCEPT, codex-ver-11)
source: OpenStarbound/source/core/StarZSTDCompression.cpp; base/StarAssets.cpp:1246-1322; game/StarDungeonTMXPart.cpp:159-195; game/StarNetPacketSocket.cpp:275-491; Blood std/compress/zstd
blood: main.blood:70866-71025 (код 70866-70925, тесты 70926-71025), 3 теста
---

# E215/M25e — zstd адаптер

В Blood 0.0.23 доступен `std.compress.zstd` с чтением и записью сжатых блоков типа 2 (Huffman/FSE). Адаптер использует его вместо самостоятельного порта FSE/Huffman. Запись и чтение проверены в обе стороны с libzstd 1.5.7.

## Контракт

| Область | Blood |
|---|---|
| Запись/чтение одного кадра | `e215_encode(src) -> Vec<u8>` 70867 и `e215_decode(src, cap) -> Vec<u8>` 70878 |
| Tiled tile bytes | `e215_tiles(src, width, height, cap)` 70890: проверка width*height*4 делением до умножения и точного размера |
| Отправка | `e215_sender()`, `e215_flush(mut enc, src, dst)` 70899-70905: flush не закрывает кадр |
| Приём | `e215_receiver(total)`, `e215_read(mut dec, src, room, dst) -> (consumed, produced)` 70906-70913 |

- Непустая запись получает известный FCS, checksum выключен. Чтение требует ровно один стандартный кадр, FCS и совпадение размера; хвост, конкатенация и неизвестный FCS отклоняются.
- `cap=0` разрешает только нулевой результат. Пустая запись возвращает пустой буфер, но пустой буфер сам по себе не считается кадром.
- `room=0` возвращает `(0,0)` без потребления. При положительном `room` вызывающий повторяет остаток входа, затем пустой срез до нулевого выхода.
- `total` — суммарный бюджет декодера; для долгой сессии можно использовать `std.u64.MAX` при внешнем ограничении очереди. При ошибке состояние и непроверенные данные отбрасываются.
- Направление соединения имеет отдельный контекст отправки/приёма, поэтому история сохраняется между flush.

## Проверенные векторы

| Область | Проверки |
|---|---|
| compressed round trip | 196-байтовый кадр libzstd level 0: блок 186 байт типа 2, compressed literals и FSE weights; повторная запись Blood идентична. Также round trip 131584 байта |
| raw/RLE/empty | пустой `28b52ffd2000010000`, Raw `abc` `28b52ffd2003190000616263`, RLE `aaaa` `28b52ffd200423000061` |
| malformed | cap 511 вместо 512, reserved type, отсутствующий FCS, усечение, хвост, повреждённый type 2, инверсия checksum, переполнение Tiled, окно 64 MiB -> WindowTooLarge |
| streaming | libzstd level 2, windowLog 24, LDM 1, два flush по 512 байт; сегменты 173 и 11 байт. Побайтовая подача, выдача до 17 байт, `frames=0` до конца кадра |
| обратная проверка | libzstd приняла Blood-кадр и оба потоковых сегмента на одном DStream: 181/177/12 байт -> 512 каждый |

Дополнительно: прямой поиск zstd magic по `packed.pak` (902276966 байт) дал -1. Это не исключает Base64/другой контейнер.

## Тесты (3)

- `bloodbound.E215 compressed round trip and determinism` 70926.
- `bloodbound.E215 malformed and bounds` 70957.
- `bloodbound.E215 streaming partial read` 71001.

## Deferred / ограничения

- Подключение адаптера к TCP/P2P, PathEmbed и существующим потребителям не менялось. Это отдельный шаг интеграции.
- Не проверены словари, все подрежимы таблиц, мегабайтовые дистанции истории, стабильность байтов между версиями Blood, длительные сессии и реальный сетевой peer.
- `EncodeOptions` не даёт управления уровнем/LDM; encode ограничен window_log 23 (8 MiB). У OpenStarbound запрошены windowLog 24, LDM и уровень 2, поэтому совпадающая стратегия сжатия и совместимость с живым узлом не установлены.
- Тест типа литералов привязан к стратегии `std.compress.zstd` в Blood 0.0.23.

## Gate

- Sandbox: `blood check` ok; `blood test -k E215` 3/3.
- ORC после слияния: check ok; targeted 3/3; полный набор **319/319**; общий lint 0 errors / 21721 warnings; release ok; preview `OK 102 sources`, `Loaded /interface/title/starbound.png`, exit 0.

## Верификация

- Код `00582f8`. Ожидается независимая E215-T2. Отчёт IMP: `coord/reports/E215-T1--codex-imp-03--r1.md`.

## Независимая верификация

- **E215-T2 r1 ACCEPT** (`codex-ver-11`): блок `00582f8` и текущий `70866–71025` побайтно идентичны (SHA256 `171be06d392e67baedadd79a11c9bf9da5e15807b037ad976b1c23a7166aa002`).
- Python + libzstd 1.5.7 независимо воспроизвели 196-байтовый level-0 кадр, 131584-байтовый round trip и двусегментный streaming; свежий вывод Blood принят libzstd в обе стороны. Дополнительные native-тесты concat/cap/Tiled overflow/zero-room/resume 1/1.
- Проверки merged main: `blood check` ok, E215 3/3, полный native 319/319. Отчёт: `coord/reports/E215-T2--codex-ver-11--r1.md`.
- Подтверждены границы `window_log=23`, отсутствие LDM/настроек уровня и отсутствие живого peer. **После ошибки потокового чтения вызывающий код отбрасывает контекст и непроверенный вывод.**
