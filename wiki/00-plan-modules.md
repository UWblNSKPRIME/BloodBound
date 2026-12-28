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
- [x] M00 каркас — `d2f9b9f`
- [x] M01 ядро-математика — `3a8130e`; M01b (log2/nearEqual/nearZero/intPow/ceilPow2/sigmoid/ppow) — `d2619d5`
- [x] M02 векторы — `5862577`; M02b (углы) — `d2619d5`
- [x] M03 интерполяция — `c08a57a`+`27c5a7c`+`0ed854c`
- [x] M04 алгоритмы/опционы — `8d5dd5e`+`0175345`
- [x] M05 строки/кодировки — M05a `fc3d446`, M05b `0764c61`; M05c (utf8 decode/encode/sanitize) — `d2619d5`
- [x] M06 JSON/конфиг — M06a `b65e398`, M06b `3fcf5c0`, M06c `1d1a74b`, M06d `816e93f`, M06e (JsonPath) `0de930b`, M06f (JsonPatch) `d2619d5`, M06g (FormattedJson) `806dc4b`
- [x] M07 изображения/цвет — M07a `757ee87`, M07b `d68d765`, M07c (PNG) `a847f12`
- [x] M08 геометрия мира — `e1e73a6`
- [x] M09 освещение — ядро `5e61224`, калькулятор M09c `f850a9f`
- [x] M10 источники света — `baa94fc`
- [x] M11 аудио — `baa94fc`
- [x] M12 рендер-математика — `baa94fc`
- [x] M13 мир/генератор — RandomSource+Perlin `4b844fd`, M13b (Perlin3D) `6371cd7`
- [x] M14 движение — `b8b2c05`
- [x] M15 сущности/ИИ — таймеры `b8b2c05`, M15b (behavior tree) `a847f12`
- [x] M16 игрок/статы — StatSet `8c6f94d`, M16b (StatCollection) `931d496`
- [x] M17 предметы — ItemBag `ff1d941`, M17b (ItemDatabase) `b28c086`
- [x] M18 бой/статусы — `ff1d941`
- [x] M19 Lua — конвертеры `158d7ec`, M19b (композиты) `f850a9f`
- [x] M20 проводка — `158d7ec`, M20b (loadNetwork) `f850a9f`
- [x] M21 интерфейс/виджеты — `158d7ec`, M21b (якоря) `c8ba1ca`
- [x] M22 сеть — DataStream/пакеты `158d7ec`, M22c `0de930b`, M22d (NetElementMap) `be7b89c`
- [x] M23 приложение/платформа — `158d7ec`
- [x] M24 утилиты/диагностика — `158d7ec`, M24b (logger sinks) `9f6c346`

Остатки (опционально, по мере надобности): полный DEFLATE PNG, zstd-сжатие пакетов, сокеты, DynamicGroup (M22), протокол декораторов behavior tree (M15b), настоящий all-f32 PerlinF (M13b), JSON query/setPath (M06), item instantiation + builder Lua (M17b).
- MCP-инструменты (fastsh/obscura) — см. `wiki/tools-mcp.md` (нужен рестарт Freecode).


## Этапы E1–E5 (хвосты подмодулей)

- E1 M06h query/setPath/erasePath — `249ab56` (wiki `m06h-json-query.md`)
- E2 M13c true f32 PerlinF — `16592fe` (wiki `m13c-perlinf.md`)
- E3 M09d true scalar LightArrayS — `06807ab` (wiki `m09d-scalar-lighting.md`)
- E4 M17c ItemDescriptor + itemConfig merge — `ddb14cf` (wiki `m17c-descriptor-itemconfig.md`)
- E5 M22e NetElementDynamicGroup subset — `f708c64` (wiki `m22e-dynamic-group.md`)

Гейт после E5: 69/69 тестов, check ok, build ok, аудит 1142/1142 priv fn с внешними ссылками.


## Этапы E6–E7 (коммиты)

- E6 `e4f1717` M09e: LightCalc mono на истинном скалярном массиве (LightArrayS, brightnessLimit из конфига) — `wiki/m09e-mono-calculator.md`.
- E7 `d1f66cc` M07d: полный DEFLATE-inflate (fixed/dynamic Huffman) + PNG unfilter всех 5 фильтров — `wiki/m07d-png-deflate.md`.

Остатки (отложено): zstd-сжатие пакетов, сокеты, decorator-корутина M15b, DEFLATE-сжатие при записи PNG (stored), проверка adler32, 16-бит PNG, LightIntensityCalc на скалярном массиве.


## Этапы E8–E9 (коммиты)

- E8 `d451d28` M07e: PNG запись с DEFLATE-сжатием (fixed Huffman + LZ77), проверка adler32 при чтении, полные трансформации типов (strip-16 старший байт, gray/palette/tRNS) — `wiki/m07e-png-deflate-write.md`.
- E9 `49218d8` M09f+M15c: LightIntensityCalc на скалярном массиве (порог луча 0.0001, pointAdditive=false захардкожен); протокол декоратора behavior-tree init/resume таблицами dec_init/dec_succ/dec_fail — `wiki/m09f-scalar-intensity.md`, `wiki/m15c-decorator-protocol.md`.

Остатки (отложено): zstd-сжатие сетевых пакетов, сокеты; CRC чанков PNG при чтенииport не сверяется (оригинал — через libpng); parallel в BT досрочный выход при пороге не портирован (статусы совпадают).


## Этап E10 (коммиты)

- M07f+M15d: проверка CRC критических чанков PNG при чтении (ancillary пропускаются — мягче libpng, задокументировано); досрочный выход parallel behavior-tree при пороге succeed/fail — `wiki/m07f-m15d-crc-parallel.md`.

Остатки: zstd-сжатие пакетов, сокеты.


## Этапы E11–E12 (коммиты)

- E11 `cc2a047` M22f: compressed packet framing — zlib (не zstd: compressData/zlib-ng, StarNetPacketSocket.cpp:182-199), режимы Disabled/Enabled/Automatic(>64B), лимиты 64MiB/131072, in-memory PktSocket — `wiki/m22f-compressed-packets.md`.
- E12 M25a: TCP-обёртка поверх PktSocket на std.sys.Net (listen/connect/accept/send/recv_upto, pump recv->feed->drain), тест на std.sim.NetEnv — `wiki/m25a-tcp-transport.md`.

Остаток: настоящий zstd-кодек потокового пути P2P (StarZSTDCompression) отложен — нет zstd в Blood std; неблокирующий Poll-цикл сокета — по мере надобности.

- E13 `M25b`: zstd frame decoder subset (Raw/RLE блоки, magic/FHD/FCS, без compressed-блоков и без проверки xxhash) — `wiki/m25b-zstd-subset.md`. Полный zstd (FSE/Huffman compressed blocks + CompressionStream) отложен на этапе M25b; в E215/M25e адаптер на std.compress.zstd уже проверен, consumers подключаются отдельно.

- E14 `M25c`: xxhash64 целиком, проверка zstd content-checksum в декодере, `zstd_compress` (Raw-блоки, single-segment, FCS, опц. checksum) — `wiki/m25c-xxhash-zstd-encode.md`. Compressed-блоки типа 2 и zstd-сжатие по-прежнему отложены.

- E15 `M25d`: неблокирующий Poll-цикл на std.sys.Poll (wait_readable, poll_pump, set_nonblocking, accept_nonblocking), тест на sim — `wiki/m25d-tcp-poll.md`.

- E16 `M08b`: SAT/directional SAT, convexHull (monotone chain), Rect containsEpsilon — `wiki/m08b-sat-hull.md`.

- E17 `M12b`: Matrix3 rotate/translate/scale (global), orthogonalize (Gram-Schmidt), trace, eq/scalar ops — `wiki/m12b-mat3-ops.md`.

- E18 `M06i`: FormattedJson whitespace-style detection on insert (detectWhitespace + styled set/prepend/array insert/append) — `wiki/m06i-formatted-json-ws.md`.

- E19 `M08c`: Rect subtract (полосы left/right/bottom/top, quirk с x-диапазоном вычитаемого) — `wiki/m08c-rect-subtract.md`.

- E20 `M14b`: MovementController tickMaster pure core (surface-carry, substeps, sticky/bounce/axis-cancel, passive forces, rest, friction) — `wiki/m14b-tickmaster.md`.

- E21 `M06j`: FormattedJson insertBefore/insertAfter (key-anchored styled insert) — `wiki/m06j-formatted-json-insertkey.md`.

- E22 `M08d`: wrap-splitrect по границе мира (TileSectorArray::splitRect, i64+f64) — `wiki/m08d-wrap-split.md`.

- E23 `M07g`: Color fused byte HSV variants (bytesToHsv/hsvToBytes/hueShiftVec4B/shiftSaturationVec4B/scaleValueVec4B) — `wiki/m07g-color-fused.md`.

- E24 `M06k`: VersionedJson core (бинарный/JSON/файловый форматы SBVJ01 + subVersioning) — `wiki/m06k-versioned-json.md`.

- E25 `M06l`: VersioningDatabase core (реестр версий, парсинг имён скриптов, update-цикл с инжектируемыми исходами) — `wiki/m06l-versioning-db.md`.

- E26 `M22g`: NetElement interpolation (float-family data points + group blank sweep) — `wiki/m22g-net-interpolation.md`.

- E27 `M14c`: Actor jump profile + jump state (start/hold, sustain timers, suppression) — `wiki/m14c-actor-jump.md`.

- E28 `M14d`: Actor movement parameters + modifiers (Maybe merge, JSON, combine) — `wiki/m14d-actor-params.md`.

- E29 `M14e`: Actor params/jump-profile/modifiers DS serialization (Maybe form, groundMovement omitted like original) — `wiki/m14e-actor-params-ds.md`.

- E30 `M08e`: fixInsideOutPoly (orientation fix on JSON poly load, wired into M14d) — `wiki/m08e-fix-inside-out.md`.

- E31 `M22h`: NetElement delayed basic fields (Int/UInt pending machine, Size NPos mapping, Event counters) — `wiki/m22h-delayed-fields.md`.
- E32 M07h image scaling (scaledSize, scaleNearest incl. cropped window, bilinearPixel/scaleBilinear, bicubicPixel/scaleBicubic ipart+0..+3 4x4 cubic4 + [0,255] clamp, scaledCropFits; Vec4F-to-Vec4B truncation semantics; nearest raw byte/fdata copy) — done, closed out by E199 (wiki/m07h-image-scaling.md).
- E33 M07i image processing (ImgOp tagged ops: hue/sat/brightness via M07g, fade/scanlines linear tables, setcolor, replace, alpha mask, blend mult/screen, multiply, border/outline, scale/crop/flip, string parse/print incl. fast replace, refs, palette-swap directives, optimized list fast paths) — done (wiki/m07i-image-processing.md).

