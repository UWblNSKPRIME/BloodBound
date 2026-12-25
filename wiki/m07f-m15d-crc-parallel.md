# M07f+M15d — CRC чанков PNG при чтении; досрочный выход parallel

## M07f: CRC PNG
- png_read сверяет CRC32 каждого критического чанка (первый байт тега заглавный; ancillary с младшей строчной первой буквы пропускаются — как libpng PNG_CRITICAL_CHUNK: ошибка на критическом, warning на ancillary). Несовпадение -> None. Оригинал: libpng сверяет CRC критических чанков внутри (StarImage.cpp:51-54 setjmp -> ImageException); ancillary CRC оригинал тоже проверяет как error в libpng по умолчанию для известных чанков — порт мягче (ancillary пропускаются), расхождение задокументировано.

## M15d: parallel досрочный выход
- bt_run_node kind==4: цикл останавливается сразу при достижении succeed/fail порога (StarBehaviorState.cpp:345-347); раньше порт запускал всех детей. Состояния не запущенных детей не трогаются.
- Тест "M15d parallel early exit": parallel [Success, randomize] succeed=1 -> Success, RNG рандома не потреблён (seed несдвинут).
