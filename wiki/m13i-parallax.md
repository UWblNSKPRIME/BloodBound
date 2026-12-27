# E210/M13i — Parallax + ParallaxLayer (JSON сохранённого слоя, DataStream wire, генератор buildLayer, fadeToSkyColor, createOverlay, store)

Originals read: `game/StarParallax.hpp` (1-78, full: ParallaxLayer 13-46, Parallax 50-78), `game/StarParallax.cpp` (12-26 defaults, 28-48 layer JSON ctor, 50-73 store, 74-83 addImageDirectives/fadeToSkyColor, 85-125 DataStream, 127-158 Parallax(asset, seed, origin, hue, tree), 160-179 Parallax(Json)/store, 181-185 fadeToSkyColor, 187-189 createOverlay, 191-193 layers, 195-273 buildLayer), `core/StarDirectives.cpp` (266-282 wire, 115-132 `+=`), `core/StarDataStreamExtra.hpp` (42-54, 245-311), `core/StarRandom.cpp` (78-110). Recon report: `coord/reports/E210-T1--codex-rcn-06--r1.md`.

Block marker in `main.blood`: `// ----- E210/M13i` at line 65179 (нумерация после исправлений E210-T2 r1). Structs `PlxLayer` 65195-65220, `Plx` 65221-65228; strict JSON adapters 65229-65391 (`plx_key_*`, `plx_opt_*`, `plx_vec2b` 65340, `plx_str_list` 65351, JSON builders); layer default/JSON 65393-65503; fmt::to_string(float) 65504-65654 (`plx_u64_digits` 65507, `plx_fmt_is_tie` 65563, `plx_fmt_pick_upper` 65589, `plx_fmt_f32` 65594); RNG 65655-65674; DataStream 65677-65810; directives/fade/sort/asset-width lookup 65811-65899; buildLayer 65901-66092 (`plx_seed_add` 65905-65906); asset ctor 66093-66133; from_json/store/fade_to_sky/create_overlay 66134-66192; test helpers + 8 test blocks E210 66195-66734 (`bloodbound.E210 parallax layer default wire` 66215, `parallax layer custom wire` 66230, `parallax layer json` 66315, `parallax asset construct` 66380, `parallax build speed and repeat strictness` 66437, `parallax tree foliage stem branches` 66468, `parallax fade overlay and store` 66513, `parallax verification fixes b1 b2 b3` 66678-66734); блок `bloodbound.E209 ambient loops precision` 66628-66675 (E209-T2). У последнего блока теста E210 последняя проверка на 66733, закрывающая скобка 66734, строки 66735-66736 пусты (замечание r3).

Reused from earlier modules: `spt_key_get` / `spt_key_get_or` / `spt_to_double` / `spt_to_int` / `spt_to_uint` / `spt_to_string` / `spt_to_array` / `spt_vec2f` (54406-54536), `dir_parse` / `dir_append_to` / `dir_string` (42917-42957; `dir_append_to` 42952-42957), `apath_relative_to` (43095-43096), `starts_with_str` (4426), `str_replace_all` (5601), `color_to_hex` / `color_rgba_bytes` / `color_rgb_bytes` (259-330), `RandSrc` / `rs_new` / `rs_gen32` / `rs_randu64` (2194-2231), `ds_w_*` / `dsr_*` (4144-4221, 8722-8740; `dsr_bool` 8724; Maybe-хелперы 29543-29556), `star_json_*` (7610-7768), `jp_obj_set` (8471), `aps_empty_obj` (24096). `spt_to_object`, `spt_key_uint`, `spt_key_object`, `spt_vec2i` адаптерам этого блока не нужны. `star_json_opt_int` (7631-7641) с исправления E210-T2 r1 сначала берёт точный `as_i64()`, затем усечение `as_f64()`.

## Типы и дефолты (StarParallax.hpp:13-46, cpp:12-26)

