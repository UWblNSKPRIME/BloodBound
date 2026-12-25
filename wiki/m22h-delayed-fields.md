# M22h — NetElement delayed basic fields

Источник: core/StarNetElementBasicFields.hpp:11-331, .cpp:5-62. Закрывает «Delayed-BasicField family» из M22g-границ.

## Что портировано
- NegFieldI (NetElementInt, VLQ-I) и NegFieldU (NetElementUInt, VLQ-U): value/latestVersion/updated/pending deque (время, значение) + enabled-флаг. set только при изменении, push всегда обновляет и чистит pending, pullUpdated снимает флаг.
- enable/disable: disable берёт последнее pending-значение; tick вычитает dt из всех времён и применяет записи с временем <= 0 по порядку (updated() на каждую применённую).
- readNetDelta: если interpolationTime > 0 и шаг не раньше последнего pending (или очередь пуста) — append в pending; иначе значение применяется сразу, pending очищается, updated(). Время 0 => немедленное применение.
- writeNetDelta: false при latestVersion < fromVersion; пишет последнее pending-значение, если есть, иначе текущее. netLoad: значение из потока, версия из параметра, pending очищен, updated.
- ds_write_size/ds_read_size: NetElementSize (0 <-> NPos, .cpp:5-18).
- NegEvent (NetElementEvent поверх UInt): trigger = set(get()+1) (при set-семантике: только при изменении — всегда), pullOccurrences = get - pulled с клампом устаревшего pulled в updated(), pullOccurred, ignoreOccurrences, setIgnoreOccurrencesOnNetLoad + netLoad с ignore.

## Границы
- NetElementBool/Enum/Data(String/Bytes) — форматы DS уже есть в проекте (M22a); здесь смоделированы Int/UInt/Size/Event-машины. Enum 1-байтный вариант не моделируется.
- latestVersion: в оригинале берётся из m_netVersion->current() (указатель на живую версию группы); здесь версия — параметр каждого вызова.
- Pull при get < pulled: оригинал ассертит (starAssert) и клампит в updated(); здесь pull тоже клампит (безопасный вариант).

## Тесты
M22h delayed basic fields: queue+effective+tick в два шага, pullUpdated, немедленное применение при time=0 и при backward-time шаге, disable берёт последнее, push чистит pending, set no-op при равном значении, load очищает pending, writeDelta по версии, u64-вариант, Size round-trip (NPos и обычное), Event trigger/pull/ignore/ignore-on-load.

## Проверка
blood test 97/97, blood check ok, release build ok.
