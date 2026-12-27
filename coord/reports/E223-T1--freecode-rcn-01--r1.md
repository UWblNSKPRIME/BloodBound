# E223-T1 — Recon: WorldGeneration / DungeonGenerator / WorldTemplate / WorldLayout (TMX, Image, MicroDungeon)

| Поле | Значение |
|---|---|
| Задание | `E223-T1` — World generation/dungeon/layout/template: WorldGeneration, DungeonGenerator, WorldLayout, WorldTemplate, TMX/Image/MicroDungeon |
| Агент | `freecode-rcn-01` (read-only recon) |
| Источник истины | `D:\Projects\BloodStarBound\OpenStarbound\source` |
| Дата | 2026-12-27 |
| Статус | Recon завершён; реализация и дизайн не менялись |

Ссылки вида `StarWorldLayout.cpp:390-488` — относительно `OpenStarbound/source/game/`, если путь не указан иначе. Все утверждения ниже прочитаны в исходниках; предположения и неподтверждённое помечены **Deferred** или **выведено**.

---

## 1. Ключевые типы, состояние и иерархия

### 1.1. WorldLayout и связанные типы (`StarWorldLayout.hpp:15-176`)

- `BiomeIndex = uint8_t`, `NullBiomeIndex = 0`; индексы биомов **1-based** (`getBiome` возвращает `m_biomes[index - 1]`) (`StarWorldLayout.hpp:15-19,166-176`).
- `TerrainSelectorIndex = uint32_t`, `NullTerrainSelectorIndex = 0`; также 1-based (`getTerrainSelector` → `m_terrainSelectors[index - 1]`).
- `WorldRegionLiquids { LiquidId caveLiquid; float caveLiquidSeedDensity; LiquidId oceanLiquid; int oceanLiquidLevel; bool encloseLiquids; bool fillMicrodungeons; }` (`:21-30`).
- `WorldRegion { TerrainSelectorIndex terrainSelectorIndex, foregroundCaveSelectorIndex, backgroundCaveSelectorIndex; BiomeIndex blockBiomeIndex, environmentBiomeIndex; List<TerrainSelectorIndex> subBlockSelectorIndexes, foregroundOreSelectorIndexes, backgroundOreSelectorIndexes; WorldRegionLiquids regionLiquids; }` (`:32-50`).
- `WorldLayout::BlockNoise { PerlinF horizontalNoise, verticalNoise; PerlinF xNoise, yNoise; }` (`:54-71`).
- `WorldLayout::RegionWeighting { float weight; int xValue; WorldRegion const* region; }` (`:73-77`).
- Приватные `WorldLayer { int yStart; Deque<int> boundaries; Deque<WorldRegionPtr> cells; }` и `RegionParams { int baseHeight; float threatLevel; Maybe<String> biomeName, terrainSelector, fgCaveSelector, bgCaveSelector, fgOreSelector, bgOreSelector, subBlockSelector; WorldRegionLiquids regionLiquids; }` (`:112-131`).
- Состояние `WorldLayout`: `m_worldSize`, `m_biomes`, `m_terrainSelectors`, `m_layers`, `m_regionBlending`, `Maybe<BlockNoise> m_blockNoise`, `Maybe<PerlinF> m_blendNoise`, `m_playerStartSearchRegions` (`:150-160`).
- Фабрики макета: `buildTerrestrialLayout`, `buildAsteroidsLayout`, `buildFloatingDungeonLayout` (`:79-81`).

### 1.2. WorldTemplate и параметры мира

- `WorldParametersType { TerrestrialWorldParameters, AsteroidsWorldParameters, FloatingDungeonWorldParameters }` (`StarWorldParameters.hpp:10-14`).
- `VisitableWorldParameters` (общие поля, `:38-64`), `TerrestrialWorldParameters` с `TerrestrialRegion`, `TerrestrialLayer`, `undergroundLayers`, `weatherPool`, `worldSize`, `threatLevel`, гравитацией и пр. (`:68-135`); `AsteroidsWorldParameters` (`:138-154`); `FloatingDungeonWorldParameters` (`:156-177`).
- `WorldTemplate` (`StarWorldTemplate.hpp`) — иммутабельный снимок параметров мира и макета:
  - `m_celestialParameters`, `m_worldParameters` (`VisitableWorldParametersConstPtr`), `m_skyParameters`, `m_seed`, `m_geometry` (`Vec2U`), `WorldLayout m_layout` (см. заголовок).
  - Конфиг-кэш: `Json m_templateConfig` (`/world_template.config`), `float m_customTerrainBlendSize`, `float m_customTerrainBlendWeight`, `m_blockCache`, `m_dungeons`, `m_weatherDomains`, `m_weatherLayers`, генераторы/константы.
  - Вложенные типы: `WeatherDomain { name, pool, effectsMinHeight }`, `WeatherLayer { name, domain, minHeight, maxHeight }`, `Dungeon { String dungeon; float baseHeight; int baseX; float xVariance; bool force; bool blendWithTerrain; }`, `BlockInfo { blockBiomeIndex, environmentBiomeIndex, ... }`, `PotentialBiomeItems { surface, caveSurface, caveCeiling, caveBackground, ocean }` (см. `StarWorldTemplate.hpp`).
  - `BlockInfo` дефолты: `blockBiomeIndex = environmentBiomeIndex = NullBiomeIndex`; `biomeTransition = terrain = foregroundCave = backgroundCave = false`; `foreground = background = EmptyMaterialId`; моды `NoModId`; `caveLiquid = EmptyLiquidId`, `caveLiquidSeedDensity = 0`; `oceanLiquid = EmptyLiquidId`, `oceanLiquidLevel = 0`; `encloseLiquids = fillMicrodungeons = false` (по заголовку `StarWorldTemplate.hpp`).

### 1.3. Этапы генерации (`StarWorldStorage.hpp:29-39`)

```text
SectorGenerationLevel:
  None=0, BaseTiles=1, MicroDungeons=2, CaveLiquid=3, Finalize=4, Complete=4, Terraform=5
SectorLoadLevel: None=0, Tiles=1, Entities=2, Loaded=2
WorldSectorSize = 32  (StarGameTypes.hpp:118)
```

### 1.4. DungeonGenerator (`StarDungeonGenerator.hpp`)

- Исключение `DungeonException : StarException`.
- `DungeonGeneratorWorldFacade` (чистый интерфейс записи в мир): `markRegion`, `markTerrain`, `markSpace`; `setForegroundMaterial` / `setBackgroundMaterial` (`MaterialId, MaterialHue, MaterialColorVariant`); `setForegroundMod` / `setBackgroundMod` (`ModId, MaterialHue`); `placeObject`, `placeVehicle`, `placeSurfaceBiomeItems`, `placeBiomeTree`; `addDrop`, `spawnNpc`, `spawnStagehand`; `setLiquid`, `setPlayerStart`, `connectWireGroup`, `setTileProtection`; `checkSolid`, `checkOpen`, `checkOceanLiquid`; `getDungeonIdAt`, `setDungeonIdAt`, `clearTileEntities`; `getWorldGeometry`.
- Пространство имён `Dungeon`:
  - `Phase { ClearPhase, WallPhase, ModsPhase, ObjectPhase, BiomeTreesPhase, BiomeItemsPhase, WirePhase, ItemPhase, NpcPhase, DungeonIdPhase }`.
  - Иерархия `Rule`: `WorldGenMustContainAirRule`, `WorldGenMustContainSolidRule`, `WorldGenMustContainLiquidRule`, `WorldGenMustNotContainLiquidRule`, `AllowOverdrawingRule`, `IgnorePartMaximumRule`, `MaxSpawnCountRule`, `DoNotConnectToPartRule`, `DoNotCombineWithRule`.
  - Иерархия `Brush`: `ClearBrush`, `FrontBrush`, `BackBrush`, `ObjectBrush`, `VehicleBrush`, `BiomeItemsBrush`, `BiomeTreeBrush`, `ItemBrush`, `NpcBrush`, `StagehandBrush`, `DungeonIdBrush`, `SurfaceBrush`, `SurfaceBackgroundBrush`, `LiquidBrush`, `WireBrush`, `PlayerStartBrush`, `RandomBrush`(?), `InvalidBrush`.
  - `Direction { Left=0, Right=1, Up=2, Down=3, Unknown=4, Any=5 }`, `flipDirection`, `DungeonDirectionNames` (`StarDungeonGenerator.cpp:20-27,29-...`).
  - `Tile` (кисти, правила, флаги `usesPlaces/modifiesPlaces/collidesWithPlaces`), `Connector`, `Part`, `PartReader`, `TileCallback`.
  - `DungeonGeneratorWriter` — буфер на часть/данж, реализующий `DungeonGeneratorWriter`-колбэки кистей.
- `DungeonDefinition` (метаданные + `parts` + опции) и `DungeonDefinitions` (сканер `.dungeon`, LRU-кэш на 20, мьютекс) (`StarDungeonGenerator.cpp:16,1307-1429`).
- `DungeonGenerator` — один запуск генерации: `RandomSource m_rand`, `threatLevel`, `dungeonId`, `DungeonDefinitionConstPtr`.

### 1.5. WorldGeneration (`StarWorldGeneration.hpp`)

- `LiquidWorld : CellularLiquidWorld<LiquidId>`, `FallingBlocksWorld : FallingBlocksFacade`, `DungeonGeneratorWorld : DungeonGeneratorWorldFacade`, `SpawnerWorld : SpawnerFacade`, `WorldGenerator : WorldGeneratorFacade`.
- `WorldGenerator` хранит `WorldServer* m_worldServer`, `MicroDungeonFactoryPtr m_microDungeonFactory`, `List<QueuedPlacement> m_queuedPlacements`; `QueuedPlacement { List<BiomeItemDistribution> distributions; Maybe<DungeonId> dungeonId; RpcPromiseKeeper<Vec2I> promise; bool fulfilled; }` (`:131-136`).
- Константа `PlantAdjustmentLimit = 2` (`StarWorldGeneration.cpp:31`).

