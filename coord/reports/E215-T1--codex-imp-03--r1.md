# E215-T1 / M25e — реализация и spike, 28.12.2026

**Вердикт.** В Blood 0.0.23 есть std.compress.zstd. Штатного кодека достаточно для проверенного контракта. Кодирование и декодирование блоков типа 2, включая Huffman с FSE-кодированными весами, проверены в обе стороны с libzstd 1.5.7. Открытый поток сохраняет историю между flush. Совпадение стратегии сжатия с OpenStarbound и совместимость с живым узлом не установлены.

Основание — coord/tasks.json:699–716, wiki/00-plan-modules.md:126–130, coord/reports/E215-T1--codex-rcn-10--r1.md §§1–5. Утверждение старого плана об отсутствии zstd устарело для этой версии. Векторы формата RFC 8878 §§3.1.1, 4 составлены локально и сгенерированы libzstd. Это не официальный корпус RFC или исчерпывающая проверка стандарта.

## Передача ORC

S = C:/Users/freska/AppData/Local/Temp/opencode/e215. Переносить только S/main.blood:70459–70618 включительно, 160 строк от // ----- E215 / M25e: std.compress.zstd adapter (begin) ----- до // ----- E215 / M25e: end ----- . SHA256 блока с LF и конечным LF — 171be06d392e67baedadd79a11c9bf9da5e15807b037ad976b1c23a7166aa002. В S/block.txt тот же текст с Windows-переносами. База обновлена после E213, 70458 строк, SHA256 FE64FA21CCE02F232B01A2FF9CE9583292D4BA1456128FA4C9AF510DB6D8A6E9. Сверка в S на момент проверки дала True.

~~~python
from pathlib import Path as P
print(P('main.blood').read_bytes() == P('D:/Projects/BloodStarBound/BloodBound/main.blood').read_bytes() + P('block.txt').read_text().encode())
~~~

В S скопированы package.blood, workspace.blood и pkg/lua. Тесты используют ws_bytes_eq :25241, enc_hex_decode_str :44192 и bytes_of_str (rg -n 'fn bytes_of_str' main.blood). Существующие zstd_decompress :14795, zstd_compress :15037 и PathEmbed :38837 не изменены. Добавление блока само по себе не переключает потребителей. В репозитории создан только этот отчёт. Полный gate, lint, build, установка, commit и push не выполнялись.

## Карта и контракт

Ссылки на C++ относительно OpenStarbound/source по recon §1.

- S/main.blood:70461–70482 — e215_encode и e215_decode. core/StarZSTDCompression.cpp:105–162 и base/StarAssets.cpp:1246–1322. Пустая запись даёт ноль байт, чтение требует кадр. Для непустой записи известный FCS, checksum выключен. При чтении FCS обязателен и проверяется до распаковки, cap=0 разрешает только нулевой результат. Ровно один стандартный кадр, совпадение размера, отказ на хвосте, конкатенации или неизвестном FCS — строгая политика адаптера. Отсутствие FCS и хвост обозначены Corrupt.
- :70484–70490 — e215_tiles проверяет width × height × 4 делением до умножения, требует точный размер. game/StarDungeonTMXPart.cpp:159–195. Возвращает байты, без Base64 и разбора флагов GID.
- :70493–70507 — e215_sender/flush и e215_receiver/read. Контексты отдельны на направление, flush не закрывает кадр (core/StarZSTDCompression.cpp:6–37,57–86). Приём строго до 32 MiB окна. total — суммарный бюджет контекста, для долгой сессии std.u64.MAX при внешнем ограничении очереди. room — свободное место для добавления за шаг. Ноль даёт (0,0) без потребления. При положительном room возвращаются (consumed, produced), повторить с остатком входа, затем с пустым срезом до нулевого выхода. При ошибке отбросить состояние и непроверенные данные. Границы сообщений TCP и P2P различны (game/StarNetPacketSocket.cpp:275–335,361–377,418–445,477–491).

## Локальный API

