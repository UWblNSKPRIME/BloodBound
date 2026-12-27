# E204-T3 — recon freecode-rcn-05: deathCount/order и inventoryIcon

Дата: 2026-12-27. Режим: read-only по исходникам (изменён только этот отчёт). Сборка/тесты не запускались.
База: `D:\Projects\BloodStarBound\BloodBound\main.blood` (номера строк — текущий файл), оригинал `D:\Projects\BloodStarBound\OpenStarbound\source` (пути ниже относительно него), отчёт верификации `coord/reports/E204-T1--codex-ver-01--r1.md`, wiki `wiki/m04b7-playerlog-collections.md`.

## Краткий вердикт

| Пункт | Оригинал | Текущая Blood-модель | Вердикт / действие |
|---|---|---|---|
| `deathCount`, `Collectable::order` | `int` (32-битный знаковый на MSVC/LLVM x64; C++17). Из JSON: `getInt(key)` / `getInt(key, 0)` → `Json::toInt()`: для `Int` — точный `int64_t`, для `Float` — C-каст `(int64_t)double`; затем **неявное сужение `int64_t → int`** (в C++17 implementation-defined; на x64 — младшие 32 бита, two's complement: `2147483648 → -2147483648`, `9007199254740993 → 1`). | Поля `i64`, сужения нет; общий парсер `star_json_opt_int` гонит **все** числа через `as_f64()` (`main.blood:7633-7641`) и теряет биты >2^53; `addDeathCount` складывает в i64 без сужения. | **int32-семантика**, не i64. Хранить в `i64` как sign-extended 32-битное значение, но сужать через `i32` на входах (`fromJson`, `order`, `addDeathCount`, `collable_new`, `plog_to_json`) и починить `star_json_opt_int` (сначала точный `as_i64()`). Правки в §1.6. |
| `inventoryIcon` | Если в конфиге коллектабла нет ключа `icon`: `item->instanceValue("inventoryIcon", "")`. Отсутствует/null в конфиге и параметрах → значение по умолчанию — **строка `""`** → `isType(String)` истинно → `AssetPath::relativeTo(directory, "") = directory` (каталог предмета). Явная `""` → тот же каталог. Не-строка (array/object/number/bool) → `isType(String)` ложно → `icon` остаётся generic-значением `""`; ошибки нет. | `CollItemInfo.inventory_icon: Option<str>`; `coll_parse_item` (`main.blood:57539-57543`): `Some(inv)` → `apath_relative_to(directory, inv)` (включая `Some("")` → каталог), `None` → `icon` остаётся generic (`""`). Логика для `Some` уже верна; конвенция `None` не задокументирована, фикстура `nodata` (`main.blood:58107`) названа как «нет данных», хотя означает не-строку; случай отсутствующего свойства отдельно не покрыт. | Логику ветки менять не нужно; зафиксировать конвенцию: `Some(s)` = эффективная строка (отсутствие/null уже сведены к `Some("")`), `None` = эффективное не-строковое значение. Переименовать `nodata` → `nonstr`, добавить отдельную фикстуру `missing` с `Some("")`, обновить комментарии/wiki/тесты (§2.5). |

---

## 1. `deathCount` и `Collectable::order`

### 1.1 Тип в оригинале и места использования

`game/StarPlayerLog.hpp`:
- `17: int deathCount() const;`
- `18: void addDeathCount(int deaths);`
- `45: int m_deathCount;`
- `46: double m_playTime;` (control: `playTime` — действительно `double`).

`game/StarPlayerLog.cpp`:
- `7: m_deathCount = 0;`
- `16: m_deathCount = json.getInt("deathCount");` — `getInt` возвращает `int64_t` (`core/StarJson.hpp:156`), присваивание в `int` — сужение.
- `32: return JsonObject{{"deathCount", m_deathCount},` — `Json(int)` (`core/StarJson.cpp:129-131`) кладёт `(int64_t)i`.
- `41-43: int PlayerLog::deathCount() const { return m_deathCount; }`
- `45-47: void PlayerLog::addDeathCount(int deaths) { m_deathCount += deaths; }` — сложение `int + int`, при переполнении в C++17 это UB.

`game/StarCollectionDatabase.hpp`:
- `21: Collectable(String const& name, int order, String const& title, String const& description, String const& icon);`
- `24: int order;` (в `struct Collectable`).

`game/StarCollectionDatabase.cpp`:
- `19: Collectable::Collectable() : name(), order(), title(), description(), icon() {}` — `order()` = value-init `int` = `0`.
- `21-22: Collectable::Collectable(String const& name, int order, ...) : ..., order(order), ...`
- `89: collectable.order = config.getInt("order", 0);` — `getInt(key, int64_t def)` (`core/StarJson.hpp:168`, `core/StarJson.cpp:491-496`), результат `int64_t` сужается в `int`.

Другие места использования (подтверждают `int`, не `int64`):
- `game/StarPlayer.cpp:626`: `m_log->addDeathCount(1);`
- `game/StarPlayer.cpp:262`: `m_log = make_shared<PlayerLog>(diskStore.get("log"));`; `game/StarPlayer.cpp:2636`: `{"log", m_log->toJson()}`.
- `frontend/StarClientCommandProcessor.cpp:338-341`: печать `deathCount()`.
- `game/scripting/StarLuaGameConverters.cpp:530-538`: `table.set("order", c.order);`; `:540-548`: `Collectable(*name, engine.luaMaybeTo<int>(table->get("order")).value(0), ...)` — тоже `int`.
- Других объявлений/использований `deathCount`/`order` как `int64_t`/`uint` в `OpenStarbound/source` нет (полный grep по `*.hpp,*.cpp`).

Платформенная ширина: сборка C++17 (`source/CMakeLists.txt:269` и `:305` — `-std=c++17`), цели MSVC/LLVM x64; `int` = 32-битный знаковый (не `int32_t` по имени, но по ABI 32 бита). В Blood-модели это `i32`, хранимый в `i64` как sign-extended значение.

### 1.2 Путь из JSON и дословные тексты исключений

`deathCount`:
1. `json.getInt("deathCount")` (`StarPlayerLog.cpp:16`) → `Json::getInt(String const& key)` (`core/StarJson.cpp:444-446`) → `get(key).toInt()`.
2. `Json::get(key)` (`core/StarJson.cpp:426-430`): `ptr(key)` (`core/StarJson.cpp:1026-1036`):
   - не-Object → `"Cannot call get with key on Json type {typeName}, must be Object type"` (`:1027-1028`);
   - ключа нет → `"No such key in Json::get(\"{key}\")"` (`:429`).
3. `Json::toInt()` (`core/StarJson.cpp:200-208`):
   - `Type::Int` → `return m_data.get<int64_t>();` — **точно, без double** (`:203-204`);
   - `Type::Float` → `return (int64_t)m_data.get<double>();` — C-каст, усечение к нулю (`:201-202`); для значений вне диапазона `int64_t` и NaN в C++17 это UB (на x64 `cvttsd2si` даёт `INT64_MIN`);
   - иначе → `"Improper conversion to int from {typeName}"` (`:206`).
4. Имена типов (`core/StarJson.cpp:30-47`): `float`, `bool`, `int`, `string`, `array`, `object`, `null`. `toUInt` нигде в этом пути не используется (его текст `"Improper conversion to unsigned int from {}"`, `StarJson.cpp:210-218`, к E204 отношения не имеет).
5. Сужение `int64_t → int` при присваивании `m_deathCount = ...`. В C++17 результат для не-representable значений implementation-defined (не UB); MSVC/LLVM x64 берут младшие 32 бита (two's complement). Пример: `2147483648` (0x80000000) → `-2147483648`.

`order`:
1. `config.getInt("order", 0)` (`StarCollectionDatabase.cpp:89`) → `Json::getInt(String const& key, int64_t def)` (`core/StarJson.cpp:491-496`): `auto p = ptr(key); if (p && *p) return p->toInt(); return def;` — `0` возвращается при **отсутствии ключа или null** (`operator bool` = `!isNull()`, `core/StarJson.hpp:244-247`), не-Object по-прежнему бросает `"Cannot call get with key on Json type ..., must be Object type"` через `ptr(key)`.
2. Далее тот же `toInt()` (`StarJson.cpp:200-208`) и то же сужение `int64_t → int`.

Важно о JSON-парсере: целый литерал без `.`/`e/E` парсится как `Int`: `core/StarJsonParser.hpp:285-324` (`isDouble` ставится только на `.`/`e/E`, `:312-324`) → `JsonBuilderStream::putInteger` (`core/StarJsonBuilder.cpp:50-56`) вызывает `lexicalCast<long long>` → `Json(long long)` → `(int64_t)` (`core/StarJson.cpp:137-139`). Дробный/экспоненциальный литерал → `putDouble` → `Json(double)` → `Type::Float` (`StarJson.cpp:121-123`). То есть целое `9007199254740993` в оригинале доходит до `toInt()` точным `int64_t` и не проходит через double.

### 1.3 `toJson` и `addDeathCount`

- `PlayerLog::toJson` (`StarPlayerLog.cpp:32-38`): `{"deathCount", m_deathCount}` → перегрузка `Json(int)` (`StarJson.cpp:129-131`) сохраняет `(int64_t)i` — в JSON всегда пишется `Int` в диапазоне 32-битного `int` (например `-2147483648`).
- `addDeathCount`: `m_deathCount += deaths;` — знаковое переполнение `int` в C++17 — UB. Наблюдаемое поведение x64-сборки — заворачивание по модулю 2^32, но это **не контракт** C++; в тестах результаты переполнения сложения не ассертить (политика проекта для UB-переполнения уже зафиксирована: `main.blood:7049-7050` — `@overflow(wrap)` как документированная дивергенция, тесты исключают переполнение).

### 1.4 Текущая Blood-модель и расхождения

- `main.blood:57192-57196`: `priv struct PlogM { deaths: i64, ... }` — счётчик хранится как `i64` без инварианта 32-битного диапазона.
- `main.blood:57207-57212`: `plog_key_int_req` = `spt_key_get` + `spt_to_int`. Тексты `"No such key in Json::get(\"deathCount\")"`, `"Cannot call get with key on Json type ..., must be Object type"`, `"Improper conversion to int from ..."` совпадают с оригиналом.
- `main.blood:57225-57232`: `plog_key_int_def` = `spt_key_get_or` (дефолт только при отсутствии ключа) + null→def + `spt_to_int`. Соответствует `getInt(key, 0)`.
- `main.blood:7631-7641`: `star_json_opt_int` — **корень проблемы точности**: для любого `.Number` делает `v.as_f64() → x.to_i64()`, хотя Blood `std.json.Value.Number` хранит исходный текст (`blood/std/json/value.blood:25-50`), а `as_i64()` (`value.blood:140-148`) парсит точный `i64` (отвергая дроби/экспоненты/вне диапазона).
  - `9007199254740993` (Int) → `as_f64()` = `9007199254740992.0` → `to_i64()` = `9007199254740992` (теряется младший бит).
  - Для Float это соответствует `(int64_t)double`, для Int — нет.
- `main.blood:57290`: `p.deaths = dc.0.clone()` — нет сужения до `int`: `2147483648` остаётся `2147483648`, а не `-2147483648`.
- `main.blood:57338`: `std.json.Value.from_i64(p.deaths.clone())` — пишет широкое значение; после введения инварианта sign-extended i32 совпадёт с `Json(int)`.
- `main.blood:57348-57350`: `plog_death_count` возвращает `p.deaths`; `plog_add_death_count` делает `q.deaths + deaths` в `i64` без сужения параметра и суммы.
- `main.blood:57425-57426`: `CollM.typ: i64` (не предмет этого пункта), `CollableM { name: str, order: i64, ... }`.
- `main.blood:57436-57438`: `collable_new(name, order: i64, ...)` — параметр не сужается (в оригинале параметр `int`, `StarCollectionDatabase.hpp:21`).
- `main.blood:57461-57468`: `coll_parse_generic` — `let or = plog_key_int_def(config, "order", 0i64)`; `c.order = or.0.clone()` — нет сужения: `"order": 2147483648` даёт `2147483648i64` вместо `-2147483648i64`, `"order": 9007199254740993` даёт `9007199254740992` или `9007199254740993` (в зависимости от парсера) вместо `1`.

Что уже совпадает: порядок и тексты ошибок, усечение дробных double к нулю (`2.9→2`, `-2.9→-2`, `-0.5→0`), дефолт `order` при missing/null, запись `deathCount` как `int` в `toJson`.

### 1.5 Вердикт

**Целевой тип — 32-битный знаковый `int` (i32-значение), а не i64.** Поведение, которое должно быть у Blood-модели:
1. `fromJson`: `deathCount` = `toInt` (Int — точный `int64_t`, Float — усечение к нулю в `int64_t`, иначе исключение) → сужение до младших 32 бит со знаком.
2. `order`: `getInt("order", 0)` (missing/null → 0) → тот же `toInt` → сужение до i32.
3. `toJson`: значение всегда в диапазоне `[-2147483648, 2147483647]`, пишется как JSON `Int` (sign-extended `int64`).
4. `addDeathCount`: параметр и сумма сужаются до i32; арифметическое переполнение — UB оригинала, поэтому в тестах его результат не фиксируется.
5. Хранить в `PlogM.deaths`/`CollableM.order` можно по-прежнему `i64`, но с инвариантом «значение = sign-extended i32» (не менять тип поля на `i32`, чтобы не ломать существующие структуры/тесты и не плодить конверсии).

### 1.6 Конкретные правки `main.blood`

Все номера строк — текущий файл.

**(1) `main.blood:7631-7641` — точное целое в общем парсере (заменить функцию целиком):**

```blood
/// toInt (StarJson.cpp:200-208): Int -> exact int64 (StarJson.cpp:203-204);
/// Float -> C-style (int64_t)double cast, truncation toward zero (StarJson.cpp:201-202).
priv fn star_json_opt_int(v: std.json.Value) -> Option<i64> {
    if v is .Null { return .None }
    if v is .Number { .. } {
        let i = v.as_i64()
        if i is .Some(n) { return .Some(n) }
        let f = v.as_f64()
        if f is .Some(x) { return .Some(x.to_i64()) }
        return .None
    }
    .None
}
```

(Для Float вне диапазона `int64_t`/NaN Blood-каст насыщает и NaN→0, `blood/std/num.blood:66-67`, тогда как в C++17 это UB — см. §1.8; тесты на такие значения не опираются.)

**(2) Вставить helper рядом с E204 (после `main.blood:57196`, перед `plog_default`):**

```blood
/// C++ int on the MSVC/LLVM x64 targets (OpenStarbound/source/CMakeLists.txt:269,305 is C++17):
/// int64_t -> int narrowing is implementation-defined in C++17 and keeps the low 32 bits on these
/// targets (two's complement). Blood stores the C++ int value sign-extended in i64.
priv fn e204_i32(n: i64) -> i64 { n.clone().to_i32().to_i64() }
```

(`i64.to_i32()` — каст с сохранением младших битов, `i32.to_i64()` — знаковое расширение; `blood/std/num.blood:66-67,1118,1108`; цепочка `.to_i32()` уже используется в `main.blood:26412`.)

**(3) `main.blood:57290` — сузить `deathCount` при разборе:**

Было: `p.deaths = dc.0.clone()`
Стало: `p.deaths = e204_i32(dc.0.clone())`

**(4) `main.blood:57338` — (рекомендуется) защитный инвариант при записи:**

Было: `o = jp_obj_set(o.clone(), "deathCount".clone(), std.json.Value.from_i64(p.deaths.clone()))`
Стало: `o = jp_obj_set(o.clone(), "deathCount".clone(), std.json.Value.from_i64(e204_i32(p.deaths.clone())))`

(Если инвариант поля поддерживается всеми конструкторами, изменение избыточно, но делает `plog_to_json` корректным и для вручную собранного `PlogM`.)

**(5) `main.blood:57349-57351` — сужение параметра и суммы (переписать):**

```blood
/// addDeathCount (cpp:45-47): C++ int += int; signed overflow is UB in C++17 (x64 wraps, wrapping is
/// the observed target behaviour, not a contract; tests do not assert overflow). Parameter/sum narrow to i32.
priv fn plog_add_death_count(p: PlogM, deaths: i64) -> PlogM {
    let q = p.clone(); q.deaths = e204_i32(e204_i32(q.deaths.clone()) + e204_i32(deaths.clone())); q.clone()
}
```

**(6) `main.blood:57426` — комментарий к полю `CollableM.order`:**

```blood
/// order: i64 storing a sign-extended C++ int (32-bit): narrowed with e204_i32 on every construction.
priv struct CollableM { name: str, order: i64, title: str, description: str, icon: str }
```

**(7) `main.blood:57436-57438` — `collable_new` (ctor param is `int`, `StarCollectionDatabase.hpp:21`):**

```blood
priv fn collable_new(name: str, order: i64, title: str, description: str, icon: str) -> CollableM {
    CollableM { name: name.clone(), order: e204_i32(order.clone()), title: title.clone(), description: description.clone(), icon: icon.clone() }
}
```

**(8) `main.blood:57468` — сузить `order` после `getInt("order", 0)`:**

Было: `c.order = or.0.clone()`
Стало: `c.order = e204_i32(or.0.clone())`

**(9) Комментарии модели (для документации):**
- `main.blood:57178-57180` (шапка E204) и `main.blood:57192-57193`: добавить «`deaths`/`order` are C++ `int` (32-bit, sign-extended in i64 via `e204_i32`); JSON Int exact, JSON Float truncation toward zero then narrowing».
- `main.blood:57207` (комментарий к `plog_key_int_req`): «returns exact int64 (Int) or truncated int64 (Float); callers narrow to C++ int with e204_i32».
- `main.blood:57225` (комментарий к `plog_key_int_def`): то же про сужение у потребителя.
- `main.blood:57461-57462` (комментарий к `coll_parse_generic`): `order` «narrowed to C++ int with e204_i32».

### 1.7 Тест-векторы (куда вставлять)

**(a) `deathCount` — после `main.blood:57814` (перед `// ---- 4. fromJson errors`, строка 57816).** Полный JSON каждого кейса: `{"deathCount":<V>,"playTime":0,"introComplete":false,"scannedObjects":[],"radioMessages":[],"cinematics":[],"collections":{}}`; проверять `e204_plog_ok(...)` → `plog_death_count(...)`.

| `<V>` в JSON | Тип литерала | Ожидаемый `deathCount` (i64) | Почему |
|---|---|---|---|
| `2147483647` | Int | `2147483647` | граница сверху |
| `2147483648` | Int | `-2147483648` | low32 = 0x80000000 |
| `4294967295` | Int | `-1` | low32 = 0xFFFFFFFF |
| `4294967296` | Int | `0` | low32 = 0 |
| `-2147483648` | Int | `-2147483648` | граница снизу |
| `-2147483649` | Int | `2147483647` | low32 = 0x7FFFFFFF |
| `-4294967296` | Int | `0` | low32 = 0 |
| `9223372036854775807` | Int (i64 max) | `-1` | low32 = 0xFFFFFFFF |
| `-9223372036854775808` | Int (i64 min) | `0` | low32 = 0 |
| `9007199254740992` | Int (2^53) | `0` | low32 = 0 |
| `9007199254740993` | Int (2^53+1) | `1` | **точный Int**; текущий f64-путь даёт 0 |
| `9007199254740993.0` | Float | `0` | double округляет до 9007199254740992.0 → (int64_t) → low32 0 (контроль ветки Float) |
| `2147483648.0` | Float | `-2147483648` | (int64_t)2147483648.0 → сужение |
| `2147483647.9` | Float | `2147483647` | усечение к нулю, затем сужение |
| `5000000000.0` | Float | `705032704` | (int64_t)5e9 = 5000000000; 5000000000 − 4294967296 = 705032704 |
| `2.9` | Float | `2` | уже есть (`57806-57807`) |
| `-2.9` | Float | `-2` | уже есть (`57811-57812`) |

Пример строк (после `57814`):

```blood
    let pw_hi = e204_plog_ok("{\"deathCount\":2147483648,\"playTime\":0,\"introComplete\":false,\"scannedObjects\":[],\"radioMessages\":[],\"cinematics\":[],\"collections\":{}}".clone())
    assert plog_death_count(pw_hi.clone()) == -2147483648i64
    let pw_exact = e204_plog_ok("{\"deathCount\":9007199254740993,\"playTime\":0,\"introComplete\":false,\"scannedObjects\":[],\"radioMessages\":[],\"cinematics\":[],\"collections\":{}}".clone())
    assert plog_death_count(pw_exact.clone()) == 1i64
    let pw_flt = e204_plog_ok("{\"deathCount\":9007199254740993.0,\"playTime\":0,\"introComplete\":false,\"scannedObjects\":[],\"radioMessages\":[],\"cinematics\":[],\"collections\":{}}".clone())
    assert plog_death_count(pw_flt.clone()) == 0i64
    let pw_hi_j = plog_to_json(pw_hi.clone())
    assert std.json.Value.encode(pw_hi_j.clone()) == std.json.Value.encode(e204_j("{\"deathCount\":-2147483648,\"playTime\":0.0,\"introComplete\":false,\"scannedObjects\":[],\"radioMessages\":[],\"cinematics\":[],\"collections\":{}}".clone()))
```

(Остальные строки таблицы — аналогично; `playTime:0` в JSON → Float `0.0` в `toJson`, как в `57810`.)

**(b) `addDeathCount` — после `main.blood:57888`** (сужения параметра без переполнения сложения; результаты signed-overflow не ассертить):

```blood
    let pwa = plog_add_death_count(p0.clone(), 2147483648i64)   // param int conversion: 0x80000000 -> -2147483648
    assert plog_death_count(pwa.clone()) == -2147483648i64
    let pwb = plog_add_death_count(p0.clone(), 4294967296i64)   // 2^32 -> 0
    assert plog_death_count(pwb.clone()) == 0i64
    let pwc = plog_add_death_count(plog_add_death_count(p0.clone(), 2147483647i64), 1i64)
    // NOTE: 2147483647 + 1 overflows C++ int (UB in C++17); do not assert the wrapped result as contract.
```

(Если политика проекта допускает фиксацию x64-наблюдения, можно ассертить `pwc == -2147483648i64`, но с явным комментарием UB; по аналогии с `7049-7050` лучше не ассертить.)

**(c) `order` — после `main.blood:58025`.** Вставить перед `// ---- 8. collection load error table` (58027):

```blood
    // order width/exact-int (C++ int): same conversion as deathCount
    let gw = e204_load(e204_files1("nw".clone(), "{\"name\":\"nw\",\"collectables\":{\"a\":{\"order\":2147483648},\"b\":{\"order\":4294967295},\"c\":{\"order\":9007199254740993},\"d\":{\"order\":2147483648.9},\"e\":{\"order\":-2147483649},\"f\":{\"order\":-4294967296},\"g\":{\"order\":5000000000.0}}}".clone()))
    assert gw.1 == ""
    let gwc = coll_collectables(gw.0.clone(), "nw".clone()).0.clone()
    assert gwc.len() == 7u64
    assert gwc[0u64].clone().order == -2147483648i64
    assert gwc[1u64].clone().order == -1i64
    assert gwc[2u64].clone().order == 1i64
    assert gwc[3u64].clone().order == -2147483648i64   // (int64_t)2147483648.9 = 2147483648 -> low32
    assert gwc[4u64].clone().order == 2147483647i64
    assert gwc[5u64].clone().order == 0i64
    assert gwc[6u64].clone().order == 705032704i64
```

Плюс проверка `collable_new("k", 2147483648i64, ...)` → `order == -2147483648i64` рядом с `57979-57980`.

### 1.8 Вне контракта / не путать

- **Float вне диапазона `int64_t` и NaN** в `toInt()`: в C++17 UB; Blood `f64.to_i64()` насыщает (i64::MIN/MAX), NaN→0 (`blood/std/num.blood:66-67`). Это общая дивергенция слоя преобразований, не E204; тестами не фиксировать и в E204-таблицы не включать (например `1e19`).
- **Целый литерал вне `int64_t`** (например `9223372036854775808`): оригинал не парсит такой JSON (`lexicalCast<long long>` бросает → `"bad integer"`, `StarJsonParser.hpp:318-324`), а Blood `std.json.Value` хранит текст числа и `as_i64()` вернёт `.None`, после чего сработает Float-ветка. Это расхождение слоя парсинга JSON (M06b), не E204; в тест-векторы E204 не включать.
- **Переполнение `addDeathCount`**: signed overflow UB в C++17; Blood-реализация заворачивает по 2^32, но это наблюдаемое поведение x64, а не гарантия стандарта; тесты не должны опираться на результат переполнения.

---

## 2. `inventoryIcon` в CollectionDatabase

### 2.1 Код оригинала и цепочка вызовов

`game/StarCollectionDatabase.cpp:109-126` (`parseItemCollectable`):
- `110: Collectable collectable = parseGenericCollectable(name, config);` — `icon` = `config.getString("icon", "")` (`StarCollectionDatabase.cpp:86-96`, строка `93`): при отсутствии/null ключа `icon` → `""`, при не-строке — исключение `"Cannot convert from <type> to string"` (`core/StarJson.cpp:220-224`).
- `112: auto item = itemDatabase->itemShared(ItemDescriptor(config.getString("item")));`
- `114-115: collectable.title = item->friendlyName(); collectable.description = item->description();`
- `117-123`:
  ```cpp
  if (config.contains("icon")) {
    collectable.icon = config.getString("icon");
  } else {
    auto inventoryIcon = item->instanceValue("inventoryIcon", "");
    if (inventoryIcon.isType(Json::Type::String))
      collectable.icon = AssetPath::relativeTo(itemDatabase->itemConfig(item->name(), JsonObject()).directory, inventoryIcon.toString());
  }
  ```

Детали:
- `config.contains("icon")` — `core/StarJson.cpp:327-332`: не-Object → `"contains() called on improper json type"`; наличие ключа включает `null` (ключ с `null` → `contains` = true → `getString("icon")` → `"Cannot convert from null to string"`; `int` → `"Cannot convert from int to string"` и т.п.).
- `item->instanceValue("inventoryIcon", "")` — `game/StarItem.cpp:290-292`: `return jsonMergeQueryDef(name, def, m_config, m_parameters);` (конфиг предмета + параметры экземпляра; `m_config`/`m_parameters` — `StarItem.cpp:11-14`).
- `jsonMergeQueryDef` — `core/StarJson.hpp:358-363`: `if (auto v = jsonMergeQueryImpl(key, first, rest...)) return v; return def;` — `def` возвращается только если `v` null (`operator bool` = `!isNull()`, `StarJson.hpp:244-247`), поэтому явная `""` не подменяется дефолтом.
- `jsonMergeQueryImpl` — `core/StarJson.hpp:340-356`: для последнего аргумента `json.query(key, {})` (`core/StarJson.cpp:625-629`: значение по пути или `def`); `if (value && !value.isType(Object)) return value;` иначе `jsonMerge(base.query(key, {}), value)`. `jsonMerge` (`core/StarJson.cpp:1038-1049`, контракт `StarJson.hpp:292-313`): null-merger возвращает base, null-base возвращает merger, два Object рекурсивно сливаются, иначе побеждает merger. Итог: берётся первое не-null значение (параметры экземпляра приоритетнее конфига; `null` в параметрах откатывается к конфигу); если оба отсутствуют/null → `def = ""` (**строка**). Object в конфиге и параметрах сливается в Object (всё равно не String).
- Каталог: `itemDatabase->itemConfig(item->name(), JsonObject()).directory` — `game/StarItemDatabase.cpp:196-216` (`itemConfig.directory = data.directory`, строка `202`), где `data.directory = AssetPath::directory(file)` при сканировании (`StarItemDatabase.cpp:588`). `ItemDatabase::itemShared` — `:226-243`. В Blood это инъекция `CollItemInfo.directory`.
- `AssetPath::relativeTo` — `core/StarAssetPath.cpp:129-136`: если `givenPath` непустой и начинается с `'/' ` → возвращается как есть; иначе `directory(sourcePath) + givenPath`. `AssetPath::directory` — `:97-103` (`substr(0, first)` из `findFilenameRange`, у каталога предмета всегда с завершающим `'/' `).
- Замечание: `Item::Item` (`StarItem.cpp:24`) для своих иконок использует другой дефолт — `/items/defaultParameters.config:missingIcon`, но `CollectionDatabase` его **не** вызывает: она заново запрашивает `instanceValue("inventoryIcon", "")` с дефолтом `""`. Также `StarItemDatabase.cpp:615-617` (подстановка `missingIcon` для object-drop items) — другой путь, к `parseItemCollectable` отношения не имеет.

### 2.2 Таблица поведения `inventoryIcon` (ветка `config.contains("icon") == false`)

| Эффективное `item->instanceValue("inventoryIcon", "")` | `isType(String)` | Итоговый `collectable.icon` | Исключение |
|---|---|---|---|
| ключа нет в конфиге и параметрах | — | значение по умолчанию `""` — **String** → `relativeTo(dir, "")` = `dir` (например `"/items/"`) | нет |
| `null` в конфиге и параметрах (или только null при отсутствии в другом) | — | `def = ""` — String → `dir` | нет |
| явная строка `""` | true | `relativeTo(dir, "")` = `dir` | нет |
| относительная строка `"inv.png"` | true | `dir + "inv.png"` (например `"/items/currency/inv.png"`) | нет |
| абсолютная строка `"/abs/icon.png"` | true | без изменений `"/abs/icon.png"` | нет |
| не-строка: array / object / number / bool | false | ветка пропускается; `icon` остаётся generic-значением = `""` (ключ `icon` отсутствует, иначе ветка `inventoryIcon` не выполнялась бы) | нет |

Ошибки в этой ветке не порождаются вообще (нет `toString()` над не-строкой, `query(key, {})` не бросает). Все тексты ошибок иконки относятся только к явному `icon` в конфиге коллектабла: `"contains() called on improper json type"` (не-Object конфиг коллектабла — но до этого generic-парс уже упадёт на `order` с `"Cannot call get with key on Json type <t>, must be Object type"`), `"Cannot convert from null to string"`, `"Cannot convert from int to string"` и т.д.

### 2.3 Текущая Blood-модель

- `main.blood:57427`: `priv struct CollItemInfo { friendly: str, description: str, inventory_icon: Option<str>, directory: str }`; шапка `main.blood:57184`: «item lookup (raw ItemDescriptor spec string -> CollItemInfo{friendly, description, inventory_icon, directory})».
- `main.blood:57509-57511` (комментарий): «icon: config contains("icon") -> required getString("icon") (null throws); else inventoryIcon string -> AssetPath::relativeTo(item directory, icon), non-string inventoryIcon leaves the generic value». Про отсутствие→`""`→каталог не сказано.
- `main.blood:57512-57545` (`coll_parse_item`):
  - `57513-57514`: `coll_parse_generic` (в т.ч. `icon = config.getString("icon", "")` → при отсутствии/null `""`);
  - `57533-57538`: `coll_contains(config, "icon")` → `liq_key_str_req(config, "icon")` → `c.icon = ic.0` (null/не-строка — ошибки, как в оригинале);
  - `57539-57543`: `else { if info.inventory_icon is .Some(inv) { c.icon = apath_relative_to(info.directory.clone(), inv.clone()) } }`.
  - `apath_relative_to` (`main.blood:43076-43077`) совпадает с `AssetPath::relativeTo` (`43060-43061` — directory, `43076` — absolute passthrough, `apath_cat(apath_directory(src), given)`). Для `Some("")` даёт каталог (подтверждено тестом `58109`/`58127`: `"empty"` → `"/items/"`).
- `main.blood:57749-57750`: `e204_item(friendly, desc, icon: Option<str>, dir)` без комментария о конвенции.
- Тесты `main.blood:58105-58127`:
  - `58106`: `money` = `Some("inv.png")`, каталог `"/items/currency/"` → `"/items/currency/inv.png"` (`58123`, верно);
  - `58107`: `nodata` = `.None`, каталог `"/items/"` → ожидается `icon == ""` (`58125`) — по логике это **не-строка**, но имя «nodata» и wiki («None icon») читаются как «свойство отсутствует», что противоречит оригиналу (при отсутствии было бы `"/items/"`);
  - `58108`: `abs` = `Some("/abs/icon.png")` → `"/abs/icon.png"` (`58126`, верно);
  - `58109`: `empty` = `Some("")` → `"/items/"` (`58127`, верно);
  - отдельного случая «свойство отсутствует» нет; `nodata` с `None` его не моделирует.

Итог: **ветка `coll_parse_item` уже семантически верна** при конвенции «`Some(s)` = эффективная строка (включая дефолт `""`), `None` = эффективное не-строковое значение». Расхождение — в документации/конвенции и тестовых фикстурах (плюс формулировка wiki).

### 2.4 Вердикт

1. Отсутствующий `inventoryIcon` (и `null`, и явный `""`) в оригинале — это **строка `""`** (дефолт `instanceValue("inventoryIcon", "")`), которая проходит `isType(String)` и даёт `AssetPath::relativeTo(directory, "") = directory` (каталог предмета). `icon` при этом **не** остаётся `""` и ошибки нет.
2. Не-строка (array/object/number/bool) — единственный случай, когда `icon` остаётся generic-значением `""` (при отсутствии ключа `icon` в конфиге коллектабла).
3. В Blood: `inventory_icon = Some(s)` должно означать эффективное строковое значение (отсутствие/null в конфиге/параметрах инъекция обязана свести к `Some("")`), `None` — только эффективное не-строковое. Код `coll_parse_item` менять не требуется; требуется закрепить конвенцию в комментариях/wiki и покрыть три случая раздельно: absent (`Some("")` с отдельным каталогом), explicit empty (`Some("")`), non-string (`None`).
4. Если хочется исключить неправильную инъекцию на уровне типов, можно заменить `Option<str>` на явный enum (например `enum CollInvIcon { Text(str), NonText }`), но это не обязательно и затронет `57427`, `57520`, `57540-57542`, `57749-57750`, `58106-58109`; минимальная правка — конвенция + тесты.

### 2.5 Конкретные правки `main.blood` и wiki

**(1) `main.blood:57184` — уточнить шапку (заменить строку 57184 и добавить две строки конвенции):**

```blood
// lookup (raw ItemDescriptor spec string -> CollItemInfo{friendly, description, inventory_icon, directory});
// inventory_icon convention: .Some(s) = effective instanceValue("inventoryIcon", "") is a Json String
// (missing/null in config+params already default to Some("")); .None = effective non-string (array/object/number/bool).
```

**(2) `main.blood:57427` — комментарий перед структурой:**

```blood
/// inventory_icon: .Some(s) = effective item->instanceValue("inventoryIcon", "") is a Json String
/// (missing/null default is the string "", so inject .Some("")); .None = effective non-string.
priv struct CollItemInfo { friendly: str, description: str, inventory_icon: Option<str>, directory: str }
```

**(3) `main.blood:57509-57511` — комментарий к `coll_parse_item` (заменить):**

```blood
/// parseItemCollectable (cpp:109-126): generic first, then item spec; title/description from the item;
/// icon: config contains("icon") -> required getString("icon") (null throws, "" stays ""); else
/// item->instanceValue("inventoryIcon", "") is a String (missing/null default "") -> AssetPath::relativeTo(
/// item directory, s) (Some("") yields the directory itself); non-String -> generic value "" (None).
```

**(4) `main.blood:57749-57750` — комментарий к `e204_item`:**

```blood
/// icon: .Some(s) = effective instanceValue("inventoryIcon", "") String (absent/null parameter already
/// defaulted to Some("")); .None = effective non-string.
priv fn e204_item(friendly: str, desc: str, icon: Option<str>, dir: str) -> CollItemInfo {
    CollItemInfo { friendly: friendly.clone(), description: desc.clone(), inventory_icon: icon.clone(), directory: dir.clone() }
}
```

**(5) Тесты `main.blood:58105-58127` — заменить блок фикстур/ожиданий (строки 58105-58127) на:**

```blood
    let its: Vec<(str, CollItemInfo)> = Vec.new<(str, CollItemInfo)>()
    its.push(("money".clone(), e204_item("Money".clone(), "Cash".clone(), .Some("inv.png".clone()), "/items/currency/".clone())))
    its.push(("nonstr".clone(), e204_item("NoIcon".clone(), "".clone(), .None, "/items/".clone())))
    its.push(("abs".clone(), e204_item("Abs".clone(), "d".clone(), .Some("/abs/icon.png".clone()), "/items/x/".clone())))
    its.push(("empty".clone(), e204_item("Empty".clone(), "e".clone(), .Some("".clone()), "/items/".clone())))
    its.push(("missing".clone(), e204_item("Missing".clone(), "m".clone(), .Some("".clone()), "/items/missing/".clone())))
    let ifiles: Vec<(str, Option<std.json.Value>)> = Vec.new<(str, Option<std.json.Value>)>()
    ifiles.push(e204_file("i1".clone(), "{\"name\":\"it\",\"type\":\"Item\",\"collectables\":{\"a\":{\"order\":3,\"item\":\"money\"},\"b\":{\"item\":\"money\",\"icon\":\"/custom.png\"},\"c\":{\"item\":\"nonstr\"},\"d\":{\"item\":\"abs\"},\"e\":{\"item\":\"empty\"},\"f\":{\"item\":\"missing\"},\"g\":{\"item\":\"money\",\"icon\":\"\"}}}".clone()))
    let idb = coll_load(ifiles.clone(), e204_novars(), its.clone())
    assert idb.1 == ""
    let icoll = coll_collection(idb.0.clone(), "it".clone())
    assert icoll.1 == "" && icoll.0.typ == 1i64
    let icl = coll_collectables(idb.0.clone(), "it".clone())
    assert icl.1 == "" && icl.0.len() == 7u64
    let ia = icl.0[0u64].clone()
    let ib = icl.0[1u64].clone()
    let ic = icl.0[2u64].clone()
    let id = icl.0[3u64].clone()
    let ie = icl.0[4u64].clone()
    let ifx = icl.0[5u64].clone()
    let ig = icl.0[6u64].clone()
    assert ia.name == "a" && ia.order == 3i64 && ia.title == "Money" && ia.description == "Cash" && ia.icon == "/items/currency/inv.png"
    assert ib.name == "b" && ib.title == "Money" && ib.icon == "/custom.png"
    assert ic.name == "c" && ic.title == "NoIcon" && ic.description == "" && ic.icon == ""
    assert id.name == "d" && id.title == "Abs" && id.icon == "/abs/icon.png"
    assert ie.name == "e" && ie.title == "Empty" && ie.icon == "/items/"
    assert ifx.name == "f" && ifx.title == "Missing" && ifx.description == "m" && ifx.icon == "/items/missing/"
    assert ig.name == "g" && ig.title == "Money" && ig.icon == ""
```

Пояснения к новым кейсам:
- `c` (`nonstr`, `None`) — эффективное не-строковое значение → остаётся `icon == ""` (переименование старого `nodata`).
- `f` (`missing`, `Some("")`) — отсутствие/null `inventoryIcon` в оригинале дают дефолт `""` (String) → `relativeTo("/items/missing/", "") = "/items/missing/"`; отдельный каталог доказывает, что используется именно каталог предмета, а не совпадение с `e`.
- `g` (`"icon": ""` в конфиге коллектабла) — ключ есть → строка `""` без `relativeTo` → `icon == ""` (не каталог). Дополнительно к существующим `b` (строка) и `58137-58138` (null/int → ошибки).
- Существующие ошибки `58128-58145` не меняются.

**(6) Wiki `wiki/m04b7-playerlog-collections.md` (рекомендация, не правил):**
- В «Types»: `CollItemInfo.inventory_icon` — «`Some(s)` = эффективный результат `item->instanceValue("inventoryIcon", "")` — строка (отсутствие/null уже сведены к `Some("")`); `None` = эффективное не-строковое значение (array/object/number/bool)».
- В таблице CollectionDatabase (строка `coll_parse_item`): указать, что отсутствующий/`null`/`""` `inventoryIcon` дают `AssetPath::relativeTo(directory, "") = directory` (каталог предмета), а не `""`; не-строка оставляет `icon == ""`.
- В «Quirks preserved»: «Monster collectable keeps its config icon…» + «Item `inventoryIcon`: missing/null defaults to string `""` through `instanceValue("inventoryIcon", "")`, so the collection icon resolves to the item directory; only a non-string `inventoryIcon` leaves `icon` empty».
- В «Tests»: упомянуть отдельные кейсы absent (`Some("")` → каталог), explicit empty (`Some("")` → каталог), non-string (`None` → `""`), explicit config `icon: ""` → `""`.

---

## 3. Сводка правок `main.blood` (текущие строки)

| Строки | Что менять | Приоритет |
|---|---|---|
| 7631-7641 | `star_json_opt_int`: `as_i64()` первым, затем `as_f64()` → `to_i64()` | MUST (общая точность `toInt`) |
| после 57196 | новый helper `e204_i32` | MUST |
| 57178-57180, 57193 | комментарии про i32-инвариант `deaths`/`order` | SHOULD |
| 57207-57212, 57225-57232 | комментарии про сужение у потребителя | NIT |
| 57290 | `p.deaths = e204_i32(dc.0.clone())` | MUST |
| 57338 | `from_i64(e204_i32(p.deaths.clone()))` (защита инварианта) | SHOULD |
| 57349-57351 | сужение параметра и суммы в `plog_add_death_count` | MUST |
| 57425-57426 | комментарий к `CollableM.order` | SHOULD |
| 57436-57438 | `order: e204_i32(order.clone())` в `collable_new` | MUST |
| 57468 | `c.order = e204_i32(or.0.clone())` | MUST |
| 57815 (после 57814) | тесты ширины/точности `deathCount` | MUST (тесты) |
| после 57888 | тесты сужения `addDeathCount` | SHOULD |
| 58026 (после 58025) | тесты ширины/точности `order` | MUST (тесты) |
| 57184, 57427, 57509-57511, 57749-57750 | конвенция `inventory_icon` | SHOULD |
| 58105-58127 | фикстуры `nonstr`/`missing`/`empty`/`icon:""` и проверки | MUST (тесты) |
| wiki m04b7 | описание конвенции и тестов | SHOULD |

## 4. Прочитанные источники

Оригинал (`OpenStarbound/source`):
- `game/StarPlayerLog.hpp:1-54` (полностью), `game/StarPlayerLog.cpp:1-127` (полностью);
- `game/StarCollectionDatabase.hpp:1-60` (полностью), `game/StarCollectionDatabase.cpp:1-128` (полностью);
- `core/StarJson.hpp:60-330, 330-375` (в т.ч. `operator bool` 244-247, `jsonMerge` контракт 292-313, `jsonMergeQuery*` 340-363);
- `core/StarJson.cpp:1-100, 121-300, 300-360, 420-520, 560-600, 589-660, 1026-1070` (`toInt` 200-208, `toString` 220-224, `get(key)` 426-430, `getInt` 444-446, `getInt(key,def)` 491-496, `query(path,def)` 625-629, `ptr(String)` 1026-1036, `jsonMerge` 1038-1049);
- `core/StarJsonParser.hpp:285-325, 680-715`, `core/StarJsonBuilder.cpp:48-60`, `core/StarJsonExtra.cpp:305-322`;
- `core/StarAssetPath.cpp:85-145`;
- `game/StarItem.cpp:8-36, 260-330`, `game/StarItemDatabase.cpp:190-245, 585-630`;
- `game/scripting/StarLuaGameConverters.cpp:528-555`, `frontend/StarClientCommandProcessor.cpp:336-343`, `game/StarPlayer.cpp:622-629`;
- `source/CMakeLists.txt:269,305` (C++17), grep по `deathCount`/`Collectable`/`CollectionDatabase`/`PlayerLog`.

Blood:
- `BloodBound/main.blood:7605-7665, 57177-57756, 57754-57818, 57960-58082, 58075-58224, 43030-43082, 54385-54450`;
- `blood/std/json/value.blood:1-210`, `blood/std/num.blood:60-125, 1047-1142` (касты: low bits / saturating float→int).

Документы: `BloodBound/coord/reports/E204-T1--codex-ver-01--r1.md`, `BloodBound/wiki/m04b7-playerlog-collections.md`, `BloodBound/AGENTS.md`.

## 5. Ограничения

- Разведка статическая; `blood test/check/lint` и сборка не запускались, поведение x64-сужения (`int64_t → int`) выведено из ABI MSVC/LLVM x64 и стандарта C++17 (implementation-defined), а не из прогона.`.
- `main.blood` и wiki не редактировались; все правки — предложения с привязкой к текущим номерам строк.
