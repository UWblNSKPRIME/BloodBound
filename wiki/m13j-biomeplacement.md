# E211/M13j — StarBiomePlacement + PlantDatabase variant builders (BiomeItemDistribution, BiomeItem, TileDamageParameters strict, itemToPlace, static random, кодеки store)

Originals read: `game/StarBiomePlacement.hpp` (1-99, full), `game/StarBiomePlacement.cpp` (1-298, full: enum maps 9-47, createItem 64-145, ctor/store 147-231, toJson/mode/allItems/itemToPlace 231-291, enum-name helpers 293-296), `game/StarPlantDatabase.cpp` (9-102 shape/config builders, 155-181 stem, 217-220 foliage, 255-330 grass/bush), `game/StarTileDamage.cpp` (68-88 ctor 71-88, 136-146 toJson), `core/StarRandom.cpp` (77-110), `core/StarRandom.hpp` (132-149, 172-185), `core/StarStaticRandom.hpp` (8-118), `core/StarXXHash.hpp` (59-122, 134-156), `core/StarPerlin.hpp` (131-142, 271-310), `core/StarJson.cpp` (get 464-468, opt 526-531, operator bool 854-856, ptr 1026-1036, conversions 181-265/318-369/426-524). Recon: `coord/reports/E211-T1--codex-rcn-07--r1.md`.

## Карта блока в main.blood (66737-68863)

| Строки | Содержимое |
|---|---|
| 66737-66820 | enum-хелперы (mode/distribution case-insensitive), `bps_json_repr`, `bps_jat` (Json::get(index) с ошибками), `bps_kint_req`, `bps_json_size`, `bps_str_ends_with`, `bps_with_desc` |
| 66823-66856 | `BpsGrassDef/BushDef/StemDef/FoliageDef`, `BpsDb`, `BpsAsset`, `BpsEnv` (ready + db + assets: инъекция Root/Assets/PlantDatabase), `BpsGrass/BushShape/Bush/Tree/PoolRow/Item`, дефолты |
| 66859-66917 | `bps_asset_get`, `bps_*_def` (grass/bush/stem/foliage), `bps_tdt_from_name_ci` |
| 66920-66978 | `bps_tdp_strict` — строгий читатель TileDamageParameters из JSON-ассета (env.assets) |
| 66981-67179 | plant builders: `bps_descriptions`, `bps_build_grass`, `bps_key_opt`, `bps_bush_mods`, `bps_build_bush`, `bps_stem_shape`, `bps_foliage_shape`, `bps_build_tree`, `bps_build_tree_stem_only` |
| 67183-67523 | JSON-кодеки: `bps_jlist`, `bps_grass/bush/tree_to_json`, `bps_grass/bush/tree_from_json`, `bps_micro_set`, `bps_item_from_json`, `bps_item_to_json` |
| 67526-67554 | `bps_rand_f32`, `bps_randf_range`, `bps_rng_pick`, `bps_rng_randint` |
| 67557-67641 | `bps_xxh32_seeded` (@overflow(wrap)), `bps_sr_key/hash32/hash64/float/value_index` — StaticRandom (StarStaticRandom.hpp) |
| 67644-67890 | `bps_create_fail/ok`, `bps_create_item` (6 типов BiomeItem) |
| 67893-68177 | `BpsDist` + `bps_dist_default/from_config/from_store/to_json/mode/all_items`, `bps_str_payload`, `bps_trunc_i32`, `bps_item_to_place` |
| 68180-68253 | тест A `bloodbound.E211 biome placement static random helpers` |
| 68254-68368 | тест B `bloodbound.E211 biome placement parser and store` |
| 68369-68372 | хелпер `bps_placement_or_empty` (if-let Some → clone, иначе заглушка 999/999; `??` давал view_escapes) |
| 68374-68428 | тест C `bloodbound.E211 biome placement random distribution` |
| 68429-68576 | тест D `bloodbound.E211 biome placement periodic distribution` |
| 68577-68863 | тест E `bloodbound.E211 biome item creation and plants` |

## Типы, окружение и перечисления

