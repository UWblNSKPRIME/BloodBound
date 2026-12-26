# E198-T1 — RCN: контракт Perlin parity (OpenStarbound ↔ BloodBound)

| Поле | Значение |
|---|---|
| agent_id | `opencode-rcn-01` |
| role | RCN (read-only разведка контракта) |
| provider / model | `opencode` / `opencode/deepseek-v4.1-flash-free` |
| task_id | `E198-T1` |
| client_request_id | `E198-T1-opencode-rcn-01-r1` |
| HEAD | `85bf457` |
| дата | 2026-12-26 |
| режим | read-only: записан только этот отчёт; `main.blood`, `wiki/`, OpenStarbound не изменялись; git/blood не запускались |

## 1. Область и метод

Прочитаны: `OpenStarbound/source/core/StarPerlin.hpp` (1–715, полностью), `StarPerlin.cpp` (1–12, полностью), `StarBiMap.hpp:110-229`, `StarMap.hpp:175-204`, `StarJson.cpp:175-244,420-507,745-756,1016-1040`, `StarInterpolation.hpp:28-43`, `StarMathCommon.hpp:135-169`; в `BloodBound/main.blood` — M13 (`2191-2406`), M13b (`11719-11792`), M13c (`5980-6019,6090-6199`), JSON-слой (`7590-7689,7730-7783,7795-7884,8461-8475`), а также `coord/tasks.json:40-126`, `PLAN.md:148,177-179`, `wiki/m13-perlin.md:1-3`.

Ссылки `файл:строки` — 1-based. Значения тест-векторов §5, помеченные «модель», получены независимым расчётом на Python по формулам `StarPerlin.hpp` (IEEE-754), а не запуском OpenStarbound; после реализации E198-T2 их нужно подтвердить прогоном.

## 2. Контракт оригинала

### 2.1 Тип и коды

- `StarPerlin.hpp:12-18`: `enum class PerlinType { Uninitialized, Perlin, Billow, RidgedMulti }`; C++-коды: Uninitialized=0, Perlin=1, Billow=2, RidgedMulti=3. `StarPerlin.hpp:102-103`: `typedef Perlin<float> PerlinF; typedef Perlin<double> PerlinD;`.
- В Blood коды другие: `0=Uninitialized, 1=Perlin, 2=RidgedMulti, 3=Billow` (`main.blood:2353-2363`, тесты `:2387,6178-6182`). Это внутренняя нумерация Blood; при маппинге имён её нельзя путать с C++ enum.

### 2.2 Имена типов (JSON)

- `StarPerlin.cpp:5-10`: `PerlinTypeNames` = `{Uninitialized:"uninitialized", Perlin:"perlin", Billow:"billow", RidgedMulti:"ridgedMulti"}`.
- `StarBiMap.hpp:120-125`: `EnumMap` — case-insensitive `String → Enum` (`CaseInsensitiveStringHash, CaseInsensitiveStringCompare`). `getRight` (`:214-216`) возвращает каноническое имя по enum; `getLeft` (`:218-221`) ищет без учёта регистра; при отсутствии ключа `Map::get` бросает `MapException("Key '...' not found in Map::get()")` (`StarMap.hpp:189-192`).
- Следствие: JSON `"type"` принимает любой регистр (`"billow"`, `"Billow"`, `"BILLOW"`, `"ridgedmulti"`, `"PERLIN"`), а `toJson` пишет канонические `uninitialized/perlin/billow/ridgedMulti`. Ключи JSON-объекта читаются по точному имени (регистр ключей важен).

### 2.3 Конструкторы

- Default `StarPerlin.hpp:131-143`: `m_type=Uninitialized`, все числовые поля (alpha, amplitude, frequency, seed, gain, beta, offset, bias, octaves) = 0; таблицы не выделяются. `toJson()` такого объекта сериализует нули и `"uninitialized"`; `get` бросает (2.4).
- `StarPerlin.hpp:145-162`: `(octaves, freq, amp, bias, alpha, beta, seed)` → тип `Perlin`, `offset=1.0`, `gain=2.0`, затем `init(seed)`. `:164-181`: `(PerlinType type, ...)` → переданный тип как есть (включая `Uninitialized`), `offset=1.0`, `gain=2.0`, `init(seed)`.
- JSON ctor без seed `StarPerlin.hpp:184-203` (ctor с seed `:183-185`):
  - `m_seed = json.getUInt("seed")` — обязательный; `toUInt` принимает Int и Float (`StarJson.cpp:210-218`), иначе `Improper conversion to unsigned int from <type>`; отсутствие ключа → `JsonException("No such key in Json::get(\"seed\")")` (`StarJson.cpp:426-429`).
  - далее по порядку: `octaves=getInt("octaves",1)`, `frequency=getDouble("frequency",1.0)`, `amplitude` (1.0), `bias` (0.0), `alpha` (2.0), `beta` (2.0), `offset` (1.0), `gain` (2.0). `toDouble` принимает Int и Float (`StarJson.cpp:181-188`); `toInt` для Float усекает к нулю (`:200-208`); для опциональных ключей `getX(key, def)` проверяет `if (p && *p)` — отсутствие ключа ИЛИ значение `null` дают default (`StarJson.cpp:470-503`), а иной неверный тип → `Improper conversion to <double|int> from <type>` (`:181-208`).
  - `type = PerlinTypeNames.getLeft(json.getString("type"))` — обязательный; `toString` требует String (`StarJson.cpp:220-223`), неизвестное имя → MapException (`StarMap.hpp:189-192`).
  - только после всех чтений — `init(m_seed)`; при ошибке чтения `init` не вызывается.
  - `get(key)` на не-Object: `JsonException("Cannot call get with key on Json type <type>, must be Object type")` (`StarJson.cpp:1026-1028`).