L = D:/Projects/RobloxExternal App/blood/std/compress. Проверка — rg -n '^pub fn' "$L/zstd/decode.blood" "$L/zstd/decode/stream.blood" "$L/zstd/encode.blood". Подмножество namespace std.compress.zstd, D = Decoder, E = Encoder, V = Vec<u8>. Типы и ошибки — L/zstd.blood:14,26–32,44–117.

~~~text
zstd/decode.blood
104 parse_block_header(input: [u8], block_limit: u64) -> BlockHeader fails { Error }
307 decompress(input: [u8], max_out: u64) -> V fails { Error }
371 parse_frame_descriptor(input: [u8]) -> FrameHeaderInfo fails { Error }
378 inspect_frame_header(input: [u8]) -> FrameHeaderInfo fails { Error }
391 scan_frame(input: [u8]) -> (FrameHeaderInfo, u64) fails { Error }
zstd/encode.blood
264 compress(input: [u8]) -> V
304 Encoder.with_options(opts: EncodeOptions) -> E
478 Encoder.push(mut e: E, chunk: [u8], mut out: V)
503 Encoder.flush(mut e: E, mut out: V)
537 Encoder.finish(move e: E, mut out: V) fails { EncodeError }
zstd.blood:79–83 DecodeOptions.strict_window(max_out: u64, max_window: u64) -> DecodeOptions
zstd/decode/stream.blood
370 Decoder.with_options(opts: DecodeOptions) -> D
513 Decoder.push(mut d: D, chunk: [u8], mut out: V) fails { Error }
528 Decoder.push_bounded(mut d: D, chunk: [u8], max_step_out: u64, mut out: V) -> (u64,u64) fails { Error }
756 Decoder.finish(move d: D, mut out: V) -> u64 fails { Error }
770 Decoder.bytes_out(d: D) -> u64
775 Decoder.frames(d: D) -> u64
~~~

В L/zstd биты блока — decode.blood:104–116. Huffman и FSE — decode/huff.blood:16–47,564–572, decode/fse.blood:293, encode/huff.blood:361–424,480, encode/fse.blood:450. Нулевой шаг в библиотеке означает отсутствие лимита, поэтому адаптер перехватывает ноль (decode/stream.blood:523–529).

## Воспроизведение и результаты

Окружение только в процессе PowerShell. Первый запуск native без настройки не нашёл clang.exe. Использованы существующие инструменты. На промежуточном прогоне обнаружен неверный собственный RLE-вектор 1b0000 (три повтора при FCS=4), исправлен на 230000.

~~~powershell
Set-Location C:/Users/freska/AppData/Local/Temp/opencode/e215
$env:BLOOD_CC='D:\Apps\LLVM\bin\clang.exe'
$env:Path="D:\Apps\LLVM\bin;$env:Path"
$sdk='D:\Windows Kits\10'
$v='10.0.26100.0'
$ms='D:\Apps\VCTools\msvc'
$env:INCLUDE="$ms\include;$sdk\Include\$v\ucrt;$sdk\Include\$v\shared;$sdk\Include\$v\um"
$env:LIB="$ms\lib\x64;$sdk\Lib\$v\ucrt\x64;$sdk\Lib\$v\um\x64"; 
$env:BLOOD_NO_VERDICT_CACHE='1'
blood -V
blood check
blood test -k E215
python vectors.py
python -B reverse.py
~~~