### 1.6. Микродарены, биомы, размещение, селекторы

- `MicroDungeonFactory { List<int> m_placementshifts; bool m_generating; }` (`StarMicroDungeon.hpp:11-26`).
- `Biome` (`StarBiome.hpp:31-57`): `baseName`, `description`, `mainBlock`, `subBlocks`, `ores` (`List<pair<ModId,float>>`), `hueShift`, `materialHueShift`, `surfacePlaceables`, `undergroundPlaceables`, `spawnProfile?`, `parallax?`, `ambientNoises?`, `musicTrack?`.
- `BiomePlaceables` (`:13-29`): `grassMod`, `grassModDensity`, `ceilingGrassMod`, `ceilingGrassModDensity`, `List<BiomeItemDistribution> itemDistributions`; `firstTreeType()`.
- `BiomeItemDistribution` / `BiomeItemPlacement` (`StarBiomePlacement.hpp`), `DistributionTypeNames = {random, periodic}`, `BiomePlacementModeNames = {floor, ceiling, background, ocean}` (`StarBiomePlacement.cpp:50-55`).
- `TerrainSelector::get(...)` возвращает `solid-ness`: `>= 0` — solid, `< 0` — open (`StarTerrainDatabase.hpp:28-39`). `TerrainSelectorParameters` дефолты: `seed = Random::randu64()`, `worldWidth = 0`, `commonality = 1` (`StarTerrainDatabase.cpp:22-26`).
- `WorldGeometry` (`source/base/StarWorldGeometry.hpp:12-122`): `xwrap`/`yclamp` (inline, `:157-181`), `nearestTo`, `diff*`, `polyDistance`, `nearestCoordInBox`, `rect/line` intersections; при `width == 0` x-операции эвклидовы (`StarWorldGeometry.cpp:5-23`).

### 1.7. Схема зависимостей

```text
WorldTemplate ──has──> WorldLayout ──has──> Biome[] / TerrainSelector[] / WorldRegion layers
     │                      │
     │ uses                 └─ BlockNoise, PerlinF blendNoise
     ▼
WorldParameters (Terrestrial | Asteroids | FloatingDungeon) + SkyParameters + seed
     ▲
WorldGenerator ──uses──> MicroDungeonFactory ──uses──> DungeonGenerator(DungeonDefinition, PartReader Image/TMX)
     │                         │                              │
     ├─ prepareTiles           │                              └─ DungeonGeneratorWriter ──> DungeonGeneratorWorldFacade
     ├─ generateMicroDungeons  │                                                               ▲
     ├─ generateCaveLiquid     │                                                               │
     └─ prepareSector          └─ facade-реализация DungeonGeneratorWorld (WorldServer)
```

---

## 2. WorldGeneration: операции, порядок стадий, формулы, лимиты

### 2.1. Оркестрация по уровням (`StarWorldGeneration.cpp:670-698`)

| `SectorGenerationLevel` | Действие для не-floating | Действие для floating dungeon |
|---|---|---|
| `BaseTiles` (1) | `prepareTiles` | `prepareTiles` |
| `MicroDungeons` (2) | `generateMicroDungeons` | пропуск |
| `CaveLiquid` (3) | `generateCaveLiquid` | пропуск |
| `Finalize`/`Complete` (4) | `prepareSector` + `activateLiquidRegion(sectorRegion)` | `prepareSectorBiomeBlocks` + `activateLiquidRegion` |
| `Terraform` (5) | `terraformSector` → `reapplyBiome` | то же |
| `sectorLoadLevelChanged` | при `Loaded` и уровне генерации `Complete` → `activateLiquidRegion` | то же |

### 2.2. `prepareTiles` (`:784-837`)

Для каждой тайлы сектора: `WorldTemplate::getBlockInfo(position)`; перенос биом-индексов. Если `foreground == NullMaterialId` — назначить материалы/цвет/оттенок по умолчанию (и мод, если материал его поддерживает); аналогично background. Если foreground не пуст — очистить жидкость. Иначе, при `oceanLiquid != Empty` и `y < oceanLiquidLevel`: `pressure = oceanLiquidLevel - y`; если background пуст — `LiquidStore::endless(oceanLiquid)`, иначе при `encloseLiquids` — `LiquidStore::filled(oceanLiquid, 1.0f, pressure)`.

### 2.3. `generateMicroDungeons` (`:839-893`)

1. Создаёт `DungeonGeneratorWorld(m_worldServer, false)` (без `markForActivation`) и `bounds = sectorTiles.padded(WorldSectorSize - 1)`.
2. Для каждой координаты сектора собирает `potentialBiomeItemsAt` и фильтрует `BiomeItemPlacement`, у которых тип `microDungeon` (и соответствующая mode/distribution); дополнительно — `m_queuedPlacements` (`Surface` и `Underground`).
3. Сортирует очередь по `BiomeItemPlacement::operator<` (priority по возрастанию).
4. Для каждого элемента с непустым списком имён (`MicroDungeonNames`):
   - `seed = seedFor(x, y)`; имя = `staticRandomFrom(names, seed)`;
   - `MicroDungeonFactory::generate(bounds, name, position, seed, threatLevel, facade)`;
   - при успехе `promise.fulfill(position)` (или возврат позиции) и присвоение `tile->dungeonId`; заменённые блоки → `replaceBiomeBlocks(tile)`; id тайла = `queued dungeonId` или существующий `tile->dungeonId`; невыполненные queued-элементы отфильтровываются.
5. `seedFor(x,y) = staticRandomU64(m_seed, m_geometry.xwrap(x), y, "Block")` (`StarWorldTemplate.cpp:595-597`).

### 2.4. `generateCaveLiquid` (`:895-1019`, формулы `:1457-1526`)

- Семена: `caveLiquidSeeds` берёт `blockInfo` в центре сектора и `caveLiquidSeedDensity`. Если `density > 0`: `frequency = (int)(100 / density)`; перебирает `x,y` кратными `frequency` внутри сектора и добавляет координаты (с учётом содержимого).
- `samplePoint` (центр сектора) даёт `caveLiquid`, `fillMicrodungeons`, `encloseLiquids`.
- Bounds: сектор, расширенный на `(31, 31)` (padded `WorldSectorSize - 1`), `y` зажат в `[0, H-1]`.
- Флуд кандидатов: влево/вправо/вниз от семян; клетка принимается, если foreground открыт и:
  - коллизия не «не-блок»;
  - `dungeonId` не другой данж, кроме `BiomeMicroDungeonId` (и только если не `fillMicrodungeons`);
  - не (`!encloseLiquids && background == Empty`);
  - жидкость в клетке либо пуста, либо совпадает с заполняемой.
  Дополнительно «враждебный» флуд вверх/в стороны для определения уровня (poison flood).
- `determineLiquidLevel(candidateNodes, solidSurroundings)` → `Map<Vec2I,float>`: BFS по 4 соседям с `geometry.xwrap`; `levelCluster`:
  - `maxY` — максимальный `y` среди «droplet»-клеток, у которых заполнены левый, правый и нижний соседи;
  - `minY` — минимальный `y` среди droplet-клеток, у которых нет заполненного верхнего соседа, иначе `droplet.y - 1`;
  - `liquidLevel = min(maxY, minY)`; `pressure = liquidLevel - y`; при `pressure >= 0` результат `1.0f + pressure`, иначе клетка не заполняется.
- Заполнение: `LiquidStore::filled(fillLiquid, 1.0f, pressure)` при `pressure > 0`; если `encloseLiquids && background == Empty` — background становится основным блоком биома.

### 2.5. `prepareSector` и `prepareSectorBiomeBlocks` (`:1021-1131`)

`prepareSector` по каждой тайле:
1. Для `liquid.source`: если `!isRealDungeon` и background не пуст → `source = false`; для ocean liquid при `y < oceanLiquidLevel` — давление `level - y`; дефолтные color variants для не-реальных материалов.
2. `replaceBiomeBlocks(tile)`; `placeBiomeGrass`; обновление коллизии.
3. Для queued-размещений с `tile->dungeonId == NoDungeonId`: собрать валидные `BiomeItemPlacement`, отсортировать, `seed = seedFor(x,y)`; `Grass`/`Bush` → `placePlant`; `TreePair` → первый вариант при `seed % 2 == 0`, иначе второй; `ObjectPool` → направление `seed % 2 ? Left : Right`, `objectPool.select(seed)`, создать объект; `TreasureBoxSet` → создать сундук.
4. В конце — `collisionCacheDirty = true` для всех тайлов сектора.
5. `prepareSectorBiomeBlocks` (floating): только `replaceBiomeBlocks` + `placeBiomeGrass` + коллизия (без placement queue).

`placeBiomeGrass` (`:1133-1181`): слой мода = foreground, если он не пуст, иначе background; применяется, если текущий мод `BiomeModId`/`UndergroundBiomeModId`, либо `dungeonId == NoDungeonId && mod == NoModId`; выбор `surfacePlaceables`/`undergroundPlaceables` зависит от «пола/потолка» (пустоты foreground над/под и непустого background соседа); вероятность `staticRandomFloat(worldSeed, x, y)`; применяет grass/ceiling-grass моды по density и обновляет hue-shift модов.

`replaceBiomeBlocks` (`:733-782`): обрабатывает `BiomeMaterialId` и `Biome1..5MaterialId` (`subBlocks[(id - Biome1) % size]`, иначе `mainBlock`), hue-shift, сбрасывает биом-материалы/моды при отсутствии биома, обновляет коллизию, сохраняя override через `biomeForegroundCollision` (`:35-49`).

### 2.6. `reapplyBiome` и `placePlant` (`:1183-1455`, `:1528-1608`)