`PlxLayer`: textures: Vec<str> (пуст), directives: Dirs (пуст), frame_number: u32 = 1, frame_offset: i64 = 0, animation_cycle: f32 = 1, alpha: f32 = 1, parallax_x/y: f32 = 0, repeat_x/y: u8 = 0 (байты, не bool), tile_limit_top/bottom: Option<f32> = None, vertical_origin/z_level: f32 = 0, offset_x/y: f32 = 0, tod: str = "", speed_x/y: f32 = 0, follows_wind: bool = false, wind_mult: Option<f32> = None, unlit: bool = false, light_mapped: bool = false, fade_percent: f32 = 0 (`plx_layer_default` 65393-65403).

`Plx`: seed: u64, vertical_origin: f32, tree: Option<std.json.Value>, hue_shift: f32, image_dir: str, layers: Vec<PlxLayer>. Дефолтного конструктора нет: `plx_asset_new` задаёт `image_dir = "/parallax/images/"`, `plx_from_json` берёт поля из JSON. Все операции — над значениями и возвращают копии, вход не мутируется.

## JSON сохранённого слоя (StarParallax.cpp:28-73)

`plx_layer_from_json` (65405-65478) читает 20 ключей в порядке:
1-5: textures (обязательный массив строк; дубликаты и пустой массив допустимы), directives (обязательная строка), frameNumber (int, дефолт 1; сужение u32), frameOffset (int, дефолт 0; сужение i32), animationCycle (f32, дефолт 1).
6-9: parallaxValue (обязательный Vec2F), repeat (обязательный Vec2B; байты: 256→0, −1→255), tileLimitTop / tileLimitBottom (независимые optFloat).
10-13: verticalOrigin, zLevel (обязательные f32), parallaxOffset (обязательный Vec2F), timeOfDayCorrelation (обязательная строка).
14-20: speed (обязательный float → speed_x), speedY (float, дефолт 0), followsWind (bool, дефолт false), windSpeedMultiplier (optFloat), unlit и lightMapped (обязательные bool), fadePercent (обязательный float).

`alpha` в JSON не читается и не пишется (загруженный слой стартует с alpha=1); `kind` не читается; лишние ключи игнорируются; `null` в optFloat — отсутствие; `null` в обязательном числовом поле — ошибка конверсии; `frameNumber:null` даёт дефолт 1 (get с дефолтом подставляет и на null), `speed:null` — ошибка.

`plx_layer_to_json` (65480-65503) пишет те же 20 ключей (включая анимационную тройку); отсутствующие опции → JSON null; `repeat` пишется как [u8, u8] и не нормализуется к 0/1.

## Parallax JSON, store, сортировка (StarParallax.cpp:160-179)

- `plx_from_json` (66136-66164): seed (u64; вход −1 → 18446744073709551615), verticalOrigin (f32), опциональный parallaxTreeVariant (отсутствие/null → None; иначе сырой JSON), hueShift (f32), imageDirectory (str), layers (обязательный массив). Каждый слой — `plx_layer_from_json`; затем стабильная сортировка по убыванию zLevel (`plx_sort_layers` 65882-65899, без пересчёта z; равные z сохраняют порядок встречи).
- `plx_store` (66166-66179): 6 ключей — seed (i64-биты u64), verticalOrigin, parallaxTreeVariant (сырой JSON или null), hueShift, imageDirectory, layers.
- Отличие: оригинал сериализует разобранный TreeVariant; здесь дерево хранится сырым JSON и переиздаётся как есть (лишние ключи сохраняются; валидация ленивая — только `foliageSettings.parallaxFoliage`, `stemDirectory`/`stemHueShift`, `foliageDirectory`/`foliageHueShift` при достижении ветки). Полные TreeVariant и TileDamageParameters отложены.

## DataStream wire (StarParallax.cpp:85-125)

Big-endian, без заголовка/выравнивания/версии/тега вида. Строки — UVLQ длины в байтах + UTF-8 байты; bool — байт 00/01 (чтение: любой ненулевой = true); Optional<f32> — байт наличия + 4 байта, false сбрасывает установленную опцию. `plx_layer_write` 65678-65704, `plx_layer_read_into` 65707-65807, `plx_layer_read` 65808-65810.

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

