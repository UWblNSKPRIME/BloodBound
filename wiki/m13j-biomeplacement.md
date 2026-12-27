# E211/M13j — StarBiomePlacement + PlantDatabase variant builders (BiomeItemDistribution, BiomeItem, TileDamageParameters strict, itemToPlace, static random, кодеки store)

Originals read: `game/StarBiomePlacement.hpp` (1-99, full: Variant 24, Area 28-35, mode 50-55, DistributionType 66-73, дистрибуции 53-97), `game/StarBiomePlacement.cpp` (1-298, full: enum maps 9-47, mode names 50-55, createItem 64-145, ctor/store 147-231, toJson/mode/allItems/itemToPlace 231-291, enum-name helpers 293-296), `game/StarPlantDatabase.cpp` (9-102 shape/config builders, 155-161 stem shape, 175-215 paired tree, 217-249 stem-only/foliage, 261-287 grass, 299-339 bush), `game/StarTileDamage.cpp` (35-43, 68-88 ctor 71-88, 136-146 toJson), `base/StarAssets.cpp` (31-68 validateBasePath, 70-91 validatePath, 556-580 json, 920-945), `core/StarAssetPath.cpp` (27-61 split), `core/StarRandom.cpp` (77-110), `core/StarRandom.hpp` (132-149, 172-185), `core/StarStaticRandom.hpp` (8-118), `core/StarXXHash.hpp` (59-122, 134-156), `core/StarPerlin.hpp` (131-142, 187-203 Perlin(json), 271-310, 349-362), `core/StarJson.cpp` (get 464-468, opt 526-531, operator bool 854-856, ptr 1026-1036, conversions 181-265/318-369/426-524), `core/StarJsonPath.hpp/.cpp` (37-140), `core/StarJsonExtra.cpp` (273-284 toJson factors, 289-322). Recon: `coord/reports/E211-T1--codex-rcn-07--r1.md`.

## Карта блока в main.blood (66741-69309)

| Строки | Содержимое |
|---|---|
| 66741-66834 | enum-хелперы (mode/distribution case-insensitive), `bps_json_repr` (66778), `bps_jat` (66780, Json::get(index) с ошибками), `bps_kint_req` (66795), `bps_map_get` (66801, `Key '<key>' not found in Map::get()`), `bps_json_size` (66810), `bps_str_ends_with` (66815), `bps_with_desc` (66828) |
| 66836-66872 | `BpsGrassDef/BushDef/StemDef/FoliageDef`, `BpsDb`, `BpsAsset`, `BpsEnv` (ready + db + assets: инъекция Root/Assets/PlantDatabase), `BpsGrass/BushShape/Bush/Tree/PoolRow/Item`, дефолты |
| 66875-67100 | `bps_asset_split` (66875), `bps_path_err` (66908), `bps_validate_base` (66916), `bps_parse_index` (66954), `bps_path_get_query` (66974), `bps_asset_get` (67059) |
| 67102-67149 | `bps_*_def` (grass/bush/stem/foliage), `bps_tdt_from_name_ci` |
| 67151-67224 | `bps_tdp_strict` (67151) — строгий читатель TileDamageParameters из JSON-ассета (env.assets); `bps_build_damage` (67215) — damageTable + override health для builders |
| 67230-67437 | plant builders: `bps_descriptions`, `bps_build_grass`, `bps_key_opt`, `bps_bush_mods`, `bps_build_bush` (67304), `bps_stem_shape`, `bps_foliage_shape`, `bps_build_tree` (67383), `bps_build_tree_stem_only` (67416) |
| 67439-67779 | JSON-кодеки: `bps_jlist`, `bps_grass/bush/tree_to_json`, `bps_grass/bush/tree_from_json`, `bps_micro_set` (67602), `bps_item_from_json` (67618), `bps_item_to_json` (67725) |
| 67781-67898 | `bps_rand_f32`, `bps_randf_range`, `bps_rng_pick`, `bps_rng_randint`, `bps_xxh32_seeded` (@overflow(wrap)), `bps_sr_key/hash32/hash64/float/value_index` — StaticRandom |
| 67900-68143 | `bps_create_fail/ok`, `bps_create_item` (67908, 6 типов BiomeItem) |
| 68145-68710 | `BpsDist` (68150) + `bps_dist_default` (68153), `bps_str_payload`, `bps_trunc_i32` (68162), `bps_dist_from_config` (68170), `bps_perlinf_store` (68287), `bps_dist_from_store` (68317), `bps_dist_to_json` (68381), `bps_dist_mode` (68417), `bps_dist_all_items` (68419), `bps_item_to_place` (68434), `bps_placement_or_empty` (68707) |
| 68484-68560 | тест A `bloodbound.E211 biome placement static random helpers` |
| 68561-68711 | тест B `bloodbound.E211 biome placement parser and store` |
| 68712-68766 | тест C `bloodbound.E211 biome placement random distribution` |
| 68767-68933 | тест D `bloodbound.E211 biome placement periodic distribution` |
| 68941-69309 | тест E `bloodbound.E211 biome item creation and plants` |