- JSON ctor с seed `:183-185`: `Perlin(config.set("seed", seed))`; `Json::set` делает `toObject()` (`StarJson.cpp:750-754`; не-Object → `Improper conversion to JsonObject from <type>`, `:232-235`), принудительно перезаписывает `seed` аргументом, затем работает полный ctor.
- Copy/move `:205-269`: копия Uninitialized сбрасывает таблицы, иначе копируются все поля и таблицы (в Blood структуры — value-типы, семантика совпадает).

### 2.4 get и ошибки

- `StarPerlin.hpp:271-311`: `get(x)/(x,y)/(x,y,z)` — switch по `m_type`: Perlin→`perlin(...)`, Billow→`billow(...)`, RidgedMulti→`ridgedMulti(...)`, `default` → `throw PerlinException("::get called on uninitialized Perlin")`. Точный текст: `::get called on uninitialized Perlin` (`:281,295,309`).

### 2.5 Формулы

- `setup` (`:110-119`): `iv=(int)floor(v)`, `fv=v-iv`, `b0=iv&511`, `b1=(iv+1)&511`, `r0=fv`, `r1=fv-1`. `s_curve(t)=t*t*(3.0-2.0*t)` (`:105-108`). `at2/at3` (`:121-129`). `noise1/2/3` (`:364-452`) — lerp-решётки на `g1/g2/g3`, индексы через `p`. `normalize2/3` (`:454-482`): при `s==0` → `(1,0[,0])`. `init` (`:484-522`): `RandomSource(seed)`, 512 сэмплов, `randInt(-512,512)/512`, `p` — тождество, затем `while(--i)` (511…1) swap с `randUInt(511)`, затем дублирование `[0..514)` в `[512..1026)`; длина таблиц 1026.
- `perlin` 1D/2D/3D (`:524-577`): `p = x*freq`; на октаву `val=noise(p)`, `sum += val/scale`, `scale *= alpha`, `p *= beta`; итог `sum*amp + bias`.
- `billow` (`:657-713`): на октаву `val = 2.0*fabs(noise) - 1.0`, тот же аккумулятор; итог `(sum + 0.5)*amp + bias`.
- `ridgedMulti` (`:579-655`): `x *= freq`; `weight=1.0`; на октаву `val=m_offset-fabs(noise)` (`:589,614,641`), `val*=val; val*=weight; weight=clamp<Float>(val*m_gain, 0.0, 1.0)` (`:593,618,645`), `sum += val/scale; scale*=alpha; x*=beta`; итог `((sum*1.25) - 1.0)*amp + bias` (`:600,626,654`). `offset`/`gain` читаются из JSON (`:197-198`) и влияют на результат (см. §5).

### 2.6 toJson

- `StarPerlin.hpp:349-362`: `JsonObject` со строгим порядком ключей `seed, octaves, frequency, amplitude, bias, alpha, beta, offset, gain, type`; `type = PerlinTypeNames.getRight(m_type)` → каноническое имя. Для default-объекта — нули и `"uninitialized"`.

### 2.7 f64/f32 арифметика

- `Perlin<Float>`: у `PerlinD` все `Float` — `double`. У `PerlinF` поля и большинство операций — `float`, но выражения с double-литералами вычисляются в double с округлением к float при записи/возврате: `s_curve` `3.0 - 2.0*t` (`:107`), `billow` `2.0*fabs(val) - 1.0` (`:665,683,703`), финалы `billow` `(sum + 0.5)*amp + bias` (`:671,690,712`) и `ridgedMulti` `((sum*1.25) - 1.0)*amp + bias` (`:600,626,654`); `perlin` целиком в Float (`:537`); `clamp<Float>` (`StarMathCommon.hpp:150-152`) приводит границы к Float; `lerp` — `f0*(1-offset)+f1*offset` в Float (`StarInterpolation.hpp:32-35`).
- В Blood M13c заявлена чистая f32-арифметика (`main.blood:5983`, финалы с `1.25f32/1.0f32/0.5f32`: `:6108-6109`, `:6039`) — расхождение с оригиналом ≤1–4 ulp (см. §5.5), задокументировано.