- Area: 0 Surface, 1 Underground; Mode: 0 floor, 1 ceiling, 2 background, 3 ocean (StarBiomePlacement.hpp:28-35, имена 293-296); Distribution: 0 random, 1 periodic (hpp:75-81). Чтение имён case-insensitive через `color_name_eq`, ошибка `Key '<name>' not found in Map::get()` (StarBiMap.hpp:213-221).
- BiomeItem kind: 0 grass, 1 bush, 2 treePair, 3 objectPool, 4 treasureBoxSet, 5 microDungeon (StarBiomePlacement.hpp:8-20: variant-порядок). Теги store — точного регистра: `"grass"`, `"bush"`, `"treePair"`, `"objectPool"`, `"treasureBoxSet"`, `"microDungeon"`.
- `BpsEnv`: `ready` (есть Root) + `db` (plant database: grasses/bushes/stems/foliages с готовыми settings и tile_damage) + `assets` (JSON-ассеты по пути). Отсутствие Root → `Root::singleton() called with no Root instance available` (StarRoot.cpp:68-72); отсутствующий ассет → `Error loading asset <path>`.
- `BpsDist`: mode, distribution, priority f32, block_prob f32, block_seed u64, random_items Vec<BpsItem>, density/distortion PerlinF, modulus i32, modulus_offset i64, weighted Vec<BpsWeighted{item, weight}> (StarBiomePlacement.hpp:53-97).

## TileDamageParameters strict (StarTileDamage.cpp:71-88)

NaNbps_tdp_strict(cfg, env)`: строка-путь → `bps_asset_get`; обязательные ключи `damageFactors` (объект; enum-имена факторов case-insensitive через таблицу; неизвестное → `Key '<x>' not found in Map::get()`) и `damageRecovery` (f32). Дефолты: `maxEffect 1.5`, `totalHealth 1.0`, `requiredHarvestLevel/harvestLevel` → 1; прочие `0`. Факторы пишутся в порядке первого появления, повторное имя перезаписывает значение на месте.

Подтверждённая асимметрия оригинала (StarTileDamage.cpp:71-88 vs 136-146): конструктор читает `"harvestLevel"` (дефолт 1), а toJson пишет `"requiredHarvestLevel"`; поэтому `tdp_default()` (req_harvest 0) после round-trip через JSON даёт req_harvest 1.

## Plant builders (StarPlantDatabase.cpp:9-102, 155-181, 217-220, 255-330)

- `bps_build_grass(env, name, hue)` (261-285): нет имени → `grass '<n>' not found in plant database`; `images` обязателен (массив строк; пустой допустим); `ceiling` bool дефолт false; `ephemeral` дефолт true; descriptions = `bps_descriptions`: исходные stemDescription/description, при отсутствии description → имя растения, для bush → `"<bush> with <mod>"`.
- `bps_bush_mods(env, bush)` (299-305): нет куста → `Key '<n>' not found in Map::get()`; `mods` отсутствует/null → пустой список; не массив → `Improper conversion to JsonArray from <type>`.
- `bps_build_bush(env, bush, base_hue, mod_name, mod_hue)` (306-328): shapes[i].mods[mod_name] → список файлов (нет мода → пустой список); пустой `mod_name` тоже даёт пустые списки; descriptions.description = `"<bush> with <mod>"`.
- `bps_build_tree(env, stem, stem_hue, foliage, foliage_hue)` (217-220): нет пары → `stemName '<s>' or foliageName '<f>' not found in plant database`; `bps_build_tree_stem_only` → `stemName '<s>' not found in plant database`; `bps_stem_shape/foliage_shape` читают `settings.shape` из db (Key … not found in Map::get()). Поля дерева: stem_dir/foliage_dir, сырые settings, hues, descriptions (`stemDescription` + `"<stem> with <foliage>"`/`"<stem>"`), ceiling/ephemeral, stem_drop/foliage_drop (dropConfig, дефолт {}) (hpp:60-74).
- `bps_key_opt`: семантика Json::opt(key) (StarJson.cpp:526-531, ptr 1026-1036, operator bool 854-856): не-объект → ошибка `Cannot call get with key on Json type <t>, must be Object type`; отсутствующий/null → None; иначе Some.

## Кодеки BiomeItem (StarBiomePlacement.cpp:9-47) и store

- `bps_item_from_json` (361-466): store — массив [tag, payload]; неизвестный тег → `Unrecognized biome item type '<repr>'`. Payload: grass/bush/treePair — объекты variant-полей; objectPool — rows [weight, name] (вес f32→f64; неположительные отбрасываются; сумма в double), `pool_total` и параметры; treasureBoxSet — строка; microDungeon — массив строк через `bps_micro_set` (дедупликация с сохранением первого вхождения).
- `bps_item_to_json` (468-523): обратное преобразование; kind вне 0..5 → `Unrecognized biome item type`.
- `bps_dist_from_store` (215-229): все 11 ключей обязательны в порядке объявления: mode, distribution, priority, blockProbability, blockSeed, randomItems, densityFunction, modulusDistortion, modulus, modulusOffset, weightedItems; неактивные поля тоже читаются.
- `bps_dist_to_json` (231-247): те же 11 ключей в порядке объявления; PerlinF — через `perlinf_to_json` (E210).
- Вектор store для microDungeon: `["microDungeon",["B","A","C"]]`; treasureBoxSet: `["treasureBoxSet","t1"]`.

## RNG и StaticRandom (StarRandom.cpp:77-110, StarStaticRandom.hpp:8-118, StarXXHash.hpp)

- `bps_rand_f32` = randf01: `(nextU32 & 0x7fffffff) / 2147483648.0f` во f32 (может достигать 1). `bps_randf_range(r, lo, hi)`: `hi < lo` → `Maximum bound in randf must be >= minimum bound!`; равные границы всё равно потребляют бросок.
- `bps_rng_pick(r, n)` (randFrom): n=0 → None без броска; n=1 → Some(0) с одним броском; n>1 → `randInt(n-1)`.
- `bps_rng_randint(r, lo, hi)`: `hi < lo` → `Maximum bound in randInt must be >= minimum bound!`; формула `lo + (randu64() % (hi-lo+1))`-эквивалент через масштаб.
- StaticRandom: ключ = x (i32 LE) + y (i32 LE) + seed (u64 LE) → XXH32/XXH64 (seed 0) → `bps_sr_float(h32)` = `(h32 >> 8) * (1/16777216)` (24-битная мантисса); `bps_sr_value_index(h64, n) = (h64 / (2^64 / n))` с клампом к n-1 в верхнем хвосте (документированное расхождение).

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
| tree | `treeStemList`/treeFoliageList` дефолт []; декартово произведение stem-major без дублей-исключений; пара валидна при точном совпадении shape, либо foliage == "" (stem-only, shape-лукапы пропускаются). Оба списка непусты и пар нет → warning `Specified stemList and foliageList, but no matching pairs found.`, item None, err ""; всегда 3 randf (выбор пары + 2 hue × treeStemHueShiftMax/treeFoliageHueShiftMax, каждое читается дважды, дефолт 0); foliage-выбор пуст → две stem-only варианта; stem-выбор пуст → None |
| object | обязательный `objectSets` массив; pick; у выбранного — `parameters` (дефолт {}), затем обязательный `pool`; строка pool = [weight, name] ровно из 2 элементов (иначе `Wrong size for objects weight / list pair in biome items`); вес `f32→f64`, неположительные и 0 отбрасываются, сумма в double, порядок/дубликаты сохраняются; пустой пул — валиден |
| treasureBox | обязательный `treasureBoxSets` массив; строка только выбранного элемента (пусто → null → `Cannot convert from null to string`); 1 бросок pick |
| microdungeon | `microdungeons` дефолт []; строгий список строк; `bps_micro_set`: дедупликация с сохранением первого вхождения (в оригинале StringSet без гарантии порядка — расхождение); без RNG |