`frameNumber`/`frameOffset`/`animationCycle` на проводе отсутствуют: `read_into` сохраняет их у существующего слоя (у свежего остаются 1, 0, 1). Векторы: дефолтный слой = 51 байт (`00 00 3f 80 00 00` + 45 нулевых), кастомный = 116 байт, без windMult = 112 байт, followsWind — байт с индексом 43 (с нуля) у дефолтного слоя и 104 у обоих custom (доп. 28 байт текстур с длинами, 26 директив, 4 top, 3 tod: 43+61=104); `windSpeedMultiplier` идёт после него; `02` в байте bool читается как true. При обрыве чтения Blood возвращает false, оставляя у входного слоя прежний список textures (C++ очищает список и вставляет прочитанные элементы по одному, `StarDataStream.hpp:336-344`): состояние результата при false не определено.

## RNG (StarRandom.cpp:78-110)

- `plx_randf01` (65657-65661): `(nextU32 & 0x7fffffff) / 2147483648.0f` во f32 — может достигать 1.
- `plx_randint(r, max)` (65663-65669): `randu64() / ((2^64-1)/(max+1))`; `max = -1` → явная ошибка `RandomSource::randInt: maximum bound wraps to a zero divisor` (отличие: в upstream нулевой делитель/UB); `max = 0` потребляет бросок и обычно даёт 0, но при слове UINT64_MAX формула даёт 1 (`randu64 / (UINT64_MAX / 1)`).
- `plx_randf(r, lo, hi)` (65670-65674): `hi < lo` → `Maximum bound in randf must be >= minimum bound!`; равные границы всё равно потребляют бросок.
- Векторы: `rs_new(12345)` частоты 0.66382986, 0.60828614, 0.9912607, 0.30225497; seed слоя 12345 без roff: randf(0,0)=0, randf(0,1)=0.14208813; seed 12346 [1,3]: 1.8703344, 2.9547095; seed 12347 [1,3]: 2.231515, 1.3790836; с roff: seed 12346 → 718, [1,3]: 2.197117, 2.3327262; seed 12347 → 308: 2.561952, 1.8341687; seed 12345 randf(-2,2) = −0.33543587, randf(0,0.5) = 0.2693607; roff randInt(1000) = 127.

## Генератор buildLayer (StarParallax.cpp:127-158, 195-273)

`plx_asset_new(asset_file, seed, vertical_origin, hue_shift, tree, assets, widths)` (66093-66133):
- Инъектированные `assets: Vec<(str, Option<Json>)>` (`plx_asset_find` 65866-65881): запись найдена со значением Some(конфиг) → конфиг; запись найдена со значением None → `Error loading asset <file>`; записи нет → `Could not read JSON asset <file>`.
- `verticalOrigin` ассета (float, дефолт 0) прибавляется к входному (10 + 2 = 12); `image_dir = "/parallax/images/"`; RNG `rs_new(seed)`.
- Обязательный массив `layers`; каждый элемент: обязательная строка `kind`, float `frequency` дефолт 1, затем бросок `plx_randf01`; пропуск если `draw > frequency` (равенство проходит). Пропущенные элементы не валидируют остальные ключи, но расходуют frequency-бросок. Семя слоя = `seed + число уже добавленных слоёв` (беззнаковая сумма с переходом через ноль: `plx_seed_add` 65905-65906 под `@overflow(wrap)`, вызов 65939; UINT64_MAX + 1 = 0).
- После сборки — стабильная сортировка по убыванию zLevel.

