# E210/M13i — Parallax + ParallaxLayer (JSON сохранённого слоя, DataStream wire, генератор buildLayer, fadeToSkyColor, createOverlay, store)

Originals read: `game/StarParallax.hpp` (1-78, full: ParallaxLayer 13-46, Parallax 50-78), `game/StarParallax.cpp` (12-26 defaults, 28-48 layer JSON ctor, 50-73 store, 74-83 addImageDirectives/fadeToSkyColor, 85-125 DataStream, 127-158 Parallax(asset, seed, origin, hue, tree), 160-178 Parallax(Json)/store, 181-193 fadeToSkyColor, 195-273 buildLayer), `core/StarDirectives.cpp` (409-431), `core/StarDataStreamExtra.hpp` (42-54, 245-311), `core/StarRandom.cpp` (78-110). Recon report: `coord/reports/E210-T1--codex-rcn-06--r1.md`.

Block marker in `main.blood`: `// ----- E210/M13i` at line 65177. Structs `PlxLayer` 65193-65218, `Plx` 65219-65226; strict JSON adapters 65227-65389 (`plx_key_*`, `plx_opt_*`, `plx_vec2b`, `plx_str_list`, JSON builders); layer default/JSON 65391-65501; fmt::to_string(float) 65502-65600 (`plx_fmt_f32` 65559); RNG 65601-65618; DataStream 65621-65755; directives/fade/sort/asset-width lookup 65756-65848; buildLayer 65849-66034; asset ctor 66035-66075; from_json/store/fade_to_sky/create_overlay 66076-66134; test helpers + 7 test blocks 66137-66569 (`bloodbound.E210 parallax layer default wire` 66157, `parallax layer custom wire` 66172, `parallax layer json` 66257, `parallax asset construct` 66322, `parallax build speed and repeat strictness` 66379, `parallax tree foliage stem branches` 66410, `parallax fade overlay and store` 66455); 8-й блок `bloodbound.E209 ambient loops precision` 66570-66618 (E209-T2).

Reused from earlier modules: `spt_key_get` / `spt_key_get_or` / `spt_to_double` / `spt_to_int` / `spt_to_uint` / `spt_to_string` / `spt_to_array` / `spt_to_object` / `spt_key_uint` / `spt_key_object` / `spt_vec2f` / `spt_vec2i` (54406-54536), `dir_parse` / `dir_append_to` / `dir_string` (42915-42950), `apath_relative_to` (43093), `starts_with_str` (4426), `str_replace_all` (5601), `color_to_hex` / `color_rgba_bytes` / `color_rgb_bytes` (259-316), `RandSrc` / `rs_new` / `rs_gen32` / `rs_randu64` (2194-2231), `ds_w_*` / `dsr_*` (4144-4221, 8722-8740), `star_json_*` (7623-7766), `jp_obj_set` (8469), `aps_empty_obj` (24094).

## Типы и дефолты (StarParallax.hpp:13-46, cpp:12-26)

`PlxLayer`: textures: Vec<str> (пуст), directives: Dirs (пуст), frame_number: u32 = 1, frame_offset: i64 = 0, animation_cycle: f32 = 1, alpha: f32 = 1, parallax_x/y: f32 = 0, repeat_x/y: u8 = 0 (байты, не bool), tile_limit_top/bottom: Option<f32> = None, vertical_origin/z_level: f32 = 0, offset_x/y: f32 = 0, tod: str = "", speed_x/y: f32 = 0, follows_wind: bool = false, wind_mult: Option<f32> = None, unlit: bool = false, light_mapped: bool = false, fade_percent: f32 = 0 (`plx_layer_default` 65391-65402).

`Plx`: seed: u64, vertical_origin: f32, tree: Option<std.json.Value>, hue_shift: f32, image_dir: str, layers: Vec<PlxLayer>. Дефолтного конструктора нет: `plx_asset_new` задаёт `image_dir = "/parallax/images/"`, `plx_from_json` берёт поля из JSON. Все операции — над значениями и возвращают копии, вход не мутируется.

## JSON сохранённого слоя (StarParallax.cpp:28-73)