## Типы, окружение и перечисления

- Variant: grass 0, bush 1, treePair 2, objectPool 3, treasureBoxSet 4, microDungeon 5 (StarBiomePlacement.hpp:24 — порядок вариантов). Area: 0 Surface, 1 Underground (hpp:28-35; в Blood — только комментарий, потребитель отложен). Mode: 0 floor, 1 ceiling, 2 background, 3 ocean (BP:50-55, имена 293-296); DistributionType: 0 random, 1 periodic (hpp:66-73). Чтение имён case-insensitive через `color_name_eq`, ошибка `Key '<name>' not found in Map::get()` (StarBiMap.hpp:213-221).
- Теги store — точного регистра: `"grass"`, `"bush"`, `"treePair"`, `"objectPool"`, `"treasureBoxSet"`, `"microDungeon"`.
- `BpsEnv`: `ready` (есть Root) + `db` (plant database: grasses/bushes/stems/foliages с готовыми settings и tile_damage) + `assets` (JSON-ассеты по пути). Отсутствие Root → `Root::singleton() called with no Root instance available` (StarRoot.cpp:68-72).
- `BpsDist`: mode, distribution, priority f32, block_prob f32, block_seed u64, random_items Vec<BpsItem>, density/distortion PerlinF, modulus i64 (int32-семантика), modulus_offset i64, weighted Vec<BpsWeighted{item, weight}>, warns Vec<str> (собранные предупреждения createItem; StarBiomePlacement.hpp:53-97).

## Пути ассетов (StarAssetPath.cpp:27-61, StarAssets.cpp:31-68, 70-91, 556-580, 920-945)

`bps_asset_get(env, path)` (67059): проверка Root → `bps_asset_split` → `bps_validate_base` → запрет directives → поиск базового ассета → при subPath запрос `bps_path_get_query` (JsonPath) с обёрткой `Could not read JSON value <base:sub>: <cause>` → при отсутствии базы `Error loading asset <path>` (path = base[:sub]).

- `AssetPath::split` (StarAssetPath.cpp:27-61): база до первого `:` или `?`; после `:`, если остаток непуст: без `?` subPath = весь остаток (даже 1 символ, ветка `else if (len = NPos - beg)`), с `?` subPath = символы между, если непусты; directives начинаются с `?` и включают ведущий `?`; `/a:` → без sub/directives; `/a:?q` → без sub, directives `?q`.
- `validateBasePath` (StarAssets.cpp:31-68): remote (`/opensb_data;`) пропускает проверки; ошибки `Path '<base>' must be absolute`, `... contains consecutive //, not allowed`, `... '.' and '..' not allowed`, `... has ':' after directory`, `... has '?' after directory`, `... cannot be a file`. Затем непустые directives → `Path '<base[:sub][directives]>' cannot contain directives`. Валидация базы идёт раньше: `/a/:b` и `/a/?b` split дают базу `/a/` → `Path '/a/' cannot be a file`.

## TileDamageParameters strict (StarTileDamage.cpp:71-88)

`bps_tdp_strict(cfg, env)` (67151): строка-путь → `bps_asset_get`; объект → обязательные ключи `damageFactors` (объект) и `damageRecovery` (f32). Для каждой пары факторов значение конвертируется через `spt_to_double` ДО поиска enum-имени (C++17: RHS присваивания вычисляется первым, TD:75-76), поэтому `{"x":"bad"}` и `{"plantish":"bad"}` дают `Improper conversion to double from string`; неизвестное имя с валидным числом → `Key '<x>' not found in Map::get()`. Имена факторов case-insensitive (7 имён). Дефолты: `maxEffect 1.5`, `totalHealth 1.0`, `requiredHarvestLevel` → `harvestLevel` 1; прочие 0. `harvestLevel` читается как getUInt и хранится uint32 → младшие 32 бита (`4294967297` → 1, `4294967296` → 0). Факторы в Blood хранятся в порядке первого появления (повторное имя перезаписывает значение на месте); в C++ порядок не гарантирован: чтение HashMap, хранение std::map, вывод снова HashMap (StarMap.hpp:98-101, StarJsonExtra.hpp:273-284).