## 3. Расхождения `main.blood` (текущее состояние)

| # | Тема | Оригинал | Blood сейчас | Влияние |
|---|---|---|---|---|
| R1 | Коды типов | C++: 0/1/2/3 = Uninit/Perlin/Billow/Ridged | 0/1/2/3 = Uninit/Perlin/Ridged/Billow (`main.blood:2353-2363`, тесты `:2387,6178-6182`) | Внутреннее; маппинг имён: `"billow"`→3, `"ridgedMulti"`→2 |
| R2 | Имена при парсинге | case-insensitive (`StarBiMap.hpp:120-125,218-221`) | `perlin_type_from_name` знает только `"Billow"`, `"RidgedMulti"`, `"Uninitialized"`, иначе → `Perlin` (`main.blood:2353-2358`) | `{"type":"billow"}`→1 вместо 3; `"ridgedmulti"`→1 вместо 2; неизвестное имя молча → Perlin |
| R3 | Имена в name/toJson | `"uninitialized","perlin","billow","ridgedMulti"` (`StarPerlin.cpp:5-10`, `StarPerlin.hpp:360`) | `perlin_type_name`: `"Billow"`, `"RidgedMulti"`, `"Uninitialized"`, `"Perlin"` (`main.blood:2359-2363`); `toJson` нет | Регистр не совпадает; нет сериализации PerlinD/PerlinF |
| R4 | JSON ctor: seed | обязателен `getUInt("seed")` (`StarPerlin.hpp:189`) | `perlin_from_json(cfg, seed)` всегда берёт seed-аргумент, ключ `seed` не читает (`main.blood:2365-2375`); `perlin_from_json_f32` так же (`:6148-6157`) | Нет ошибки при отсутствии seed; неверный тип seed не диагностируется |
| R5 | JSON ctor: type | обязателен `getString("type")` → ошибка при отсутствии/не-строке/неизвестном (`StarPerlin.hpp:200`) | `ty ?? "Perlin"` (`main.blood:2372-2373,6155-6156`) | `{}` молча становится Perlin |
| R6 | JSON ctor: offset/gain | читаются (`StarPerlin.hpp:197-198`), default 1.0/2.0 | не читаются; жёстко `offset=1.0, gain=2.0` в `perlin_new` (`main.blood:2280`) и `perlin_new_f32` (`:6032`) | RidgedMulti из JSON с нестандартными offset/gain считается неверно |
| R7 | JSON ctor: ошибки типов/не-object | `JsonException` (`StarJson.cpp:181-223,426-430,470-503,1026-1028,750-754`): missing/Null опционального → default, неверный тип → ошибка; для `seed`/`type` Null → ошибка конвертации | `star_json_opt_key_*` дают `.None` при отсутствии/Null (совпадает с default), но и при неверном типе; далее `?? default` (`main.blood:7626-7665,7849-7881`) | `"octaves":"3"`, `"frequency":"x"` молча → default; wrong-type не диагностируется; нет сообщений об ошибках |
| R8 | JSON ctor: побочные эффекты | `init()` только после успешного чтения всех полей (`StarPerlin.hpp:188-203`) | `perlin_new` сразу строит таблицы | Parity-версия должна возвращать ошибку до `perlin_new_full` |
| R9 | toJson | есть, порядок `seed,octaves,frequency,amplitude,bias,alpha,beta,offset,gain,type` (`StarPerlin.hpp:349-362`) | отсутствует для PerlinD и PerlinF | Нет round-trip/сериализации |
| R10 | uninitialized get | throw `PerlinException("::get called on uninitialized Perlin")` (`StarPerlin.hpp:281,295,309`) | `perlin_get1/2` (`main.blood:2325-2341`), `perlin_get3` (`:11765-11767`), `perlinf_get1/2/3` (`:6136-6146`) при `typ==0` возвращают `pl.bias` (задокументировано `:2192-2193`) | Нет канала ошибки; нужны checked-обёртки |
| R11 | default ctor | `Uninitialized`, все поля 0, таблиц нет (`StarPerlin.hpp:131-143`) | helper-а нет; `perlin_new(0,...)` всё равно строит таблицы и принимает параметры | Нельзя точно воспроизвести default-объект и его `toJson` |
| R12 | f32-обёртки 3D | — (в оригинале PerlinF самостоятелен) | `perlin_get3_f32`/`perlin_noise3_f32` пересобирают PerlinF из PerlinD (`main.blood:11769,11772`) и теряют offset/gain (берут 1.0/2.0) | RidgedMulti с кастомными offset/gain через 3D-f32 обёртки разойдётся |
| R13 | f32-арифметика | double-промежутки в `s_curve`, `billow`, финалах (`StarPerlin.hpp:107,665-712,600-654`) | чистая f32 (`main.blood:5983,6039,6108-6109`) | ≤1–4 ulp; задокументировано, но эталонные f32-биты отличаются (см. §5.5) |