`plx_layer_from_json` (65403-65477) читает 20 ключей в порядке:
1-5: textures (обязательный массив строк; дубликаты и пустой массив допустимы), directives (обязательная строка), frameNumber (int, дефолт 1; сужение u32), frameOffset (int, дефолт 0; сужение i32), animationCycle (f32, дефолт 1).
6-9: parallaxValue (обязательный Vec2F), repeat (обязательный Vec2B; байты: 256→0, −1→255), tileLimitTop / tileLimitBottom (независимые optFloat).
10-13: verticalOrigin, zLevel (обязательные f32), parallaxOffset (обязательный Vec2F), timeOfDayCorrelation (обязательная строка).
14-20: speed (обязательный float → speed_x), speedY (float, дефолт 0), followsWind (bool, дефолт false), windSpeedMultiplier (optFloat), unlit и lightMapped (обязательные bool), fadePercent (обязательный float).

`alpha` в JSON не читается и не пишется (загруженный слой стартует с alpha=1); `kind` не читается; лишние ключи игнорируются; `null` в optFloat — отсутствие; `null` в обязательном числовом поле — ошибка конверсии; `frameNumber:null` даёт дефолт 1 (get с дефолтом подставляет и на null), `speed:null` — ошибка.

`plx_layer_to_json` (65478-65501) пишет те же 20 ключей (включая анимационную тройку); отсутствующие опции → JSON null; `repeat` пишется как [u8, u8] и не нормализуется к 0/1.

## Parallax JSON, store, сортировка (StarParallax.cpp:160-179)

- `plx_from_json` (66078-66106): seed (u64; вход −1 → 18446744073709551615), verticalOrigin (f32), опциональный parallaxTreeVariant (отсутствие/null → None; иначе сырой JSON), hueShift (f32), imageDirectory (str), layers (обязательный массив). Каждый слой — `plx_layer_from_json`; затем стабильная сортировка по убыванию zLevel (`plx_sort_layers` 65826-65848, без пересчёта z; равные z сохраняют порядок встречи).
- `plx_store` (66108-66121): 6 ключей — seed (i64-биты u64), verticalOrigin, parallaxTreeVariant (сырой JSON или null), hueShift, imageDirectory, layers.
- Отличие: оригинал сериализует разобранный TreeVariant; здесь дерево хранится сырым JSON и переиздаётся как есть (лишние ключи сохраняются; валидация ленивая — только `foliageSettings.parallaxFoliage`, `stemDirectory`/`stemHueShift`, `foliageDirectory`/`foliageHueShift` при достижении ветки). Полные TreeVariant и TileDamageParameters отложены.

## DataStream wire (StarParallax.cpp:85-125)

Big-endian, без заголовка/выравнивания/версии/тега вида. Строки — UVLQ длины в байтах + UTF-8 байты; bool — байт 00/01 (чтение: любой ненулевой = true); Optional<f32> — байт наличия + 4 байта, false сбрасывает установленную опцию. `plx_layer_write` 65622-65650, `plx_layer_read_into` 65651-65751, `plx_layer_read` 65752-65755.

| # | Поле | Кодировка |
|---|---|---|
| 1 | textures | UVLQ count + строки по порядку |
| 2 | directives | сырая строка |
| 3 | alpha | f32 |
| 4 | parallaxValue | f32 x, f32 y |
| 5 | repeat | u8 x, u8 y |
| 6-7 | tileLimitTop, tileLimitBottom | Optional<f32> раздельно |
| 8-9 | verticalOrigin, zLevel | f32 |
| 10 | parallaxOffset | f32 x, f32 y |
| 11 | timeOfDayCorrelation | строка |
| 12 | speed | f32 x, f32 y |
| 13 | followsWind | bool |
| 14 | windSpeedMultiplier | Optional<f32> |
| 15-16 | unlit, lightMapped | bool |
| 17 | fadePercent | f32 |

`frameNumber`/`frameOffset`/`animationCycle` на проводе отсутствуют: `read_into` сохраняет их у существующего слоя (у свежего остаются 1, 0, 1). Векторы: дефолтный слой = 51 байт (`00 00 3f 80 00 00` + 45 нулевых), кастомный = 116 байт, без windMult = 112 байт, байт 43 — followsWind (`02` читается как true).

## RNG (StarRandom.cpp:78-110)