- `reapplyBiome` собирает plant/biome-placed tile entities; для тайлов со сменой `blockBiomeIndex`: удаляет подходящие tile entities, обновляет индексы, ставит `biomeTransition = true`, заменяет старые main/sub-block на новые из `blockInfo`, сбрасывает старые grass-моды, пересчитывает моды/placeables/коллизию. Для тайлов, где переход завершился (`biomeTransition && !blockInfo.biomeTransition`), сбрасывает флаг и ставит не-твёрдые тайлы в очередь на растения.
- `placePlant` (facade `DungeonGeneratorWorld`, `:1528-1608`): пытается поставить растение в пределах `PlantAdjustmentLimit = 2`; отказывается, если `dungeonId` на позиции/корне и т.п.; очищает adjustment-тайлы foreground (копируя primary tile, если connectable) и пустой background; корни становятся реальным материалом; добавляет entity. Позиции попыток: `[0, (-1,0), (1,0), (-2,0), (2,0), (-1,1), (-1,-1), (1,1), (1,-1)]` (`:1361-1371`).

### 2.7. Фасад `DungeonGeneratorWorld` (`StarWorldGeneration.cpp:208-577`)

- `markRegion` — только при `markForActivation`; `markTerrain`/`markSpace` добавляют `PolyF` в custom polys (`:215-239`).
- `setForegroundMaterial` очищает жидкость, ставит материал/hue/variant, сбрасывает мод, коллизию, dirty (`:241-252`); `setBackgroundMaterial` аналогично (`:254-263`).
- `placeObject` — `objectDatabase->createForPlacement`, при null лог `"Failed to place dungeon object: {} direction: {} position: {}"` (`:265-273`); `placeVehicle` — с `"persistent": true` (`:275-282`).
- `placeSurfaceBiomeItems` / `placeBiomeTree` (`:284-296`); `setForegroundMod` (`:505-511`); `setBackgroundMod` (`:513-519`); `setTileProtection` (`:521-523`).
- `checkSolid` = материал не `Empty` и не `Null`; `checkOpen` = `Empty` или `Null`; `checkOceanLiquid` = `oceanLiquid != Empty && y < oceanLiquidLevel` (`:525-538`).
- `get/setDungeonIdAt` (`:540-547`); `clearTileEntities` — запрос tile entities в padded bounds и удаление через spaces/roots/anchors (`:549-576`).
- `addDrop` создаёт рандомизированный `ItemDrop` (`:416-418`); `spawnNpc` поддерживает `npc`/`monster`, иначе `throw` `"Unknown spawnable kind '{}'"` (`:420-445`); `spawnStagehand` (`:447-451`); `setLiquid` (`:453-458`).
- **Известная аномалия:** `setBackgroundMod` записывает hue-shift в `foregroundModHueShift` вместо background (`:517`).

---

## 3. DungeonGenerator: структуры, размещение, лимиты, детерминизм

### 3.1. Парсинг правил (`StarDungeonGenerator.cpp:89-119`)

Ключи: `worldGenMustContainLiquid`, `worldGenMustNotContainLiquid`, `worldGenMustContainSolidForeground`, `worldGenMustContainAirForeground`, `worldGenMustContainSolidBackground`, `worldGenMustContainAirBackground`, `allowOverdrawing`, `ignorePartMaximumRule`, `maxSpawnCount` (int), `doNotConnectToPart` (массив имён), `doNotCombineWith` (массив). Неизвестное правило логируется `"Unknown dungeon rule: {}"` и пропускается.

### 3.2. Парсинг кистей (`:242-276`)

Ключи: `clear`, `front`, `back`, `object`, `biomeitems`, `biometree`, `item`, `npc`, `stagehand`, `random`, `surface`, `surfacebackground`, `liquid`, `wire`, `playerstart`. Неизвестное — `throw DungeonException::format("Unknown dungeon brush: {}", key)`.

- `front`/`back`: объект `{material, mod, hueshift, modhueshift, colorVariant}` или массив `[..., material, mod?]`; `object` — направление по умолчанию `Left` + params; `surface` — variant 0; `wire` — `{group, local=true}`; `item` — count 1; `liquid` — quantity 1.0, `source` из индекса 2 (default false).
- **Недетерминизм:** `randomb`-кисть (random brush) использует `Random::randi64()` (`:278-283`); `npc`-кисть с `"seed":"stable"` использует глобальный `Random` (`:397-403`).

### 3.3. Фазы и кисти

| Кисть | Фаза(ы) |
|---|---|
| Clear | `ClearPhase` |
| Front/Back | `WallPhase` (front при solid очищает жидкость) |
| Surface/SurfaceBackground | `WallPhase` + `ModsPhase` (биом-мод, если нужен) |
| Object/Vehicle | `ObjectPhase` |
| BiomeItems | `BiomeItemsPhase` |
| BiomeTree | `BiomeTreesPhase` |
| Wire | `WirePhase` |
| Item | `ItemPhase` |
| Npc/Stagehand/PlayerStart | `NpcPhase` |
| Liquid | `WallPhase` + `requestLiquid` |
| InvalidBrush | лог `"Invalid tile '{}'"` или `"Invalid tile"` |

Порядок фаз в `Part::place`: `Clear, Wall, Mods, Object, BiomeTrees, BiomeItems, Wire, Item, Npc, DungeonId` (`:736-747`). `placePhase` пропускает тайл, если `collidesWithPlaces` или позиция не в `places`; при исключении логирует `"Error at map position {}:"` и пробрасывает (`:753-766`).

### 3.4. `Tile`, `Part`, connectors, anchor

- `Tile::canPlace` (`:513-522`): запрещает, если в клетке уже другой данж или `y < 0`, иначе проверяет правила.
- `usesPlaces = brushes nonempty && no rule overdrawable`; `modifiesPlaces = brushes nonempty`; `collidesWithPlaces = usesPlaces` (`:530-537`).
- `parsePart` (`:568-577`): `def[0]` — `"image"` (требует `tiles`; иначе `throw` `"Dungeon parts designed in images require the 'tiles' key in the .dungeon file"`) или `"tmx"` (`TMXPartReader`); иначе `"Unknown dungeon part kind: {}"`.
- `Part` ctor (`:579-603`): `name`, `rules`, `chance` default 1 (`<= 0` → `0.0001f`), `markDungeonId` default true, `overrideAllowAlways` default false, опциональные `minimumThreatLevel`/`maximumThreatLevel`, `clearAnchoredObjects` default true; `def[1]` — строка или массив ассетов относительно каталога `.dungeon`; затем `size`, `scanConnectors`, `scanAnchor`.
- `placementLevelConstraint` (`:637-662`): `ground = max y solid-rule`, `liquid = max y liquid-rule`, `air = min y air-rule`; `ground.y = max(ground, liquid)`; при `air.y < ground.y` — точное исключение: `"Invalid ground vs air contraint! Ground {} can't be above air {} (try moving your 'require there be air here' anchors above any other 'require there be (something) here' anchors.)"`; возвращает `air.y`.
- `pickByNeighbours` (`:799-829`): приоритет краёв `Left(x=0)`, `Right(x=w-1)`, `Down(y=0)`, `Up(y=h-1)`; внутри — по асимметрии `tileUsesPlaces` соседей; иначе `Unknown`. `scanConnectors` (`:831-849`) при ошибке: `"Exception {} in connector {}"`.
- `scanAnchor` (`:851-902`): центр масс тайлов `collidesWithPlaces` (или центр части); `cy = highestGround + 1`; если ground нет — `lowestAir - 1`; если air нет — `highGround + 1`.
- `Connector::connectsTo` (`:923-933`): требует `!m_forwardOnly`, одинаковое `value`, и либо `Any` с любой стороны, либо противоположное направление (`flipDirection`). `positionAdjustment` (`:939-950`): `Any (0,0)`, `Left (-1,0)`, `Right (1,0)`, `Up (0,1)`, `Down (0,-1)`.

### 3.5. `DungeonGeneratorWriter`

- `markPosition`: расширяет `m_currentBounds`; если `m_markDungeonId`, пишет `dungeonId` в `m_dungeonIds[pos]` (`:960-1002`).
- `needsForegroundBiomeMod`: foreground-материал есть, является биом-материалом, а foreground сверху отсутствует или пуст (`:1003-1013`); `needsBackgroundBiomeMod` аналогично + foreground сверху пуст (`:1015-1028`).
- `requestLiquid`/`setLiquid`, `requestWire` (local → `openLocalWires`, иначе `globalWires`), `setDungeonId`, `clearTileEntities` (`:...`).
- `finishPart` (`:1114-1124`): группы локальных проводов добавляются как отдельные списки, `currentBounds` пушится (если валиден) и сбрасывается.
- `flushLiquid` (`:1126-1174`): pending-жидкости группируются по типу; BFS 4-соседями по контигуальным регионам; `pressure = 1.0f + highestPoint - p.y`; затем `setLiquid` для каждой.
- `flush` (`:1176-1278`):
  1. Для каждого bbox — `markRegion`.
  2. При `terrainMarkingSurfaceLevel`: нижняя половина — `markTerrain` по вершинам (convex hull), верхняя — `markSpace` с `y max + terrainSurfaceSpaceExtends`.
  3. Материалы: background затем foreground; моды: foreground затем background.
  4. Объекты сортируются по `y + x / 1000.0f`.
  5. Vehicles; biomeTrees (та же сортировка); biomeItems (та же); npcs; stagehands; global wires; local wires; drops; liquids; dungeonIds.
- `reset` (`:1284-1304`): сбрасывает bounds, pending liquids, материалы, моды, objects, biomeTrees, biomeItems, drops, npcs, stagehands, liquids, wires, boundingBoxes. **Не видно очистки `m_dungeonIds`, `m_vehicles` и `m_markDungeonId` — риск/открытый вопрос.**

### 3.6. Определения и генерация