Примечание (не расхождение): `perlin_combo`/`perlin_combo_f32` уже используют `pl.offset`/`pl.gain` для mode==2 (`main.blood:2314-2324,6095-6105`), поэтому после заполнения полей в ctor/JSON циклы менять не нужно.

## 4. Предложение API для E198-T2

### 4.1 Инварианты совместимости

- Сохранить внутренние коды Blood (0/1/2/3 = Uninit/Perlin/Ridged/Billow): от них зависят `perlin_combo` (`main.blood:2314-2324`), тесты `:2387,6178-6182` и `wiki/m13-*.md`.
- Не менять сигнатуры и наблюдаемое поведение `perlin_new`, `perlin_new_f32`, `perlin_get1/2/3`, `perlinf_get1/2/3`, `perlin_from_json`, `perlin_from_json_f32`, `perlin_type_from_name`, `perlin_type_name`: старые тесты `main.blood:2376-2406,11775-11792,6159-6195` остаются зелёными без правок. Исторические `perlin_type_name`/`perlin_type_from_name` остаются legacy (Capitalized); parity-функции — новые имена ниже.
- Канал ошибок — `(значение, Option<str>)`, где `.None` = успех, `.Some(msg)` = текст ошибки в стиле оригинала (исключений в Blood нет).
- Для default-объектов таблицы — пустые `Vec` (эквивалент нулевых `unique_ptr`).

### 4.2 Новые функции (эскиз)

```blood
// --- имена (case-insensitive; канонические имена StarPerlin.cpp:5-10) ---
priv fn perlin_type_from_name_ci(s: str) -> Option<i64> // "uninitialized"->0,"perlin"->1,"ridgedmulti"->2,"billow"->3; иначе .None
priv fn perlin_type_name_canon(t: i64) -> Option<str>   // 0->"uninitialized",1->"perlin",2->"ridgedMulti",3->"billow", иначе .None

// --- конструкторы ---
priv fn perlin_new_full(typ: i64, octaves: i64, freq: f64, amp: f64, bias: f64, alpha: f64, beta: f64, offset: f64, gain: f64, seed: u64) -> PerlinD
priv fn perlin_new_f32_full(typ: i64, octaves: i64, freq: f32, amp: f32, bias: f32, alpha: f32, beta: f32, offset: f32, gain: f32, seed: u64) -> PerlinF
priv fn perlin_uninit() -> PerlinD   // typ=0, seed=0, octaves=0, все f64=0.0, Vec пустые
priv fn perlinf_uninit() -> PerlinF  // то же для f32

// --- JSON ctor parity (StarPerlin.hpp:187-203 и :183-185) ---
priv fn perlin_from_json_full(cfg: std.json.Value) -> (PerlinD, Option<str>)
priv fn perlin_from_json_seed(cfg: std.json.Value, seed: u64) -> (PerlinD, Option<str>) // config.set("seed", seed)
priv fn perlinf_from_json_full(cfg: std.json.Value) -> (PerlinF, Option<str>)
priv fn perlinf_from_json_seed(cfg: std.json.Value, seed: u64) -> (PerlinF, Option<str>)

// --- toJson parity (StarPerlin.hpp:349-362) ---
priv fn perlin_to_json(pl: PerlinD) -> std.json.Value
priv fn perlinf_to_json(pl: PerlinF) -> std.json.Value

// --- get parity с ошибкой uninitialized (StarPerlin.hpp:271-311) ---
priv fn perlin_get1_checked(pl: PerlinD, x: f64) -> (f64, Option<str>)
priv fn perlin_get2_checked(pl: PerlinD, x: f64, y: f64) -> (f64, Option<str>)
priv fn perlin_get3_checked(pl: PerlinD, x: f64, y: f64, z: f64) -> (f64, Option<str>)
priv fn perlinf_get1_checked(pl: PerlinF, x: f32) -> (f32, Option<str>)
priv fn perlinf_get2_checked(pl: PerlinF, x: f32, y: f32) -> (f32, Option<str>)
priv fn perlinf_get3_checked(pl: PerlinF, x: f32, y: f32, z: f32) -> (f32, Option<str>)
```

### 4.3 Поведение и реализация

