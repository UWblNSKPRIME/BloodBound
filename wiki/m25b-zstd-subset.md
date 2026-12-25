# M25b — zstd frame decoder subset (Raw/RLE blocks)

Источник: core/StarZSTDCompression.cpp:6-60 (CompressionStream createCStream, LDM, windowLog 24, level 2; DecompressionStream windowLogMax 25), использование в P2PPacketSocket StarNetPacketSocket.cpp:364-377,484-486. Реальный zstd — внешняя библиотека (CMakeLists find_package(zstd)); в Blood std zstd нет.

## Что портировано
- Слой кадра zstd: magic 0xFD2FB528 (LE), Frame_Header_Descriptor (FCS flag, single-segment, checksum flag, dictID flag), опциональный Window_Descriptor, поле FCS.
- Блоки: заголовок 3 байта LE (last bit, type: 0 Raw, 1 RLE, 2 Compressed, size<<3). Raw копируется как есть; RLE повторяет 1 байт size раз.
- Ограничение limit на размер распаковки (0 = без лимита; аналог PacketSizeLimit в потоковом пути отсутствует — задокументировано).
- Checksum (xxhash64 low32) НЕ проверяется — помечено в коде как расхождение.

## НЕ портировано (отложено)
- Сжатые блоки типа 2 (literals+sequences, FSE/Huffman) -> None. Полный zstd-декодер требует FSE/Huffman реализации; векторы из zstd.exe показывают: случайные данные -> Raw, нули/повторы -> Compressed (не RLE!) у настоящего zstd CLI. RLE поддерживается для совместимости формата и handcrafted кадров.
- Сжатие zstd (CompressionStream) не портировано.

## Тесты
test "M25b zstd frame decode subset": пустой кадр от zstd.exe (28b52ffd24 00010000 99e9d851), raw-блок 20 случайных байт (seed7), handcrafted RLE 1000 нулей (проверен zstd -t), усечённый кадр -> None, лимит 500 при размере 1000 -> None, пустой вход -> None.