- `DungeonDefinitions` (`:16,1307-1338`): сканирует `.dungeon`, кэш размера `DefinitionsCacheSize = 20`; отсутствующий данж — `throw DungeonException::format("Unknown dungeon: '{}'", name)`; ошибка чтения оборачивается `"Error loading dungeon '{}': {}"`.
- `DungeonDefinition` (`:1340-1372`) metadata: `name` (обязательно), `displayName` default `""`, `species` (обязательно), `protected` default false, `rules` опционально, `maxRadius` default 100, `maxParts` default 100, `extendSurfaceFreeSpace` default 0, `anchor` — обязательный список строк; опциональные `tiles` (`ImageTileset`), `parts` (уникальные имена; дубль → `"Duplicate dungeon part name: {}"`), `gravity`, `breathable`.
- `DungeonGenerator::generate` (`:1426-1455`): `RandomSource m_rand(seed)`, writer с `terrainMarkingSurfaceLevel = markSurfaceAndTerrain ? position.y : none` и `extendSurfaceFreeSpace`; `pickAnchor` среди anchor-частей, отфильтрованных по threat range (`m_rand.randFrom`; если пусто — лог `"No valid anchor piece found for dungeon {} at {}"`, возврат `{}`); `pos = position + Vec2I(0, -anchor->placementLevelConstraint())`; если `force || anchor->canPlace(pos, &writer)` → `buildDungeon`, иначе `{}`; ошибки оборачиваются `"Error generating dungeon named '{}'"`.
- `buildDungeon` (`:1457-1569`):
  - writer `reset`; `openSet` — deque `(Part*, pos)`; `placementCounter`; `modifiedTiles`, `preserveTiles`; `piecesPlaced = 0`.
  - `placePart`: собирает позиции тайлов, где `modifiesPlaces()`, в `clearTileEntityPositions`; вызывает `clearTileEntities(partBounds, positions, clearAnchoredObjects)`; если `part.markDungeonId` — `writer.markDungeonId(m_dungeonId)`, иначе `clear`; `part->place(placePos, preserveTiles, writer)`; `writer->finishPart()`; позиции `usesPlaces` → в `preserveTiles`, `modifiesPlaces` → в `modifiedTiles`; часть в `openSet`; `placementCounter[name]++`, `piecesPlaced++`.
  - Старт: `placePart(anchor, basePos)`; `origin = basePos + Vec2I(anchor->size()) / 2`; `closedConnectors`.
  - Цикл по `openSet`: для каждого коннектора родителя `connectorPos = parentPos + connector->offset()`; пропуск, если уже в `closedConnectors`; `options = findConnectablePart(connector)`; выбор через `chooseOption` взвешенно по `part->chance` (`randf()*sumChance`, вычитание, первый `<= 0`, иначе последний); `partPos = connectorPos - option->offset() + option->positionAdjustment()`, `optionPos = connectorPos + option->positionAdjustment()`.
  - Лимиты (если правило `!ignoresPartMaximum`): отклонение при `piecesPlaced >= maxParts`; отклонение при `(partPos - origin).magnitude() > maxRadius`; затем `allowsPlacement(placementCounter)`, `checkPartCombinationsAllowed`, `collidesWithPlaces`, threat min/max; при `force || canPlace` — `placePart`, оба connector-позиции в `closedConnectors`, break; иначе следующая опция.
  - В конце `writer->flushLiquid()`, `writer->flush()`; возврат `{boundingBoxes, modifiedTiles}`.
- `findConnectablePart` (`:1584-1595`): все части, кроме `doesNotConnectTo(connector->part())`, собирают connections с `connection->connectsTo(connector)`.
- **Аномалия:** `Part::collidesWithPlaces` возвращает `true`, если `m_overrideAllowAlways` (`:699-701`), что противоречит имени «allow always» (в `buildDungeon` это трактуется как коллизия и отклоняет часть) — открытый вопрос/риск.

### 3.7. MicroDungeonFactory (`StarMicroDungeon.cpp:12-78`)

- `m_placementshifts = [0, 1, 2, 3, -1, -2, -3]` (`:12-20`).
- `generate`: writer без terrain-marking; нереентерабельность — `throw` `"Not reentrant."`; `DungeonGenerator(dungeonName, seed, threatLevel, BiomeMicroDungeonId)`; `pickAnchor`; если пусто — лог `"No valid anchor piece found for microdungeon at {}, skipping"`; при `forcePlacement` — `buildDungeon(anchor, position - anchor->anchorPoint(), &writer, true)`, иначе перебор `dy` из placementshifts: `pos = position - anchorPoint + {0, dy}`; проверка `bounds.contains(pos)` и `pos + size - {1,1}`, коллизия — если anchor-тайл `usesPlaces` и `facade->getDungeonIdAt(pos + tilePos) != NoDungeonId`; при отсутствии коллизии и `anchor->canPlace` — `buildDungeon`; иначе `{}`; исключения оборачиваются `"Error generating microdungeon named '{}'"`.

### 3.8. TMX-ридер (`StarDungeonTMXPart.cpp`)

- Tile layers (`:159-195`): обязательны `width`, `height`, `name`; `x/y` default 0; base64 compression: `""` (none), `gzip`, `zlib`, `zstd`, иначе `"TMXTileLayer does not support compression mode {}"`; несоответствие длины — `"TMXTileLayer data length was inconsistent with width/height"`; flip bits маскируются `0xe0000000`.
- Map (`:197-221`): `tileheight`/`tilewidth` должны быть `8`, иначе `"Invalid tile size"`; `layers`: только `tilelayer` или `objectgroup`, иначе `"Unknown layer type '{}'"`; Y переворачивается (`height - 1 - y`).
- Tilesets (`:251-272`): обязателен `"source"` (иначе `"Tiled map has embedded tileset {}"`), путь — всё после последнего `/tilesets/` (case-insensitive) или исходный; `TilesetDatabase::get`; `firstgid`; отсутствие gid: foreground → null tile, background → empty clear-tile.
- Objects (`:292-354`): свойства из объекта, тайла, группы (merge `object → tile → group`); `Stagehand` если есть свойство `stagehand`; `Tile` если `gid`; `ellipse` → `"object has unsupported ellipse shape"`; `polygon` → `"object has unsupported polygon shape"`; `polyline` → wire, свойства `wire="_polylineWire"+id`, `local="true"`; `rectangle` по умолчанию. Позиция `(x,y) / TilePixels - imagePosition`; размер `size / TilePixels`; nonzero rotation → `"object is rotated, which is not supported"`; flips → `"object contains vertical or diagonal flips, which are not supported"`; ошибки префиксуются `"At {},{}: {}"`. Group (`:420-438`): `name`, `properties?`, `objects`.

### 3.9. Image-ридер (`StarDungeonImagePart.cpp:1-131`)

- Читает ассет-изображение; размер — по первому изображению; обходит `y,x`; неизвестный цвет → `throw` `"Dungeon image {} uses unknown tile color: #{:02x}{:02x}{:02x}{:02x}"`.
- `getTile`: alpha 0 трактуется как `(255,255,255,0)`; alpha != 255 → null tile; цвет как int RGB (alpha игнорируется).
- `tiles` (`:105-110`): массив объектов; `value` — `Vec4B`; опциональные `brush`, `rules`, `connector` (bool), `connectForwardOnly`; строка `value`/`connector-value` конвертируется в `"{},{},{},{}"`; `direction` через `DungeonDirectionNames` (default `Unknown`).
- **Замечание:** `Image` `forEachTileAt` не проверяет границы изображения (в отличие от TMX), что даёт риск при смещённых anchor-тайлах.

### 3.10. Детерминизм

- Детерминировано при фиксированном `seed` и отсутствии random-кистей: `DungeonGenerator::m_rand(seed)`, `RandomSource` в `BiomeDatabase::createBiome` и `BiomeItemDistribution`, `staticRandom*` с явными seed.
- Недетерминировано: `RandomBrush` (`Random::randi64()`), `NpcBrush` `"seed":"stable"` (`Random`), а также `TerrainSelectorParameters` при конструировании вне `WorldLayout::buildRegion` (дефолт `seed = Random::randu64()`).
- `chooseOption` использует `m_rand.randf()` → результат зависит от порядка обхода `openSet`/`options` (порядок частей = порядок в JSON-массиве `parts`).

---

## 4. WorldTemplate / WorldLayout: JSON-поля, дефолты, сериализация, тексты ошибок

### 4.1. `WorldTemplate` JSON

`WorldTemplate(Json const&)` (`StarWorldTemplate.cpp:67-85`) читает ключи:
`celestialParameters`, `worldParameters`, `skyParameters`, `seed`, `size`, опционально `regionData`, `customTerrainRegions`.
`store()` (`:87-99`) пишет те же ключи (с `regionData`/`customTerrainRegions`).
`BlockInfo::toJson` — `:862-881` (полный набор ключей `BlockInfo`, см. заголовок).

Конструкторы и поведение:

| Метод / ключ | Контракт | Ссылка |
|---|---|---|
| `WorldTemplate(Vec2U size)` | blank-шаблон; geometry = size | `:16-18` |
| `WorldTemplate(CelestialCoordinate, CelestialDatabasePtr)` | берёт `celestialDatabase->parameters(coord)`; ошибки: `"Celestial parameters for constructing WorldTemplate not found!"`, `"Cannot create WorldTemplate from non-visitable world"`; выбор layout: terrestrial / asteroids / floating | `:20-44` |
| `WorldTemplate(VisitableWorldParametersConstPtr, SkyParameters, seed)` | основной путь | `:46-65` |
| `WorldTemplate()` private | `m_templateConfig = assets->json("/world_template.config")`; `customTerrainBlendSize`, `customTerrainBlendWeight`, `blockCacheSize` (обязательные, без дефолтов в коде); `m_geometry = Vec2U(2048, 2048)`; `m_seed = Random::randu64()` | `:599-608` |
| `surfaceLevel()` | terrestrial — `surfaceLayer.layerBaseHeight`; иначе `height / 2.0f` | `:143-147` |
| `undergroundLevel()` | terrestrial — `surfaceLayer.layerMinHeight`; floating — `dungeonUndergroundLevel`; иначе 0 | `:149-155` |
| `inSurfaceLayer(pos)` | сравнивает слой позиции с `surfaceLevel` через `findLayerAndCell` | `:157-164` |
| `findSensiblePlayerStart()` | случайный регион из `playerStartSearchRegions`; `x = Random::randInt(xMin, xMax)`, `y` сверху вниз до `yMin`; ищет terrain-блок, над которым non-terrain, и пустой прямоугольник `RectI(x-r, y+1, x+r, y+1+h)`; возврат `Vec2I(x, y+1)` или `{}` | `:166-191` |