Подтверждённая асимметрия оригинала (TD:71-88 vs 136-146): конструктор читает `"harvestLevel"`, а toJson пишет `"requiredHarvestLevel"`; поэтому `tdp_default()` (req_harvest 0) после round-trip через JSON даёт req_harvest 1.

## Plant builders (StarPlantDatabase.cpp:9-102, 155-161, 175-249, 261-339)

- `bps_build_damage(settings, def_path, env)` (67215): raw `get("damageTable", def_path)` (дефолт только при отсутствии ключа; null проходит и падает на конвертации), затем `bps_tdp_strict`, затем `health` (`plx_key_f32_def`, дефолт 1.0) перезаписывает `total_health`. Дефолтные пути: grass `/plants/grassDamage.config`, bush `/plants/bushDamage.config`, tree (пара и stem-only) `/plants/treeDamage.config`. Порядок «damageTable раньше health» — задокументированный выбор (в C++ поля инициализируются в порядке объявления членов, PD:210-212, 245-247, 283-285, 335-337; ошибка в damageTable приоритетна).
- `bps_build_grass(env, name, hue)` (67250): нет имени → `grass '<n>' not found in plant database`; `images` обязателен (массив строк; пустой допустим); `ceiling` bool дефолт false; `ephemeral` дефолт true; descriptions = `bps_descriptions`: ключи settings, оканчивающиеся на `Description` (порядок settings; в оригинале — unordered hash map), затем `description` (typed getString с дефолтом: имя растения).
- `bps_bush_mods(env, bush)` (67290): нет куста → `Key '<n>' not found in Map::get()`; `mods` отсутствует/null → пустой список; не массив → `Improper conversion to JsonArray from <type>`.
- `bps_build_bush(env, bush, base_hue, mod_name, mod_hue)` (67304): нет куста → `bush '<n>' not found in plant database`; `shapes` обязателен (get + toArray + get(index)); у каждого shape `base` через `bps_map_get` (`Key 'base' not found in Map::get()`) → toString; при непустом `mod_name`: `mods` через `bps_map_get` (`Key 'mods' not found in Map::get()`), затем вложенный `spt_key_get_or(mg, mod_name, [])` → список строк; пустой `mod_name` даёт пустые списки без обращения к mods; descriptions.description = `"<bush> with <mod>"`; ceiling/ephemeral как у grass; tile_damage = `bps_build_damage`.
- `bps_build_tree(env, stem, stem_hue, foliage, foliage_hue)` (67383): нет пары → `stemName '<s>' or foliageName '<f>' not found in plant database`; `bps_build_tree_stem_only(env, stem, stem_hue)` (67416) → `stemName '<s>' not found in plant database`; `bps_stem_shape/foliage_shape` (Map::get + `settings.shape` toString). Поля дерева: stem_dir/foliage_dir, сырые settings, hues, descriptions (`stemDescription` + `"<stem> with <foliage>"`/`"<stem>"`), ceiling/ephemeral (пара: `allowsBlockPlacement`; stem-only: ephemeral false), stem_drop/foliage_drop (dropConfig, дефолт {}), tile_damage через `bps_build_damage` (hpp:60-74).
- `bps_key_opt`: семантика Json::opt(key) (StarJson.cpp:526-531, ptr 1026-1036, operator bool 854-856): не-объект → `Cannot call get with key on Json type <t>, must be Object type`; отсутствующий/null → None; иначе Some.

## Кодеки BiomeItem (StarBiomePlacement.cpp:9-47) и store