- E34 M14f: Actor fly/ambulation/facing/anchor branch (StarActorMovementController.cpp:698-993) — wiki/m14f-actor-fly-ambulate.md

- E35 M17d: itemConfig builder step (injected Lua outcome) + recipe default duration — wiki/m17d-builder-duration.md

- E36 M07j: colorDirectivesFromConfig JSON-array (strings + palette-swap objects) — wiki/m07j-color-directives-config.md

- E37 M07k: 3bpp entry conversion (RGB24/BGR24 -> RGBA32/BGRA32 at processImageOperation entry) — wiki/m07k-3bpp-entry.md

- E38 M17e: descriptor versioned diskStore/loadStore ("Item" via M06k/M06l) — wiki/m17e-desc-versioned-store.md

- E39 M06m: FormattedJson tail (typeName/toFormattedDouble/toFormattedInt/printJson) — wiki/m06m-formatted-json-tail.md

- E40 M07l: border semi-transparent exactness (linear-mix + outline alpha shaping) — wiki/m07l-border-semi-transparent.md

- E41 M07m: replace-blend chain + blend bounding box (processReplaceBlendChain) — wiki/m07m-replace-blend-chain.md

- E42 M07n: RecentColors 256-entry memo for hue/saturation/brightness — wiki/m07n-recent-colors.md

- E43 M14g: PathController-following states/velocities (tickMaster path branch) — wiki/m14g-path-following.md

- E44 M12c: Matrix3 tail (add/sub, vec3, row/col accessors; invert() bug documented) — wiki/m12c-mat3-tail.md

- E45 M23b: Configuration path variants (StarConfigDoc + JsonPath get/set/erase) — wiki/m23b-config-path.md

- E46 M02c: toPolar/toCartesian vec2d (reflection quirk preserved) — wiki/m02c-polar.md

- E48 M19c: LuaKV keyed tables + JSON container converters (__nils/__newindex/__typehint, interpretAsList) — wiki/m19c-lua-json-containers.md

- E49 M24c: logf fmt subset (StarFormat strf + Logger::logf) — wiki/m24c-logf-fmt.md

- E50 M21c: FlowLayout alignment modes (documented extension; original has none) — wiki/m21c-flow-alignment.md

- E51 M20c: WirePane swing / WireConnector (nearest-node pick, arm/connect/mismatch/protected, disconnect) — wiki/m20c-wire-swing.md

- E52 M18b: StatusController core (persistent categories over StatCollection groups, ephemeral refresh/blocking/tick, stepped history, diskStore/Load) - wiki/m18b-status-controller.md

- E53 M17f: item instantiation pipeline (tryCreateItem unwrap/merge/builder/dispatch/setCount, perfectlygenericitem fallback, rebuild injection) + descriptor cache key - wiki/m17f-item-instantiation.md

- E54 M17g: asset scan (addItemSet table/duplicates, scanRecipes skip-broken, addObjectDropItem, addBlueprints synthetic, addCodexes synthetic) - wiki/m17g-asset-scan.md

