# E209/M13h — Ambient: AmbientTrackGroup, AmbientNoisesDescription, AmbientManager (JSON, выбор треков, громкость, погода, отмена)

Originals read: `game/StarAmbient.hpp` (1-69, full: AmbientTrackGroup 11-27, AmbientNoisesDescription 29-44, AmbientManager 46-69), `game/StarAmbient.cpp` (1-174, full: JSON ctors/toJson 9-55, updateAmbient 57-117, updateWeather 119-134, ctor 136-140, update 142-146, cancelAll 148-155, setVolume 157-166, playAltMusic/stopAltMusic 168-173), `base/StarMixer.cpp` (1-180: AudioInstance volume ramp/stop), `core/StarJson.cpp` (195-264, 455-564, 1020-1044: strict Json get/typed-get/to* texts and optInt), `base/StarAssets.cpp` (60-99, 911, 934: tryAudio + "Error loading asset <name>"). Recon report: `coord/reports/E209-T1--codex-rcn-05--r1.md`.

Block marker in `main.blood`: `// ===== E209/M13h` at line 64373. Types 64400-64405 (`AmbTrackGroup`, `AmbNoises`), 64498-64507 (`AmbAudioInst`, `AmbSvc`), 64601-64616 (`AmbMgr`); JSON 64410-64495; audio service 64508-64598; manager 64617-64806; tests 64807-65154 (7 blocks: `bloodbound.E209 ambient json` 64807, `ambient json errors` 64834, `ambient manager start and grace` 64873, `ambient history and pending` 64940, `ambient volume` 64988, `ambient weather and cancel` 65037, `ambient audio service` 65102).

Reused from earlier modules: `RandSrc` / `rs_new` / `rs_randint_range` (2194-2231), `MixiInst` / `mixi_new` / `mixi_set_volume` / `mixi_set_loops` / `mixi_stop` (E166, 41846-42020), `apath_relative_to` (42868-43091), `star_json_type_name` / `star_json_get_key` / `star_json_opt_key` / `star_json_opt_int` (7612-7891), `apath_relative_to`-based path handling, `aps_empty_obj` (24083) and `jp_obj_set` (8469-8484).

## Track group и описание шумов (StarAmbient.hpp:11-44, cpp:9-55)

Plain-value модели: `AmbTrackGroup { tracks: Vec<str> }` и `AmbNoises { day, night: AmbTrackGroup, loops: i64 }` (дефолт `loops = -1`, cpp:37). JSON-конструкторы возвращают `(значение, err)`, где `""` = успех, а текст ошибки дословно повторяет `Json` (StarJson.cpp:195-264, 455-564):

| ситуация | текст |
|---|---|
| корень / значение `day`/`night` не объект | `Cannot call get with key on Json type <t>, must be Object type` |
| присутствующий `tracks` не массив (включая null) | `Improper conversion to JsonArray from <t>` |
| элемент `tracks` не строка | `Cannot convert from <t> to string` |
| присутствующий `loops` не число | `Improper conversion to int from <t>` |

- `tracks` отсутствует -> пустой список. Пути треков: `relativeTo(directory, track)` = `apath_relative_to` (трек с `/` остаётся как есть, иначе каталог источника + трек дословно).
- `loops`: `star_json_opt_int`, затем `to_i32().to_i64()` (сужение до C++ `int`, StarAmbient.cpp:38-40).
- `toJson`: группа `{"tracks":[...]}`; описание `{"day":...,"night":...,"loops":int}` — порядок ключей объекта не является контрактом, порядок/дубликаты/написание треков сохраняются.

## Инъектированный аудио-сервис (замена `Root::singleton().assets()`)

`AmbAudioInst { id, name, inst: MixiInst }`; `AmbSvc { ready, pending, broken, next_id=1, created, lookups, stops }`.

- `amb_svc_try_audio(svc, name)` (cpp-аналог StarAssets.cpp:911-934): всегда пишет `name` в `lookups`; `ready` -> новый id (`next_id`++) и свежий `MixiInst` (group 0, volume 1, loops 0, не stopping/finished) в `created`; `broken` (закэшированный null) -> ошибка `Error loading asset <name>`; иначе (`pending`/неизвестный) -> `None` без ошибки.
- Обёртки над E166: `amb_svc_set_loops`, `amb_svc_set_volume` (ramp <= 0 прыгает, ramp > 0 задаёт velocity = rateOfChangeFromRampTime), `amb_svc_stop` (пишет id в `stops`; `mixi_stop`), `amb_svc_finish` (хук «микшер завершил инстанс»), `amb_svc_is_finished`, `amb_svc_find`, `amb_svc_replace`.
- Значение громкости `volume.value` в value-модели не анимируется (mixi не симулирует время): при fade-in стартовое value остаётся 0.0, меняются target/velocity — это ожидаемое поведение модели, а не баг.

## AmbientManager (value-модель)

`AmbMgr { current_track, weather_track: Option<u64>, current_track_name, weather_track_name, track_fade_in_time: f32, track_switch_grace: f32, track_grace_timestamp: f64, recent_tracks: Vec<str>, volume: f32 (=1.0), delay: f32, duration: f32, volume_changed: bool, rng: RandSrc }`.