- `bps_item_from_json` (67618): store — массив [tag, payload]; неизвестный тег → `Unrecognized biome item type '<repr>'`. Payload: grass/bush/treePair — объекты variant-полей; objectPool — rows [weight, name] (вес читается double и округляется до f32→f64, напр. 0.1 → 0.10000000149011612; неположительные отбрасываются; сумма в double), `pool_total` и параметры; treasureBoxSet — строка; microDungeon — массив строк через `bps_micro_set` (дедупликация с сохранением первого вхождения; в оригинале HashSet/StringSet без гарантии порядка — StarString.hpp:364, StarSet.hpp:108).
- `bps_item_to_json` (67725): обратное преобразование; kind вне 0..5 → `Unrecognized biome item type`.
- `bps_dist_from_store` (68317): все 11 ключей обязательны в порядке объявления: mode, distribution, priority, blockProbability, blockSeed, randomItems, densityFunction, modulusDistortion, modulus, modulusOffset, weightedItems; неактивные поля тоже читаются. `blockSeed` читается getUInt (StarJson.cpp:210-217). `modulus` — getInt + int32 wrap. `weightedItems` — строки `[item, Perlin]`, лишние элементы пары игнорируются.
- `bps_perlinf_store` (68287): строгий `PerlinF(Json)` (StarPerlin.hpp:187-203) — seed обязателен (getUInt), затем octaves (getInt + int32 wrap; дефолт 1), frequency 1, amplitude 1, bias 0, alpha 2, beta 2, offset 1, gain 2 — строгие типизированные (дефолт только при отсутствии/null, `"x"` → `Improper conversion to double from string`), затем обязательный `type` (case-insensitive имя). Числовые поля читаются раньше type, поэтому при отсутствующем type первая ошибка — по frequency. Используется для densityFunction, modulusDistortion и весов weightedItems.
- `bps_dist_to_json` (68381): те же 11 ключей в порядке объявления; PerlinF — через `perlinf_to_json` (E210); `blockSeed` пишется битами через i64 (`star_json_u64_as_i64`, 7627): `Json(unsigned long long)` хранит int64 (StarJson.cpp:141-151), поэтому u64 > INT64_MAX выводится отрицательным (seed 42 → blockSeed −1700962538518066731).
- Вектор store для microDungeon: `["microDungeon",["B","A","C"]]`; treasureBoxSet: `["treasureBoxSet","t1"]`.

## RNG и StaticRandom (StarRandom.cpp:77-110, StarStaticRandom.hpp:8-118, StarXXHash.hpp)

- `bps_rand_f32` (67783) = randf01: `(nextU32 & 0x7fffffff) / 2147483648.0f` во f32 (может достигать 1). `bps_randf_range(r, lo, hi)`: `hi < lo` → `Maximum bound in randf must be >= minimum bound!`, проверка до броска; равные границы всё равно потребляют бросок.
- `bps_rng_pick(r, n)` (67798, randUInt(n-1) = randu64 / (UINT64_MAX / n)): n=0 → None без броска; n=1 → Some(0) с одним броском; n>1 → randInt(n-1). Хвост клампится к n-1 (документированное расхождение: при n=2 оригинал может вернуть 2 и для UINT64_MAX-1, и для UINT64_MAX — StarStaticRandom.hpp:114-116 разыменовывает end).
- `bps_rng_randint(r, lo, hi)` (67807): `hi < lo` → `Maximum bound in randInt must be >= minimum bound!`; `lo + randu64 / (UINT64_MAX / (hi-lo+1))` — дележ, а не остаток (word1 % 5 = 0 дал бы −2 вместо 2).
- StaticRandom: ключ = x (i32 LE) + y (i32 LE) + seed (u64 LE) → XXH32 (seed 2938728349) / XXH64 (seed 1997293021376312589); `bps_sr_float(h32)` (67889) = `((h32 & 0x7fffffff) / 2^31)` в binary32; `bps_sr_value_index(h64, n)` (67894) = `h64 / (UINT64_MAX / n)` с клампом к n-1 в верхнем хвосте (документированное расхождение).

Статические векторы (ключ seed `16745781535191484885u64`, n=3):

| (x,y) | hash32 | hash64 | roll | slot |
|---|---|---|---|---|
| (0,0) | fb91994e | 2842f5f7ffef747c | 0.965380847454071 | 0 |
| (1,0) | 5a2bdc24 | 568d0a6801ca3973 | 0.7044634819030762 | 1 |
| (0,1) | 9365e674 | da9e2170a1e25d65 | 0.15154725313186646 | 2 |
| (-1,2) | 941dfe84 | 13ad381adda54013 | 0.15716534852981567 | 0 |
| (2,-1) | 13d38cca | bf2eb483f1c8869a | 0.15489348769187927 | 2 |

Ключ seed 0, n=3: (0,0) 08084af4 / ce024fcd669b1c5c / 0.06275307387113571 / 2; (1,0) 16e4db55 / 869d408d40df734d / 0.1788591593503952 / 1; (0,1) 1d4f783d / 94fd7d076b8ef574 / 0.22898772358894348 / 1; (-1,2) c286ee89 / 0f07148454cad79f / 0.5197427868843079 / 0; (2,-1) e8709843 / 626b607787a100d8 / 0.8159361481666565 / 1. `bps_sr_value_index(UINT64_MAX, 3) = 2`.