- `plx_randf01` (65601-65605): `(nextU32 & 0x7fffffff) / 2147483648.0f` во f32 — может достигать 1.
- `plx_randint(r, max)` (65607-65613): `randu64() / ((2^64-1)/(max+1))`; `max = -1` → явная ошибка `RandomSource::randInt: maximum bound wraps to a zero divisor` (отличие: в upstream нулевой делитель/UB); `max = 0` потребляет бросок и даёт 0.
- `plx_randf(r, lo, hi)` (65614-65618): `hi < lo` → `Maximum bound in randf must be >= minimum bound!`; равные границы всё равно потребляют бросок.
- Векторы: `rs_new(12345)` частоты 0.66382986, 0.60828614, 0.9912607, 0.30225497; seed слоя 12345 без roff: randf(0,0)=0, randf(0,1)=0.14208813; seed 12346 [1,3]: 1.8703344, 2.9547095; seed 12347 [1,3]: 2.231515, 1.3790836; с roff: seed 12346 → 718, [1,3]: 2.197117, 2.3327262; seed 12347 → 308: 2.561952, 1.8341687; seed 12345 randf(-2,2) = −0.33543587, randf(0,0.5) = 0.2693607; roff randInt(1000) = 127.

## Генератор buildLayer (StarParallax.cpp:127-158, 195-273)

`plx_asset_new(asset_file, seed, vertical_origin, hue_shift, tree, assets, widths)` (66035-66075):
- Инъектированные `assets: Vec<(str, Option<Json>)>` (`plx_asset_find` 65810-65825): Some → конфиг; Some None → `Error loading asset <file>`; отсутствует → `Could not read JSON asset <file>`.
- `verticalOrigin` ассета (float, дефолт 0) прибавляется к входному (10 + 2 = 12); `image_dir = "/parallax/images/"`; RNG `rs_new(seed)`.
- Обязательный массив `layers`; каждый элемент: обязательная строка `kind`, float `frequency` дефолт 1, затем бросок `plx_randf01`; пропуск если `draw > frequency` (равенство проходит). Пропущенные элементы не валидируют остальные ключи, но расходуют frequency-бросок. Семя слоя = `seed + число уже добавленных слоёв`.
- После сборки — стабильная сортировка по убыванию zLevel.

`plx_build_layer(ctx, layer_settings, kind, widths)` (65849-66034):
1. Ветки `foliage/` и `stem/` (case-sensitive): `foliage/` пропускается без дерева или при `foliageSettings.parallaxFoliage` = false (отсутствие/null флага — пропуск; null/не-объект foliageSettings при достижении — ошибка); `stem/` пропускается без дерева. Путь = каталог дерева + `parallax/` + kind с заменой ВСЕХ вхождений префикса на пустую строку + `/`. Остальной kind (в т.ч. пустой/неизвестный) → `imageDirectory + kind + "/"`; ошибки неизвестного kind нет.
2. Новый RNG с семенем `seed + appended`. `baseCount` (int, дефолт 1) → `randInt(baseCount-1)+1` → `base/<n>.png`; `modCount` (int, дефолт 0) → `randInt(modCount)` → `mod/<n>.png` только если ненулевой. Пути через `apath_relative_to`.
3. Обязательный `parallax`: строгий [x,y] или числовой скаляр (дублируется); `repeatY` дефолт false → repeat (1, repeatY); tileLimitTop/Bottom читаются только при repeatY=true. z = x + y. `offset` — массив, дефолт [0,0], берутся первые два числовых, лишние игнорируются. Если `noRandomOffset` (дефолт false) не true — к x прибавляется `randInt(width)` ширины базовой текстуры (`plx_width_find` 65799-65809; отсутствует → `Error loading asset <path>`). При noRandomOffset=true поиск ширины и бросок пропускаются.
4. `timeOfDayCorrelation` дефолт `""`. `minSpeed`/`maxSpeed` — по умолчанию 0 при отсутствии; не-массив → [value, 0]; null → ошибка конверсии; лишние элементы игнорируются; короткий массив → `Json::get(<i>) out of range`. speed_x = randf(minX,maxX), затем speed_y = randf(minY,maxY). `followsWind` (false), `windSpeedMultiplier` (optFloat), `unlit`/`lightMapped` (false).
5. `directives` (строка, дефолт пусто) + `hueshift=<значение>` (`plx_fmt_f32`; для tree-kind — hue дерева независимо от `nohueshift`, иначе общий hue, если `nohueshift` не true; ноль не особый случай). Затем `fadePercent` (0), `frameNumber` (1), `frameOffset` (0), `animationCycle` (1) в этом порядке; alpha остаётся дефолтной (1).