Периодический симулятор (seed 42, variants 2, modulus 2, microdungeons ["A"]): offset 2, density seed word2, distortion seed word3, weight seeds word4 (10456940021669318279) / word5 (10060436157009717); density typ1 oct1 freq 0.1f32 amp1 bias2 alpha2 beta2; distortion typ1 oct1 freq 0.5f32 amp0 bias0 alpha2 beta2; weights typ1 oct1 freq 0.1f32 amp1 bias0 alpha2 beta2; itemToPlace(0,0) → Some micro ["A"], priority 0; (1,0)/(−1,0) отсутствуют. TREE WITH PAIRS: item0 stemHue −8.184955596923828, folHue −0.8819625377655029, altHue −3.3152995109558105, weight seed 10700622496138603827; item1 stemHue 8.013138771057129, folHue 0.13191843032836914, altHue 2.7945876121520996, weight seed 12096666075834954915. BUSH: blockSeed word1, pick 0, modIdx 1 → "m2", baseHue −0.3662562966346741f32, modHue 0.14517679810523987f32.

## Дистрибуции (StarBiomePlacement.cpp:147-291)

- `bps_dist_from_config(cfg, seed, biome_hue, env)` (157-213): RandomSource(seed); mode (строка, дефолт "floor"), priority (f32, 0), variants (int, 1); `distribution` дефолт {} только при отсутствии ключа; строка → резолв через assets (нужен Root); обязательный строковый type. Random: обязательный blockProbability, один randu64 → block_seed, затем variants × createItem с общим RNG (ошибка createItem возвращается; None-результаты пропускаются). Periodic: octaves (int→u32, 1), alpha 2, beta 2, modulusVariance 0, densityPeriod 10, densityOffset 2, typePeriod 10, modulus (int, 1); randInt(-modulus, modulus) → offset; 2 randu64 → density (1/densityPeriod, 1, densityOffset) и distortion (1/modulus, variance, 2·variance); после каждого успешного item — новый seed для веса (1/typePeriod, 1, 0). Неположительный variants пропускает создание item, но не настройку дистрибуции; вероятность не клампится; отрицательный modulus падает на проверке границ RNG.
- `bps_trunc_i32`: float→int32 как cvttss2si; выход за диапазон/NaN → INT_MIN (документированный платформенный выбор вместо UB).
- `bps_dist_mode` (249-251); `bps_dist_all_items` (253-264): порядок списка, дубликаты сохраняются.
- `bps_item_to_place(d, x, y)` (266-291): Random — h32(x,y,block_seed) → roll ≤ block_prob (включительно) → h64 → индекс (пустой список → дефолтный item); Periodic — density(x,y) > 0 → distortion(x,y) → проверка `modulus == 0` → явная ошибка `"Division by zero: modulus is 0 in periodic biome item distribution"` (расхождение: в оригинале UB/непортативно) → `(int)(float(wrap_i32(x + offset)) + distortion) % modulus == 0` → argmax веса (строгое >, первый побеждает; пустой список → None); priority = d.priority.