`plx_build_layer(ctx, layer_settings, kind, widths)` (65907-66092):
1. Ветки `foliage/` и `stem/` (case-sensitive): `foliage/` пропускается без дерева или при `foliageSettings.parallaxFoliage` = false (отсутствие/null флага — пропуск; null/не-объект foliageSettings при достижении — ошибка); `stem/` пропускается без дерева. Путь = каталог дерева + `parallax/` + kind с заменой ВСЕХ вхождений префикса на пустую строку + `/`. Остальной kind (в т.ч. пустой/неизвестный) → `imageDirectory + kind + "/"`; ошибки неизвестного kind нет.
2. Новый RNG с семенем `seed + appended`. `baseCount` (int, дефолт 1) → `randInt(baseCount-1)+1` → `base/<n>.png`; `modCount` (int, дефолт 0) → `randInt(modCount)` → `mod/<n>.png` только если ненулевой. Пути через `apath_relative_to`.
3. Обязательный `parallax`: строгий [x,y] или числовой скаляр (дублируется); `repeatY` дефолт false → repeat (1, repeatY); tileLimitTop/Bottom читаются только при repeatY=true. z = x + y. `offset` — массив, дефолт [0,0], берутся первые два числовых, лишние игнорируются. Если `noRandomOffset` (дефолт false) не true — к x прибавляется `randInt(width)` ширины базовой текстуры (`plx_width_find` 65855-65865; отсутствует → `Error loading asset <path>`). При noRandomOffset=true поиск ширины и бросок пропускаются.
4. `timeOfDayCorrelation` дефолт `""`. `minSpeed`/`maxSpeed` — по умолчанию 0 при отсутствии; не-массив → [value, 0]; null → ошибка конверсии; лишние элементы игнорируются; короткий массив → `Json::get(<i>) out of range`. speed_x = randf(minX,maxX), затем speed_y = randf(minY,maxY). `followsWind` (false), `windSpeedMultiplier` (optFloat), `unlit`/`lightMapped` (false).
5. `directives` (строка, дефолт пусто) + `hueshift=<значение>` (`plx_fmt_f32` 65594-65654: минимум значащих цифр 1..9; при нескольких подряд round-trip кандидатах выбирается ближайший к точному значению, точная середина (`plx_fmt_is_tie` 65563-65588) — к чётной последней цифре; для tree-kind — hue дерева независимо от `nohueshift`, иначе общий hue, если `nohueshift` не true; ноль не особый случай). Затем `fadePercent` (0), `frameNumber` (1), `frameOffset` (0), `animationCycle` (1) в этом порядке; alpha остаётся дефолтной (1).

Строгие ошибки JSON — шаблоны оригинала: `Cannot call get with key on Json type <t>, must be Object type`, `No such key in Json::get("<k>")`, `Json::get(<i>) out of range`, `Improper conversion to double from <t>`, `Improper conversion to int from <t>`, `Improper conversion to unsigned int from <t>`, `Improper conversion to bool from <t>`, `Cannot convert from <t> to string`, `Improper conversion to JsonArray from <t>`, `Json not an array of size 2 in jsonToVec2F`, `Json not an array of size 2 in jsonToVec2B`.
Отличие: короткий `offset` даёт явную ошибку `Json::get(<i>) out of range` (в upstream — assert/непроверяемый доступ).

## fadeToSkyColor и createOverlay (StarParallax.cpp:74-83, 181-189)

- `plx_layer_fade` (65819-65831): только при `fadePercent > 0` добавляет директиву `fade=<6 нижних hex-цифр RGB>=<fmt::to_string(float)>` (`color_to_hex` даёт первые 6 hex; alpha неба игнорируется; clamp нет; повторный вызов добавляет ещё одну запись). Пример: sky (0x12,0x34,0xAB,0x7F), fadePercent 0.25 → `fade=1234ab=0.25`; 30.5 → `fade=1234ab=30.5`; 0 и −1 — без изменений.
- `plx_fade_to_sky` (66181-66188) применяет к копиям всех слоёв, сохраняя seed/hue_shift/vertical_origin и не мутируя вход.
- `plx_create_overlay(p, asset_file, assets, widths)` (66190-66192): новый `Plx` через `plx_asset_new` с тем же seed, текущим vertical_origin, hue и tree; origin нового ассета прибавляется к унаследованному (10+2−3 = 9), image_dir сбрасывается на `/parallax/images/`; слои старого параллакса не копируются.

