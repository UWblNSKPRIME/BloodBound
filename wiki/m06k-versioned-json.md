# M06k — VersionedJson core formats

Источник: game/StarVersioningDatabase.hpp:17-48, .cpp:19-125; VersionNumber = uint32_t (core/StarVersion.hpp:12); Maybe в DataStream = bool + значение (core/StarDataStreamExtra.hpp:280-311).

## Что портировано
- VJson{id, version: u64, content: std.json.Value, subs: Vec<(str,u64)>} — аналог VersionedJson с StringMap<VersionNumber> как упорядоченные пары.
- vj_write/vj_read: identifier (VLQ-str) + Maybe<VersionNumber> (bool true + u32 LE) + content (DS-форма Json) (:103-125). Legacy smuggle при чтении: ключ subVersions в content-объекте вынимается в subs и стирается (:112-116).
- vj_file_write/vj_file_read: magic "SBVJ01" (6 байт) + бинарь + хвост SubVersioning: u32=1 + Json {"subVersions":{...}} (:19-65); чтение хвоста терпимо к отсутствию/битому хвосту, как в оригинале.
- vj_to_json/vj_from_json: {id,version,content,subVersions}; legacy fallback __id/__version/__content (:79-91).
- vj_is_empty: content Null (.cpp:93-95). Хелперы карты: vj_map_get/set/eq, vj_lower_ascii (для ключей скриптов в M06l).

## Тесты
M06k versioned json core: бинарный round-trip (id/version/content); legacy __-ключи разбираются; toJson содержит id; файловый round-trip сохраняет subs (inv=2); чтение файла без magic -> None; is_empty на Null content.

## Границы (документировано)
- VersioningDatabase (makeCurrentVersionedJson/versionedJsonCurrent/updateVersionedJson с Lua-скриптами) — следующий подмодуль M06l; здесь только форматы.
- Исключения оригинала -> Option None (нет descarga).

## Проверка
blood test 90/90, blood check ok, release build ok.