MWC-векторы: `bps_rand_f32(rs_new(42)) = 0.8155812621116638f32`, следующие слова seed-42: e864f795536249d5, a7c9372c003460da, ba138cff13ebb74f, 911e838be52a4e87, 8b9dc52531e37b35; `bps_randf_range(r42,-1,1) = 0.6311625242233276f32`, (0,2) = 1.6311625242233276f32; `bps_rng_pick(r42,0) = None` (без броска), n=1 → Some(0) (следующее слово — word2), n=3 → Some(2); `bps_rng_randint(r42,-2,2) = 2`, (5,5) = 5.

## createItem (StarBiomePlacement.cpp:64-145)

Сначала требуется Root (`env.ready`), даже для веток без БД; затем строковый `type` (case-insensitive).

| type | чтение и расход RNG |
|---|---|
| grass | обязательный `grasses` (массив строк), randFrom (пусто → `Empty container in randFrom`), buildGrassVariant(name, biomeHue); отсутствие ключа → `No such key in Json::get("grasses")` |
| bush | `bushes` дефолт []; pick (пусто → null → `Cannot call get with key on Json type null, must be Object type` на .name); name → mods → выбор мода (пусто → ""); 2× randf(-1,1) × baseHueShiftMax / modHueShiftMax (обязательные) |
| tree | `treeStemList`/`treeFoliageList` дефолт [] (raw get: только при отсутствии ключа); декартово произведение stem-major без дублей-исключений; пара валидна при точном совпадении shape, либо foliage == "" (stem-only, shape-лукапы пропускаются). Оба списка непусты и пар нет → warning `Specified stemList and foliageList, but no matching pairs found.`, item None, err "" (предупреждение сразу пишется в журнал); всегда 3 randf: отдельный u64-выбор пары и 2 hue × treeStemHueShiftMax/treeFoliageHueShiftMax (stem max читается один раз, foliage — дважды, дефолт 0); foliage-выбор пуст → две stem-only варианта; stem-выбор пуст → None |
| object | обязательный `objectSets` массив; pick; у выбранного — `parameters` (дефолт {}), затем обязательный `pool`; строка pool = [weight, name] ровно из 2 элементов (иначе `Wrong size for objects weight / list pair in biome items`); вес `f32→f64`, неположительные и 0 отбрасываются, сумма в double, порядок/дубликаты сохраняются; пустой пул — валиден |
| treasureBox | обязательный `treasureBoxSets` массив; строка только выбранного элемента (`[7,"t1"]` при seed 42 выбирает "t1"; `["t1",7]` → `Cannot convert from int to string`; пусто → null → `Cannot convert from null to string`); 1 бросок pick |
| microdungeon | `microdungeons` raw get с дефолтом [] только при отсутствии ключа; явный null → `Improper conversion to JsonArray from null`; строгий список строк; `bps_micro_set`: дедупликация с сохранением первого вхождения (в оригинале StringSet без гарантии порядка — расхождение); без RNG |

Периодический симулятор (seed 42, variants 2, modulus 2, microdungeons ["A"]): offset 2, density seed word2 (12090255336774328538), distortion seed word3 (13408215542790862671), weight seeds word4 (10456940021669318279) / word5 (10060413906157009717); density typ1 oct1 freq 0.1f32 amp1 bias2 alpha2 beta2; distortion typ1 oct1 freq 0.5f32 amp0 bias0 alpha2 beta2; weights typ1 oct1 freq 0.1f32 amp1 bias0 alpha2 beta2; itemToPlace(0,0) → Some micro ["A"], priority 0; (1,0)/(−1,0) отсутствуют. TREE WITH PAIRS: item0 stemHue −8.184955596923828, folHue −0.8819625377655029, altHue −3.3152995109558105, weight seed 10700622496138603827; item1 stemHue 8.013138771057129, folHue 0.13191843032836914, altHue 2.7945876121520996, weight seed 12096666075834954915. Без пары: после трёх hue следующее u64 = 3594852395319068824. BUSH: blockSeed word1, pick 0, modIdx 1 → "m2", baseHue −0.3662562966346741f32, modHue 0.14517679810523987f32.

## Дистрибуции (StarBiomePlacement.cpp:147-291)

