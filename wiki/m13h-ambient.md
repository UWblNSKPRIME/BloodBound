# E209/M13h — Ambient: AmbientTrackGroup, AmbientNoisesDescription, AmbientManager (JSON, выбор треков, громкость, погода, отмена)

Originals read: `game/StarAmbient.hpp` (12-36, 39-67: AmbientTrackGroup / AmbientNoisesDescription / AmbientManager; дефолты полей менеджера 54-66), `game/StarAmbient.cpp` (12-43, 45-47, 49-55, 57-117, 119-152, 154-163, 165-172; отдельных ctor/update/playAltMusic/stopAltMusic менеджера в файле нет), `base/StarMixer.cpp` (1-180: AudioInstance volume ramp/stop), `core/StarJson.cpp` (195-264, 455-564, 1020-1044: strict Json get/typed-get/to* texts and optInt), `base/StarAssets.cpp` (671-679, 902-921: tryAudio/tryAsset + "Error loading asset <name>"). Recon report: `coord/reports/E209-T1--codex-rcn-05--r1.md`; ревью E209-T2: `coord/reports/E209-T2--codex-ver-04--r1.md`.

Block marker in `main.blood`: `// ===== E209/M13h` at line 64391. Types 64418-64423 (`AmbTrackGroup`, `AmbNoises`), 64520-64531 (`AmbAudioInst`, `AmbSvc`), 64623-64638 (`AmbMgr`); JSON 64428-64519; audio service 64532-64621; manager 64639-64828; tests 64829-65176 (7 blocks: `bloodbound.E209 ambient json` 64829, `ambient json errors` 64856, `ambient manager start and grace` 64895, `ambient history and pending` 64962, `ambient volume` 65010, `ambient weather and cancel` 65059, `ambient audio service` 65124) и 8-й регресс `bloodbound.E209 ambient loops precision` 66570-66618 в конце файла (после E210).

Reused from earlier modules: `RandSrc` / `rs_new` / `rs_randint_range` (2194-2231), `MixiInst` / `mixi_new` / `mixi_set_volume` / `mixi_set_loops` / `mixi_stop` (E166, 41846-42020), `apath_relative_to` (43093-43094), `star_json_type_name` / `star_json_get_key` / `star_json_opt_key` / `star_json_opt_int` (7610-7891), `aps_empty_obj` (24094) and `jp_obj_set` (8469-8484).

## Track group и описание шумов (StarAmbient.hpp:12-36, StarAmbient.cpp:12-43)

Plain-value модели: `AmbTrackGroup { tracks: Vec<str> }` и `AmbNoises { day, night: AmbTrackGroup, loops: i64 }` (дефолт `loops = -1`, StarAmbient.hpp:32, StarAmbient.cpp:27). JSON-конструкторы возвращают `(значение, err)`, где `""` = успех, а текст ошибки дословно повторяет `Json` (StarJson.cpp:195-264, 455-564, 1028):

| ситуация | текст |
|---|---|
| корень не объект, либо присутствующее значение `day`/`night` не объект и не null | `Cannot call get with key on Json type <t>, must be Object type` |
| присутствующий `tracks` не массив (включая null) | `Improper conversion to JsonArray from <t>` |
| элемент `tracks` не строка | `Cannot convert from <t> to string` |
| присутствующий `loops` не число и не null | `Improper conversion to int from <t>` |

- `tracks` отсутствует -> пустой список. Пути треков: `relativeTo(directory, track)` = `apath_relative_to` (трек с `/` остаётся как есть, иначе каталог источника + трек дословно).
- `loops`: точное целое через `lv.as_i64()`, иначе дробное усекается к нулю через `star_json_opt_int`, затем единое сужение `to_i32().to_i64()` (C++ `int`, StarAmbient.cpp:37-40). Конструктор `amb_noises_new` сужает вход так же (исправление E209-T2, коммит e06b2f5).
- `toJson`: группа `{"tracks":[...]}`; описание `{"day":...,"night":...,"loops":int}` — порядок ключей объекта не является контрактом, порядок/дубликаты/написание треков сохраняются.