- `perlin_from_json_full(cfg)`:
  1. `cfg` не `.Object` → `(perlin_uninit(), .Some("Cannot call get with key on Json type <star_json_type_name(cfg)>, must be Object type"))` (`StarJson.cpp:1026-1028`).
  2. Читать ключи в порядке оригинала (`StarPerlin.hpp:189-200`), различая missing / Null / wrong-type: `star_json_contains_key`/`star_json_get_key` (`main.blood:7734-7737,7766-7772`) + `star_json_opt_int/double/uint/string` (`:7626-7665`) + `star_json_type_name` (`:7612-7619`). Обязательные `seed` и `type` читаются без default (`get(key).toUInt()/toString()`, `StarJson.cpp:448-454`): ключа нет → `.Some("No such key in Json::get(\"<key>\")")` (`:429`), значение Null/неверный тип → `Improper conversion to unsigned int from <type>` / `Cannot convert from <type> to string` (`:210-223`). Опциональные `octaves/frequency/amplitude/bias/alpha/beta/offset/gain`: ключа нет ИЛИ значение Null → default; ключ есть с неверным типом → `Improper conversion to <double|int> from <typeName>` (`StarJson.cpp:181-208,470-503`). Конвертации как в оригинале: `octaves` — `toInt` (Float усекается к нулю, `:200-208`), остальные числа — `toDouble` (`:181-188`), `seed` — `toUInt` (`:210-218`), `type` — `toString` (`:220-223`); для `type` затем `perlin_type_from_name_ci`, `.None` → MapException-аналог (`Key '<s>' not found in Map::get()`, `StarMap.hpp:189-192`; форматирование String уточнить при реализации).
  3. Только после успешного чтения всех 10 ключей вызвать `perlin_new_full(..., offset, gain, seed)`. При ошибке вернуть `(perlin_uninit(), .Some(msg))` — таблицы не строятся (R8).
- `perlin_from_json_seed(cfg, seed)`: `cfg` не `.Object` → `.Some("Improper conversion to JsonObject from <typeName>")` (`StarJson.cpp:232-235,750-754`); иначе те же шаги, но `seed` = аргумент, ключ `seed` из cfg игнорируется и не обязателен (эквивалент `config.set("seed", seed)`).
- `perlinf_*`: тот же парсер; `frequency/amplitude/bias/alpha/beta/offset/gain` после разбора как f64 приводятся `.to_f32()` (как `main.blood:6156`); `seed/octaves/type` и тексты ошибок те же; `perlinf_uninit()` — все f32 = 0.0f32.
- `perlin_to_json` / `perlinf_to_json`: `std.json.ObjectBuilder = std.json.object()` (`main.blood:7800-7804`), `push` строго в порядке `seed, octaves, frequency, amplitude, bias, alpha, beta, offset, gain, type` (`StarPerlin.hpp:350-361`): `from_u64(pl.seed)`, `from_i64(pl.octaves)`, `from_f64(...)` (для f32 — расширение до f64), `type` = `std.json.Value.Str { value: perlin_type_name_canon(pl.typ) ?? "uninitialized" }`. `ObjectBuilder` сохраняет порядок вставки; `jp_obj_set` (`main.blood:8461-8475`) тоже сохраняет порядок существующих ключей. Для невалидного кода типа — fallback `"uninitialized"`.
- `*_checked`: при `pl.typ == 0` → `(pl.bias, .Some("::get called on uninitialized Perlin"))`; иначе — существующий цикл и `.None` во втором элементе. Legacy `perlin_get1/2/3`, `perlinf_get1/2/3` можно оставить как есть (при `typ==0` возвращают `pl.bias`) либо делегировать в checked и возвращать `.0` — наблюдаемое поведение не меняется.
- `perlin_new_full` — тело `perlin_new` (`main.blood:2241-2281`) с `offset`/`gain` из аргументов; `perlin_new` = вызов с `1.0, 2.0` (или не трогать тело). `perlin_new_f32_full` — тело `perlin_new_f32` (`:5993-6032`).
- `perlin_get3_f32`/`perlin_noise3_f32` (`main.blood:11769,11772`): заменить вызов `perlin_new_f32(...)` на `perlin_new_f32_full(..., pl.offset.to_f32(), pl.gain.to_f32(), pl.seed)` (R12). Проверить остальные пересборки PerlinF из PerlinD.
- `perlin_type_from_name_ci`: сравнивать ASCII-lowercase (`"ridgedMulti"`→`"ridgedmulti"`), как `CaseInsensitiveStringCompare` (`StarBiMap.hpp:120-125`); канонический регистр `"ridgedMulti"` сохраняется в `perlin_type_name_canon`. Коды вне 0..3 → `.None`.

## 5. Тест-векторы для E198-T2

### 5.1 Имена и коды