- `bps_dist_from_config(cfg, seed, biome_hue, env)` (68170-68286): RandomSource(seed); mode (строка, дефолт "floor"), priority (f32, 0), variants (getInt → int32 wrap: 4294967296 → 0 → цикл не выполняется, тип предмета не требуется; 0 → успех, 0 items); `distribution` дефолт {} только при отсутствии ключа; строка → резолв через `bps_asset_get`; обязательный строковый type. Random: обязательный blockProbability, один randu64 → block_seed, затем variants × createItem с общим RNG (ошибка createItem возвращается; None-результаты пропускаются). Periodic: octaves (int→u32, 1), alpha 2, beta 2, modulusVariance 0, densityPeriod 10, densityOffset 2, typePeriod 10, modulus (getInt → int32 wrap, дефолт 1); randInt(-modulus, modulus) → offset (отрицательный modulus, напр. −2 → randInt(2,−2) → `Maximum bound in randInt must be >= minimum bound!` до броска); 2 randu64 → density (1/densityPeriod, 1, densityOffset) и distortion (1/modulus, variance, 2·variance); после каждого успешного item — новый seed для веса (1/typePeriod, 1, 0). Неположительный variants пропускает создание item, но не настройку дистрибуции; вероятность не клампится. Предупреждения createItem собираются в `d.warns`; при ошибке возвращается частично заполненная дистрибуция с уже собранными warns.
- `bps_trunc_i32` (68162): float→int32 как cvttss2si; NaN и выход за диапазон → INT_MIN (документированный платформенный выбор вместо UB; в оригинале — область UB).
- `bps_dist_mode` (68417); `bps_dist_all_items` (68419): порядок списка, дубликаты сохраняются.
- `bps_item_to_place(d, x, y)` (68434-68706): Random — h32(x,y,block_seed) → roll ≤ block_prob (включительно) → h64 → индекс (пустой список → дефолтный item); Periodic — density(x,y) > 0 → distortion(x,y) → проверка `modulus == 0` → явная ошибка `"Division by zero: modulus is 0 in periodic biome item distribution"` (расхождение: в оригинале UB/непортативно) → `(int)(float(wrap_i32(x + offset)) + distortion) % modulus == 0` → argmax веса (строгое > от −FLT_MAX, первый побеждает; пустой список → None); priority = d.priority.

## Тесты (5 блоков, все PASS)

- A `E211 biome placement static random helpers` (68484-68560): XXH32-векторы, ключи, hash32/hash64/float/value_index для двух сидов, кламп хвоста, MWC randf/randf_range/pick/randint и их ошибки.
- B `E211 biome placement parser and store` (68561-68711): именованные enum-ошибки, from_config random/periodic, дефолты, variants ≤ 0, строковый distribution через assets и отсутствие Root, from_store (обязательность 11 ключей), to_json (blockSeed как signed i64 через `star_json_u64_as_i64`), all_items; строгий `bps_perlinf_store` во всех трёх позициях (`frequency:"x"` → `Improper conversion to double from string`), приоритет ошибки frequency над отсутствующим type (`{"seed":0}` → `No such key in Json::get("type")`), octaves int32 wrap (4294967296→0, 4294967297→1), variants 4294967296 → 0 items/blockSeed установлен, variants 0 → 0 items.
- C `E211 biome placement random distribution` (68712-68766): blockSeed/pick/roll, включительная граница blockProbability, дефолтный item при пустом списке, порядок и приоритеты.
- D `E211 biome placement periodic distribution` (68767-68933): сид-векторы Perlin-полей, itemToPlace(0,0)/(1,0)/(−1,0); контролируемые store-перлины (ничья весов, вес −FLT_MAX, пустой список, density bias 0 гейтит до distortion, uninitialized Perlin, modulus 0 → ошибка); warns: предупреждение дерева без пар через config в random и periodic, отсутствие warns у microdungeon, сохранение warns при последующей ошибке (treeStemHueShiftMax "x"); отрицательный modulus −2 → ошибка randInt; bps_trunc_i32 NaN → INT_MIN, ±3.9.
- E `E211 biome item creation and plants` (68941-69309): buildGrass/Bush/Tree/StemOnly (дефолтный damageTable-ассет, ceiling/ephemeral, descriptions), bush shape `base`/`mods` → `Key '...' not found in Map::get()` (b5 `[{}]`, b6 непустой mod), пустой mod OK, mods куста; tdp_strict (отсутствие Root, ассет-путь `/tdp.config`, асимметрия harvestLevel/requiredHarvestLevel, приоритет ошибки значения фактора, harvestLevel 4294967297→1 и 4294967296→0, пути ассетов: относительный, `:r`, `:zz` (обёртка pathGet), `:arr[1]`, `?x` и `:r?x` directives, `//`, `./`, `/`, `/dir/`, `/a/:b`, `/a/?b`, отсутствующий ассет с subpath и без); grass g4 (inline damageTable + health 7 → total 7), g5 (asset string → factors/recovery), g6 (дефолт + health 7); rng-векторы; createItem по всем 6 типам и ошибкам (pool weight 0.1 → 0.10000000149011612, treasureBox `[7,"t1"]`/[`"t1"`,7], microdungeons null → `Improper conversion to JsonArray from null`); кодеки store и round-trip.