Ключи `/world_template.config`, используемые в коде (значения по умолчанию — только те, что видны в `get*` вызовах):

| Ключ | Дефолт в коде | Где |
|---|---|---|
| `customTerrainBlendSize`, `customTerrainBlendWeight`, `blockCacheSize` | нет (обязательные) | `:601-605` |
| `playerStartSearchTries`, `playerStartFreeBlocksRadius`, `playerStartFreeBlocksHeight` | нет | `:166-191` |
| `biomeTransitionThreshold` | `0` | `:744` |
| `surfaceCaveAttenuationDist` | `0` | `:783-788` |
| `surfaceCaveAttenuationFactor` | `1` | `:783-788` |
| `defaultGravity` | нет | `:583-587` |
| `playerStartSearchYRange` | нет | `StarWorldLayout.cpp:943` |

**Deferred:** реальные значения этих ключей в базовых ассетах недоступны — файлы `world_template.config`, `terrestrial_worlds.config`, `asteroids_worlds.config` отсутствуют в `OpenStarbound/assets` (поиск по `assets` и всему `OpenStarbound` ничего не нашёл).

### 4.2. `BlockInfo` и выбор регионов (`getBlockInfo`, `:704-860`)

- Кэш `m_blockCache.get`; веса регионов в `(x,y)` из `m_layout.getWeighting(x,y)` (отсортированы по убыванию веса).
- `blendNoise`: смещение `(int)blendNoise->get(x,y)`; при наличии `blockNoise` — `BlockNoise::apply(Vec2I, size)` к позиции; затем block weighting в `(blockPos.x + blendNoiseOffset, blockPos.y)`, а transition weighting — в `(x, y)`.
- `biomeTransition = transitionWeighting.first().weight < biomeTransitionThreshold`.
- `terrainSelect` — взвешенная сумма `terrainSelector->get(...)` с `weighting.xValue` и `y`; custom terrain: `quintic2(ctweighting.second, terrainSelect, ctweighting.first)` (`:765-766`).
- При `terrainSelect > 0`: `terrain = true`; взвешенные fg/bg cave-селекторы; если `terrainSelect < surfaceCaveAttenuationDist` — вычесть `(dist - terrainSelect) * surfaceCaveAttenuationFactor` из fg/bg select; `foregroundCave/backgroundCave` = результат `> 0`.
- Жидкости копируются из `primaryFlatWeighting.region` (`:794-800`).
- Если `!terrain && encloseLiquids && y < oceanLiquidLevel` → `terrain = true`, `foregroundCave = true` (`:802-805`).
- `mainBlock` при отсутствии `fgCave`; background — только если `fgCave && !backgroundCave`; subBlocks: `selector->get(primaryBlockWeighting.xValue - blendNoiseOffset, blockPos.y) > 0` (`:820-834`); руды: `> 0` при `!foregroundCave` / `!backgroundCave` (`:836-854`).

### 4.3. `BlockNoise` (`StarWorldLayout.cpp:65-104`)

- `build(config, seed)`: `horizontalNoise` seed `staticRandomU64(seed, "HorizontalNoise")`, `verticalNoise` — `"VerticalNoise"`, `xNoise` — `"XNoise"`, `yNoise` — `"yNoise"`; параметры конфига (вероятно, `noise` и т.п.) — см. код.
- JSON `toJson`/ctor: `horizontalNoise`, `verticalNoise`, `xNoise`, `yNoise`.
- `apply(input, worldSize)`: `angle = x / worldSize.x * 2π`; `xc = sin(angle) / (2π) * W`, `zc = cos(angle) / (2π) * W`; результат:
  `x' = floor(x + horizontalNoise.get(y) + xNoise.get(xc, y, zc))`,
  `y' = floor(y + verticalNoise.get(xc, zc) + yNoise.get(xc, y, zc))`; `y'` зажимается в `[0, worldSize.y]` — **верхняя граница включительна** (потенциальный off-by-one).

### 4.4. `WorldLayout` JSON

Конструктор из JSON (`:320-351`) / `toJson` (`:353-376`):

| Поле | Тип | Примечание |
|---|---|---|
| `worldSize` | `Vec2U` JSON | `jsonToVec2U` |
| `biomes` | массив `Biome(Json)` | `Biome::toJson()` |
| `terrainSelectors` | массив селекторов | через `TerrainDatabase::loadSelector` / `storeSelector` |
| `layers` | массив `{yStart:int, boundaries:[int], cells:[WorldRegion]}` | |
| `regionBlending` | float | в `WorldLayout()` = 0 (`:318`) |
| `blockNoise` | опционально `BlockNoise` | отсутствует → `Nothing` |
| `blendNoise` | опционально `PerlinF` | |
| `playerStartSearchRegions` | массив `RectI` | |

`WorldRegion` JSON (`:19-63`): `terrainSelectorIndex`, `foregroundCaveSelectorIndex`, `backgroundCaveSelectorIndex`, `blockBiomeIndex`, `environmentBiomeIndex`, `caveLiquid`, `caveLiquidSeedDensity`, `oceanLiquid`, `oceanLiquidLevel`, `encloseLiquids`, `fillMicrodungeons`, `subBlockSelectorIndexes`, `foregroundOreSelectorIndexes`, `backgroundOreSelectorIndexes`.

**DataStream:** `operator>>` и `operator<<` для `WorldLayout` объявлены (`StarWorldLayout.hpp:163-164`), но их определений в `source/game` не найдено (поиск по `DataStream`/`operator>>`/`operator<<` дал только объявления). **Deferred / риск:** без них бинарная/сетевая сериализация макета неполна.

### 4.5. Построение макетов

- `buildTerrestrialLayout` (`:106-238`): порядок слоёв `core`, `underground` (в обратном порядке), `subsurface`, `surface`, `atmosphere`, `space`; `regionBlending = blendSize`; `blockNoise`/`blendNoise` из параметров (blend seed `"BlendNoise"`); `finalize(skyMainColor)`.
- `buildAsteroidsLayout` (`:240-290`): читает `/asteroids_worlds.config`, `RandomSource(seed)` выбирает случайную запись `terrains` и `emptyTerrain`; строковые селекторы `terrainSelector`, `caveSelector`, `bgCaveSelector`, `oreSelector`, `subBlockSelector`; слои: `0` — empty, `asteroidBottomLevel` — asteroid, `asteroidTopLevel` — empty; `playerStartSearchRegion = (0, bottom, W, top)`; `finalize(Color::Black)`.
- `buildFloatingDungeonLayout` (`:292-316`): один регион на `y=0`, `baseHeight = dungeonSurfaceHeight`, биом; `finalize` — `Color::Black`, если биома нет, иначе `biomeSkyColoring`.
- `getWeighting` (`:390-488`): горизонтальный вес клетки `clamp(0.5 - dist / regionBlending, 0, 1)` (где `dist` — расстояние до ближайшей границы клетки), нормализация `inner/left/right` к `weightFactor`, вертикальное смешивание слоёв в пределах `regionBlending / 2`; результат — сумма по слоям, отсортированная по убыванию веса. **При `regionBlending == 0` — деление на ноль** (в `WorldLayout()` 0; при `getWeighting` до `finalize`/установки blending возможны NaN).
- Региональные операции: `previewAddBiomeRegion` (`:490-509`), `previewExpandBiomeRegion` (`:511-518`), `setLayerEnvironmentBiome` (`:520-531`), `addBiomeRegion` (`:533-618`), `expandBiomeRegion` (`:620-628`), `findLayerAndCell` (`:630-645`), `expandRegionInLayer` (`:649-792`), `registerBiome`/`registerTerrainSelector` (`:794-810`, 1-based, дедуп по указателю `indexOf`), `buildRegion` (`:812-864`), `addLayer` (`:866-955`), `finalize` (`:957-965`), `findContainingCell` (`:967-971`).
- `addBiomeRegion`: копирует terrain/cave/ore-селекторы и жидкости, создаёт биом с seed `"BiomeSeed"`, копирует руды старого биома, новые subblock-селекторы с `staticRandomU64(seed, i, "subBlocks")`; вставляет границы на `insertX = position.x > 0 ? position.x : 1` и `insertX - 1`.
- `expandRegionInLayer`: если одна клетка — info `"Cannot expand region as it already fills the layer"`; если новая ширина == ширине мира — схлопывает в одну клетку; если `currentWidth >= newWidth` — лог `"New cell width ({}) must be greater than current cell width {}!"`; `expandRight = ceil(0.5 * delta)`, `expandLeft = floor(0.5 * delta)`; перенос через границу мира, вычитание пересечений, сортировка по `rBound`, пересборка cells/boundaries.
- `buildRegion` (`:812-864`): параметры селекторов `worldWidth`, `baseHeight`; seed'ы: terrain `"Terrain"`, fg cave `"ForegroundCaveSeed"`, bg cave `"BackgroundCave"`, subblock `"subBlocks"` (по индексу), ore: commonality `p.first.second`, fg seed `staticRandomU64(seed, p.second, "FGOreSelector")`, bg `"BGOreSelector"`; биом — `"BiomeSeed"`; environment biome = block biome.
- `addLayer` (полная, `:876-955`): primary env biome из primary region; если `/terrestrial_worlds.config:useSecondaryEnvironmentBiomeIndex == false`, env-индекс региона перезаписывается primary; cells `[region, subregion, region]`; относительные размеры — `staticRandomFloatRange(regionSizeRange, seed, ++mix, yStart)` и `staticRandomFloatRange(subRegionSize, seed, ++mix, yStart)`; при `sub >= 1.0` — `throw StarException("Relative size of subRegion must be less than 1.0!")`; `sub *= region; region -= sub`; `[region/2, sub, region/2]`; границы от `staticRandomI32Range(0, W-1, seed, yStart, "LayerOffset")` + `W * relative / total`; прокрутка, пока последняя граница `> W`; подготовка `playerStartSearchRegions` по `playerStartSearchYRange` для клеток, чей `blockBiomeIndex` в `spawnBiomeIndexes` (биом == primaryBiome): `RectI(lastBoundary, max(0, yBase - range), nextBoundary, min(H, yBase + range))`.
- `finalize` (`:957-965`): сортировка слоёв по `yStart`; для каждого биома с `parallax` — `fadeToSkyColor(mainSkyColor)`.

