# M25c — xxhash64, проверка zstd-checksum, zstd-энкодер (Raw-блоки)

Источник ориентира: core/StarZSTDCompression.cpp (потоковый zstd), RFC 8878 (формат кадра zstd, xxhash64 content checksum = младшие 32 бита xxh64(content, seed 0), little-endian). Blood std не содержит ни zstd, ни xxhash — реализованы в проекте.

## Что портировано
- `xxh64(data, seed)` — полный xxHash64: константы P1=0x9E3779B185EBCA87, P2=0xC2B2AE3D27D4EB4F, P3=0x165667B19E3779F9, P4=0x85EBCA77C2B2AE63, P5=0x27D4EB2F165667C5; ветка >=32 байт (v1..v4, mergeRound), хвост 8/4/1 байт, avalanche. Все умножения/сдвиги — @overflow(wrap).
- Проверка checksum в `zstd_decompress`: при checksum-flag сверяется low32(xxhash64(out,0)) с сохранёнными 4 байтами; несовпадение или усечённые данные -> None. Расхождение M25b («НЕ проверяется») снято.
- `zstd_compress(data, with_checksum)` — энкодер кадров zstd: single-segment, FCS по размеру (1/2/4/8 байт, flag 1 кодирует n-256), Raw-блоки <=128KiB (Block_Maximum_Size), пустой вход — один пустой last-блок, опциональный checksum. Никогда не эмитит compressed-блоки типа 2.

## НЕ портировано (отложено)
- Сжатые блоки типа 2 при декодировании (literals+sequences, FSE/Huffman) -> None (как в M25b).
- Zstd-сжатие с реальным сжатием (CompressionStream, LDM, windowLog) — энкодер пишет только Raw; размер выхода = вход + служебные байты.

## Тесты
- `M25c xxhash64 and zstd checksum`: xxh64("")==0xEF46DB3751D8E999, xxh64("hello")==0x26C7827D889F6DA3; вектор zstd.exe 100 случайных байт (seed 99) декодируется и контрольная сумма сходится с Python-референсом.
- `M25c zstd compress raw frame`: пустой кадр 13 байт с checksum крутится туда-сюда; 200000-байтный roundtrip с checksum; порча одного байта payload -> None (checksum).