## Найденные и исправленные баги (в процессе E211-T1 до коммита)

1. `bps_tdp_strict`: `let found = 0i64` → на первом факторе обращение к `fv[0]` при пустом векторе (bounds_check trap). Исправлено: `let found = 0i64 - 1i64` (позже заменено вектором factors_t/factors_v).
2. `bps_key_opt`: использовал `spt_key_get`, который ошибается на отсутствующем ключе, тогда как Json::opt (StarJson.cpp:526-531) возвращает пусто. Переписано: проверка `.Object` → `star_json_get_key` → None на отсутствии/null; не-объект → ошибка `Cannot call get with key on Json type <t>, must be Object type`.
3. `bps_placement_or_empty`: `o ?? …` давал `view_escapes`; заменено на `if o is .Some(v) { return v.clone() }`.

## Расхождения с оригиналом

- modulus 0 в periodic → явная ошибка вместо UB/непортативного % 0.
- Индекс StaticRandom клампится к n-1: оригинал в верхнем хвосте может вернуть n (разыменование end); для n=2 кламп срабатывает и на UINT64_MAX-1, и на UINT64_MAX.
- `bps_trunc_i32`: NaN → INT_MIN (как и выход за диапазон) — платформенный выбор вместо UB; в оригинале NaN проходит проверки границ и даёт 0 при преобразовании (локальный Blood/compiler/eval/scalar.blood:336, compiler/asm/lower_x64.blood:185).
- microDungeon: дедупликация с сохранением порядка первого вхождения (StringSet = HashSet в оригинале без гарантии порядка).
- TileDamageParameters: строгая валидация из ассетов, без глобальных PlantDatabase-синглтонов; unknown factor с валидным числом → `Key … not found in Map::get()`; порядок факторов — порядок появления в JSON (в C++ не гарантирован: HashMap чтения, std::map хранения, HashMap вывода).
- Отрицательный modulus → ошибка `Maximum bound in randInt must be >= minimum bound!` (как в оригинале через проверку границ randInt).
- Семантика `Json::opt` и `Json::operator bool` воспроизведена (None на отсутствии/null, ошибка на не-объекте).
- `bps_build_damage`: damageTable читается раньше health (выбор; при ошибке в damageTable она приоритетна); health (дефолт 1.0) всегда перезаписывает total_health.
- Perlin store строгий (`bps_perlinf_store`): числовые поля типизированы, octaves → int32 wrap, `type` читается последним.
- `harvestLevel` хранится как uint32 (младшие 32 бита getUInt).
- `blockSeed` и seed Perlin в JSON пишутся знаковым i64-представлением (`star_json_u64_as_i64`), как `Json(unsigned long long)` в оригинале.

## Отложено (Deferred)

- Конструирование полной PlantDatabase/TerrainDatabase из реальных store/assets (типизированная валидация полей растений, кэш, reload); в E211 — только инъекция готовых определений через `BpsEnv.db`.
- WorldTemplate mode-фильтры (StarWorldTemplate.cpp:485-581), очереди/консьюмеры (StarWorldGeneration.cpp:845-856, 1061-1067), биомные слоты.
- Интеграция LiquidsDatabase: `liquidId`/`liquidName` уже есть в main.blood:55915-55942 (вне E211); в E211 — только комментарий-упоминание Area, потребитель отложен.
- Lua-биндинги (StarWorldLuaBindings.cpp:536-545 и др.).
- Полный TreeVariant/TileDamageParameters в составе Parallax/деревьев (см. E210); подключение к Parallax.
- Порядок итерации StringSet в microDungeon; порядок вычисления аргументов в getFloat/randf (на успешные трассы не влияет).

## Верификация

