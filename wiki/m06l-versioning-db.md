# M06l — VersioningDatabase core

Источник: game/StarVersioningDatabase.hpp:50-89, .cpp:127-292. Надстройка поверх M06k (VJson).

## Что портировано
- VDb{current, scripts, curr_subs, sub_scripts} — аналог реестров m_currentVersions/m_versionUpdateScripts/m_currentSubVersions/m_subVersionUpdateScripts.
- vdb_new(current_json, sub_json): разбор /versioning.config (плоский объект id->uint) и /versioning/subVersioning.config (вложенный id->{sub->uint}) — .cpp:130-135.
- vdb_parse_script_file: разбор имени файла скрипта splitAny("_") с учётом .lua: 4 части -> главный скрипт (id, from, to); 6 частей -> под-скрипт (id, at, sub, from, to); идентификаторы в lowercase (:139-155). Прочие имена/нечисловые версии -> None (оригинал бросает).
- vdb_add_script + сортировка: сначала fromVersion, затем возрастание toVersion (:166-183; сортировка стабильная insertion — оригинал std::sort, отметил расхождение при равных ключах).
- vdb_make_current / vdb_is_current: .cpp:189-198 (версия + карта подверсий).
- vdb_update: .cpp:200-285. Под-скрипты для текущей версии обрабатываются перед главным скриптом этого шага; внутри группы: пока subVersion < целевого и from==текущий — применять; после каждого шага проверка result.version >= target; в конце: >target или !=target -> None (ошибки оригинала).
- vdb_load: expectIdentifier + isCurrent shortcut + update (:287-292).

## Инжекция скриптов (граница)
Lua-функция update(content) не портируется: исходы — таблица Vec<(scriptName, Option<content>)>. Нет записи или None = скрипт вернул null -> отказ апгрейда, как в оригинале (:232-237,256-261). Callback-ы root/sb/celestial/versioning внутрь скриптов не моделируются.

## Тесты
M06l versioning database: цепочка player 1->2->3 с под-апгрейдом inv 0->2 на версии 1; makeCurrent/isCurrent; null-исход и отсутствующий исход -> None; неизвестный identifier -> None; load с чужим expected id -> None; плохие имена файлов и версионирование "007"/"12a".

## Проверка
blood test 91/91, blood check ok, release build ok.