## Инъектированный аудио-сервис (замена `Root::singleton().assets()`)

`AmbAudioInst { id, name, inst: MixiInst }`; `AmbSvc { ready, pending, broken, next_id=1, created, lookups, stops }`.

- `amb_svc_try_audio(svc, name)` (cpp-аналог StarAssets.cpp:671-679, 902-921): всегда пишет `name` в `lookups`; `ready` -> новый id (`next_id`++) и свежий `MixiInst` (group 0, volume 1, loops 0, не stopping/finished) в `created`; `broken` (закэшированный null) -> ошибка `Error loading asset <name>`; иначе (`pending`/неизвестный) -> `None` без ошибки.
- Обёртки над E166: `amb_svc_set_loops`, `amb_svc_set_volume` (ramp <= 0 прыгает, ramp > 0 задаёт velocity = rateOfChangeFromRampTime), `amb_svc_stop` (пишет id в `stops`; `mixi_stop`), `amb_svc_finish` (хук «микшер завершил инстанс»), `amb_svc_is_finished`, `amb_svc_find`, `amb_svc_replace`.
- Значение громкости `volume.value` в value-модели не анимируется (mixi не симулирует время): при fade-in стартовое value остаётся 0.0, меняются target/velocity — это ожидаемое поведение модели, а не баг.

## AmbientManager (value-модель)

`AmbMgr { current_track, weather_track: Option<u64>, current_track_name, weather_track_name, track_fade_in_time: f32, track_switch_grace: f32, track_grace_timestamp: f64, recent_tracks: Vec<str>, volume: f32 (=1.0), delay: f32, duration: f32, volume_changed: bool, rng: RandSrc }`.

- `amb_mgr_new(rng_seed)` — дефолты полей (StarAmbient.hpp:54-66), RNG = `rs_new(rng_seed)`; `amb_set_track_switch_grace`, `amb_set_track_fade_in_time` — сеттеры.
- `amb_set_volume(m, volume, delay, duration)` (cpp:165-172): тот же target — no-op даже с другими таймингами; иначе сохраняет volume/delay/duration и `volume_changed = true`. Немедленной аудио-команды нет.
- `amb_rand_value_from(tracks, r)`: пустой список — `""` без броска; непустой — всегда `randInt(n-1)` (даже singleton), индекс зажимается в валидный диапазон (редкий перелёт `randUInt` в upstream — UB; здесь clamp).
- `amb_deque_pop_front` — удаление самого старого трека истории.

### updateAmbient (cpp:57-117): `amb_update_ambient(m, svc, Option<AmbNoises>, day_time, timestep, now) -> (m, svc, Option<u64>, err)`

1. Перечитать состояние сервиса: если `current_track` finished -> handle сбрасывается молча (без stop).
2. Список треков: описание `None` -> пустой; иначе `day` (day_time=true) или `night`.
3. Живой handle: finished или имя не в списке -> `grace <= now - graceTimestamp` ? `stop(fadeInTime)` + сброс handle (равенство grace переключает) : иначе только если имя в списке — `graceTimestamp = now`. Нет handle -> имя очищается.
4. Выбор при пустом handle: только для непустого списка (StarAmbient.cpp:80-82) предобрезка истории `while floor(len/2) >= tracks.len()` pop front; цикл розыгрыша: кандидат принимается, если пуст или отсутствует в истории; при коллизии pop front и новый розыгрыш (снимается самый старый, не обязательно совпавший).
5. Непустой кандидат -> один `tryAudio`; `ready` -> имя в историю, `setLoops(current ? loops : -1)`, `setVolume(0, 0)`, `setVolume(volume, fadeInTime)`, сброс delay/duration/pending, новый handle; ветка старта пропускает хвост. `broken` -> ошибка с сохранённым именем/историей/сервисом.
6. Хвост: pending и `delay > 0` -> `delay -= timestep` (без команды даже при достижении 0); иначе pending снимается и при наличии handle -> `setVolume(volume, duration)`. Нет handle — запрос всё равно поглощается.