Строгие ошибки JSON — шаблоны оригинала: `Cannot call get with key on Json type <t>, must be Object type`, `No such key in Json::get("<k>")`, `Json::get(<i>) out of range`, `Improper conversion to double from <t>`, `Improper conversion to int from <t>`, `Improper conversion to unsigned int from <t>`, `Improper conversion to bool from <t>`, `Cannot convert from <t> to string`, `Improper conversion to JsonArray from <t>`, `Json not an array of size 2 in jsonToVec2F`, `Json not an array of size 2 in jsonToVec2B`.
Отличие: короткий `offset` даёт явную ошибку `Json::get(<i>) out of range` (в upstream — assert/непроверяемый доступ).

## fadeToSkyColor и createOverlay (StarParallax.cpp:74-83, 181-189)

- `plx_layer_fade` (65763-65776): только при `fadePercent > 0` добавляет директиву `fade=<6 нижних hex-цифр RGB>=<fmt::to_string(float)>` (`color_to_hex` даёт первые 6 hex; alpha неба игнорируется; clamp нет; повторный вызов добавляет ещё одну запись). Пример: sky (0x12,0x34,0xAB,0x7F), fadePercent 0.25 → `fade=1234ab=0.25`; 30.5 → `fade=1234ab=30.5`; 0 и −1 — без изменений.
- `plx_fade_to_sky` (66123-66131) применяет к копиям всех слоёв, сохраняя seed/hue_shift/vertical_origin и не мутируя вход.
- `plx_create_overlay(p, asset_file, assets, widths)` (66132-66134): новый `Plx` через `plx_asset_new` с тем же seed, текущим vertical_origin, hue и tree; origin нового ассета прибавляется к унаследованному (10+2−3 = 9), image_dir сбрасывается на `/parallax/images/`; слои старого параллакса не копируются.

## Тесты (7 блоков E210, 66157-66569)

- `parallax layer default wire`: дефолтный слой 51 байт, round-trip, alpha и анимационная тройка, version 0/21 не влияют.
- `parallax layer custom wire`: дубликаты/UTF-8 имена, UVLQ в байтах, repeat [2,255], windMult=0 (4 байта), bool 02 → true, сброс опций при отсутствии, сохранение анимационной тройки в read_into, 116/112 байт.
- `parallax layer json`: дефолты, null-семантика, repeat [true,false] / [256,-1], opt-лимиты, alpha игнорируется, все тексты ошибок.
- `parallax asset construct`: frequency-гейт (равенство проходит), пропуск без валидации, счёт appended в семени, RNG-векторы x/y [1,3], roff-векторы, unknown kind mystery, z=x+y, сортировка по z, origin ассета, отсутствие/ошибка ассета.
- `parallax build speed and repeat strictness`: границы speed, null/короткий массив, randf-ошибка, repeatY и tile limits, noRandomOffset и width lookup (включая отсутствие ширины), минимальный/отсутствующий baseCount/modCount.
- `parallax tree foliage stem branches`: skip без дерева, foliage flag false/отсутствует, каталоги stem/foliage, replace-all префикса, hue дерева против nohueshift, ленивые ошибки дерева.
- `parallax fade overlay and store`: fade-директивы, повторные вызовы, нулевой/отрицательный процент, RGB без alpha, fade_to_sky без мутации, createOverlay origin 9/image_dir/слой, store 6 ключей и round-trip, ошибки from_json, сортировка равных z.

## Отложено (E210-T1:105-125,137-144)

Рендерер (квады, тайлинг, кадры, lightmap, unlit/lightMapped, alpha), WorldClient (биомный кроссфейд, погодный overlay, wind-интеграция, сортировка (zLevel, verticalOrigin), time-of-day alpha), типизированный TreeVariant/TileDamageParameters и firstTreeType, реальные Root/assets worker и metadata cache ширины/текстур, PNG-декодирование/резидентность текстур, Lua-биндинги (в оригинале не найдены). Полный список расхождений и границ проверки — в отчёте E210-T1 (раздел Compatibility choices and verification limits).