## Тесты (8 блоков E210, 66215-66734)

- `parallax layer default wire`: дефолтный слой 51 байт, round-trip, alpha и анимационная тройка; независимость от версии 0/21 следует из cpp:85-125 и StarDataStream.cpp:285-291 (в тесте версия не параметризуется).
- `parallax layer custom wire`: дубликаты/UTF-8 имена, UVLQ в байтах, repeat [2,255], windMult=0 (4 байта), bool 02 → true, сброс опций при отсутствии, сохранение анимационной тройки в read_into, 116/112 байт.
- `parallax layer json`: дефолты, null-семантика, repeat [true,false] / [256,-1], opt-лимиты, alpha игнорируется, основные тексты ошибок (не все ветки).
- `parallax asset construct`: frequency-гейт (равенство проходит), пропуск без валидации, счёт appended в семени, RNG-векторы x/y [1,3], roff-векторы, unknown kind mystery, z=x+y, сортировка по z, origin ассета, отсутствие/ошибка ассета.
- `parallax build speed and repeat strictness`: границы speed, null/короткий массив, randf-ошибка, repeatY и tile limits, noRandomOffset и width lookup (включая отсутствие ширины); baseCount/modCount здесь явно не задаются (дефолты).
- `parallax tree foliage stem branches`: skip без дерева, foliage flag false/отсутствует, каталоги stem/foliage, replace-all префикса, hue дерева против nohueshift, ленивые ошибки дерева.
- `parallax fade overlay and store`: fade-директивы, повторные вызовы, нулевой/отрицательный процент, RGB без alpha, fade_to_sky без мутации, createOverlay origin 9/image_dir/слой, store 6 ключей и round-trip, ошибки from_json, сортировка равных z.
- `parallax verification fixes b1 b2 b3`: переполнение семени (UINT64_MAX + 1 = 0, второй слой равен сборке с seed 0 и через overlay), точный int64 до сужения (repeat/frameNumber 9007199254740993 → 1 и 9007199254740995 → 3 в сохранённом слое; 9007199254740993 = 2^53+1 проверяется и в saved JSON с frameNumber), ties-to-even форматтера (`2097152.25` → `2097152.2`, `±1.00390625` → `±1.0039062`, директива fade с fadePercent 2097152.25), перенос разряда (0.01f → `0.01`, −0.01f → `-0.01`, 0.0001f → `0.0001`, 0.00001f → `1e-05`, директивы fade 0.01 и 0.5).

## Отложено (E210-T1:105-125,137-144)

Рендерер (квады, тайлинг, кадры, lightmap, unlit/lightMapped, alpha), WorldClient (биомный кроссфейд, погодный overlay, wind-интеграция, сортировка (zLevel, verticalOrigin), time-of-day alpha), типизированный TreeVariant/TileDamageParameters и firstTreeType, реальные Root/assets worker и metadata cache ширины/текстур, PNG-декодирование/резидентность текстур, Lua-биндинги (в оригинале не найдены). Полный список расхождений и границ проверки — в отчёте E210-T1 (раздел Compatibility choices and verification limits).

## Проверка E210-T2 r1 (codex-ver-06) и исправления

Отчёт `coord/reports/E210-T2--codex-ver-06--r1.md`: REJECT для e06b2f5 — три блокирующих дефекта (wire-векторы 51/116/112 байт и RNG-векторы при этом совпали). Исправлено после e06b2f5:
- Б1: сумма семени слоя вынесена в `plx_seed_add` под `@overflow(wrap)` (65905-65906), `plx_build_layer` вызывает её (65939); UINT64_MAX + 1 = 0.
- Б2: `star_json_opt_int` (7631-7641) сначала берёт точный `as_i64()`, затем `as_f64()`; исправляет `plx_key_i64_def`, `spt_to_int` и repeat через `plx_vec2b` (65340-65349), а также frameNumber.
- Б3: форматтер (`plx_fmt_is_tie` 65563-65588, `plx_fmt_pick_upper` 65589-65593, `plx_fmt_f32` 65594-65654) выбирает ближайшего round-trip кандидата; точные половины — к чётной последней цифре (Dragonbox/fmt). Оговорка r2: без переноса разряда это ломало кратчайшую запись; закрыто в r2-исправлении (Б4 ниже).