- `perlin_type_from_name_ci`: `"uninitialized"/"UNINITIALIZED"`→`.Some(0)`, `"perlin"/"Perlin"/"PERLIN"`→`.Some(1)`, `"ridgedmulti"/"RidgedMulti"/"RIDGEDMULTI"`→`.Some(2)`, `"billow"/"Billow"/"BILLOW"`→`.Some(3)`, `"bogus"/""/"perlin "`→`.None`.
- `perlin_type_name_canon`: `0`→`.Some("uninitialized")`, `1`→`.Some("perlin")`, `2`→`.Some("ridgedMulti")`, `3`→`.Some("billow")`, `4`→`.None`.
- Legacy не сломан: `perlin_type_from_name("Billow")==3i64`, `perlin_type_name(2i64)=="RidgedMulti"` (старый тест `main.blood:2387`).

### 5.2 JSON ctor — успешные случаи (PerlinD; PerlinF зеркально с `perlinf_*`/`.to_f32()`)

- `{"seed":77,"type":"billow"}` → `ok`: `typ=3, seed=77, octaves=1, freq=1.0, amp=1.0, bias=0.0, alpha=2.0, beta=2.0, offset=1.0, gain=2.0`.
- `{"seed":77,"type":"RidgedMulti","offset":0.8,"gain":0.5}` → `typ=2, offset=0.8, gain=0.5`, остальные default.
- `{"seed":77,"type":"PERLIN","octaves":3,"frequency":0.5,"amplitude":2.0,"bias":0.25,"alpha":1.5,"beta":1.25,"offset":0.9,"gain":1.5}` → `typ=1`, все поля как заданы (offset/gain сохраняются, на perlin-выход не влияют).
- `perlin_from_json_seed({"type":"billow","seed":5}, 99)` → `ok, typ=3, seed=99`; `perlin_from_json_seed({"seed":"bad","type":"billow"}, 99)` → `ok, seed=99` (ключ seed перезаписан, не валидируется).
- `{"seed":9,"type":"uninitialized"}` → `ok, typ=0, seed=9, octaves=1, freq=1.0, amp=1.0, bias=0.0, alpha=2.0, beta=2.0, offset=1.0, gain=2.0` (валидный тип; таблицы построены, но checked-get обязан вернуть ошибку uninitialized).
- `{"seed":3,"type":"perlin","octaves":1.9,"bias":-2}` → `ok, octaves=1` (усечение к нулю), `bias=-2.0`.
- `{"seed":1,"type":"perlin","octaves":null,"offset":null,"frequency":null}` → `ok`; все три ключа = default (`octaves=1, offset=1.0, frequency=1.0`), т.к. `getX(key, def)` трактует Null как отсутствие (`StarJson.cpp:470-503`).

### 5.3 JSON ctor — ошибки (обе версии: D и F)

| Вход (`perlin_from_json_full`) | Ожидаемый `.Some(...)` |
|---|---|
| `{"type":"perlin"}` | `No such key in Json::get("seed")` (seed читается первым) |
| `{"seed":1}` | `No such key in Json::get("type")` |
| `{"seed":1,"type":"fractal"}` | MapException-аналог (ключ `fractal` не найден) |
| `{"seed":"x","type":"perlin"}` | `Improper conversion to unsigned int from string` |
| `{"seed":null,"type":"perlin"}` | `Improper conversion to unsigned int from null` (`get(key)` без default → Null не дефолт) |
| `{"seed":1,"type":"perlin","frequency":"0.5"}` | `Improper conversion to double from string` |
| `{"seed":1,"type":"perlin","octaves":"3"}` | `Improper conversion to int from string` |
| `{"seed":1,"type":"perlin","offset":false}` | `Improper conversion to double from bool` |
| `{"seed":1,"type":5}` | `Cannot convert from int to string` |
| `{"seed":1,"type":null}` | `Cannot convert from null to string` |
| `[]` (не Object) | `Cannot call get with key on Json type array, must be Object type` |
| `perlin_from_json_seed([], 1)` | `Improper conversion to JsonObject from array` |

### 5.4 toJson, round-trip, uninitialized get

