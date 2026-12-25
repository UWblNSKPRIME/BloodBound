# M17c — ItemDescriptor spec/toJson/diskStore + itemConfig merge

Источники: `OpenStarbound/source/game/StarItemDescriptor.hpp`, `.cpp`, `StarItemDatabase.cpp:199-218` (itemConfig).

## Дескриптор предмета (StarItemDescriptor)

Портированы конструкторы и константные операции:

- `desc_new(name, count, params)` — параметры обязаны быть Object (Null → пустой объект {}); иное → None (оригинал бросает).
- `desc_from_json_spec(spec)` — все четыре формы spec-ctor (cpp:21-47): String → name/count=1; Null → null-descriptor (name "", count 0); Array → name=getString(0) обязателен, count=getInt(1, def 1), params=getObject(2, def {}); Object → name из `name` иначе `item`, count=getInt("count",1), params=`parameters` иначе `data` иначе {}. Отсутствие имени / нестрока в Array[0] → None.
- `desc_to_json_spec` — null → Null, иначе {name,count,parameters} (cpp:120-130).
- `desc_disk_store` = toJson (versioned-обёртка `versioningDatabase` отложена, см. ниже); `desc_load_store` = from_json_spec.
- `desc_with_count`, `desc_multiply` (unsigned wrap @overflow(wrap), как C++ uint64), `desc_equal` (name,count,params), `desc_matches(name, exact?params)`, `desc_apply_params` (cpp:88-90 — мелкий setAll по ключам), `desc_is_null` (name==""), `desc_is_empty` (null или count==0).
- DS-формат (cpp:138-160): VLQ-str name + VLQ-U count + Json parameters — `desc_ds_write`/`desc_ds_read` (round-trip в тестах).

Параметры хранятся как канонический JSON-текст в `SDesc.params` (конвенция M17, `std.json.Value.encode`); пустой объект = `"{}"`.

Исправлено попутно: `idb_desc_from_json` (M17b) теперь кодирует реальный объект параметров вместо всегда `"{}"`.

## itemConfig merge (StarItemDatabase.cpp:199-218)

`item_config_build(base, custom, directory, params)`: config = `jsonMerge(base ?? Null, custom)` (рекурсивный merge, merger wins — существующий `star_json_merge` M06f), directory/params как передано. Если в config есть `builder` — оригинал вызывает Lua `build(directory, config, parameters, level, seed)`; здесь только проба `item_config_builder` → `Option<str>`, сам Lua-шаг отложен.

## Отложено

- Versioned diskStore (loadVersionedJson/storeVersionedJson) — отдельный слой версионирования.
- Builder Lua (нужен Lua root, M19).
- Instantiation предметов (makeItem) — implication из itemConfig.

## Тесты

`test "M17c descriptor and itemconfig"`: desc_new (Object/Null/не-object), все 4 формы spec (string, null, array с params, object с item/data), toJson + round-trip, null → Null, singular/withCount/multiply, matches exact/non-exact, applyParameters, DS round-trip, itemConfig merge (nested x сохранён, y перезаписан, new добавлен), builder-probe есть/нет, diskStore/loadStore round-trip.
