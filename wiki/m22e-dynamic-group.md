# M22e — NetElementDynamicGroup (subset over NetElD)

Источник: `OpenStarbound/source/core/StarNetElementDynamicGroup.hpp` (328 строк), формат Variant — `StarDataStreamExtra.hpp:245-261`, тип индекса `StarVariant.hpp:15` (`uint8_t`).

## Что портировано

Отдельная структура `DynGroup` поверх элементов `NetElD` (M22, f64+base):

- `neg_new` — ids с 1 (`NullElementId = 0`), `next_id` монотонный; `neg_add` логирует Addition с ПУСТЫМ payload (hpp:222-224 — материализуется при записи свежим store); `neg_remove`, `neg_clear` = цикл удалений (не Reset!); `neg_get`, `neg_elem_set`.
- `neg_log` — прокси `addChangeData` (:307-316): штамп текущей версии, `MaxChangeDataVersions=100` — floor = version−100, старые чистятся.
- `neg_init_version(version)` (:126-137): log = [Reset, Addition(empty)×n].
- Store (:161-172): `VlqU(count)` + пары `VlqU(id)` + ByteArray(store элем.). Load (:174-196): clear + Reset + на каждую пару make/ready/log Addition с payload как пришёл.
- Delta (:199-249): если `fromVersion < lastVersion` — fallback `bool(true)` + full store (без терминатора); иначе ленивый `bool(false)` только при первой записи; структурные изменения — код `VlqU(1)` + Variant (u8-индекс: 0 Reset / 1 Removal(id u32 LE) / 2 Addition(id u32 LE + ByteArray)); элементные — код `VlqU(id+1)` + сырой payload; терминатор `VlqU(0)` только если что-то записано; пустой дельта → `None` (0 байт провода).
- Read (:251-296): isFull → load; код 1 — структурное, логируется ДО применения (forwarding раб→раб работает без store); код ≥2 — элементный дельта инлайн.

Id на проводе в структурных изменениях — native `uint32` LE (x86 DataStream), поэтому добавлены `ds_w_u32le`/`dsr_u32le` (в порте был только BE). В store id пишется VlqU — как в оригинале.

Конвенция store элемента здесь — payload `netel_write_delta` (VlqI округлённого частного); у настоящих элементов свой netStore.

## Отложено

- Интерполяция (enable/disable/tick, blankNetDelta для не-получивших, receivedIds) — в оригинале есть (hpp:27-38, 287-304), здесь apply immediately.
- NetCompatibilityRules/checkWithRules — нет слоя правил в порте.

## Тесты

`test "M22e dynamic group"`: пустой store = `[0x00]`, пустая дельта = None; add×2 (ids 1,2) → store round-trip и delta round-trip в раба; forwarding раб→раб (дельта из slave); элементный set → delta с вер. 1; add+remove того же id → раб видит пустую группу (Addition пропускается при записи, :219); floor-fallback при version=200 (last=100, from=50 → full), при from=100 — обычная дельта; битый вход → None; clear = 2 Addition + 2 Removal в логе.