- `amb_mgr_new(rng_seed)` — ctor (cpp:136-140), RNG = `rs_new(rng_seed)`; `amb_set_track_switch_grace`, `amb_set_track_fade_in_time` — сеттеры.
- `amb_set_volume(m, volume, delay, duration)` (cpp:157-166): тот же target — no-op даже с другими таймингами; иначе сохраняет volume/delay/duration и `volume_changed = true`. Немедленной аудио-команды нет.
- `amb_rand_value_from(tracks, r)`: пустой список — `""` без броска; непустой — всегда `randInt(n-1)` (даже singleton), индекс зажимается в валидный диапазон (редкий перелёт `randUInt` в upstream — UB; здесь clamp).
- `amb_deque_pop_front` — удаление самого старого трека истории.

### updateAmbient (cpp:57-117): `amb_update_ambient(m, svc, Option<AmbNoises>, day_time, timestep, now) -> (m, svc, Option<u64>, err)`

1. Перечитать состояние сервиса: если `current_track` finished -> handle сбрасывается молча (без stop).
2. Список треков: описание `None` -> пустой; иначе `day` (day_time=true) или `night`.
3. Живой handle: finished или имя не в списке -> `grace <= now - graceTimestamp` ? `stop(fadeInTime)` + сброс handle (равенство grace переключает) : иначе только если имя в списке — `graceTimestamp = now`. Нет handle -> имя очищается.
4. Выбор при пустом handle: предобрезка истории `while floor(len/2) >= tracks.len()` pop front; цикл розыгрыша: кандидат принимается, если пуст или отсутствует в истории; при коллизии pop front и новый розыгрыш (снимается самый старый, не обязательно совпавший).
5. Непустой кандидат -> один `tryAudio`; `ready` -> имя в историю, `setLoops(current ? loops : -1)`, `setVolume(0, 0)`, `setVolume(volume, fadeInTime)`, сброс delay/duration/pending, новый handle; ветка старта пропускает хвост. `broken` -> ошибка с сохранённым именем/историей/сервисом.
6. Хвост: pending и `delay > 0` -> `delay -= timestep` (без команды даже при достижении 0); иначе pending снимается и при наличии handle -> `setVolume(volume, duration)`. Нет handle — запрос всё равно поглощается.

### updateWeather (cpp:119-134): `amb_update_weather(m, svc, Option<AmbTrackGroup>)`

Finished handle сбрасывается молча без stop. Живой handle и имя не в списке -> `stop(10.0)` и выбор заново в том же тике (равное имя в списке — ничего; история/grace не участвуют). Пустой список/нет описания -> `""` без броска и без lookup. `ready` -> `setLoops(-1)`, `setVolume(0, 0)`, `setVolume(1.0, fadeInTime)`; `broken` -> та же ошибка загрузки с сохранённым именем. Ambient-инстанс не затрагивается.

### cancelAll / деструктор (cpp:148-155): `amb_cancel_all`, `amb_mgr_destroy`

Stop weather при ramp 0 (только при наличии handle), затем ambient при ramp 0; сбрасываются только handle. Имена, история, graceTimestamp, target volume, тайминги и pending-флаг сохраняются. `amb_mgr_destroy` — та же операция (явный хук `~AmbientManager`).

## RNG

`randInt(n-1)` = `randu64() / ((2^64-1)/n)` (как upstream, `rs_randint_range(r, 0, n-1)`). Семена и ожидания тестов сверены с BigInt-репликой `rs_new`: seed 2 -> max=1 броски 1,0,0; seed 6 -> 0,0,0; seed 7 -> 0,1,0; seed 4294967297 -> max=2 броски 1,0; seed 1 — singleton всегда 0.

## Тесты (7 блоков, 64807-65154)

- `ambient json`: parsing/tracks relative paths, дефолт loops -1, toJson и round-trip.
- `ambient json errors`: все четыре текста ошибок для разных типов.
- `ambient manager start and grace`: старт day/night, loops, lookup/история, точное совпадение имён, grace-таймер (2.0 <= 1.5 нет, <= 2.0 переключение при равенстве), finished handle, немедленный switch при graceTimestamp=0.
- `ambient history and pending`: предобрезка + singleton, пустое имя без lookup, pending-кандидат, ready-плейсхолдер, broken-ошибка.
- `ambient volume`: setVolume same-target no-op, delay countdown, применение `setVolume(volume, duration)`, нулевой delay, старт сбрасывает pending.
- `ambient weather and cancel`: старт/удержание/переключение погоды (stop 10.0, ramp 1/10), finished weather, пустой список, broken, cancelAll порядок weather->ambient, destroy, no-handle.
- `ambient audio service`: tryAudio (ready/pending/unknown/broken), set_volume/ramp cap 10000, loops, stop(0)/stop(2.0), finish-флаг, no-op для неизвестных id.

## Отложено

Реальный `Root`/assets worker и лог missingAudio-плейсхолдера, декодирование аудио/устройство микшера, списки семплов WorldClient, Lua-маршрутизация `playAltMusic`/`stopAltMusic`, логирование.