### 4.6. Ошибки/логи `WorldLayout` и `WorldTemplate`

| Текст | Где | Тип |
|---|---|---|
| `"Celestial parameters for constructing WorldTemplate not found!"` | `StarWorldTemplate.cpp:24` | throw `StarException` |
| `"Cannot create WorldTemplate from non-visitable world"` | `:29` | throw `StarException` |
| `"Cannot add biome region to non-terrestrial world!"` | `:208-254` | лог (старый throw закомментирован) |
| `"Cannot expand biome region on non-terrestrial world!"` | `:208-254` | лог |
| `"Relative size of subRegion must be less than 1.0!"` | `StarWorldLayout.cpp:911-912` | throw `StarException` |
| `"Cannot expand region as it already fills the layer"` | `:649-792` | info-лог |
| `"New cell width ({}) must be greater than current cell width {}!"` | `:649-792` | лог |
| `"WorldLayout::getTerrainSelector called with null or out of range BiomeIndex"` | `StarWorldLayout.hpp:168` | throw (текст в `getBiome` — copy-paste) |
| `"WorldLayout::getTerrainSelector called with null or out of range TerrainSelectorIndex"` | `:174` | throw |

### 4.7. Связанная JSON-схема (биомы, размещение, селекторы)

- `Biome` JSON (`StarBiome.cpp:15-31,49-92`): `baseName`, `description`, `mainBlock`, `subBlocks`, `ores`, `hueShift`, `materialHueShift`, `surfacePlaceables`, `undergroundPlaceables`, опциональные `spawnProfile`, `parallax`, `ambientNoises`, `musicTrack`.
- `BiomeDatabase::createBiome` (`StarBiomeDatabase.cpp:143-192`): `description` default `""`, `mainBlock` опционально, `subBlocks` (default `{}`), `ores`, `surfacePlaceables`, `undergroundPlaceables`, `parallax`, `musicTrack`, `ambientNoises`, `spawnProfile`. Ошибки: `"No such biome '{}'"`, обёртка `"Failed to parse biome: '{}'"`. RNG: `RandomSource(seed)`; `random.randu64()` последовательно для surface, затем underground, затем элементов.
- `readBiomePlaceables` (`:208-223`): `grassMod` (array), `grassModDensity` default 0, `ceilingGrassMod` (array), `ceilingGrassModDensity`, `items` → `BiomeItemDistribution(seed = random.randu64())`. `readOres` (`:225-239`).
- `BiomeItemDistribution` (`StarBiomePlacement.cpp:157-213`): `mode` default `"floor"`, `priority` default 0, `variants` default 1, `distribution` (объект или строковый ассет). Random: `blockProbability`, `m_blockSeed = rand.randu64()`, `variants` копий; Periodic: `octaves` default 1, `alpha` default 2, `beta` default 2, `modulusVariance` default 0, `densityPeriod` default 10, `densityOffset` default 2, `typePeriod` default 10, `modulus` default 1, `modulusOffset = rand.randInt(-modulus, modulus)`, Perlin seed'ы `rand.randu64()` для density, distortion и каждого item weight.
- `itemToPlace` (`:266-291`): random — `staticRandomFloat(x, y, blockSeed) <= probability`, выбор через `staticRandomValueFrom(randomItems, x, y, blockSeed)` с учётом priority; periodic — `density > 0 && (x + offset + distortion) % modulus == 0`, затем выбор максимального веса (строгое `>`). `operator<` — priority по возрастанию (`:60-62`).
- Типы вариантов (`:9-28`): `grass`, `bush`, `treePair`, `objectPool`, `treasureBoxSet`, `microDungeon`; иначе `throw` `"Unrecognized biome item type '{}'"`.
- `TerrainSelector` store/load (`StarTerrainDatabase.cpp:106-122`): `type`, `config`, `parameters`; карта типов (`:124+`).

---

## 5. Внешние зависимости: инъекция vs Deferred

### 5.1. Зависимости, которые нужно инжектировать в Blood

| Зависимость в OpenStarbound | Где используется | Предлагаемый шов в Blood |
|---|---|---|
| `Root::singleton().assets()` (`/world_template.config`, `/terrestrial_worlds.config`, `/asteroids_worlds.config`, ассеты `.dungeon`/`.tmx`/`.png`) | `WorldTemplate`, `WorldLayout`, `DungeonDefinitions`, `Image/TMXPartReader` | `AssetSource` / словарь Json/байтов (in-memory в тестах) |
| `Root::singleton().terrainDatabase()` (`loadSelector`/`storeSelector`) | `WorldLayout` JSON, `buildRegion` | `TerrainSelectorFactory` |
| `Root::singleton().biomeDatabase()` (`createBiome`, `biomeWeathers`, `biomeSkyColoring`, `biomeIsAirless`, `biomeStatusEffects`, `biomeOres`, `biomeHasWeather`, `biomeHueShift`, `biomeFriendlyName`) | `WorldTemplate`, `WorldLayout` | `BiomeFactory`/`BiomeCatalog` |
| `Root::singleton().materialDatabase()` | `BiomeDatabase::createBiome`, `WorldGenerator`, `DungeonGeneratorWorld` | `MaterialCatalog` (`materialId`, collision, моды, `isBiomeMaterial` и т.п.) |
| `Root::singleton().tilesetDatabase()` | `TMXTilesets` | `TilesetResolver` |
| `Root::singleton().objectDatabase()/vehicleDatabase()/itemDatabase()/liquidsDatabase()/npcDatabase()/monsterDatabase()` | `DungeonGeneratorWorld` facade | `WorldFacade` (in-memory) |
| `WorldServer*` (тайлы, tile entities, `activateLiquidRegion`, `signalRegion`, `addEntity`, `worldTemplate`) | `WorldGenerator`, `DungeonGeneratorWorld` | `WorldAccess` / mock |
| `RandomSource`, `staticRandom*`, `Random::rand*` | везде | инжектируемый `Rng`; для `RandomBrush`/`NpcBrush` — явный seed |
| `CelestialDatabasePtr` | `WorldTemplate` ctor | интерфейс `CelestialParamsProvider` |
| `SkyParameters` | `WorldTemplate` | значение/структура |

### 5.2. Deferred (недоступно/не подтверждено в этом recon)

1. **Значения по умолчанию из конфигов:** `playerStartSearchTries`, `playerStartFreeBlocksRadius`, `playerStartFreeBlocksHeight`, `customTerrainBlendSize`, `customTerrainBlendWeight`, `blockCacheSize`, `biomeTransitionThreshold` (дефолт 0 виден в коде), `surfaceCaveAttenuationDist/Factor` (в коде дефолты 0/…), `defaultGravity`, `playerStartSearchYRange`, `useSecondaryEnvironmentBiomeIndex`, селекторы/noise для `asteroids_worlds.config` — файлы конфигов в репозитории отсутствуют.
2. **`WorldLayout` DataStream `operator>>/<<`:** объявлены (`StarWorldLayout.hpp:163-164`), определений нет.
3. **Базовые ассеты `.biome`, `.terrain`, `.dungeon`, `.tmx`, `.png`:** не сканировались; документация ключей — только по коду.
4. **Точная семантика `TerrainSelector`-типов и формул шума:** карта типов найдена (`StarTerrainDatabase.cpp:124+`), но сами реализации селекторов не разбирались в этом проходе.
5. **`Image` часть:** `forEachTileAt` без bounds-check (риск), поведение при выходе за границы не определено.
6. **`WorldTemplate.hpp`:** точные имена полей/дефолты `BlockInfo`/`WeatherDomain`/`WeatherLayer`/`Dungeon` подтверждены заголовком, но полный список полей `BlockInfo::toJson` не выписан здесь — см. `StarWorldTemplate.cpp:862-881`.
7. **`CustomTerrain`/`regionData` JSON-схема:** ключи верхнего уровня `regionData`, `customTerrainRegions` известны (`:67-99`), детали вложенных полей — см. `StarWorldTemplate.cpp:193-206,672-702` (не переписывались полностью).

---

## 6. Конкретные тест-векторы и сценарии для Blood

> Все векторы **выведены из кода** (не запускались). Имена функций/классов — как в OpenStarbound; в Blood допустимы адаптации типов.

### 6.1. Геометрия и утилиты
1. `WorldGeometry(100, 50).xwrap(-1) == 99`, `xwrap(100) == 0`, `xwrap(-101) == 99`; `WorldGeometry().xwrap(-1) == -1` (ширина 0 — identity) (`StarWorldGeometry.hpp:157-181`).
2. `yclamp`: значение ниже 0 → 0, выше H-1 → H-1 (проверить точную границу по `StarWorldGeometry.hpp:179-181`).