blood 0.0.23 (#5451f8f8, store vintage #ce5d0f30). Финальная база E213 + E215.

~~~text
ok: check
ok listed=0 picked=3 executed=3 passed=3 failed=0 skipped=0 refused=0
~~~

Поиск прямого magic по всему packed.pak длиной 902276966 байт дал -1. Это не исключает содержимое в Base64 либо в другом контейнере.

~~~powershell
python -c "import mmap; f=open('D:/Steam/steamapps/common/Starbound/assets/packed.pak','rb');m=mmap.mmap(f.fileno(),0,access=mmap.ACCESS_READ);print(m.find(bytes.fromhex('28b52ffd')))"
~~~

S/vectors.py:1–53 через ctypes вызывает C:/Program Files/Git/mingw64/bin/libzstd.dll, version 10507. Только генератор и обратная проверка используют DLL. Вход S/main.blood:70509–70517 — 512 байт, x начинается с 1, на каждом шаге x = x × 16807 mod 2147483647, байт 97 + x mod 4.

| Тест и строки S/main.blood | Векторы и проверки |
|---|---|
| bloodbound.E215 compressed round trip and determinism :70519–70541 | Полный hex libzstd level 0 в :70521. 196 байт, 28b52ffd600001 d50500 a24c0e 05…, блок 186 байт типа 2, compressed literals и FSE-веса. Повторная запись Blood идентична, проверяются тип блока и формат литералов. Также 131584 байта, пустой кадр 28b52ffd2000010000, Raw abc 28b52ffd2003190000616263, RLE aaaa 28b52ffd200423000061. |
| bloodbound.E215 malformed and bounds :70543–70576 | cap 511 вместо 512, reserved type, нет FCS, усечение, хвост, повреждённый type 2, инверсия бита checksum, переполнение размеров Tiled, окно 64 MiB 28b52ffd0080010000 → WindowTooLarge. |
| bloodbound.E215 streaming partial read :70578–70617 | Полные hex :70596–70597. libzstd level 2, windowLog 24, LDM 1, два flush по 512 байт. Сегменты 173 байта (28b52ffd0070240500…) и 11 байт (440000000100fd03540104). Подача по байту и выдача до 17 байт, 512 + 512 до конца кадра, frames=0. Проверены room=0 и превышение total=1024. Также две отправки Blood с общей историей. |

Обратная проверка — S/reverse.py и выгруженные S/single.bin и S/stream.bin. S/export.txt содержит временный тест выгрузки, не входит в 160 строк. Команды повторной выгрузки только внутри S после настройки выше. Первые пробы через Stdio не прошли проверку, успешно использован provide { std.sys.Host }.

~~~powershell
Copy-Item main.blood before-export.txt
try {
    Get-Content export.txt | Add-Content -Encoding ascii main.blood
    blood test -k 'export sample'
} finally { Copy-Item before-export.txt main.blood }
python -B reverse.py
~~~

libzstd приняла одноразовый кадр и оба сегмента по очереди на одном DStream с windowLogMax=25. Вывод содержит длину, начало hex и размер результата.

~~~text
single 181 28b52ffd80680002000045050072131505e00f 512
segment 177 28b52ffd006844050072131505e00f69 512
segment 12 4c000000015400092cfd0302 512
~~~

## Deferred

FSE/Huffman decode и encode делегированы std. Не проверены все подрежимы таблиц, словари, история на дистанциях в мегабайты, межверсионная стабильность байтов, длительные сессии и реальный peer. encode ограничен window_log 23 (8 MiB, L/zstd.blood:26,44–51 и L/zstd/encode.blood:304–319), нет эквивалента настройки LDM и уровня через EncodeOptions. У OpenStarbound запрошены 24 и LDM с уровнем 2. Потоковый адаптер готов, подключение к сокетам и существующим потребителям отложено. Проверка типа литералов в тесте привязана к стратегии Blood 0.0.23.

## Черновик wiki/m25e-zstd-compressed.md

# M25e. Блоки Zstandard типа 2 и открытый поток

Для Blood 0.0.23 используем std.compress.zstd. Кодек читает и пишет сжатые блоки с Huffman и FSE. Встроенные данные принимаются одним кадром с известным размером и ограничением выдачи. Для Tiled проверяется точное количество байтов 32-битных идентификаторов тайлов (4 × ширина × высота). Пустая запись возвращает пустой буфер, который сам по себе не является кадром.

На каждое направление соединения сохраняется свой контекст. Flush позволяет получить данные до конца кадра. На чтении передаём оставшееся место очереди, учитываем число потреблённых байтов и дочитываем отложенный выход пустыми вызовами. Допустимое окно входа 32 MiB, окно отправки 8 MiB. Суммарный бюджет действует на весь декодер. Проверены два связанных сегмента libzstd и побайтовое чтение. Интеграция с TCP, P2P и PathEmbed остаётся отдельным шагом.