## Тесты (5 блоков, все PASS)

- A `E211 biome placement static random helpers` (68180-68253): XXH32-векторы, ключи, hash32/hash64/float/value_index для двух сидов, кламп хвоста, MWC randf/randf_range/pick/randint и их ошибки.
- B `E211 biome placement parser and store` (68254-68368): именованные enum-ошибки, from_config random/periodic, дефолты, variants ≤ 0, строковый distribution через assets и отсутствие Root, from_store (обязательность 11 ключей), to_json, all_items.
- C `E211 biome placement random distribution` (68374-68428): blockSeed/pick/roll, включительная граница blockProbability, дефолтный item при пустом списке, порядок и приоритеты.
- D `E211 biome placement periodic distribution` (68429-68576): сид-векторы Perlin-полей, itemToPlace(0,0)/(1,0)/(−1,0), modulus 0 → ошибка, отрицательный modulus, variants 0.
- E `E211 biome item creation and plants` (68577-68863): buildGrass/Bush/Tree/StemOnly, mods, shapes, tdp_strict (включая ассет-путь, отсутствие Root, асимметрию harvestLevel), rng-векторы, createItem по всем 6 типам и ошибкам, кодеки store.

## Найденные и исправленные баги (в процессе E211-T1 до коммита)

1. `bps_tdp_strict`: `let found = 0i64` → на первом факторе обращение к `fv[0]` при пустом векторе (bounds_check trap). Исправлено: `let found = 0i64 - 1i64`.
2. `bps_key_opt`: использовал `spt_key_get`, который ошибается на отсутствующем ключе, тогда как Json::opt (StarJson.cpp:526-531) возвращает пусто. Переписано: проверка `.Object` → `star_json_get_key` → None на отсутствии/null; не-объект → ошибка `Cannot call get with key on Json type <t>, must be Object type`.
3. `bps_placement_or_empty`: `o ?? …` давал `view_escapes`; заменено на `if o is .Some(v) { return v.clone() }`.

## Расхождения с оригиналом

- modulus 0 в periodic → явная ошибка вместо UB/непортативного % 0.
- Индекс StaticRandom клампится к n-1 (оригинальная формула в верхнем хвосте может дать n).
- microDungeon: дедупликация с сохранением порядка первого вхождения (StringSet в оригинале без гарантии порядка).
- TileDamageParameters: строгая валидация из ассетов, без глобальных PlantDatabase-синглтонов; unknown factor → `Key … not found in Map::get()`.
- Отрицательный modulus → ошибка `Maximum bound in randInt must be >= minimum bound!` (как в оригинале через проверку границ randInt).
- Семантика `Json::opt` и `Json::operator bool` воспроизведена (None на отсутствии/null, ошибка на не-объекте).

## Отложено (Deferred)

- Конструирование PlantDatabase из реальных store/assets (типизированная валидация полей растений, кэш, reload).
- WorldTemplate mode-фильтры, очередь, консьюмеры, биомные слоты (StarWorldTemplate.cpp:485-581), LiquidsDatabase (StarLiquidsDatabase.cpp:105-115), Lua-биндинги (StarWorldLuaBindings.cpp:536-545 и др.).
- Полный TreeVariant/TileDamageParameters в составе Parallax/деревьев (см. E210).
- Порядок итерации StringSet в microDungeon; порядок вычисления аргументов в getFloat/randf.

## Верификация

- Gate E211-T1: `blood test --engine native main.blood` → 307/307 passed; `blood lint main.blood` → 0 errors (21140 warnings); `blood build --release --opt 2` → ok (1255424 байт); `bloodbound.exe --workshop D:/Steam/steamapps/workshop/content/211820` → base + ~25 pak/workshop + opensb_base.
- Коммит кода: `7f21aa1`.
- E211-T2 (независимая верификация, codex-ver-07): ожидается.