### 6.2. WorldLayout
3. `registerBiome`/`registerTerrainSelector`: первый указатель → индекс 1, повтор того же указателя → снова 1, другой → 2 (`StarWorldLayout.cpp:794-810`).
4. `getBiome(0)` → исключение `"WorldLayout::getTerrainSelector called with null or out of range BiomeIndex"`; `getBiome(n+1)` → то же; `getTerrainSelector(0)` → `"…TerrainSelectorIndex"` (`StarWorldLayout.hpp:166-176`).
5. JSON roundtrip: `WorldLayout` из `toJson()` даёт те же `worldSize`, `layers[].yStart/boundaries/cells`, `regionBlending`, `playerStartSearchRegions`; `blockNoise`/`blendNoise` сохраняются при наличии (`StarWorldLayout.cpp:320-376`).
6. `getWeighting`: мир шириной 100, один слой `yStart=0`, границы `[50]`, `regionBlending=10`. Для `x=25` внутренняя клетка имеет вес 1.0; для `x=49` — `0.5 - (50-49)/10 = 0.4`, сосед справа — `0.5 - (50-…)/10`; сумма весов после нормализации = 1.0 по каждому слою (проверить на конкретных клетках) (`:390-488`).
7. `addLayer` с `subRegionSize = {1.0, 1.0}` → исключение `"Relative size of subRegion must be less than 1.0!"` (`:907-915`).
8. `addLayer`: при `secondaryRegionSize` и `subRegionSize` суммарные относительные размеры дают cells `[region, subregion, region]`; после прокрутки последняя граница ≤ W; `playerStartSearchRegions` генерируются только для клеток с биомом == primaryBiome (`:891-952`).
9. `BlockNoise::apply`: `worldSize=(100,50)`, `y=50` остаётся `50` (верхняя граница включительна); проверить `y=51` (не должен получиться > 50) (`:92-104`).
10. `expandRegionInLayer`: одна клетка в слое → info-лог `"Cannot expand region as it already fills the layer"`; `newWidth == worldWidth` → одна клетка; `newWidth <= currentWidth` → лог `"New cell width ({}) must be greater than current cell width {}!"` (`:649-792`).

### 6.3. WorldTemplate
11. `WorldTemplate(Vec2U(2048, 2048))` → `m_geometry == (2048,2048)`; `seedFor(5, 7) == staticRandomU64(seed, 5, 7, "Block")`; отрицательный `x` предварительно `xwrap` (`StarWorldTemplate.cpp:595-597`).
12. Floating dungeon `dungeons()` → ровно один элемент `{primaryDungeon, dungeonBaseHeight, 0, 0, true, false}` (`:256-283`).
13. Terrestrial `dungeons()`: при `dungeonSpacing = floor(W / size)` и `dungeonOffset = staticRandomU32Range(0, W, seed, layerBaseHeight)` позиции по слоям идут с шагом `spacing`, `baseX = (int)offset`, `(offset + spacing) % W` (`:256-283`).
14. `surfaceLevel`: terrestrial → `surfaceLayer.layerBaseHeight`; иначе `H / 2.0f`. `undergroundLevel`: terrestrial → `surfaceLayer.layerMinHeight`; floating → `dungeonUndergroundLevel`; иначе 0 (`:143-155`).
15. `findSensiblePlayerStart`: в мире без terrain → `{}`; при одной terrain-клетке и пустой области над ней — `(x, y+1)` (если пустой прямоугольник помещается) (`:166-191`).
16. `getBlockInfo`: при `terrainSelect <= 0` и `encloseLiquids && y < oceanLiquidLevel` → `terrain = true`, `foregroundCave = true`; при `terrain=true` `mainBlock` не назначается, только subBlocks (`:791-834`).

### 6.4. DungeonGenerator: парсинг и размещение
17. `Rule::parse`: неизвестный ключ → лог `"Unknown dungeon rule: {}"`, часть всё равно загружается; `maxSpawnCount` берётся из `rule[1][0]` (`StarDungeonGenerator.cpp:89-119`).
18. `Brush::parse("foo")` → `DungeonException` с текстом `"Unknown dungeon brush: foo"` (`:242-276`).
19. `DungeonDefinitions::get("nope")` → `DungeonException` `"Unknown dungeon: 'nope'"`; битый `.dungeon` → `"Error loading dungeon '<name>': <detail>"` (`:1316-1338`).
20. `DungeonDefinition` без `name`/`species`/`anchor` → ошибка; дубль имени части → `"Duplicate dungeon part name: {}"`; дефолты: `displayName=""`, `protected=false`, `maxRadius=100`, `maxParts=100`, `extendSurfaceFreeSpace=0` (`:1340-1372`).
21. `Part` без `tiles` для `"image"` → `"Dungeon parts designed in images require the 'tiles' key in the .dungeon file"`; неизвестный вид части → `"Unknown dungeon part kind: {}"` (`:568-577`).
22. `Part::placementLevelConstraint`: solid-правило на `y=1`, air-правило на `y=3` → возврат `3`; solid на `y=5`, air на `y=3` → `"Invalid ground vs air contraint! Ground 5 can't be above air 3 (try moving your 'require there be air here' anchors above any other 'require there be (something) here' anchors.)"` (`:637-662`).
23. `Connector::connectsTo`: `Left` ↔ `Right` при одинаковом `value` и `!forwardOnly` → true; `Left` ↔ `Left` → false; `Any` ↔ любой с тем же `value` → true; при `forwardOnly` → false (`:923-933`). `positionAdjustment`: `Left→(-1,0)`, `Right→(1,0)`, `Up→(0,1)`, `Down→(0,-1)`, `Any→(0,0)` (`:939-950`).
24. `pickByNeighbours` (часть 5×5): `(0,2)→Left`, `(4,2)→Right`, `(2,0)→Down`, `(2,4)→Up`; внутренняя неоднозначная клетка → `Unknown` (`:799-829`).
25. `Part::place`: порядок фаз ровно `Clear→Wall→Mods→Object→BiomeTrees→BiomeItems→Wire→Item→Npc→DungeonId`; тайл с `collidesWithPlaces` или позицией вне `places` пропускается (`:736-766`).
26. `Monster/Npc` с неизвестным типом → `"Unknown spawnable kind '{}'"` (`StarWorldGeneration.cpp:420-445`).
27. `Writer::flushLiquid`: две соседние pending-клетки на `y=3` и `y=1` → `highest=3`, давление `1` и `3`; две несвязанные — обе `1.0` (`StarDungeonGenerator.cpp:1126-1174`).
28. `Writer::flush`: объекты с позициями `(x, y)` сортируются по `y + x/1000.0f` (например `(0,1)` раньше `(999,1)`, но `(0,2)` позже обоих) (`:1176-1278`).
29. `MicroDungeonFactory`: `m_placementshifts` = `[0,1,2,3,-1,-2,-3]`; повторный вход при `m_generating == true` → `"Not reentrant."`; позиция вне `bounds` или `pos+size-{1,1}` не помещается → часть не ставится (`StarMicroDungeon.cpp:12-78`).
30. `buildDungeon`: при `piecesPlaced >= maxParts` или `(partPos - origin).magnitude() > maxRadius` (без `ignorePartMaximumRule`) часть не добавляется (`StarDungeonGenerator.cpp:1457-1569`).

### 6.5. TMX / Image / микро-биомы
31. TMX tile layer без `name` → ошибка; `compression="lzma"` → `"TMXTileLayer does not support compression mode lzma"`; неверная длина данных → `"TMXTileLayer data length was inconsistent with width/height"`; `tilewidth=16` → `"Invalid tile size"`; неизвестный тип слоя → `"Unknown layer type 'foo'"` (`StarDungeonTMXPart.cpp:159-221`).
32. TMX tileset без `source` → `"Tiled map has embedded tileset <name>"`; `ellipse` → `"object has unsupported ellipse shape"`; `polygon` → `"object has unsupported polygon shape"`; rotation != 0 → `"object is rotated, which is not supported"`; flips → `"object contains vertical or diagonal flips, which are not supported"` (`:251-354`).
33. TMX object `(x,y)` переводится в тайлы с учётом `TilePixels` и `imagePosition`; `y` карты переворачивается `height - 1 - y` (`:197-354`).
34. Image: alpha 0 → трактуется как `(255,255,255,0)`; alpha != 255 → null tile; неизвестный RGB → `"Dungeon image {} uses unknown tile color: #{:02x}{:02x}{:02x}{:02x}"` (`StarDungeonImagePart.cpp:1-131`).
35. `BiomeItemDistribution`: `priority 0.1 < 0.5` (`operator<` по возрастанию) (`StarBiomePlacement.cpp:60-62`); неизвестный тип варианта → `"Unrecognized biome item type '{}'"` (`:9-28`).
36. `itemToPlace` random: при `probability=0` никогда не выбирает; при `probability=1` всегда (при непустом `randomItems`) (`:266-291`).
37. Periodic: `density=0` → ничего; при `modulus=1` условие `(x + offset + distortion) % 1 == 0` истинно всегда, если `density > 0` (`:266-291`).

### 6.6. Интеграционный сценарий (sector pipeline, in-memory)
38. Мир 64×64 (2×2 сектора), один terrestrial-слой с простым селектором «solid ниже y=32», один биом с `grassMod`, `microDungeon`-часть с anchor 1×1 и одной частью. Прогнать уровни `1→4`; проверить: `prepareTiles` заполнил материалы/жидкости; `MicroDungeons` поставил ровно одну часть с `dungeonId = BiomeMicroDungeonId`; `CaveLiquid` не трогает биом-микродарены при `fillMicrodungeons=false`; `Finalize` активировал жидкости; `reapplyBiome` при terraform не дублирует tile entities.
39. Floating dungeon: `MicroDungeons` и `CaveLiquid` пропускаются; `Finalize` вызывает `prepareSectorBiomeBlocks` (`StarWorldGeneration.cpp:670-686`).
40. `DungeonGeneratorWorld::checkOceanLiquid`: `oceanLiquid != Empty && y < oceanLiquidLevel` → true; `y == oceanLiquidLevel` → false (`:535-538`).

---

## 7. Риски, открытые вопросы и разбиение на волны

### 7.1. Риски и открытые вопросы

