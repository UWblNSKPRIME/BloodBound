# 00 — План модулей и порядок переписывания BloodBound

Методика: REA (Reverse Engineer Anything, https://github.com/morluto/rea),
адаптированная с бинарей на исходный код: инвентаризация символов оригинала ->
трассировка зависимостей/вызовов -> порт с байт-в-байт паритетом (drop-in) ->
юнит-тесты по формулам оригинала -> отдельный коммит + wiki-страница модуля.

Оригинал (не редактируется): `D:\\Projects\\BloodStarBound\\OpenStarbound\\source`
+ копия без ассетов `starbound-no-packed-assets\\source` (та же база, git 0644f066).
Карта: `BloodStarBound_Subsystem_Map.md` (21 подсистема, 1181 файл, 14237 функций),
индекс: `BloodStarBound_Function_Index.csv`.

## Правила одной части
1. Одна логическая часть = один коммит + одна страница `wiki/mNN-*.md`.
2. После каждой правки: `blood test`; в конце части: `blood check`, `blood lint`,
   сборка `--release --opt 2`.
3. Паритет: публичные имена, формат данных, порядок операций, float-арифметика
   оригинала не меняются. Разошлись биты — правка откатывается.
4. Только универсальные оптимизации (инварианты алгоритма), без допущений о сцене.
5. Неопределённые символы оригинала не выдумывать: помечать отложенными
   (пример: `norm`/`vec2d` в StarVector.hpp:688,726-812 — нет определения в дереве).

## Разбивка на модули (снизу вверх, по зависимостям)

| Модуль | Оригинал (source/) | Подсистема из карты | Зависит от |
|---|---|---|---|
| M00 каркас | package.blood, README, AGENTS, wiki-каркас | - | - |
| M01 ядро-математика | core/StarMathCommon.hpp | 19 Core | std math Blood |
| M02 векторы | core/StarVector.hpp (+StarArray) | 19 Core | M01 |
| M03 интерполяция | core/StarInterpolation.hpp (+StarMaybe) | 19 Core | M01, M02 |
| M04 алгоритмы/опционы | core/StarAlgorithm.hpp, StarMaybe.hpp | 19 Core | M01 |
| M05 строки/кодировки | core/StarString*, StarEncoding*, StarDataStream* | 18 Images/IO | M04 |
| M06 JSON/конфиг/ассеты | base/StarJson*, StarAssets, StarRoot, StarConfiguration | 17 Assets | M05 |
| M07 изображения/шрифты/цвет | core/StarImage*, StarFont*, StarColor* | 18 Images | M06 |
| M08 геометрия мира | base/StarWorldGeometry, StarPoly*, StarRect* | 2 Physics | M02 |
| M09 освещение (ядро) | base/StarCellularLightArray, StarCellularLighting | 1 Lighting | M08 |
| M10 свет/источники игры | game/StarLightSource и др. | 1 Lighting | M09 |
| M11 аудио-движок | core/StarAudio* | 16 Audio | M06 |
| M12 рендер (headless-математика) | rendering/*, StarRenderer* без GL | 3 Rendering | M07, M09 |
| M13 мир/генератор | game/StarWorld*, StarTerrain*, StarDungeonGenerator | 4 WorldGen | M08, M06 |
| M14 физика/движение | game/Star*Movement*, StarCollision*, pathfinding | 2 Physics | M13 |
| M15 сущности/ИИ | game/StarEntity*, StarMonster*, StarNpc*, StarObject* | 5 Entities | M14 |
| M16 игрок/персонаж | game/StarPlayer*, StarHumanoid* | 6 Player | M15 |
| M17 предметы/инвентарь | game/StarItem*, StarInventory* | 8 Items | M16 |
| M18 бой/статусы/проектили | game/StarDamage*, StarProjectile*, StarStatus* | 7 Combat | M17 |
| M19 скриптинг Lua (бекенд/биндинги) | core/StarLua*, game/scripting/* | 13 Lua | M06 |
| M20 проводка/объекты-устройства | game/StarWire*, StarObject устройства | 9 Wiring | M15 |
| M21 интерфейс/виджеты | frontend/*, windowing/* | 14-15 UI | M12 |
| M22 сеть/симуляция | game/StarNet*, StarUniverse*, StarWorldServer/Client | 12 Networking | M13-M21 |
| M23 приложение/платформа | application/*, client/*, server/*, platform/* | 20 App | M22 |
| M24 утилиты/диагностика | utility/*, json_tool, mod_uploader | 21 Tools | по мере готовности |

Порядок строгий по зависимостям; внутри модуля — по файлам оригинала сверху вниз
(заголовок -> реализации -> зависимости), с тестами из формул и граничных случаев.

## Статус
- [x] M00 каркас (этот коммит)
- [x] M01 ядро-математика — `3a8130e`
- [x] M02 векторы — `5862577`
- [x] M03 интерполяция — `c08a57a`+`27c5a7c`+`0ed854c`
- [x] M04 алгоритмы/опционы — `8d5dd5e`+`0175345`
- [ ] M05 строки/кодировки — M05a `fc3d446`, M05b далее
- далее по таблице