- Порядок ключей: `let o = perlin_to_json(pl)`; `o is .Object { keys, .. }` и `keys == ["seed","octaves","frequency","amplitude","bias","alpha","beta","offset","gain","type"]` (сравнение по порядку; то же для `perlinf_to_json`).
- `perlin_to_json(perlin_from_json_full({"seed":77,"type":"billow"}).0)`: `seed=77, octaves=1, frequency=1.0, amplitude=1.0, bias=0.0, alpha=2.0, beta=2.0, offset=1.0, gain=2.0, type="billow"`.
- `perlin_to_json(perlin_uninit())`: те же ключи в том же порядке, `seed=0, octaves=0`, остальные `0.0`, `type="uninitialized"`; для `perlinf_uninit()` аналогично. Явный `{"seed":9,"type":"uninitialized"}` даёт `seed=9` и defaults (не путать с `perlin_uninit()`).
- Round-trip: для `pl` из `{"seed":123,"type":"ridgedMulti","octaves":3,"frequency":0.7,"amplitude":1.3,"bias":-0.2,"alpha":1.9,"beta":1.8,"offset":0.9,"gain":1.5}` — `perlin_from_json_full(perlin_to_json(pl)).0` совпадает по всем скалярным полям, а checked-get в точках `(0.37,-1.25,2.5)` равны. Для F: f32→f64→f32 без потерь, round-trip побитово точен.
- `perlin_get{1,2,3}_checked(perlin_uninit(), ...)` и `perlinf_get{1,2,3}_checked(perlinf_uninit(), ...)` → второй элемент `== .Some("::get called on uninitialized Perlin")`; то же для объекта из `{"seed":9,"type":"uninitialized"}`. Валидный случай: `perlin_get2_checked(perlin_new(1,3,1.0,1.0,0.25,2.0,2.0,123), 0.0, 0.0)` → `(0.25, .None)`.

### 5.5 offset/gain и эталонные значения (модель)

RidgedMulti, `perlin_new_full(2, 2, 1.0, 1.0, 0.0, 2.0, 2.0, offset, gain, 7)`, в начале координат (get1=get2=get3):

| offset | gain | D (f64) | F, оригинал (hex) | F, текущий pure-f32 Blood (hex) |
|---|---|---|---|---|
| 1.0 | 2.0 | 0.875 | 0.875f32 (0x3f600000) | совпадает |
| 0.8 | 2.0 | 0.20000000000000018 | 0.20000004768371582f32 (0x3e4ccccd) | совпадает |
| 0.8 | 0.5 | -0.07199999999999984 | -0.0719999372959137f32 (0xbd9374b4) | -0.07199990749359131f32 (0xbd9374b0) |
| 1.2 | 0.5 | 1.448 | 1.4479999542236328f32 (0x3fb95810) | совпадает |

Строка (1.0, 2.0) равна старому `perlin_get1(perlin_new(2,2,1.0,1.0,0.0,2.0,2.0,7), 0.0)` — регрессионный якорь; строки 2–4 доказывают, что offset/gain читаются и применяются.

Якоря (octaves=1, amp=1, bias=0.25, seed=7, начало координат; perlin и billow не зависят от offset/gain):
- perlin: D `0.25`, F `0.25f32` (0x3e800000); billow: D `-0.25`, F `-0.25f32` (0xbe800000).
- ridged, offset=1.0, gain=2.0: D `0.5`, F `0.5f32` (0x3f000000); offset=0.8, gain=0.5: D `0.050000000000000155`, F-оригинал `0.05000005662441254f32` (0x3d4cccdc), F pure-f32 `0.05000007152557373f32` (0x3d4ccce0).

Отпечаток (seed=123, octaves=3, freq=1, amp=1, bias=0.25, alpha=2, beta=2, offset=0.9, gain=1.5), точка `x=0.37, y=-1.25, z=2.5` (для F входы — `f32`):

| Тип | Форма | D (f64) | F, оригинал (hex) | F pure-f32 Blood |
|---|---|---|---|---|
| Perlin | 1D | -0.15588376488281253 | -0.1558837592601776 (0xbe1f9ffe) | совпадает |
| Perlin | 2D | 0.4037081351184907 | 0.40370815992355347 (0x3eceb2d6) | совпадает |
| Perlin | 3D | 0.3175412297228907 | 0.3175411820411682 (0x3ea294c2) | совпадает |
| Billow | 1D | -0.04040219023437497 | -0.040402233600616455 (0xbd257cd0) | совпадает |
| Billow | 2D | -0.6925837297630189 | -0.6925837993621826 (0xbf314d2c) | совпадает |
| Billow | 3D | -0.8330757198608163 | -0.8330756425857544 (0xbf554472) | совпадает |
| RidgedMulti | 1D | -0.1456322429193594 | -0.14563237130641937 (0xbe1520a7) | -0.14563238620758057 (0xbe1520a8) |
| RidgedMulti | 2D | 0.6561315058161701 | 0.656131386756897 (0x3f27f83a) | совпадает |
| RidgedMulti | 3D | 0.8558576632153394 | 0.8558574914932251 (0x3f5b197a) | совпадает |

### 5.6 JSON f32

- `perlinf_from_json_full({"seed":11,"type":"billow","frequency":0.1,"bias":0.25,"offset":0.8,"gain":0.5})` → `ok, typ=3, seed=11, octaves=1, freq==0.1f64.to_f32(), bias==0.25f32, alpha==2.0f32, beta==2.0f32, offset==0.8f64.to_f32(), gain==0.5f32`; ключи и round-trip `perlinf_to_json` — как в §5.4.