### updateWeather (cpp:119-152): `amb_update_weather(m, svc, Option<AmbTrackGroup>)`

Finished handle сбрасывается молча без stop. Живой handle и имя не в списке -> `stop(10.0)` и выбор заново в том же тике (равное имя в списке — ничего; история/grace не участвуют). Пустой список/нет описания -> `""` без броска и без lookup. `ready` -> `setLoops(-1)`, `setVolume(0, 0)`, `setVolume(1.0, fadeInTime)`; `broken` -> та же ошибка загрузки с сохранённым именем. Ambient-инстанс не затрагивается.

### cancelAll / деструктор (StarAmbient.cpp:45-47, 154-163): `amb_cancel_all`, `amb_mgr_destroy`

Stop weather при ramp 0 (только при наличии handle), затем ambient при ramp 0; сбрасываются только handle. Имена, история, graceTimestamp, target volume, тайминги и pending-флаг сохраняются. `amb_mgr_destroy` — та же операция (явный хук `~AmbientManager`).

## RNG

`randInt(n-1)` = `randu64() / ((2^64-1)/n)` (как upstream, `rs_randint_range(r, 0, n-1)`). Семена и ожидания тестов сверены с BigInt-репликой `rs_new`: seed 2 -> max=1 броски 1,0,0; seed 6 -> 0,0,0; seed 7 -> 0,1,0; seed 4294967297 -> max=2 броски 1,0; seed 1 — singleton всегда 0.

## Тесты (7 блоков, 64829-65176; плюс 8-й регресс `loops` 66570-66618 в конце файла)

- `ambient json`: parsing/tracks relative paths, дефолт loops -1 (отсутствие и null), toJson; round-trip непустого описания с обеими группами здесь не проверяется.
- `ambient json errors`: все четыре текста ошибок для разных типов.
- `ambient manager start and grace`: старт day/night, loops, lookup/история, точное совпадение имён, grace-таймер (2.0 <= 1.5 нет, <= 2.0 переключение при равенстве), finished handle, немедленный switch при graceTimestamp=0.
- `ambient history and pending`: предобрезка + singleton, пустое имя без lookup, pending-кандидат, ready-плейсхолдер, broken-ошибка.
- `ambient volume`: setVolume same-target no-op, delay countdown, применение `setVolume(volume, duration)`, нулевой delay, старт сбрасывает pending.
- `ambient weather and cancel`: старт/удержание/переключение погоды (stop 10.0, ramp 1/10), finished weather, пустой список, broken, cancelAll порядок weather->ambient, destroy, no-handle.
- `ambient audio service`: tryAudio (ready/pending/unknown/broken), set_volume/ramp cap 10000, loops, stop(0)/stop(2.0), finish-флаг, no-op для неизвестных id.

## Исправления по E209-T2 (e06b2f5)

- `loops` в JSON: точные широкие Int (`as_i64`) больше не проходят через f64; 2⁵³+1 → 1, 2⁵³ → 0, −(2⁵³−1) → 1, 4294967297 → 1, −4294967295 → 1; дробное 1.5 → 1.
- `amb_noises_new` сужает `loops` до i32: 2147483648 → −2147483648, −2147483649 → 2147483647.
- Регресс `bloodbound.E209 ambient loops precision` (66570-66618): JSON-парсинг, toJson, конструктор, старт в `updateAmbient` для обоих путей.
- E209-T2 r2 (`codex-ver-05`, `coord/reports/E209-T2--codex-ver-05--r2.md`): **ACCEPT для e06b2f5**; редакционные ссылки wiki (функции 43093-43094, 7610, 24094; дефолт loops H:32/A:27; J:1028; деструктор A:45-47) исправлены.

## Отложено

Реальный `Root`/assets worker и лог missingAudio-плейсхолдера, декодирование аудио/устройство микшера, списки семплов WorldClient, Lua-маршрутизация `playAltMusic`/`stopAltMusic`, логирование.