| # | Риск / вопрос | Основание | Влияние |
|---|---|---|---|
| R1 | Базовых конфигов нет в репозитории → значения по умолчанию неизвестны | поиск `world_template.config`, `terrestrial_worlds.config`, `asteroids_worlds.config` пуст | нельзя подтвердить поведение `WorldTemplate::findSensiblePlayerStart`, `getBlockInfo`, `buildTerrainLayout` без явных конфигов в тестах |
| R2 | `WorldLayout` DataStream-операторы объявлены, но не определены | `StarWorldLayout.hpp:163-164`; определений нет | бинарная/сетевая сериализация макета неполна; в Blood решить: JSON-only или реализовать |
| R3 | `RandomBrush` и `NpcBrush(seed="stable")` используют глобальный `Random` | `StarDungeonGenerator.cpp:278-283,397-403` | недетерминизм генерации при одинаковом seed; в Blood — только инжектируемый RNG |
| R4 | `DungeonGeneratorWriter::reset` не очищает `m_dungeonIds`/`m_vehicles` | `:1284-1304` | возможные «протечки» между частями/дангенами; проверить на реальном сценарии |
| R5 | `DungeonGeneratorWorld::setBackgroundMod` пишет hue в `foregroundModHueShift` | `StarWorldGeneration.cpp:517` | неверный hue-shift фона |
| R6 | `Part::collidesWithPlaces` возвращает `true` при `m_overrideAllowAlways` | `StarDungeonGenerator.cpp:699-701` | семантика правила инвертирована относительно имени; возможное отклонение частей |
| R7 | `WorldLayout::getWeighting` делит на `m_regionBlending` (0 в дефолтном ctor) | `StarWorldLayout.cpp:318,404-406` | NaN/деление на ноль до установки blending |
| R8 | `BlockNoise::apply` зажимает `y` в `[0, worldSize.y]` включительно | `:92-104` | выход за пределы последнего ряда тайлов |
| R9 | `ImagePartReader::forEachTileAt` не проверяет границы изображения | `StarDungeonImagePart.cpp` | OOB/исключение на смещённых anchor-тайлах |
| R10 | `TerrainSelectorParameters` по умолчанию сидируется `Random::randu64()` | `StarTerrainDatabase.cpp:22-26` | недетерминизм при прямом создании селектора; в `buildRegion` seed передаётся явно |
| R11 | `WorldTemplate` кэш `m_blockCache` и точные ключи `BlockInfo::toJson` | `StarWorldTemplate.cpp:862-881` | нужна сверка полного контракта при переносе |
| R12 | `dungeons()` использует `layerBaseHeight` как seed для `staticRandomU32Range` | `StarWorldTemplate.cpp:256-283` | контракт позиций данжей зависит от высоты слоя; зафиксировать тестом |

### 7.2. Разбиение на волны

| Волна | Объём | Почему так | Критерий готовности |
|---|---|---|---|
| **W1 (первая минимально ценная)** | `WorldLayout`: типы `WorldRegion`, `BlockNoise`, слои/границы, `getWeighting`, `findContainingCell`/`findLayerAndCell`, JSON `WorldRegion`/`WorldLayout` roundtrip, `registerBiome`/`registerTerrainSelector`, `expandRegionInLayer`, `addLayer` (с инъекцией `BiomeFactory`/`TerrainSelectorFactory`/`AssetSource`) | Чистая модель без `WorldServer` и без ассетов; от неё зависят `WorldTemplate` и `WorldGenerator`; даёт первые тестируемые формулы (веса, границы, roundtrip) | Юнит-тесты векторов 3–10, 5; сборка без `Root::singleton` |
| **W2** | `WorldTemplate`: конструкторы, `surfaceLevel`/`undergroundLevel`, `seedFor`, `dungeons()`, `getBlockInfo` (с fake-селекторами/биомами), `customTerrainWeighting`, `findSensiblePlayerStart`, `BlockInfo::toJson`, погодные домены/слои | Зависит от W1; требует явных конфигов (`/world_template.config`) через инъекцию | Тесты векторов 11–16; конфиги задаются в тесте явно |
| **W3** | `DungeonGenerator` ядро: `Rule`/`Brush` парсеры, `Tile`, `Part` (connectors/anchor/фазы), `PartReader` абстракция, `DungeonGeneratorWriter` (буферы, `finishPart`, `flushLiquid`, `flush`, `reset`), `DungeonDefinitions`/`DungeonDefinition`, `DungeonGenerator::generate`/`buildDungeon`, `MicroDungeonFactory` | Зависит от in-memory `DungeonGeneratorWorldFacade`; не требует реальных ассетов, если `PartReader` подменён | Тесты векторов 17–31; фиктивный `PartReader` + `FakeFacade` |
| **W4** | `WorldGeneration` интеграция: `DungeonGeneratorWorld` (на Blood-фасаде), `WorldGenerator::generateSectorLevel`, `prepareTiles`, `generateMicroDungeons`, `generateCaveLiquid`, `determineLiquidLevel`/`levelCluster`, `prepareSector`, `placeBiomeGrass`, `replaceBiomeBlocks`, `reapplyBiome`, `placePlant`, `enqueuePlacement` | Требует W1–W3; тестируется на in-memory мире 64×64 | Тесты векторов 36–40; детерминированный прогон 1→4 |
| **W5** | `TMXPartReader`, `ImagePartReader`, `Biome`/`BiomeDatabase`/`BiomeItemDistribution` (random/periodic), `TerrainSelector` реализации, сверка с реальными ассетами и perf-бенчмарк (`source/utility/dungeon_generation_benchmark.cpp`) | Требует реальных ассетов/`TilesetDatabase`/`MaterialDatabase`; выше риск расхождений | Roundtrip с реальными `.dungeon`/`.tmx`/`.png`; детерминизм при фиксированном seed; отсутствие регрессий |

**Первая минимально ценная волна — W1:** только `WorldLayout` (модель + веса + JSON roundtrip + региональные операции) с фабриками-инъекциями. Она самодостаточна, не требует игровых ассетов и покрывает ядро контракта, от которого зависят `WorldTemplate` и `WorldGenerator`. W2–W5 — последовательно, с сохранением инъекции зависимостей и без `Root::singleton` в Blood-реализации.

---

## Приложение A. Прочитанные источники (evidence)

| Файл (относительно `OpenStarbound/source/`) | Прочитанные строки / охват |
|---|---|
| `game/StarWorldGeneration.hpp` | 1–180 (полностью) |
| `game/StarWorldGeneration.cpp` | 1–52, 208–264, 265–300, 416–460, 505–577, 666–1610; карта функций по остальному |
| `game/StarDungeonGenerator.hpp` | полностью |
| `game/StarDungeonGenerator.cpp` | 1–1601 (полностью) |
| `game/StarWorldTemplate.hpp` | полностью |
| `game/StarWorldTemplate.cpp` | 1–883 (полностью) |
| `game/StarWorldLayout.hpp` | 1–220 (полностью) |
| `game/StarWorldLayout.cpp` | 1–987 (полностью) |
| `game/StarDungeonTMXPart.hpp` | 1–240 |
| `game/StarDungeonTMXPart.cpp` | 1–473 (полностью) |
| `game/StarDungeonImagePart.hpp` | 1–40 |
| `game/StarDungeonImagePart.cpp` | 1–131 (полностью) |
| `game/StarMicroDungeon.hpp`, `.cpp` | полностью (28 / 80 строк) |
| `game/StarBiome.hpp`, `.cpp` | 1–59 / 1–94 (полностью) |
| `game/StarBiomePlacement.hpp`, `.cpp` | 1–99 / 1–298 (полностью) |
| `game/StarBiomeDatabase.hpp`, `.cpp` | заголовок; 143–240 |
| `game/StarTerrainDatabase.hpp`, `.cpp` | заголовок; 1–140 |
| `game/StarWorldParameters.hpp` | 1–189 (полностью) |
| `game/StarWorldStorage.hpp` | 15–45 (и поиск по enum) |
| `base/StarWorldGeometry.hpp`, `.cpp` | 1–260 / 1–70 |
| `utility/dungeon_generation_benchmark.cpp` | 1–60 |
| `dist`/ассеты `world_template.config`, `terrestrial_worlds.config`, `asteroids_worlds.config` | поиск выполнен — файлы отсутствуют (Deferred) |
| `BloodBound/coord/tasks.json` | 880–883 (E223-T1) — только чтение |

## Приложение B. Краткая сводка ключевых констант/дефолтов

| Константа | Значение | Источник |
|---|---|---|
| `WorldSectorSize` | 32 | `StarGameTypes.hpp:118` |
| `PlantAdjustmentLimit` | 2 | `StarWorldGeneration.cpp:31` |
| `DefinitionsCacheSize` | 20 | `StarDungeonGenerator.cpp:16` |
| `maxRadius` default | 100 | `:1340-1372` |
| `maxParts` default | 100 | `:1340-1372` |
| `extendSurfaceFreeSpace` default | 0 | `:1340-1372` |
| `Part::chance` default | 1 (<=0 → 0.0001) | `:579-603` |
| `placementshifts` | `[0,1,2,3,-1,-2,-3]` | `StarMicroDungeon.cpp:12-20` |
| `WorldLayout()` regionBlending | 0 | `StarWorldLayout.cpp:318` |
| `WorldTemplate()` geometry | `(2048, 2048)` | `StarWorldTemplate.cpp:606` |
| `BiomeItemDistribution` mode default | `"floor"` | `StarBiomePlacement.cpp:157-213` |
| `variants` default | 1 | `:157-213` |
| `priority` default | 0 | `:157-213` |
| `octaves/alpha/beta/densityPeriod/densityOffset/typePeriod/modulus` defaults | 1 / 2 / 2 / 10 / 2 / 10 / 1 | `:157-213` |
| `modulusVariance` default | 0 | `:157-213` |
| `TMX tile size` | 8 | `StarDungeonTMXPart.cpp:197-221` |