## 6. Риски и открытые вопросы

**Решения RCN (блокирующих вопросов к Оркестратору нет):**
1. Коды Blood сохраняем (0/1/2/3 = Uninit/Perlin/Ridged/Billow); маппинг имён: `"billow"`→3, `"ridgedMulti"`→2. Перенумерация под C++ enum сломает `perlin_combo` и M13/M13b/M13c тесты.
2. Legacy-функции (`perlin_type_from_name`, `perlin_type_name`, `perlin_from_json`, `perlin_from_json_f32`, `perlin_get*`) не меняем; parity — новые функции §4.2. Старый тест `main.blood:2387` остаётся как есть.
3. Канал ошибок — `(значение, Option<str>)`; для get — `*_checked` с точным текстом `::get called on uninitialized Perlin`; legacy get при `typ==0` по-прежнему отдают `bias`.
4. `toJson` строится `ObjectBuilder` строго в порядке оригинала; для F значения расширяются f32→f64; round-trip exact.
5. JSON full ctor при ошибке не вызывает `init`; `offset/gain` читаются и передаются в `perlin_new_full`.

**Риски для T2/T3:**
- R1 — главный источник ошибок при переносе векторов: не копировать C++-значения enum (2=Billow, 3=RidgedMulti) в Blood.
- Тексты ошибок: в оригинале это разные исключения (`JsonException`, `MapException`, `PerlinException`), в Blood — строки. Для `MapException` `outputAny(String)` может давать кавычки вокруг имени (`'fractal'` vs `"fractal"`) — эталон зафиксировать после реализации; важнее, что возвращается `.Some(_)`, а не тихий Perlin.
- `octaves`/`seed` из JSON: `toInt`/`toUInt` допускают Float (`StarJson.cpp:200-218`); в Blood `star_json_opt_int` использует `x.to_i64()`, а `star_json_opt_uint` — `x.to_u64()` (`main.blood:7633-7656`). Проверить усечение к нулю (`1.9→1`, `-1.9→-1`, `3.9` для seed → `3`), отрицательный Int для seed (wrap в u64, `:210-214`) и Float в seed.
- f32 ulp (R13): текущий Blood — чистый f32, оригинал — с double-промежутками; расхождение до 4 ulp на `ridgedMulti` (см. §5.5). Для D тесты могут требовать точного равенства (или ≤1e-12), для F — либо фиксировать эталон оригинала и в T2 перевести финалы/`s_curve`/`billow`-`val` на double-промежутки с `.to_f32()` (тогда совпадёт побитово), либо явно документировать допуск ≤4 ulp и сверять с pure-f32 эталоном. Рекомендация: не менять f32-арифметику в E198-T2 (вне acceptance), тесты F — с допуском/по pure-f32 битам; перевод на double-промежутки оформить отдельным пунктом, если T3 потребует побитового parity.
- FMA-контракция при сборке может изменить последний бит `s_curve`/`lerp` — при расхождении проверять флаги сборки, не ослаблять тест молча.
- `perlin_get3_f32`/`perlin_noise3_f32` (`main.blood:11769,11772`) теряют offset/gain при пересборке PerlinF — исправить в T2 (R12).
- `clamp`: оригинал использует `std::min/std::max` (`StarMathCommon.hpp:150-152`), Blood — `fmin/fmax` (`main.blood:28,115`); поведение при NaN различается — NaN в тесты не включать.
- Новые имена (`perlin_new_full`, `*_checked`, `*_from_json_full/seed`, `*_to_json`, `perlin_uninit`/`perlinf_uninit`) сейчас в `main.blood` не встречаются (проверено `rg`) — коллизий нет; после вставки прогнать полный gate.
- Входной JSON читается по ключам (порядок ключей входа не важен); порядок важен только в `toJson` — сравнивать `keys` объекта по порядку.

## 7. Прочитанные источники и подтверждение

- `OpenStarbound/source/core/StarPerlin.hpp:1-715`, `StarPerlin.cpp:1-12`, `StarBiMap.hpp:110-229`, `StarMap.hpp:175-204`, `StarJson.cpp:175-244,420-507,745-756,1016-1040`, `StarInterpolation.hpp:28-43`, `StarMathCommon.hpp:135-169`.
- `BloodBound/main.blood:2191-2406,5980-6019,6090-6199,7590-7689,7730-7783,7795-7884,8461-8475,11719-11793`; `coord/tasks.json:40-126`; `PLAN.md:148,177-179`; `wiki/m13-perlin.md:1-3`.
- Записан только этот отчёт: `BloodBound/coord/reports/E198-T1--opencode-rcn-01--r1.md`. `main.blood`, `wiki/`, OpenStarbound, `coord/tasks.json`, `status-board.md` не изменялись; git-команды, `blood test/check/lint/build` не запускались.