- Коммит кода E211-T1: `7f21aa1`; коммит исправлений r1: `be02746` (поверх `1bfedf0`).
- Gate на `be02746`: `blood check main.blood` → ok; `blood test --engine native main.blood` → `listed=0 picked=307 executed=307 passed=307 failed=0 skipped=0 refused=0` (exit 0; лог ORC `e211-full-test.log`); `blood lint main.blood` → 0 errors / 21290 warnings (лог `e211-lint.log`); `blood build --release --opt 2 -o bloodbound.exe` → ok; `bloodbound.exe --workshop D:/Steam/steamapps/workshop/content/211820` → `OK 102 sources, resolved /interface/windowconfig/title.config`, `Loaded /interface/title/starbound.png`, exit 0.
- E211-T2 r1 (codex-ver-07, HEAD `1bfedf0`, код `7f21aa1`): **REJECT** — отчёт `coord/reports/E211-T2--codex-ver-07--r1.md`. Подтверждены Б1–Б10 и неблокирующие замечания; порядок штатных RNG-бросков и все десять пересчитанных векторов StaticRandom совпали.
- E211-T2 r2 (codex-ver-07, HEAD после r1): ожидается.

## E211-T2 r1 (REJECT) — исправления в `be02746`

| Блокер | Исправление | Тесты (main.blood) |
|---|---|---|
| Б1 null в microdungeons | `spt_key_get_or(config,"microdungeons",spt_empty_arr())` + `plx_str_list` (raw get: дефолт только при отсутствии, null → `Improper conversion to JsonArray from null`) | E: `microdungeons:null`; B: variants 4294967296 с отсутствующим type |
| Б2 ошибки ключей bush shape | `bps_map_get` (66801) для `base` и `mods` → `Key '<k>' not found in Map::get()`; вложенный поиск имени мода остаётся `spt_key_get_or` | E: b5 `[{}]` → base, b6 непустой mod → mods, пустой mod OK |
| Б3 знак seed в store | `star_json_u64_as_i64` (7627, `@overflow(wrap) v.to_i64()`) для blockSeed (68097), perlin_to_json (53106), perlinf_to_json (53120), `tlr_params_to_json` (60309); чтение через getUInt | B: blockSeed как signed i64 |
| Б4 резолвер путей | `bps_asset_split`, `bps_path_err`, `bps_validate_base`, `bps_parse_index`, `bps_path_get_query`, новый `bps_asset_get` (67059) | E: относительный путь, `:r`, `:zz`, `:arr[1]`, directives, `//`, `./`, `/`, `/dir/`, `/a/:b`, `/a/?b`, отсутствующий ассет |
| Б5 builders и damageTable/health | `bps_build_damage` (67215) вызывается из grass/bush/tree/stem-only с дефолтами `/plants/{grass,bush,tree}Damage.config`; health перезаписывает total_health | E: g1/b1/t1 дефолты (recovery 0, req 1, total 1.0, max_effect 1.5), g4 inline+health 7, g5 asset string, g6 дефолт+health 7 |
| Б6 нестрогий Perlin store | `bps_perlinf_store` (68287) для densityFunction, modulusDistortion, весов | B: `frequency:"x"` в трёх позициях, частота раньше type, octaves wrap |
| Б7 потеря warning | `BpsDist.warns`; циклы random/periodic собирают `co.warn`; при ошибке возвращается частичная дистрибуция с warns (`de = d.clone(); de.warns = warnings`) | D: warns в random/periodic, отсутствие warns у microdungeon, сохранение warns при последующей ошибке |
| Б8 ширина variants | `plx_wrap_i32` до цикла | B: variants 4294967296 → 0 items, успех; 0 → успех |
| Б9 ширина harvestLevel | `req_harvest = hrv.0 & 4294967295u64` | E: 4294967297 → 1, 4294967296 → 0 |
| Б10 приоритет ошибки фактора | `spt_to_double` значения до `bps_tdt_from_name_ci` | E: `{"x":"bad"}` и `{"plantish":"bad"}` → `Improper conversion to double from string` |

Неблокирующие замечания r1 также учтены: формула `bps_sr_float` = `(h32 & 0x7fffffff)/2^31`; `bps_rng_randint` через дележ; word5 = 10060413906157009717; stem max читается один раз, foliage дважды, выбор пары — отдельный u64; комментарий о клампе n=2 (UINT64_MAX-1 и UINT64_MAX); `bps_trunc_i32` NaN → INT_MIN; в E добавлены pool weight 0.1 и `[7,"t1"]`/`[\"t1\",7]`; обновлены ссылки, карта строк, разделы «Расхождения» и «Отложено».