- E55 M17h: item aging (ageItem + agingScripts relativization) + applyAugment as injected Lua outcomes - wiki/m17h-aging-augment.md
- E56 M08b: line_intersection epsilon semantics via M01b mc_near_zero/near_equal (stale M08 deferred note closed) - wiki/m08b-line-epsilon.md
- E57 M23c: Configuration document key variants (get/getDefault/set/printConfiguration over StarConfigDoc) - wiki/m23c-config-doc-keys.md
- E58 M04c: Maybe functor tail (apply=map, sequence=bind, exec) for f64/i64/str specializations - wiki/m04c-maybe-functors.md
- E59 M04d: StarAlgorithm function-as-value tail (fold/filtered/eraseWhere/transform/zipWith/compose/sortByComputedValue) - wiki/m04d-algorithm-tail.md
- E60 M13d: M13b f32 Perlin wrappers delegate to true all-f32 PerlinF (M13c) instead of f64 round-trip - wiki/m13d-perlinf-delegation.md
- E61 M22i: NetElementMap interpolation pending queue (addPending/tick/enable/disable/readDelta-interp/store) - wiki/m22i-nem-pending-queue.md
- E62 M16c: StatModifier groups in StatSet (IdMap ids, add/set/remove/clear/setAll, two-phase compute) - wiki/m16c-stat-modifier-groups.md
- E63 M22j: NetElementSignal subset (versioned signal queue, interp pending/flush, receive) - wiki/m22j-netelement-signal.md
- E64 M22k: NetElementGroup static ordered group + NetElementSyncGroup wrapper (coded/indexed deltas, recent-changes needLoad/needStore outcomes) - wiki/m22k-netelement-group.md
- E65 M22l: NetElementTop wrapper (writeNetState/readNetState version counter over NetSync) - wiki/m22l-netelement-top.md
- E66 M22m: NetElementOverride subset (injected store/load/delta hooks over NetGroup) - wiki/m22m-netelement-override.md
- E67 M22n: NetElementFloating f64 (fixed-point VLQ, delayed interp points, step/linear interpolate) - wiki/m22n-netfloating.md
- E68 M22o: NetElementMapWrapper tail (initNetVersion/insert/take/reset/pullUpdated, compat gates) - wiki/m22o-netmap-tail.md
- E69 M22p: NetCompatibilityRules (protocol 21, admin flag, version-only equality, allows gate) - wiki/m22p-netcompat.md
- E70 M19d: LuaCallbacks registry model (copy/remove/merge semantics, setCallbacks guard) - wiki/m19d-lua-callbacks.md
- E71 M24d: RpcPromise model (pending/fulfilled/failed/chained states, keeper once-only ops, wrap, autofail destroy) - wiki/m24d-rpcpromise.md
- E72 M24e: JsonRpc model (request/response/fail containers, pending keepers, fail fulfills with {}) - wiki/m24e-jsonrpc.md
- E73 M06n: versioning Lua callback loadVersionedJson (storage-prefix guard, injected read, update chain) - wiki/m06n-versioning-lua-load.md
- E74 M18c: StatusController tail (tickMaster liquid/env/weather injected branches, parentDirectives append, statusProperties compat<=1, UniqueEffectMetadata base 0.01, EffectAnimator v19 gate) - wiki/m18c-status-tail.md
- E75 M19e: LuaContext path ops (getPath/containsPath/setPath over LuaKV tables, invokePath function guard) - wiki/m19e-lua-context-paths.md
- E76 M20d: AnimatedPartSet core (ctor/update/finish/freshen/transforms) + NetworkedAnimator state facade (setState/net load-store/mergeIncludes) - wiki/m20d-animated-part-set.md
- E77 M15d: PathController (findPath/move/validateEdge over the E47 A* search) - wiki/m15d-path-controller.md
- E78 M20b: WorldStorage sector loading core (wiki/m20b-world-storage.md) — geometry over WsSector, xxh32 seed 0 per extern/xxhash.h, chunk DB + entity/tile/unique/metadata codecs, ws_load_to/gen_to/activate/tick/sync/unload cycle, unique index; BTree IO, ServerTile codec and generator facade deferred (injected outcomes).
- E79 M20e: ServerTile codec (wiki/m20e-servertile-codec.md) — field-order write/read (ser. v418, gate 416..418), collision combine, zlib sector container; NetTile/RenderTile wire ops deferred.
- E80 M20f: NetTile + RenderTile wire codecs (wiki/m20f-net-render-tile.md) — sentinel-shortened NetTile (EmptyMaterialId/NoModId u16be 0, VLQ dungeon), fixed 20-byte RenderTile.
- E81 M20g: TileDamage family (wiki/m20g-tile-damage.md) — TileDamage/Parameters/Status wires + lifecycle, harmonic sum; tileAreaBrush, JSON ctor and EntityTileDamageStatus deferred.
- E82 M20h: tileAreaBrush + EntityTileDamageStatus (wiki/m20h-brush-entity-damage.md) — brush circle/square selection + tie-sorted order, entity status over NegFloat base 0.001.
- E83 M20i: ClientTile + PredictedTile (wiki/m20i-client-predicted-tile.md) — runtime tile state, apply template (variant passthrough quirk), liquid merge.
- E84 M20g2: TileDamageParameters JSON ctor/toJson (wiki/m20g2-tiledamage-json.md) — damageFactors by name, defaults, overrides, harvestLevel/requiredHarvestLevel asymmetry preserved.
- E85 M12d: bug-compatible sequential Matrix3::invert (wiki/m12d-sequential-invert.md) — mat3_invert_orig_seq reproduces hpp:246-254 overwrite order; correct mat3_invert kept.
- E86 M17i: itemShared seed-from-built-parameters (wiki/m17i-itemshared-seed.md) — cache key seed replaced by built params optUInt("seed") per cpp:238; M17f deferred note closed.
- E87 M20j: removeNodeConnection removes ALL occurrences (wiki/m20j-wire-remove-all.md) — List::remove semantics (StarList.hpp:543-555) wired into wire_do_load; M20b multi-occurrence note closed.
- E88 M20k: faithful tile-sector container (wiki/m20k-tile-sector-container.md) — writeTileSector order (gen, version, 1024 ServerTiles, zlib) as ws_tile_write_tiles/ws_tile_read_tiles; byte-parity with stv_sector_write at 418.
- E89 M12e: operator<< stream output (wiki/m12e-stream-output.md) — Matrix3 rows + Vector (x, y) forms over ostream_g6 (%g-like, 6 sig digits, exp in [-4,6)); M12c stream-format note closed.
- E90 M04e: Maybe operator</hash/ostream (wiki/m04e-maybe-compare-hash-stream.md) — Nothing<Just ordering, hash=0/hasher(contents) injected, Just (v)/Nothing stream forms; M04c deferred note closed.
- E91 M17j: outputRarity + guiFilterString (wiki/m17j-output-rarity.md) — Rarity enum from cpp:374-377/563-574, ItemDataE.rarity/description, Recipe.output_rarity/gui_filter; M17b outputRarity note closed.
- E92 M07o: Color operator<< (wiki/m07o-color-stream-output.md) — (r, g, b, a) via toRgbaF + ostream_g6; M07a stream note closed (fused byte HSV already E23/M07g).
- E93 M09e: cell()/cellAtIndex() API (wiki/m09e-cell-index-api.md) — LightArrayC/S column-major cell access with bounds-checked None/false; M09 deferred note closed.
- E94 M04f: comparator sorts (wiki/m04f-comparator-sorts.md) - sort/stableSort/sorted/stableSorted by injected less fn for i64/f64/str; upstream stableSorted-comp bug NOT replicated (documented).
- E95 M22q: chat types + packets (wiki/m22q-chat-packets.md) - MessageContext/ChatReceivedMessage wire+JSON, ChatSend/ChatReceive packets, version>=5 data gate; M22c chat-packet deferred note partially closed.
- E96 M22r: simple scalar packets (wiki/m22r-simple-packets.md) - ConnectFailure/WorldStop/WorldLayout/CentralStructure/WorldParams/Environment/WorldClientState/FindUniqueEntity/RequestDrop/SetDungeonGravity/Breathable/SetPlayerStart/FindUniqueEntityResponse wire codecs; M22c deferred packet list shrinking.
- E97 M22s: more scalar packets (wiki/m22s-more-scalar-packets.md) - ClientDisconnectRequest/WorldStartAcknowledge trashes, ClientContextUpdate, SpawnEntity, EntityDestroy, CollectLiquid (Vec2I container); PlayerWarp/FlyShip deferred (MVariant).
- E98 M22t: tile/entity update packets (wiki/m22t-tile-packets.md) - TileUpdate/TileArrayUpdate/TileLiquidUpdate/TileDamageUpdate, UpdateTileProtection, EntityCreate, EntityUpdateSet wire codecs (VlqI-vs-i32be position encodings preserved).
- E99 M22u: tile modification + wire packets (wiki/m22u-tile-mod-wire-packets.md) - TileModificationFailure/ModifyTileList/ReplaceTileList/DamageTileGroup, ConnectWire/DisconnectAllWires; TileModification MVariant + WireConnection/WireNode wire types.
- E100 M22v: interact/damage packets (wiki/m22v-interact-damage-packets.md) - EntityInteract(Result), HitRequest, DamageRequest/Notification (+Remote wrappers, DamageRequest/Notification wire), GiveItem (ItemDescriptor wire), EntityMessage(Response) (Variant/Either); UpdateWorldProperties deferred (map container).
- E101 M22w: warp/connect packets (wiki/m22w-warp-connect-packets.md) - ConnectSuccess (CelestialBaseInformation, enforceCoordRange off-wire), PlanetTypeUpdate (CelestialCoordinate), PlayerWarp/PlayerWarpResult (WarpAction/WorldId/SpawnTarget MVariants), FlyShip (SystemLocation MVariant, settings ver>=3 gate), UpdateWorldProperties (map container); CelestialResponse/Request + ClientConnect deferred (large payloads).
- E102 M22x: system packets (wiki/m22x-system-packets.md) - SystemWorldStart/Update, SystemObject/Ship create/destroy, SystemObjectSpawn, UpdateWorldTemplate, ClientCustomWorld request/create, ClientSubWorld request/reject, NotifyWorldLoad, LogMapUpdate, UniverseMessage, WorldPermissions; Celestial*/ClientConnect/WorldStart deferred (large payloads).
- E103 M22y: celestial + connect packets (wiki/m22y-celestial-connect-packets.md) - CelestialRequest/Response Either wires with CelestialChunk/Planet/SystemObjects (ByteArray parameters), ClientConnect (WorldChunks + ShipUpgrades, legacy Json gate), ClientCustomWorldResponse; WorldStart + ClientSubWorldPackets framing remain.
- E104 M22z: WorldStart + ClientSubWorldPackets (wiki/m22z-worldstart-subworld-packets.md) - WorldStart composite (permissions ver>=20 gate), subworld nested packet framing (u16be+u32be count+type+payload registry); ALL StarNetPackets.hpp packet structs now ported.
- E105 M04g: StarAlgorithm FinallyGuard + iterator adapters (wiki/m04g-algorithm-finally-iterators.md) - explicit scope-exit guard model, FunctionOutput/Input iterator semantics, ReverseWrapper, take<T>; metaprogramming block (tuple/IndexSequence/FunctionTraits) remains deferred.
- E106 M07p: PNG write float-format conversion (wiki/m07p-png-float-write-format.md) - png_write pf_out per StarImage.cpp:610-622 (BGRA32/RGBA_F->RGBA32 else RGB24); pf4/pf5 note closed (no dedicated scaling buffer in original).
- E107 M20e: NetworkedAnimator setupNetStates registration model (wiki/m20e-networked-animator-net-descriptors.md) - ordered NaDesc list per StarNetworkedAnimator.cpp:1411-1505 (interp/fixed-base/compat-v10/burst ignore flags) over E76 facade.
- E108 M04h: StarAlgorithm metaprogramming runtime equivalents (wiki/m04h-algorithm-metaprogramming.md) - GenIndexSequence/subTuple/trimTuple/unpackVariadic/tupleCall-Apply over Vec (hpp:483-656); FunctionTraits documented deferred.
- E109 M04i: Maybe move/take/converting tail (wiki/m04i-maybe-move-take-convert.md) - move ctor resets src, take, converting ctor i64<->f64 (StarMaybe.hpp:133-151,305-338); operator</hash already E90.
- E110 M21d: GuiReader registry + pane handlers (wiki/m21d-guireader-registry.md) - 25 widget types (WidgetParser defaults + GuiReader), construct dispatch validation, title/panefeature/background config (StarGuiReader.cpp:7-86).
- E111 M18d: StatusController script lifecycle model (wiki/m18d-statuscontroller-script-lifecycle.md) - callback sets + tick/message ordering + onExpire (StarStatusController.cpp:413-441,524-530,616-621,780,792-834); Lua body = injected outcomes.
- E112 M19f: LuaEngine limit/config model (wiki/m19f-lua-engine-limits.md) - instruction/recursion/profiling policy layer (StarLua.hpp:472-527); Lua execution itself stays injected-outcome.
- E113 M21e: WidgetParser handler config model (wiki/m21e-widgetparser-handlers.md) - button/image/label/textbox/slider/progress/layout/canvas configs + common rect/size/pos + anchor maps + callback suffix rules (StarWidgetParsing.cpp:123-837).
- E114 M21f: WidgetParser remaining handlers (wiki/m21f-widgetparser-remaining-handlers.md) - radioGroup/portrait/list/tabSet/stack/scrollArea configs + PortraitModeNames (StarWidgetParsing.cpp:292-791).
- E115 M02e: Vector 3D angle helpers (wiki/m02e-vector-3d-angle-helpers.md) - theta/psi/eulers/fromAngles/angle/nedToEnu over normalized() (StarVector.hpp:725-818); undefined norm() documented, product-of-magnitudes angle() preserved.
- E116 M24e: Logger tail (wiki/m24e-logger-tail.md) - removeSink, level shorthands debug/info/warn/error, SpatialLogger caps (StarLogging.hpp:59-171, StarLogging.cpp:45-93); stale fly-branch note corrected (E34).
- E117 M19g: LuaThread/LuaUserData model (wiki/m19g-luathread-userdata-model.md) - threadStatus derivation, resumeThread outcome shapes, pushFunction guard, userdata type-tag is/get (StarLua.hpp:235-264, 1774-1797, 2019-2189; StarLua.cpp:517-540); LuaContext path ops already in M19e.
- E118 M19h: LuaMethods registry model (wiki/m19h-luamethods-registry-model.md) - insert-or-throw registerMethod, metatable field order, ud-type registry no-op (StarLua.hpp:289-301, 1813-1829, 2052-2095).
- E119 M19i: LuaTable ops model (wiki/m19i-luatable-ops-model.md) - get/set/contains/remove/length/raw/iterate/metatable over LuaKV (StarLua.hpp:177-225, 1709-1766; StarLua.cpp:802-916); __newindex redirect documented as divergence; stale deferred notes (V2/Maybe/Algorithm) corrected.
- E120 M19j: LuaValue print + refs (wiki/m19j-luavalue-print-refs.md) - operator<< branches, LuaReference tie-eq, LuaString view eq, FromFunctionReturn shapes (StarLua.cpp:8-38; StarLua.hpp:1142-1210, 1618-1706).
- E121 M19k: LuaConverter wrapper rules (wiki/m19k-luaconverter-rules.md) - bool never-fails, Maybe<T> Nil/fail shapes, container/map fail-on-any (StarLua.hpp:753-765, 951-1053); scalar rules already in M19.
- E122 M19l: Json converter wrappers + jcont (wiki/m19l-json-converter-jcont.md) - asInteger, Json/Object/Array to-rules, jarray/jobject create+retag, jcontRemove/Size/Resize (StarLua.cpp:137-207, 1351-1579); container cores already in E48.
- E123 M19m: LuaEngine create-factory model (wiki/m19m-luaengine-create-factory.md) - createString nullterm modes, createTable/ArrayTable 1-based, createContext shallow-copy + loadstring, GC tune/memory arithmetic (StarLua.cpp:482-594; StarLua.hpp:549-585).
- E124 M19n: Lua profile/compile/loadstring model (wiki/m19n-lua-profile-compile.md) - LuaProfileEntry + call dedupe, NullEnforcer counter, compile empty-name rule, loadstring naming, eval expr/statement mode (StarLua.hpp:416-466; StarLua.cpp:130-135, 423-473, 554-557, 982-1010).
- E125 M19o: LuaVariadic/LuaTupleReturn values (wiki/m19o-lua-variadic-tuple.md) - luaUnpack, luaTie, tuple ctor value+tags, toWrappedReturn identity (StarLua.hpp:54-98, 1201-1210); consumption side in E120.
- E126 M04j: StarLexicalCast model (wiki/m04j-lexical-cast.md) - bool strncmp-prefix quirks (empty reads true), error text, whole-token numeric casts (StarLexicalCast.hpp:16-65; .cpp:5-34).
- E127 M04k: StarSha256 port (wiki/m04k-sha256.md) - full SHA-256 (K table decimal literals, wrap u32), Sha256Hasher re-init-after-compute, one-shot digests (StarSha256.hpp:8-39; .cpp:18-258).
- E128 M04l: OrderedMap + LruCache model (wiki/m04l-orderedmap-lru.md) - order-list map (insert/set/merge/toBack/splice, pairs() bugcompat) + LRU clamp/trim-before-lookup (StarOrderedMap.hpp:9-646; StarLruCache.hpp:62-144).
- E129 M04m: StarStaticRandom (u64 path) + WeightedPool (wiki/m04m-static-random-weighted-pool.md) - XXH64-seeded staticRandomDouble, add-skip-nonpositive, cumulative select, selectUniques ++seed (StarStaticRandom.hpp:19-93; StarWeightedPool.hpp:54-191).
- E130 M04n: TtlCache model (wiki/m04n-ttl-cache.md) - stamp+smear jitter, ptr/get restamp rules, cleanup strict->ttl with refreshFilter (StarTtlCache.hpp:79-198; over E128 LRU).
- E131 M04o: ParametricTable/ParametricFunction f64 model (wiki/m04o-parametric-function.md) - sorted pairs + duplicate reject, upper_bound addPoint, lower_bound get, bug-compatible inverted invert() guard, HalfStep/Linear/Cubic dispatch over M03b helpers (StarParametricFunction.hpp:11-283; StarInterpolation.hpp:9-19,87-111).
- E132 M04p: Either model i64/i64 (wiki/m04p-either-model.md) - default Left, tag checks, set/assign, checked/maybe/ptr accessors as Option (StarEither.hpp:27-241).
- E133 M04q: Spline CSplineF model (wiki/m04q-spline.md) - de Casteljau pointAt, hodograph tangent, subdivided length incl begin-offset quirk, arcLenPara bisection (StarSpline.hpp:28-164).
- E134 M04r: BiMap model str<->i64 (wiki/m04r-bimap.md) - dual-map insert/add/overwrite, remove/take both sides, asymmetric operator== (StarBiMap.hpp:15-417).
- E135 M04s: StrongTypedef builtin model (wiki/m04s-strong-typedef.md) - explicit-from/implicit-to wrapper + wrapping comparisons (StarStrongTypedef.hpp:9-103).
- E136 M04t: Time conversions + Clock/Timer model (wiki/m04t-time-clock-timer.md) - rounded tick conversions, injected-monotonic Clock, negative-set Timer, printDuration (StarTime.hpp:10-107; StarTime.cpp:27-224).
- E137/M04u StringView model (StrView over owned bytes; ASCII case fold; findNextBoundary two-phase transcription): done, gate 200/200.
- E138/M04v RefPtr/RefCounter model (handle + counter store; reset/addRef semantics; is/as over a linear kind chain): done, gate 201/201.
- E139/M04w SpatialHash2D model (str keys, i64 values, RectD rects, explicit sector map with dedup query): done, gate 202/202.
- E140/M04x Variant/MVariant model (i64/str/f64 payloads, invalid=255, empty MVariant, operator<(T) quirk preserved): done, gate 203/203.
- E141/M04y FlatHashTable/Map/Set model (Robin Hood probing, backward-shift erase, growth at 0.7 fill, xxHash64 keys): done, gate 204/204.
- E142/M04z BlockAllocator model (block pool + freelist, family Data per type tag, empty-block eviction, multi fallback): done, gate 205/205.
- E143/M04aa SmallVector/StaticVector models (stack/heap capacity growth max(old*2,need), StaticVectorSizeException as ok=false, resize message quirk m_size+size): done, gate 206/206.
- E144/M04ab MultiArray model (row-major storageIndex, resize/copy overlap via subCopy, checked at/set as Option/flag, setResize growth, print): done, gate 207/207.
- E145/M04ac OrderedSet/OrderedHashSet model (insert/add/back/front moves, replace, take/remove ends as Option/flag, sort, intersection in argument order, bug-compatible addFront append): done, gate 208/208.
- E146/M04ad AtomicSharedPtr model (RCU load/store/weak over the RefPtr store, move nulls source, copy-assign double addRef): done, gate 209/209.
- E147/M04ae Listener/TrackerListener/ListenerGroup model (weak set, trigger filters expired, pullTriggered exchange): done, gate 210/210.
- E148/M04af ObserverStream model (step-stamped deque, sliding history trim, query since step; limit-0 formula transcribed bug-compatibly): done, gate 211/211.
- E149/M04ag ShellParser model (explicit cursor, backslash escapes, \uXXXX with surrogate pairing, trailing-space empty-token quirk): done, gate 212/212. See wiki/m04ag-shellparser.md.
- E150/M04ah StarCasting helpers (convert PointerConvertException messages, rconvert flag, asWeak identity; is/as already in E138): done, gate 213/213. See wiki/m04ah-casting.md.
- E151/M04ai PathEmbed + SecureRandom + Memory tail (embedEscapeText, base64url embed prefixes zlib/zstd, gzip-unsupported code, injected secure pool, allocator table): done, gate 214/214. See wiki/m04ai-pathembed-securerandom-memory.md.
- E152/M04aj RandomSource tail + global Random (randf/randd ranges, randb parity, randBytes, addEntropy, Box-Muller, stochasticRound, injected global seed): done, gate 215/215. See wiki/m04aj-randomsource-tail.md.
- E153/M04ak RandomPoint + OutputProxy + LockFile (sector point generation over rs_*, outputAny fallback text, injected-clock lock retries): done, gate 216/216. See wiki/m04ak-randompoint-outputproxy-lockfile.md.
- E154/M04al MultiArrayInterpolator + MultiTable (f64 array, generic interp2/4 recursion, piecewise descending-offset sort, uneven-range MultiTable dispatch): done, gate 217/217. See wiki/m04al-multiarray-interpolator-multitable.md.
- E155/M04am SignalHandler + MiniDump + Curve25519 + UTF16 + Version (handler state model, SEH message/classification text, clamped-secret step, UTF-16 conversions, generated version strings): done, gate 218/218. See wiki/m04am-signalhandler-minidump-curve25519-utf16-version.md.
- E156/M04an Font + DynamicLib + IODeviceCallbacks + Udp + HttpClient (FreeType facade state, dlopen outcome model, ogg callback arithmetic, UDP outcome classes, HTTP dispatch/error mapping): done, gate 219/219. See wiki/m04an-font-dynlib-iocallbacks-udp-http.md.
- E157/M04ao IODevice + InputEvent (base IO device defaults, key/mouse/controller enum names, KeyMod bits, flat event structs): done, gate 220/220. See wiki/m04ao-iodevice-inputevent.md.
- E158/M04ap DataStreamDevices + WorkerPool (function/IODevice/buffer/external streams, pool queue/handle/promise outcome model): done, gate 221/221. See wiki/m04ap-datastreamdevices-workerpool.md.
- E159/M04aq NetImpl + UtilityLuaBindings (socket error/address glue model, formatLua, static-random hashing, callback registry names, embed entry points): done, gate 222/222. See wiki/m04aq-netimpl-utilityluabindings.md.
- E160/M04ar Pythonic (any/all, slice, range iterator, enumerate, zip over i64 Vecs): done, gate 223/223. See wiki/m04ar-pythonic.md.
- E161/M04as Buffer + ExternalBuffer (Buffer/ExternalBuffer IODevice semantics, End-seek size-pos formula, doRead/doWrite errors, clone/move): done, gate 224/224. See wiki/m04as-buffer-externalbuffer.md.
- E162/M04at TickRateMonitor + Socket (window decay monitor, approacher incl. reset no-op quirk, socket lifecycle/poll with tv_sec bug, injected OS outcomes): done, gate 225/225. See wiki/m04at-tickrate-socket.md.
- E163/M04au SectorArray2D (sparse sector grid, column-major sectors, eval/evalColumns/evalColumnsParallel incl. always-true parallel quirk): done, gate 226/226. See wiki/m04au-sectorarray2d.md.
- E164/M04av File (path algebra win+unix, Filem IODevice ops, backup sequence, temporary names, injected OS outcomes): done, gate 227/227. See wiki/m04av-file.md.
- E165/M04aw RpcPromise + OptionParser (rpcp_* shared-store promise/keeper/AutoFail/wrap, optp_* command-line parser + help): done, gate 228/228. See wiki/m04aw-rpcpromise-optionparser.md.
- E166/M04ax Mixer + AudioInstance (mixr_* ramps/groups/effects/clock helpers, mixi_* instance state; Audio resample + LowPass/Echo bodies deferred): done, gate 229/229. See wiki/m04ax-mixer.md.
- E167/M04ay BTreeMixin + BTreeDatabase policies (bt_leaf_find/bt_index_find binary searches, dataSize/leafSize/maxIndexPointers/shift/split policies, two-level value tree insert/find/remove/range/counters; block IO/LRU/commit/join state machine deferred): done, gate 230/230. See wiki/m04ay-btree.md.
- E168/M04az WorldGeometry tail (splitLine/splitPoly/splitXRegion method shapes, rect/poly/line/circle queries with original local-frame clip area, lerp/index helpers, makePositive transcription; Configuration JSON wrapper documented-deferred): done, gate 231/231. See wiki/m04az-worldgeometry-tail.md.
- E169/M04ba StarThread value model (Thread/ThreadFunction lifecycle + exception-log lines, sleepPrecise two-loop plan with injected clock, Mutex/RecursiveMutex/MLocker counters, ConditionVariable wake counts, ReadersWriterMutex + Read/WriteLocker counters, SpinLock flag; OS thread/wait bodies deferred; E168 wiki Configuration line corrected): done, gate 232/232. See wiki/m04ba-starthread.md.
- E170/M04bb Directives string layer + AssetPath + AssetSource value models (entry spans, group bool-bug, split/join quirks incl. filename substr length bug, memory/directory/packed sources with verbatim errors; image ops + packed on-disk index deferred): done, gate 233/233. See wiki/m04bb-directives-assetpath-assetsource.md.
- E171/M04bc Assets registry + FramesSpecification models (registration-order descriptor overwrite, patch/patchlist classification, digest, scan variants, frameList/frameGrid/aliases/best-frames walk; live loading deferred): done, gate 234/234. See wiki/m04bc-assets-registry-frames.md.
- E172/M04bd StarSet (Set/HashSet SetMixin over i64) + StarPeriodic (Periodic/RatePeriodic) value models (sorted set + hash set surface with empty-set error strings, tick counter semantics, recursive amount consumption with injected draws; RootBase/VersionOptionParser documented-deferred): done, gate 235/235. See wiki/m04bd-set-periodic.md.
- E173/M04be StarByteArray + StarEncode exact models (capacity growth max(2*cap,need,8), sub() end-as-length quirk, hex/base64 capped codecs; PLHasher hash deferred): done, gate 236/236. See wiki/m04be-bytearray-encode.md.
- E174/M04bf CelestialCoordinate full model (string ctor wrapped range errors incl. 3-part failure, id/filename, hierarchy, distance x/y only, JSON forms; over E101 CelCoord wire): done, gate 237/237. See wiki/m04bf-celestial-coordinate.md.
- E175/M04bg PeriodicFunction exact + StarHash + StarIterator models (pfx_* single-step update, hash_combine/PLHasher oracles closing E173 deferral, sit/smit/smapit/smitmap index cursors with verbatim texts): done, gate 238/238. See wiki/m04bg-periodicfunction-hash-iterator.md.
- E176/M04bh StarText + StarBytes + MapMixin models (escape-code strip/processText, byte-order swap, sorted map_* surface with verbatim MapException texts): done, gate 239/239. See wiki/m04bh-text-bytes-map.md.
- E177/M04bi ListMixin exact + StarArray models (lst_* ends/remove-all/upper-bound/random-access/front surface with verbatim OutOfRange texts, list hasher oracle; arr_* filled/copy/toSize/lexicographic): done, gate 240/240. See wiki/m04bi-list-array.md.
- E178/M04bj Line2D exact model (ln2_* full StarLine.hpp surface incl. exact intersection/coincidental branch, rotation/flips, hash fold; M08 line_* retained): done, gate 241/241. See wiki/m04bj-line.md.
- E179/M04bk StarAStar Search generic model (ast_* transcription of Start/explore/reconstructPath incl. first-visit skip, earlyExploration and returnBestIfFailed; M15c pf_find_path retained): done, gate 242/242. See wiki/m04bk-astar-search.md.
- E180/M04bl StarJsonPath exact model (jpath_* stepper parsePointer/parseQueryPath with verbatim texts, pathGet/pathFind, pathApply leaf/recursion, set/remove/add; M06e jp_* retained): done, gate 243/243. See wiki/m04bl-jsonpath.md.
- E181/M04bm StarHostAddress + StarLexicalCast models (hal_* address/lookup-with-port/format/hash with injected DNS outcome, lex_* exact token casts incl. bool strncmp prefix quirk): done, gate 244/244. See wiki/m04bm-hostaddress.md.
- E182/M04bn FlatHashMap + FlatHashSet surfaces (fhmap_*/fhset_* over E141 fh_* table: at verbatim text, operator[] default-insert, equal_range, erase 0/1, range insert, assign-from/init, hint-ignored insert, bucket-index iterators): done, gate 245/245. See wiki/m04bn-flathashmap-set.md.
- E183/M04bo StarSocket + StarTcp + StarUdp models (sk_* mode state machine with verbatim texts, injected accept/connect/recv/send outcomes, poll shaping, TcpServer/UdpServer surfaces over E160 outcomes): done, gate 246/246. See wiki/m04bo-socket-tcp-udp.md.
- E184/M04bp game types bundle (AiTypes StrSet AiState Json, ChatAction tagged Say/Portrait, LiquidLevel/LiquidStore take/update/netUpdate incl. unclamped return byte, InventoryTypes slot Variant + SelectedActionBarLocation + operator<< fallthrough bug): done, gate 247/247. See wiki/m04bp-game-types.md.
- E185/M04bq PlatformerAStarTypes + CollisionBlock exact type models (Node operator< + withVelocity, Action names, Parameters equality over M15c PFParams, CollisionSet bitmask kindBit=1<<(k+1), default/block sets, override mapping, nullBlock unit poly): done, gate 248/248. See wiki/m04bq-platformer-collision-types.md.
- E186/M04br WeatherTypes + EmoteProcessor + ItemRecipe + Codex models (WeatherType Json + ds codec parallax excluded from binary, HumanoidEmote names + shouty/bind-score detect, Recipe tie-equality/toJson/format over E35 SDesc, Codex ctor/toJson/page): done, gate 249/249. See wiki/m04br-weather-emote-recipe-codex.md.
- E187/M04bs StagehandDatabase + CodexDatabase + PlayerBlueprints + Rebuilder + WorldRenderData models (register/repeat/dup verbatim errors, merge-over-Null create, singular-blueprint known/new semantics, injected Lua-handler Rebuilder chain, clear() render state): done, gate 250/250. See wiki/m04bs-stagehand-codexdb-blueprints-rebuilder-render.md.
- E188/M04bt LightSource + EntitySplash + RenderCallback + MaterialTypes models (LightType names + ds codec 33B, splash Json/floor/doSplash gates, rcb sink translate loops incl. untranslated previews, material sentinels/predicates/hue): done, gate 251/251. See wiki/m04bt-lightsource-splash-rendercb-materialtypes.md.
- E189/M04bu ParticleDatabase + InterpolationTracker + MicroDungeonFactory models (kind/definition.variance config + dup/miss verbatim errors + lowercased lookup deviation documented, exact tracker update/clamp/lead, injected microdungeon generate scan): done, gate 252/252. See wiki/m04bu-partdb-interp-microdungeon.md.
- E190/M04bv DamageDatabase + TechDatabase + DanceDatabase models (case-insensitive kinds + case-sensitive elemental types, verbatim dup/undefined/unknown errors, TechType + relativeTo parse, Dance steps incl. preserved backArmRotation bug + assetmissing fallback): done, gate 253/253. See wiki/m04bv-dmgdb-techdb-dancedb.md.
- E191/M04bw StatusEffectDatabase + VehicleDatabase + PlayerCodexes models (unique-effect parse/toJson incl. dropped includeBack, vehicle registry + net/disk store shapes, codex learn/read + (read,title) sort): done, gate 254/254. See wiki/m04bw-seffdb-vehdb-pcodex.md.
- E192/M04bx RadioMessageDatabase + FallingBlocksAgent + PlayerTypes models (radio create/lookup + species-map upstream bug both loops → speciesMessage, chained-erase merger; falling injected-facade/random pass incl. visitLocation 2-cell oracle + returned extra-processing divergence; PlayerModeConfig defaults + ShipUpgrades apply max-vs-assign, no ds operators in cpp): done, gate 255/255. See wiki/m04bx-radio-falling-playertypes.md.
- E193/M04by StatisticsDatabase + PlayerTech + PlayerDeployment models (injected asset loads with verbatim dup/warn/throw texts, duplicate-achievement trigger append preserved; three-set tech state with enable/equip errors + slot map; deployment flags/storage/callbacks + injected Lua outcomes): done, gate 256/256. See wiki/m04by-stats-playertypes-tech-deployment.md.
- E194/M04bz EffectEmitter + UniverseSettings + Biome models (sorted-pair source sets, master-only error, injected source tick/factory/particles with Left flip + base velocity, activeSources json; flag actions parse/load + new-flag-only setFlag + pull/current/instance filtering; biome scalars + placeables with injected BiomeItemDistribution/SpawnProfile/Parallax raw Json): done, gate 257/257. See wiki/m04bz-effectemitter-universesettings-biome.md.
- E195/M04b0 IdMapWrapper + PatternedNameGenerator models (idmap cycleIncrement id range, full/duplicate error strings, sorted entries, equality ignoring nextId, DataStream map+min/max/nextId codec; namegen markov source builder, Star::slice/rot13/splitAny semantics, serie/alts/markov rule processing with injected random feed, profanity filter, 100-try generate loop): done, gate 258/258. See wiki/m04b0-idmap-namegenerator.md.
- E196/M04b1 OrderedMapWrapper + mapMerge/mapsEqual models (m_order list semantics over OmapM, operator[] default insert at back, insert/insertFront dup no-op, add/set/merge/overwrite, insert(pos,v) splice move, toBack/toFront, takeFirst/first shared empty error, verbatim get/take/keyOf/at/valueAt errors, stable sortByKey/sortByValue byte order, order-independent equality; upstream pairs()/take() UAF/first() message quirks documented): done, gate 259/259. See wiki/m04b1-orderedmap.md.
- E197/M04b2 Particle + typed ParticleConfig/ParticleDatabase + ParticleManager models (PartM 26 JSON fields + leniencies, enum lookups, update/destruction/collide/variance/DataStream codecs, typed creator/instance, injected ParticleManager update + light sources): done, gate 260/260. See wiki/m04b2-particle.md.
- E198/M13e Perlin parity (lowercase EnumMap type names, default vs JSON ctor incl. offset/gain + unconditional init, seeded config.set("seed") ctor, toJson key order + round-trip, get* Uninitialized errors, copy-assign reset): done, gate 261/261. See wiki/m13e-perlin-parity.md.
- E200/M04b3 ChatProcessor model (clients/nicks/channels insertion order, connect/disconnect notifications + Map errors, preserved renick bug, reset declared-only, channels create-on-join/leave, broadcast/message/whisper routing, // and /nick /w /w-inner-command parsing, scripted handler rules, injected RpcPromise completion + updatePromises, E95/M22q ChatRecvMsg reuse): done, gate 262/262. See wiki/m04b3-chatprocessor.md.
- E201/M04b4 SpawnTypeDatabase + SpawnParameters + SpawnType + SpawnProfile + WeightedPool<String> models (case-insensitive enum maps with case-sensitive area "all", strict Json get/typed-get/to* error texts, string weighted pool with ascending-index selectUniques, spawnTypeFromJson, SpawnProfile from/to Json + constructSpawnProfile with injected spawnGroups and per-group seed pre-increment, DB load with duplicate/seedMix presence/auto counter/wrapped errors): done, gate 263/263. See wiki/m04b4-spawntypedatabase.md.
- E202/M04b5 LiquidsDatabase + LiquidSettings + LiquidInteractionResult models (engine parameters + backgroundDrain, strict Json typed-get layer, liquid file parse with u32/u8 liquidId range check, descriptions suffix copy, jsonToVec3B/4B bytes, faithful ItemDescriptor(Json), interactions Either with u8 truncation, db assembly with duplicate-id last wins / duplicate-name wrapped error / id-0 quirks, getters incl. species description fallback and radiantLight scaling): done, gate 264/264. See wiki/m04b5-liquidsdatabase.md.
- E203/M04b6 TenantDatabase + Tenant + TenantSpawnable + TenantRent models (TenantNpcSpawnable/TenantMonsterSpawnable as tagged TntSpawnableM kind 0/1, criteria supermultiset check with unsigned counts, readTenant read order name→priority→colonyTagCriteria (toUInt mod 2^32)→tenants (spawn monster vs NPC branch, release starAssert no-op, monster ignores species, species string/array, optFloat level, opt overrides)→rent (opt + jsonToVec2F), wrapped Error loading tenant '<path>': <inner>, DB constructor file logs / duplicate first-wins / Error loading tenant file <file>: <inner>, sorted m_paths names, getTenant miss text, getMatchingTenants parses all and aborts on first error): done, gate 266/266. See wiki/m04b6-tenantdatabase.md.
- E204/M04b7 PlayerLog + CollectionDatabase + Collectable + CollectionTypeNames models (PlayerLog default/fromJson/toJson with 7-key read order and verbatim JsonException texts, insertion-order sets and collections, value-style mutators with insert booleans and auto-create/clear-key semantics; CollectionDatabase model with case-insensitive type lookup, generic/monster/item collectable parsers reading generic fields first and resolving injected monster variants and item info, item icon relativeTo directory vs explicit config icon, contains/Map::get/Collection/Collectable error texts, two-map assembly preserving partial-state quirks, coll_load returning partial db + verbatim error): done, gate 267/267. See wiki/m04b7-playerlog-collections.md.
- E205/M04b8 ForceRegions models (PhysicsCategoryFilter whitelist/blacklist check+equality, Directional/Radial/Gradient regions via PfrVar kind 0/1/2, strict Json opt/optFloat/contains/vec2/rect/poly/line/stringset helpers with verbatim error texts, region polyRegion-over-rectRegion precedence and fixInsideOutPoly, fromJson read order + case-insensitive type dispatch, boundBox/translate/equality with f32 rounding, big-endian DataStream codec with 1-byte variant tag, vlq containers, Maybe f32 and cursor-safe readers): done, gate 268/268. See wiki/m04b8-forceregions.md.
- E206/M04b9 ModStorage models (ModData cache + sizes map, 4 MiB budget accounting with raw-key cost and verbatim exceed text, JSON load one-shot diagnostics and permanent cache, get/set/keys/clear, markDirty/pending semantics, deterministic worker wait state machine with 2000 ms deadline anchored at wait start, flush/writeDirty with mkdir-once and per-item write errors, id→filename %XX escaping and Windows relativeTo): done, gate 269/269. See wiki/m04b9-modstorage.md.
- E207/M13f LruCache/HashLruCache + TerrainSelector models (generic LRU contract in TlrCache: clamp>=1, setMaxSize trims oldest even same limit, ptr promote, set append/replace+promote never trims, remove/removeWhere/clear, keys/values no promotion, get trims to max-1 before lookup with capacity-1 recompute; TerrainSelectorParameters JSON ctor/toJson/withSeed/withCommonality with injected default seed and uninit baseHeight placeholder; strict Json get/typed-get error texts; factory dispatch constant/flatSurface/perlin/max/minmax/mix/rotate + preserved upstream cache dispatch bug; arena TlrTree with threaded get for cache state; store/loadSelector; TerrainDatabase registry with duplicate/missing selector errors and constantSelector; tests incl. E128 lru_* cross-check and endpoint spies): done, gate 270/270. See wiki/m13f-terrain-selectors.md.
- E208/M13g Spawner + SpawnerFacade models (SpnCfg strict JSON config in upstream key order with defaultActive/debug defaults; facade value model: sparse tile table with CollisionKind codes, integral half-open spawningProhibited, inclusive free-space AABB, signalRegion ready_all/cell key, profile areas, spawn id queue with 0-id log-only semantics, entities list, despawn log; cell qualification counts empty/liquid/exposed/near-surface/near-ceiling/air with enum-order area list and Solid appended when empty_count < min_empty; check_position branch order occupied->Solid, liquid->Liquid, prohibited, Air, Surface else-if Ceiling with block sets; adjust_spawn_region inclusive f64 candidates + backward Fisher-Yates shuffle on the ambient stream; spawnInCell lookup/compatibility/randf chance/randInt group/randd pool/adjust/level range/create params at accepted pos/staticRandomU64 variant seed/debug counters; activateRegion TTL only for ready cells, activateEmptyRegion refresh, update window padding + zero-rect skip + TTL decay keep>=0 + entity sweep with silent drop/despawn + debug prune, debug view active+visible wrap-aware; no-facade no-ops; 12 test sections incl. 64-bit RNG seeds and shuffle replay): done, gate 274/274. See wiki/m13g-spawner.md.
- E209/M13h Ambient models (AmbientTrackGroup/AmbientNoisesDescription strict JSON ctors with verbatim Json error texts, relativeTo track paths, loops i32 narrowing, toJson round-trip; AmbientManager value model with injected tryAudio service: start/drop-finished/grace-equality switch/day-night selection with history pretrim+collision pop and singleton draws, pending delay/duration volume tail, weather stop(10.0)/loops -1/volume 1 fade-in independent of history, cancelAll/destroy order weather then ambient at ramp 0 preserving state, MixiInst-backed AudioInstance ops with stopping/ramp cap/finished flag, 7 test blocks incl. 64-bit seeds): done, gate 292/292. See wiki/m13h-ambient.md.
- E210/M13i Parallax + ParallaxLayer models (PlxLayer 20-key saved-layer JSON read order with defaults/null/optFloat semantics and 20-key store, alpha excluded from JSON, repeat byte pair unnormalized; Parallax JSON seed u64/verticalOrigin/raw optional tree/hueShift/imageDirectory/layers with stable zLevel sort without recompute, six-key store re-emitting raw tree; 17-field big-endian DataStream wire without animation triplet, UVLQ strings, bool 0/1 any-nonzero read, Optional<f32> presence reset, read_into preserves destination animation fields; MWC RNG parity f32 randf01/randInt/randf with explicit randInt(-1) and randf reversed-bound errors; injected assets/widths generator constructor with frequency draws, foliage/stem tree branches, base/mod texture rolls, repeatY-gated tile limits, scalar-or-pair parallax, offset width roll with noRandomOffset, per-axis speed arrays, hueshift directive via fmt::to_string(float) with shortest round-trip nearest/ties-to-even, trailing animation fields; fadeToSkyColor append-only fade directive for fadePercent>0 and createOverlay inheritance, wrap-safe seed+appended sum, exact int64 before narrowing, 8 test blocks): done, gate 302/302; E210-T2 r1 REJECT fixed (seed overflow, int64 precision, fmt ties), r2 REJECT fixed (Б4 fmt digit carry 0.01f -> 0.01). See wiki/m13i-parallax.md.
- E212/M13k DisplacementSelector (StarDisplacementSelector.hpp:1-34 + .cpp:1-69 parity: RandomSource(seed) x/y PerlinF, x/yOctaves/freq/amp + bias/alpha/beta defaults, xX/xY/yX/yY influences default 1.0, yClamp presence-only + jsonToVec2F + yClampSmoothing default 0, hard clamp + 5-tap smoothing 0.2*(v-s,v-s/2,v,v+s/2,v+s), source child via createSelectorType seam with same TerrainSelectorParameters JSON, float->unsigned octaves / float->int truncation with documented UB guards, store/load/toJson; 3 tests mapping+clamp/parser errors/store-load; verified vectors seeds 16745781535191484885/12090255336774328538, nx(2,10)=0.1, ny billow(-4,2.5)=1.7689781, s=1 clamp 0.9537956, mapping A and seed-42 fixture, nested displacement): code done 23672e0, gate after r2 319/319, wiki m13k-displacement.md; E212-T2 r2 ACCEPT.
- E211/M13j BiomePlacement models (StarBiomePlacement.hpp:1-99/.cpp:1-298 parity: case-insensitive enum maps floor/ceiling/background/ocean + random/periodic, BiomeItem six variants grass/bush/treePair/objectPool/treasureBoxSet/microDungeon with exact store tags, BiomeItemDistribution config ctor (Random: blockProbability/blockSeed word1 + variants shared-RNG createItem; Periodic: octaves/alpha/beta/modulusVariance/densityPeriod/densityOffset/typePeriod/modulus, offset randInt(-modulus,modulus), density/distortion/weight PerlinF seeds), 11-key store/toJson in declaration order with inactive keys required, mode/allItems, itemToPlace static-random roll<=p + h64 index with upper-tail clamp and periodic density>0/distortion/(int)(wrap(x+offset)+d)%modulus==0 argmax first-wins, explicit modulus-0 error; plant builders buildGrassVariant/buildBushVariant/buildBushMods/buildTreeVariant(stem,foliage|stem-only)/stemShape/foliageShape with descriptions/ceiling/ephemeral defaults; TileDamageParameters strict asset reader with case-insensitive factors, in-place overwrite, harvestLevel/requiredHarvestLevel asymmetry; Json::opt semantics; item store codecs for all six kinds; StaticRandom XXH32/XXH64 key packing with static vectors, MWC randf01/randf/randInt/pick; asset path resolver with public Error loading asset <base[:sub]> and diagnostic third element, Directives empty-fragment normalization + AssetPath operator<< formatting, maybeLexicalCast<size_t> index parsing mirroring fast_float base-10 (leading zeros, wrapping u64, >20 significant digits -> 0, exactly 20 -> 0 iff wrapped < 1e19 else wrapped value), bps_build_damage raw damageTable get -> health validation -> table parse -> override (health error priority); 5 test blocks): done, r4 ACCEPT (E211-T1 закрыт), gate 307/307; E211-T1 code 7f21aa1 (r1 be02746, r2 378aa36, r3 014128f). See wiki/m13j-biomeplacement.md.

- E212/M13k DisplacementSelector: r1 REJECT (seed bit pattern and int32 octaves), r2 code 6b0a6f6; seed serialization uses signed i64 bits, octaves [2^31,2^32) map to int32, NaN/negative/>=2^32 -> 0 documented divergence. Gate check ok, targeted 3/3, full 319/319. E212-T2 r2 codex-ver-08 ACCEPT, module closed; independent C++ probe and full 319/319 confirmed. See wiki/m13k-displacement.md.
- E213/M13n WormCaveSector/WormCaveSelector: deterministic sector hash, worms, taper/turn/speed, stamp grid and LRU; code 6fb7b85. E213-T2 r1 codex-ver-09 ACCEPT, module closed. Gate targeted 3/3, full 319/319. See wiki/m13n-wormcave.md.
- E214/M13o KarstCaveSelector: lazy four-PerlinF layers, gate by seed/y, sector carve/profile, two ordered caches; code 00582f8. E214-T2 r1 codex-ver-10 ACCEPT, module closed; independent gate/seed/profile/LRU recomputation confirmed. Targeted 3/3, full 319/319. See wiki/m13o-karstcave.md.
- E215/M25e zstd adapter on std.compress.zstd: one-frame encode/decode, FSE/Huffman block type 2, Tiled byte checks, separate streaming sender/receiver, malformed/window/checksum tests, libzstd 1.5.7 round trip both ways; code 00582f8, targeted 3/3, full 319/319. E215-T2 r1 codex-ver-11 ACCEPT, module closed; libzstd 1.5.7 bidirectional and edge cases verified. Consumers PathEmbed/TCP/P2P deferred. See wiki/m25e-zstd-compressed.md.
- E219a/M14r1 collisionSeparate + maxOrNullCollision: ready-world collision polygons; f32 PolyF/RectF/Vec2F boundary; ordinary/directed/+Y chooseSign SAT; platform limit and ignorePlatforms; in-place sortDistance ordering returned with result; moving ID retention; Null dominance; residual ε² solutionFound check; 2 test blocks / 10 calls. ORC gates: check ok, targeted 2/2, full 321/321, lint 0 errors, release/preview ok. **E219-T2 codex-ver-12 r1 ACCEPT** (independent check/targeted/full + C++ probe 10/10), code 9884893, tests 71232-71302. See wiki/m14r-collision-separate.md and coord/reports/E219-T2--codex-ver-12--r1.md. E219b collisionMove below; E219c world/entity candidate construction and tickMaster wiring deferred.
- E219b/M14r2 collisionMove: one-substep solver on supplied world-space MvColPoly (M:856-993): f32 scale/eps, C unscaled, P scaled once, optional upward pass with slide-angle (pi/3 f32) and cap checks, 3 ordinary passes, original-body fallback with unconditional platform ignore, Null-dominant kind retained across resets, moving ID only from accepted upward pass; success movement=m+total, correction=total, ground iff total.y>eps; failure zero movement, -m correction, stuck+ground; ground-slope scan on final body incl. ignored platforms (M:954-987). Code 71304-71439, helpers 71441-71452, 7 test blocks / 13 derived vectors + 2 extra checks 71454-71563 (vector 9 movement (0,.25) per M:945; gap table had 0). Code c29bc13. Sandbox codex-impl-22 r1 complete; ORC gates 2026-12-28: check ok, targeted 9/9 (E219a+E219b), full 328/328, lint 0 errors, release ok, preview OK 102 sources exit 0. **E219-T2 codex-ver-13 r1 ACCEPT** (independent check ok, targeted 9/9, full 328/328, 18/18 C++ probe cases with original geometry headers; nonblocking wiki nits fixed), E219b closed. See wiki/m14r-collision-move.md, coord/reports/E219-T1--codex-impl-22--r1.md and coord/reports/E219-T2--codex-ver-13--r1.md. E219c candidate construction gap (codex-gap-23) and sandbox implementation (codex-impl-24) complete; ORC integration below.
- E219c/M14r3 collision candidates: pure seams `mv_query_plan(body,movement,cap) -> MvQueryPlan { r#region, tiles, sort_center }` (f32 body/movement/cap, padded bounds, swept Q, integral tiles with +1 pad only for tile request, f32 vertex-mean center) and `mv_query_collisions(r#region,width,blocks,moving,ignored,categories) -> Vec<MvColPoly>` (terrain blocks in callback order: skip None=1/empty, X-only nearest-image shift via vertex0, supplied bounds translated by d, inclusive Q test, sort_pos = floor(space)+(.5,.5) untranslated, kind kept, no ID; then moving snapshots in supplied order: skip ignored entities and PfrPcf fails, X-wrapped position, translate local poly by position, recomputed bounds, inclusive test, f32 translated vertex-mean center, Some(original slot ID), kind kept even None; width 0 -> target per contract, documented C++ rounding difference; no clipping/SAT/dedup/velocity). Code 71565-71651, fixture helpers 71653-71692, 7 test blocks / 15 vectors 71694-71878. Code cc25ebb. Sandbox codex-impl-24 r1: full check ok, targeted 16/16, full 335/335, 0 new lint diagnostics. ORC gates 2026-12-28: check ok, targeted 16/16, full 335/335, lint 0 errors, release ok, preview OK 102 sources exit 0. Independent verification codex-ver-14 pending. See wiki/m14r-collision-candidates.md and coord/reports/E219-T1--codex-impl-24--r1.md.
- E219d/M14r4 collision substeps in the master tick: `move_tick_master_snapshot(p, st_in, frame, scene, previous_id) -> MvTickOut { state, selected_id, relative_position }` + `mv_tick_step`; per executed step fresh body → `mv_query_plan` → `mv_query_collisions` → `mv_collision_move`; f32 setter effects (limit → wake on position change; speed clamp → wake if |diff| > .0001), frame-start carry via `mv_diff_f32(surf_raw, surf_pos)`, schedule once, bypass on disabled/empty local, commit order (position, Null break before ID/slope/correction, flags, sticky/bounce/axis-cancel response with full dt), sticking cleared when not colliding, `new_velocity = rel + surf_vel`, final local slot/relative via present list, passive gravity/buoyancy/slope slide, rest test on saved originalMovement, friction lerp, final setter. Code 71879-72177, test helpers 72180-72232, 6 test blocks / 21 derived vectors 72234-72669. Implemented by ORC (freecode) directly because Codex CLI gateway returned 403. Sandbox probe: full 341/341. ORC gates 2026-12-28: check ok, targeted 22/22, full 341/341, lint 0 errors, release ok (bloodbound.exe 1,255,424 B), preview OK 102 sources exit 0. Independent verification codex-ver-15 pending. See wiki/m14r-tick-snapshot.md and coord/reports/E219-T1--orc-impl--r1.md.
- E220a/M15a minimal EntityMap registry (StarEntityMap.cpp:8-16,18-48,51-90,145-157 + StarEntityMap.hpp:22-59, StarRect.hpp:350-356,433-435, StarMathCommon.hpp:316-323): value-модель `EmEntity { id, ent_type, pos: LV2, box_mn, box_mx, unique_id: Option<str> }` + `EmMap { entries, next_id, begin_id, end_id }`; `em_new/em_entity_new/em_size/em_index/em_contains/em_entity/em_ids/em_unique_id/em_unique_entity/em_full/em_reserve_id/em_maybe_reserve_id/em_reserve_specific/em_add/em_remove`. Ёмкость `(size_t)(end - begin)` (инклюзивный конец не учитывается; end<begin — никогда не полон; begin==end — всегда полон), `reserve` двигает `next = cycle_increment(id)`, выданные id не хранятся, `maybeReserve` сначала проверяет полнату (ошибка даже для 0/занятого), свободный id принимает без проверки диапазона и не двигает `next`, `reserve(id)` для занятого ставит `next = id`. `em_add`: порядок отказов duplicate id → bound box (negative по любой оси или width/height > 10000 в f32; сужение f64→f32 один раз в `em_entity_new`) → null id → duplicate unique id (пустая строка engaged); тексты ошибок посимвольно как в оригинале. `em_remove` снимает обе привязки. Записи в порядке вставки (порядок SpatialHash2D не специфицирован). Code 72670-72830, helper'ы 72832-72858, 4 тест-блока 72860-73137 (reserve ids, add errors, remove lookups rebind, signed and full); расширение патчем верификатора `d1a68f4`: `bound_unique_id` (зафиксированный ключ, аналог `m_uniqueMap`), `em_unique_id` сканирует его. Реализовано ORC напрямую (Codex CLI 403, gap codex-gap-26 не написан). Sandbox probe: check ok, targeted 3/3, full 344/344. ORC gates 2026-12-28: check ok, targeted 3/3, full 344/344, lint 0 errors, release ok (bloodbound.exe 1,255,424 B), preview OK 102 sources exit 0. Независимая проверка codex-ver-entity r1: **E220a ACCEPT** в пределах операций реестра (снимок 9efa406…; патч `d1a68f4` добавил `bound_unique_id` и тест signed and full; opencode-ver-entity r1 (ext_e6163229-33a3-440f-a9f1-42975da114a9, 2026-12-28): регрессий E220a нет, E220b ACCEPT, E220c ACCEPT, E220d ACCEPT; Codex r2 не выполнен (sign-in/403), numes.ai не запустился (ключ/endpoint)). See wiki/m15a-entity-map.md.
- E220b/M15b EntityMap spatial index + updateAllEntities + queries + world-step Master death queue (StarEntityMap.cpp:8,11-16,51-90,92-143,159-175,186-195,209-257,274-300; StarSpatialHash2D.hpp:186-224,278-301; StarWorldGeometry.cpp:53-76; StarRect.hpp; StarWorldServer.cpp:985-1002,1069-1070,2625-2647): E220a-блок расширен (`EmEntity` + `rects: Vec<RectD>`, `destroy: bool`, `mode: Option<i64>`; `EmMap` + `geom: WorldGeom`; `em_new_world`; `em_add` считает `rects = em_split_rect(geom, mv_rect_translate(box, pos))` с f32-округлением); `em_query_rect/em_find_entity/em_entities_at` (стабильная сортировка по f32-квадрату расстояния позиций, без wrap)/`em_query_line/em_find_entity_line` (boundBox + `wgeo_line_intersects_rect` по транслированному metaBox)/`em_closest_entity` (f32 центр/радиус/бокс, `mv_diff_f32`, строгое `>`, init `r*r` в f32); `em_set_entity_info` (порядок: бокс с суффиксом addEntity → `Null entity id in EntityMap::setEntityInfo` → `em_split_rect` f32/сравнение/замена rects → unique по `bound_unique_id`: дубликат `Duplicate entity unique id on entity ids (<existing>) and (<id>)` с уже заменёнными rects и без смены привязок, иначе `bound_unique_id = unique_id`); `em_sort_ids_by_type`; `em_update_all` (снимок, сортировка по типу при `sort_mode==1`, колбэк, восстановление id и `bound_unique_id`, `adds` по `from_id` до `updateEntityInfo`); `em_world_step` (после пасса очередь `destroy && mode == Some(0)` среди visited, отложенный `em_remove`, ошибка → без удалений). Секторный хеш 16×16 смоделирован наблюдаемым секторным тестом (`floor/ceil`, полуоткрытый диапазон; квирки границ сохранены: касание на ceil-границе, нулевой rect/запрос на кратном 16, линия на y=0 → пусто). Отличия: порядок вставки, колбэки без захвата, `bound_unique_id` (аналог `m_uniqueMap`; ключ занят во время колбэка и не меняется при ошибке дубликата), f32-округление в splitRect/entitiesAt/closestEntity (точность всех пересечений линий не доказывалась), без побочных эффектов `removeEntity`, `forAllEntities` и фильтры не портированы. Code 73138-73494 (шапка 73138-73157), helper'ы 73497-73583, 10 тест-блоков 73585-74075 (4 новых: B1–B4). Ревью: нативный саб-агент (CRITICAL нет) + oracle opencode (подтвердил секторные края, порядок аргументов дубликата, обёрнутый diff). Sandbox probe: check ok, targeted 6/6, full 350/350. ORC gates 2026-12-28: check ok, targeted 6/6, full 350/350, lint 0 errors, release ok (bloodbound.exe 1,255,424 B), preview OK 102 sources exit 0. Независимая проверка codex-ver-entity r1: **E220b REJECT** (B1–B4: привязки при дубликате, ключ занят во время колбэка, f32 radius в closestEntity, f32 splitRect); исправлено патчем `d1a68f4` (+4 теста, f32-округление splitRect/entitiesAt/closestEntity); повторная проверка opencode-ver-entity r1 (ext_e6163229-33a3-440f-a9f1-42975da114a9, 2026-12-28): **E220b ACCEPT** (B1–B4 исправлены и подтверждены тестами; minor: `m.geom.w.to_i64()`, устаревший комментарий 73363-73369). Гейты после патча: targeted `bloodbound.E220` 31/31, full 372/372, lint 0 ошибок, release ok (exe SHA c007d439… без изменений), preview OK 102 sources exit 0, main.blood SHA256 2164971f…. See wiki/m15b-entity-map-spatial.md, coord/reports/E220-T1--orc-impl--r2.md, coord/reports/E220-T1--codex-ver-entity--r1.md, coord/reports/E220-T1--opencode-ver-entity--r1.md.
- E220c/M15c EntityFactory dispatcher: net/disk store+load по реальному классу (`as<T>`-порядок, Vehicle через `vehicleDatabase`), `EntityStorageIdentifiers` (10 идентификаторов, getLeft ASCII case-insensitive), `EntityTypeNames` (10 имён), versioned-json helpers (`loadVersionedJson` → content с точным expectIdentifier и отказом для более новой версии `… newer than current version of Just (1), cannot load`, `storeVersionedJson` → текущая версия-заглушка 1, `loadVersionedEntity` = getLeft → loadVersionedJson → diskLoadEntity, `storeVersionedEntity` = идентификатор из `entityType()`, payload из реального класса), 4 шаблона `EntityFactoryException` (2 из них недостижимы для валидных типов из-за MapException getRight), запрет диска для Projectile/PlantDrop в store и load; заглушки загрузчиков токенами (StarEntityFactory.cpp:19-30,32-41,43-69,71-97,99-121,123-145,147-152,154-159,161-167,169-171; StarEntity.hpp:34-46; StarEntity.cpp:14-25; StarBiMap.hpp:120-125,214-221; StarVersioningDatabase.hpp:17-45; StarVersioningDatabase.cpp:97-100,189-192,194-198,200-285,287-292): main.blood:74078-74280 (impl), 74282-74539 (6 тестов, вкл. error precedence 74465-74479); wiki/m15c-entity-factory.md; coord/reports/E220-T1--orc-impl--r3.md; ревью — oracle opencode DeepSeek V4.1 Flash 1214 Free (ext_6d33db89-58c6-445f-a7e3-98b17153ac4e); независимая проверка codex-ver-entity r1: **E220c REJECT** (C1: текст версии — C++ печатает `Just (1)`, `targetVersion` — `Maybe<VersionNumber>`, StarVersioningDatabase.cpp:272-275, StarMaybe.hpp:382-386,400); исправлено `d1a68f4`, тест error precedence; повторная проверка opencode-ver-entity r1 (ext_e6163229-33a3-440f-a9f1-42975da114a9, 2026-12-28): **E220c ACCEPT** (C1 исправлен; minor: старая версия без миграций — stub); отчёт coord/reports/E220-T1--opencode-ver-entity--r1.md.
- E220d/M15d TileEntity + Plant: `TileEntity`-value-модель (константы `Empty=65535/Null=65534/Boundary=65526`, `isConnectableMaterial`, `TeWorld` разреженный с x-wrap, `any/allSpacesOccupied`, `spacesLiquidFillLevel`, `position`); `TileDamageParameters` (7 типов, `tileDamageIsPenetrating` только Explosive, JSON ctor в порядке `damageFactors`→`damageRecovery`→`harvestLevel`(1)→`maximumEffectTime`(1.5)→`totalHealth`(1.0), `toJson` с `requiredHarvestLevel` — round-trip теряет harvestLevel, `damageDone` 0 без фактора, `sum` с багом второго цикла: перезапись всех ключей A, B-only отбрасываются, A-only→0/NaN) и `EntityTileDamageStatus` (damage/recover/reset сохраняет dtype, `dead = pct>=1 && dtype!=Protected`, `damageEffectPercentage = clamp(effect,0,1)*pct`); `Plant` (pieces JSON 8 ключей + `jsonToList`-текст, стабильная сортировка по z, `diskStore`/`Plant(Json)` 10 ключей, `validatePieces`+`scanSpacesAndRoots` с НЕочищаемыми `m_roots` и ранним выходом при `pieces_scanned`, `init` wrap, `update`/ветер/`branchRotation`, `pl_should_destroy` (StarPlant.cpp:650-652), `baseDamagePosition` правило `(res.y < pos.y) == ceiling`, `breakAtPosition` выбор по наименьшему seg + fallback последняя структурная, отцепление `seg >= pick.seg`, bp по юнион-квадрату части, `offset-=bp`/`spaces-=round(bp)`, группы по seg в реверсе, `first`, нормализованный fall vector, атомарный откат при ошибке; `checkBroken`; `damageTiles` с событиями и `status.reset()` при падении; `damagable` через `destructable`) (StarTileEntity.hpp/.cpp, StarMaterialTypes.hpp:82-84, StarTileDamage.hpp/.cpp:35-146,166-328, StarPlant.hpp:21-54, StarPlant.cpp:15-37,399-412,523-536,566-604,610-740,801-940,942-1047,1049-1077, StarJson.cpp:181-236,426-454,464-503,1016-1033, StarJsonExtra.hpp:183-198, StarPlantDrop.hpp:16-17): main.blood:74540-75661 (impl; TileEntity 74554-74644, TileDamage 74646-74955, Plant 74957-75661), 75663-76582 (helper `pl_spaces3` 75664-75670, 11 тест-блоков 75671-76582), файл 76 582 строки (после патча `d1a68f4`; до него 74463-75584 / helper 75586-75592 / тесты 75593-76505, файл 76 505); wiki/m15d-tileentity-plant.md; coord/reports/E220-T1--orc-impl--r4.md; ревью — oracle opencode DeepSeek V4.1 Flash 1214 Free (ext_9d3862c3-5f9e-4568-a587-ab42625c9dc0, два прохода A–I; замечание oracle о «sum no-op» опровергнуто исходником StarTileDamage.cpp:126-131); ORC-гейты до патча: check ok, targeted 11/11, full 366/366, lint 0 ошибок, release ok (bloodbound.exe 1 255 424 Б, SHA c007d439… без изменений — DCE), preview OK 102 sources exit 0, main.blood SHA256 30bd9af2…. После патча `d1a68f4` (коммит E220d `9db046c` + фикс): targeted `bloodbound.E220` 31/31 (E220d 11/11), full 372/372, lint 0 ошибок, release ok (exe SHA c007d439…), preview OK 102 sources exit 0, main.blood SHA256 2164971f…. Независимый вердикт по E220d: **opencode-ver-entity r1 (ext_e6163229-33a3-440f-a9f1-42975da114a9, 2026-12-28) — ACCEPT** (блокирующих находок нет; minor: `w<=0` в коде только `w==0`, порядок ключей тестов = порядок вставки Blood а не C++, PlMeta spaces ищутся только по image без offset/flip, stub-текст ошибки метаданных, устаревшие номера строк в теле r4); отчёт coord/reports/E220-T1--opencode-ver-entity--r1.md; codex-ver-entity r1 проверял только E220a–c, Codex r2 не выполнен (sign-in/403), numes.ai не запустился (ключ/endpoint).
- E220e/M15e [Object, ObjectDatabase, Lua и Wire](m15e-object-lua-wire.md). Реализация 0617542, исправления 368b3ee. Модель охватывает конфигурацию, ориентации, урон, поломку, проводку, взаимодействие и сохранения. Lua и мир подменяются входными данными. main.blood:76584-78321, тесты 78323-79836. Проверка типов прошла. Пять новых тестов прошли по отдельности, E220e 19/19, полный прогон 391/391. Lint выявил 0 ошибок и 22 452 предупреждения. Release собран, Workshop загрузил 102 источника и ресурсы заголовка, код выхода 0. Ожидается независимая проверка. ver-e220e r1 (2026-12-28, coord/reports/E220-T1--ver-e220e--r1.md): REJECT по B1–B3 (векторы 1–7 и 19/19 тестов сошлись, дельта 368b3ee верна). Исправления r7 (coord/reports/E220-T1--orc-impl--r7.md): B1 oj_new при damageTeam.type=Null сбрасывает team=0 (main.blood:77303-77314); B2 oj_team_from_name через ef_ci_eq (76734-76744); B3 oj_o_dir_affinity: нет ключа → None, present Null → Some(Left), строка без учёта регистра, unknown лояльно left (77022-77028); +2 регрессии 79844-79876. main.blood 79 876 строк, SHA256 рабочего дерева 17d77351…; impl 76584-78327, тесты 78329-79876 (21 блок). Гейты r7: check ok, targeted bloodbound.E220e 21/21, full 393/393, lint 0 ошибок (22 461 warning), release ok (exe SHA c007d439… без изменений), preview OK 102 sources exit 0. Ожидается ver-e220e r2.
- E204-T3 + E207-T2 follow-ups: PlayerLog deathCount and collection order i32, inventoryIcon missing/nonstring fixtures, TerrainSelectorParameters.worldWidth u32; patches applied, check ok, VM/native 2/2, full 319/319. See wiki/m04b7-playerlog-collections.md and wiki/m13f-terrain-selectors.md.