### Проверка E210-T2 r2 (codex-ver-06) и исправление Б4

Отчёт `coord/reports/E210-T2--codex-ver-06--r2.md` для d96fa7d: Б1 и Б2 приняты (закрыты), контрольные примеры Б3 исправлены, wire- и RNG-векторы подтверждены, но выявлена блокирующая регрессия Б4: в цикле кандидатов отбрасывался перенос в следующую степень десяти (`cand < hi`), поэтому `0.01f` (двоичное ≈ 0.009999999776482582) печаталось как `0.0099999998` вместо `0.01`, `0.0001f` — как `9.9999997e-05`; это меняло директивы (`hueshift`, `fade=...`), сохранённый JSON и wire.

Исправление: условие кандидата `cand >= lo && cand <= hi` (main.blood:65627) — `cand == hi` нормализуется существующим переносом в `plx_fmt_cand` (`c >= hi` → `c/10`, `ex+1`, 65526-65528), выбор ближайшего и проверка round-trip сохранены. Закрыто расширенным тестом `bloodbound.E210 parallax verification fixes b1 b2 b3` (66678-66736): `0.01f` → `0.01`, `-0.01f` → `-0.01`, `0.0001f` → `0.0001`, `0.00001f` → `1e-05` (экспонента −5 вне фиксированного диапазона fmt), `0.1f`, `0.001f`, `0.25f`, `1/3f` → `0.33333334`, директивы `fade=1234ab=0.01` и `fade=1234ab=0.5`; также repeat 9007199254740995 → 3 в сохранённом слое и frameNumber 2^53+3 → 3 (через `plx_from_json`). Комментарий `star_json_opt_int` (7629-7630) исправлен. Не-блокирующие замечания r2 учтены в ссылках выше.

Закрыто тестом `bloodbound.E210 parallax verification fixes b1 b2 b3` (66678-66734). Полный прогон: 302/302, lint 0 ошибок, release-сборка ok, exe preview OK (102 sources). Редакционные замечания отчёта также учтены (ссылки на оригинал и строки, индексы `followsWind`, `randInt(0)`, формулировка записи со значением None, контракт частичного чтения, заявления о покрытии тестов).

## Проверка E210-T2 r3 (codex-ver-06): ACCEPT

Отчёт `coord/reports/E210-T2--codex-ver-06--r3.md` для 96e6239: **ACCEPT** — Б4 закрыт (`cand == hi` проходит фильтр и нормализуется переносом до выбора нотации; `±0.01` → `0.01`/`-0.01`, `0.0001` → `0.0001`, `0.00001` → `1e-05`), выбор ближайшего (1/3f → `0.33333334`), ties-to-even (`2097152.25` → `2097152.2`, `±1.00390625` → `±1.0039062`), точность int64 для 2^53+3 (repeat и frameNumber → 3, store = 3), Б1 (UINT64_MAX+1 = 0, overlay) подтверждены; новых блокеров нет. Не-блокирующие замечания r3: диапазоны тестов в карте строк (исправлено на 66678-66734), пример 66683-66686 проверяет repeatY, а не ключ repeat (точность int64 доказывает пример 66687-66698), для усиления покрытия предложены `1.01171875` (верхний чётный вариант: 10117188 → `1.0117188`) и интеграционный `hueshift=0.01` через JSON и wire (оставлено как возможное расширение, не внесено в 96e6239). E210 закрыт.
