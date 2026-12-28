# E220-T1 · codex-ver-entity · r1 · 28 декабря 2026

**E220a ACCEPT** в пределах операций реестра до добавления обновлений. **E220b REJECT** по четырём воспроизведённым случаям. **E220c REJECT** по тексту исключения. Вердикты относятся к исходному коду ORC. E220d в проверку не входит.

Проверенный снимок — E220a 9efa406 + E220b 60e54cd + E220c 020987e. SHA256 main.blood совпал с отчётом ORC r3 — E6BE6B7B57040B6FBB5CB0B5FE5FED89A375B48E5CFCB71BCAD9A2297D7F8D22. Диапазоны ниже даны до патча. Проверку провёл Codex независимо от автора ORC. Делегирование вернуло HTTP 403, результатов субагентов нет.

## Прочитано

- BloodBound/AGENTS.md, PIPELINE.md, PLAN.md:201, coord/tasks.json (E220-T1), coord/reports/E220-T1--codex-rcn-15--r1.md (§3 и таблица волн), отчёты orc-impl r2–r3, wiki/m15a-entity-map.md, wiki/m15b-entity-map-spatial.md, wiki/m15c-entity-factory.md.
- main.blood:118-120,391,1183-1190,6719,42379-42386,71307-71308,71585-71588,71917-71923,72670-74461. Оригинал указан по строкам в таблицах относительно OpenStarbound/source. Ожидания C++ выведены из исходников, оригинальный движок не запускался.

## Сверка

| Область | Оригинал | Blood | Результат |
|---|---|---|---|
| Резервирование, ёмкость и переход через верхний id | game/StarEntityMap.hpp:27-39, game/StarEntityMap.cpp:11-48, game/StarGameTypes.hpp:120-123, core/StarMathCommon.hpp:318-323 | 118-120,72747-72782 | Совпадает на проверенных значениях int32 без знакового переполнения |
| Добавление, удаление, поиск до callback | game/StarEntityMap.cpp:51-90,145-157, core/StarRect.hpp:350-356 | 72697-72746,72785-72826 | Дубликат id → box → нулевой id → занятый ключ. Пустая строка занимает ключ |
| Снимок, порядок и удаление | game/StarEntityMap.cpp:126-143, game/StarWorldServer.cpp:985-1002,1069-1070,2625-2647, game/StarGameTypes.hpp:128-131 | 73369-73467,73901-73968 | Для типов 20,10,5,30 у id 1,2,4,3 порядок 4,2,1,3. При destroy у всех и Master у 4,1 удаляются 4,1 после обхода. Сетевые эффекты отложены |
| Индекс ключей при обновлении | game/StarEntityMap.cpp:68-73,108-123,138-146 | 72731-72741,73348-73365,73414-73429 | Две ошибки ниже происходят до первого исключения, что расширяет описанное в wiki расхождение |
| Сектор, точка, ближайшая сущность | game/StarEntityMap.cpp:8,168-175,186-195,283-300, core/StarSpatialHash2D.hpp:186-220,278-301 | 73143-73197,73215-73317 | Полуоткрытые сектора учтены, но f64 меняет и состав выдачи |
| Классы, типы, имена, выбор загрузчика | game/interfaces/StarEntity.hpp:34-46, StarEntity.cpp:14-25, game/StarEntityFactory.cpp:19-30,43-145, game/StarEntityFactory.hpp:23-36 | 74039-74179 | 10 сетевых и 8 дисковых типов. Для диска исключены PlantDrop (4) и Projectile (5). Vehicle (2) проходит через базу |
| Версии и порядок ошибок | game/StarEntityFactory.cpp:147-171, core/StarBiMap.hpp:120-125,214-221, game/StarVersioningDatabase.cpp:97-100,189-209,272-292 | 74182-74218,74361-74461 | Порядок верен. Формат целевой версии расходится |

## Независимые пересчёты и фактические результаты

| Вход | Ожидание по оригиналу | Факт Blood до патча |
|---|---|---|
| E220a, диапазон −3…−1, занят −3 с ключом пустая строка | reserve(−3) → −2, следующий −1, затем −3. При двух записях ёмкость исчерпана даже для maybeReserve(0). После удаления −3 ключ свободен | Совпало |
| 2147483646…2147483647, два reserve без вставки | Второй возвращает INT32_MAX, next равен 2147483646 без вычисления MAX+1 | Совпало |
| Ширина 10000.0004 и 10000.001 | Шаг f32 здесь 2⁻¹⁰, ближайшие значения 10000 и 10000.0009765625. Принимается только первое | Совпало, main.blood:72945-73013 |
| B1. Вставить 1/old типа 8, затем 3/a типа 1. При обходе 3,1 обработчик 1 меняет ключ на a и сдвигает позицию | После обновления rects ошибка `Duplicate entity unique id on entity ids (3) and (1)`. Привязки a→3 и old→1 сохраняются, game/StarEntityMap.cpp:108-120 | Пустая ошибка. Сканирование уже изменённой первой записи находит саму 1. Штатный тест 73643-73647,73693-73704 вставляет владельца первым |
| B2. Обработчик 3/a очищает ключ и во время того же вызова добавляет 2/a | `Duplicate entity unique id (a) on entity id (2) in EntityMap::addEntity`. Ключ ещё занят до updateEntityInfo, game/StarEntityMap.cpp:68-73,121-123,138-141 | Пустая ошибка. Ключ освободился раньше времени |
| B3. Без обёртки, центр (0,0), радиус 1, единственная сущность (0.01,0.99995), box 1×1 | После сужения координат до f32 сумма квадратов в f64 ≈ 0.9999999859024263. В f32 она ровно 1. Строгое 1 > 1 ложно, выдача пуста. game/StarEntityMap.cpp:283-300, base/StarWorldGeometry.hpp:210-215,224-227, core/StarVector.hpp:461-466 | Найдена сущность, main.blood:73298-73312 |
| B4. Мир 1024×256, позиция (15,2), ширина 1+2⁻²³, высота 1, запрос (16,1)…(17,4) | Правая сторона в f32 равна 16. Верхняя граница сектора ceil(16/16)=1 исключена. Запрос видит сектор 1, запись только в 0. base/StarWorldGeometry.cpp:53-76, core/StarSpatialHash2D.hpp:278-301 | В f64 правая сторона больше 16, найден 1 вместо 0, main.blood:72807,42379-42386,73154-73187 |
| C1. PlantDropEntity версии 2 при подставной текущей версии 1 | В сообщении `current version of Just (1), cannot load`. Аргумент targetVersion передан как Maybe, без разыменования | `current version of 1, cannot load`. То же ожидание ошибочно закреплено в 74195,74392,74443 |

**Обоснование C1.** game/StarVersioningDatabase.cpp:207-209,272-275 разыменовывает targetVersion только в сравнении. core/StarVersion.hpp:12 определяет VersionNumber как uint32_t. game/StarVersioningDatabase.hpp:15, core/StarException.hpp:77-83 и core/StarFormat.hpp:16-19 передают исходный аргумент в fmt. Для Maybe применяется ostream_formatter, который печатает `Just (значение)` по core/StarMaybe.hpp:382-387,400. Конкретное число 1 взято из EF_STUB_VERSION, версия реальных ассетов здесь не предполагается.

Дополнительные проверки C1 в исправленной копии — смешанный регистр имени вызывает mismatch до проверки версии, канонический PlantDropEntity с версией 1 доходит до запрета дисковой загрузки. При классе Vehicle и объявленном типе Projectile запись получает payload vehicleDatabase.diskStore() и имя ProjectileEntity, загрузка отклоняется. См. game/StarEntityFactory.cpp:116-119,140-144,161-171 и game/StarVersioningDatabase.cpp:287-292.

## Команды и воспроизводимость

Песочница `%TEMP%/opencode/E220-VER-01a2bd32`. Файлы base.txt и vectors.txt содержат исходный снимок и независимые тесты до исправления. main.blood в песочнице содержит предложение ниже, SHA256 F1B9CAB47B915AA5A2C5C18D2310EA4EDC3E2E1E2EE4E3118E84870E75839CB4. Прогоны последовательные с BLOOD_NO_VERDICT_CACHE=1.

| Команда | Результат |
|---|---|
| База + векторы, `blood test --engine native main.blood -k bloodbound.E220` | Штатные 14/14 |
| Там же, фильтр `bloodbound.V220` | 1/6, четыре падения B и одно C. В первой итерации до сверки форматтера C1 ожидал простое число, тогда было 2/6 |
| Предложение, фильтр `bloodbound.E220`, затем `blood test --engine native main.blood` | 20/20 и 361/361, exit 0 |
| `blood check main.blood`, `blood lint main.blood` | check ok, lint exit 1, в verify-lint.log 0 строк с `: error lint` |
| `blood build --release --opt 2 -o bloodbound-verify.exe` | Успех |
| Временный exe с `--workshop D:/Steam/steamapps/workshop/content/211820` | Из песочницы exit 1. Из BloodBound тот же exe дал OK 102 sources, resolved /interface/windowconfig/title.config, Loaded /interface/title/starbound.png, exit 0. GUI не проверялся |

## Границы и передача ORC

Остаются подставные загрузчики и версия, миграции и subVersions (game/StarVersioningDatabase.hpp:41-44, .cpp:189-221), порядок при равных ключах, фильтры и побочные эффекты удаления. Патч не доказывает точность всех операций пересечения линий. Реестр проверен для входов EntityId из int32, без предположений о результате неопределённого знакового переполнения в C++. На интеграции проверить места создания EmEntity в новых волнах.

Кандидат ниже отделяет зарегистрированный ключ от изменяемого поля сущности, округляет координаты и расстояния по правилам float, исправляет формат Maybe и добавляет шесть тестов. Патч ограничен E220a–c. Его применение к снимку проверено построчно. Рабочая копия ORC не менялась. После переноса ORC нужен полный прогон на актуальном дереве и повторная независимая проверка E220b/c другим верификатором, поскольку автор предложения — автор этого отчёта.

## Патч для ORC

```diff
--- a/main.blood
+++ b/main.blood
@@ -72681,7 +72681,9 @@
     pos: LV2,
     box_mn: LV2,
     box_mx: LV2,
-    unique_id: Option<str>,
+    unique_id: Option<str>,
+    // StarEntityMap.cpp:112-123. The map retains the last committed key during callbacks.
+    bound_unique_id: Option<str>,
     rects: Vec<RectD>,
     destroy: bool,
     mode: Option<i64>,
@@ -72700,7 +72702,8 @@
         pos: LV2 { x: pos.x.to_f32(), y: pos.y.to_f32() },
         box_mn: LV2 { x: box_mn.x.to_f32(), y: box_mn.y.to_f32() },
         box_mx: LV2 { x: box_mx.x.to_f32(), y: box_mx.y.to_f32() },
-        unique_id: unique.clone(),
+        unique_id: unique.clone(),
+        bound_unique_id: Option<str>.None,
         rects: Vec.new<RectD>(),
         destroy: false,
         mode: Option<i64>.None,
@@ -72732,7 +72735,7 @@
     let i = 0u64
     while i < m.entries.len() {
         let e = m.entries[i]
-        if e.unique_id is .Some(u) {
+        if e.bound_unique_id is .Some(u) {
             if u == unique { return e.id }
         }
         i = i + 1u64
@@ -72804,7 +72807,8 @@
     }
     let out = m.clone()
     let ne = e.clone()
-    ne.rects = wgeo_split_rect_pos(out.geom.clone(), RectD { mn: V2 { x: ne.box_mn.x.to_f64(), y: ne.box_mn.y.to_f64() }, mx: V2 { x: ne.box_mx.x.to_f64(), y: ne.box_mx.y.to_f64() } }, V2 { x: ne.pos.x.to_f64(), y: ne.pos.y.to_f64() })
+    ne.bound_unique_id = ne.unique_id.clone()
+    ne.rects = em_split_rect(out.geom.clone(), mv_rect_translate(em_meta_box(ne.clone()), ne.pos.clone()))
     out.entries.push(ne.clone())
     (out, "".clone())
 }
@@ -73108,7 +73112,27 @@
     assert em_size(q5.clone()) == 4i64
     let qfull = em_reserve_id(q5.clone())
     assert qfull.2 == "No more entity id space in EntityMap::reserveEntityId" && qfull.1 == 0i64
-}
+}
+
+test "bloodbound.E220a signed and full" {
+    let m = em_new(-3i64, -1i64)
+    let a = em_add(m.clone(), e220a_ent(-3i64, 0i64, 10000.0004, 1.0, e220a_some("")))
+    assert a.1 == "" && em_unique_id(a.0.clone(), "") == -3i64
+    let r = em_reserve_specific(a.0.clone(), -3i64)
+    assert r.1 == -2i64 && r.0.next_id == -1i64
+    let w = em_reserve_id(r.0.clone())
+    assert w.1 == -1i64 && w.0.next_id == -3i64
+    let b = em_add(w.0.clone(), e220a_ent(-1i64, 1i64, 1.0, 1.0, e220a_none()))
+    assert b.1 == "" && em_maybe_reserve_id(b.0.clone(), 0i64).1 == EM_NO_SPACE_ERR
+    assert em_reserve_specific(b.0.clone(), -2i64).2 == EM_NO_SPACE_ERR
+    let c = em_remove(b.0.clone(), -3i64)
+    assert em_unique_id(c.0.clone(), "") == 0i64 && em_reserve_id(c.0.clone()).1 == -3i64
+    let hi = em_new(2147483646i64, 2147483647i64)
+    let lo = em_reserve_id(hi.clone())
+    let edge = em_reserve_id(lo.0.clone())
+    assert edge.1 == 2147483647i64 && edge.0.next_id == 2147483646i64
+}
+
 
 
 // ----- E220b / M22b: EntityMap spatial index, updateAllEntities, queries, world step -----
@@ -73136,7 +73160,6 @@
 priv fn em_rect_null() -> RectD { RectD { mn: V2 { x: EM_RECT_NULL_HI, y: EM_RECT_NULL_HI }, mx: V2 { x: 0.0 - EM_RECT_NULL_HI, y: 0.0 - EM_RECT_NULL_HI } } }
 priv fn em_rect_is_null(r: RectD) -> bool { r.mn.x == EM_RECT_NULL_HI && r.mn.y == EM_RECT_NULL_HI && r.mx.x == 0.0 - EM_RECT_NULL_HI && r.mx.y == 0.0 - EM_RECT_NULL_HI }
 priv fn em_widen(v: LV2) -> V2 { V2 { x: v.x.to_f64(), y: v.y.to_f64() } }
-priv fn em_pos(e: EmEntity) -> V2 { em_widen(e.pos.clone()) }
 priv fn em_meta_box(e: EmEntity) -> RectD { RectD { mn: em_widen(e.box_mn.clone()), mx: em_widen(e.box_mx.clone()) } }
 // WorldGeometry::splitRect(RectF) (StarWorldGeometry.cpp:53-76) over WorldGeom; a null
 // RectF and a null geometry return the single input rect (StarEntityMap.cpp:108,187,191).
@@ -73146,7 +73169,26 @@
         o.push(r.clone())
         return o
     }
-    wgeo_split_rect_f(g.clone(), r.clone())
+    // Keep RectF rounding before sector selection (StarWorldGeometry.cpp:53-75).
+    let lo = mv_narrow(r.mn)
+    let hi = mv_narrow(r.mx)
+    let rects = Vec.new<RectD>()
+    if g.w == 0.0 {
+        rects.push(RectD { mn: mv_widen(lo), mx: mv_widen(hi) })
+        return rects
+    }
+    let w = g.w.to_f32()
+    let x = pfmod_f32(lo.x, w)
+    let right = x + (hi.x - lo.x)
+    let top = lo.y + (hi.y - lo.y)
+    let mn = mv_widen(LV2 { x: x, y: lo.y })
+    if right > w {
+        rects.push(RectD { mn: mn, mx: mv_widen(LV2 { x: w, y: top }) })
+        rects.push(RectD { mn: V2 { x: 0.0, y: lo.y.to_f64() }, mx: mv_widen(LV2 { x: right - w, y: top }) })
+    } else {
+        rects.push(RectD { mn: mn, mx: mv_widen(LV2 { x: right, y: top }) })
+    }
+    rects
 }
 // SpatialHash2D::getSectors (StarSpatialHash2D.hpp:278-285): floor(min/s)..ceil(max/s)
 // on both axes, kept as (x0, y0, x1, y1); the loops run x0 <= x < x1, y0 <= y < y1, so an
@@ -73236,16 +73278,16 @@
 priv fn em_entities_at(m: EmMap, pos: V2) -> Vec<i64> {
     let zero = RectD { mn: pos.clone(), mx: pos.clone() }
     let ids = em_query_rect(m.clone(), zero)
-    let keys = Vec.new<f64>()
+    let p = mv_narrow(pos)
+    let keys = Vec.new<f32>()
     let i = 0u64
     while i < ids.len() {
         let oe = em_entity(m.clone(), ids[i])
         if oe is .Some(ent) {
-            let p = em_pos(ent.clone())
-            let dx = p.x - pos.x
-            let dy = p.y - pos.y
+            let dx = ent.pos.x - p.x
+            let dy = ent.pos.y - p.y
             keys.push(dx * dx + dy * dy)
-        } else { keys.push(0.0) }
+        } else { keys.push(0.0f32) }
         i = i + 1u64
     }
     let k = 1u64
@@ -73279,7 +73321,7 @@
     while i < ids.len() {
         let oe = em_entity(m.clone(), ids[i])
         if oe is .Some(ent) {
-            let box = rect_translate(em_meta_box(ent.clone()), em_pos(ent.clone()))
+            let box = mv_rect_translate(em_meta_box(ent.clone()), ent.pos.clone())
             if wgeo_line_intersects_rect(m.geom.clone(), line.clone(), box) { out.push(ids[i]) }
         }
         i = i + 1u64
@@ -73296,16 +73338,19 @@
 // candidates from forEach, squared distance by WorldGeometry::diff(center, pos);
 // strictly closer wins (ties keep the first), initial best is radius^2.
 priv fn em_closest_entity(m: EmMap, center: V2, radius: f64) -> Option<i64> {
-    let box = RectD { mn: V2 { x: center.x - radius, y: center.y - radius }, mx: V2 { x: center.x + radius, y: center.y + radius } }
-    let ids = em_query_rect(m.clone(), box)
-    let best = radius * radius
+    let c = mv_narrow(center)
+    let r = radius.to_f32()
+    let box = RectD { mn: mv_widen(LV2 { x: c.x - r, y: c.y - r }), mx: mv_widen(LV2 { x: c.x + r, y: c.y + r }) }
+    let ids = em_query_rect(m.clone(), box)
+    let best = r * r
     let found = Option<i64>.None
     let i = 0u64
     while i < ids.len() {
         let oe = em_entity(m.clone(), ids[i])
         if oe is .Some(ent) {
-            let d = wg_point_diff(m.geom.clone(), center.clone(), em_pos(ent.clone()))
-            let d2 = v2_mag2(d)
+            let dx = mv_diff_f32(c.x, ent.pos.x, m.geom.w.to_i64())
+            let dy = c.y - ent.pos.y
+            let d2 = dx * dx + dy * dy
             if best > d2 {
                 best = d2
                 found = .Some(ids[i])
@@ -73315,18 +73360,6 @@
     }
     found
 }
-// BiHashMap::removeRight(entityId) (StarEntityMap.cpp:118,122): drops the unique-id
-// binding owned by this entity id; bindings of other ids stay.
-priv fn em_unique_unbind(m: EmMap, id: i64) -> EmMap {
-    let out = m.clone()
-    let i = 0u64
-    while i < out.entries.len() {
-        let c = out.entries[i].clone()
-        if c.id == id { out.entries[i].unique_id = Option<str>.None }
-        i = i + 1u64
-    }
-    out
-}
 // StarEntityMap.cpp:93-124 (updateEntityInfo) for the entry at index idx.
 // Order: bound box check (text keeps the original "in EntityMap::addEntity" suffix) ->
 // null id -> splitRect(boundBox, position), stored only when the rect list changed ->
@@ -73345,23 +73378,16 @@
         return (m.clone(), "Entity id: ${id_s} type: ${type_s} bound box is negative or beyond the maximum entity bound box size in EntityMap::addEntity")
     }
     if e.id == 0i64 { return (m.clone(), "Null entity id in EntityMap::setEntityInfo") }
-    let rects = wgeo_split_rect_pos(m.geom.clone(), em_meta_box(e.clone()), em_pos(e.clone()))
+    let rects = em_split_rect(m.geom.clone(), mv_rect_translate(em_meta_box(e.clone()), e.pos.clone()))
     let out = m.clone()
     if !em_rects_equal(rects.clone(), e.rects.clone()) { out.entries[iu].rects = rects.clone() }
     if e.unique_id is .Some(u) {
         let existing = em_unique_id(out.clone(), u.clone())
-        if existing != 0i64 {
-            if existing != e.id {
-                return (out.clone(), "Duplicate entity unique id on entity ids (${num_i64_str(existing)}) and (${id_s})")
-            }
-        } else {
-            let unbound = em_unique_unbind(out.clone(), e.id)
-            unbound.entries[iu].unique_id = .Some(u.clone())
-            out = unbound
-        }
-    } else {
-        out = em_unique_unbind(out.clone(), e.id)
-    }
+        if existing != 0i64 && existing != e.id {
+            return (out.clone(), "Duplicate entity unique id on entity ids (${num_i64_str(existing)}) and (${id_s})")
+        }
+    }
+    out.entries[iu].bound_unique_id = e.unique_id.clone()
     (out, "")
 }
 // Stable insertion sort of parallel id/type vectors by type ascending (stable: C++ sorts
@@ -73413,7 +73439,8 @@
         let ci = cur.to_u64()
         let before = out.entries[ci].clone()
         let changed = cb(before.clone())
-        changed.id = before.id
+        changed.id = before.id
+        changed.bound_unique_id = before.bound_unique_id.clone()
         out.entries[ci] = changed.clone()
         visited.push(eid)
         let a = 0u64
@@ -74013,7 +74040,40 @@
     assert em_closest_entity(m4.clone(), V2 { x: 16.0, y: 5.0 }, 0.0) is .None
     let cl = em_closest_entity(m4.clone(), V2 { x: 16.0, y: 5.0 }, 0.1)
     if cl is .Some(v) { assert v == 3i64 } else { assert false }
-}
+}
+
+test "bloodbound.E220b first entry claims later key" {
+    let a = em_add(e220b_world(), e220b_ent(1i64, 8i64, 1.0, 1.0, 2.0, 2.0, e220a_some("old")))
+    let b = em_add(a.0.clone(), e220b_ent(3i64, 1i64, 6.0, 1.0, 2.0, 2.0, e220a_some("a")))
+    let r = em_update_all(b.0.clone(), e220b_cb_give1_a_move, e220b_adds_none(), 1i64)
+    assert r.1[0] == 3i64 && r.1[1] == 1i64
+    assert r.2 == "Duplicate entity unique id on entity ids (3) and (1)"
+    assert em_unique_id(r.0.clone(), "a") == 3i64 && em_unique_id(r.0.clone(), "old") == 1i64
+    assert em_query_rect(r.0.clone(), e220b_rect(300.5, 50.5, 301.0, 51.0))[0] == 1i64
+}
+
+test "bloodbound.E220b key remains bound during callback" {
+    let a = em_add(e220b_world(), e220a_ent(3i64, 1i64, 1.0, 1.0, e220a_some("a")))
+    let adds = Vec.new<EmAdd>()
+    adds.push(EmAdd { from_id: 3i64, entity: e220a_ent(2i64, 1i64, 1.0, 1.0, e220a_some("a")) })
+    let r = em_update_all(a.0.clone(), e220b_cb_clear3, adds.clone(), 0i64)
+    assert r.2 == "Duplicate entity unique id (a) on entity id (2) in EntityMap::addEntity"
+    assert em_size(r.0.clone()) == 1i64 && em_unique_id(r.0.clone(), "a") == 3i64
+}
+
+test "bloodbound.E220b strict float radius" {
+    let a = em_add(em_new(1i64, 8i64), e220b_ent(1i64, 1i64, 0.01, 0.99995, 1.0, 1.0, e220a_none()))
+    let d = 0.01f32 * 0.01f32 + 0.99995f32 * 0.99995f32
+    assert d == 1.0f32
+    assert em_closest_entity(a.0.clone(), V2 { x: 0.0, y: 0.0 }, 1.0) is .None
+}
+
+test "bloodbound.E220b rounded sector endpoint" {
+    let a = em_add(e220b_world(), e220b_ent(1i64, 1i64, 15.0, 2.0, 1.0000001192092896, 1.0, e220a_none()))
+    assert 15.0f32 + 1.0000001192092896f32 == 16.0f32
+    assert em_query_rect(a.0.clone(), e220b_rect(16.0, 1.0, 17.0, 4.0)).len() == 0u64
+}
+
 
 // ----- E220c / M15c: EntityFactory dispatcher (net/disk store+load, versioned json) -----
 // StarEntityFactory.cpp:19-30 (EntityStorageIdentifiers), 32-41 (ctor + Root deps), 43-69
@@ -74192,7 +74252,8 @@
         return EfVRes { ok: false, text: "VersionedJson identifier mismatch, expected '${expected}' but got '${vj.identifier}'", content: std.json.Value.Null }
     }
     if vj.version > EF_STUB_VERSION {
-        return EfVRes { ok: false, text: "VersionedJson with identifier '${expected}' and version ${num_i64_str(vj.version.clone())} is newer than current version of ${num_i64_str(EF_STUB_VERSION)}, cannot load", content: std.json.Value.Null }
+        // StarVersioningDatabase.cpp:272-275 passes Maybe<VersionNumber> (StarMaybe.hpp:382-386,400).
+        return EfVRes { ok: false, text: "VersionedJson with identifier '${expected}' and version ${num_i64_str(vj.version.clone())} is newer than current version of Just (${num_i64_str(EF_STUB_VERSION)}), cannot load", content: std.json.Value.Null }
     }
     EfVRes { ok: true, text: "".clone(), content: vj.content.clone() }
 }
@@ -74389,7 +74450,7 @@
     // Newer version is rejected.
     let newer = ef_vjson("NpcEntity".clone(), 2i64, content.clone())
     let nv = ef_load_versioned_json(newer.clone(), "NpcEntity")
-    assert nv.ok == false && nv.text == "VersionedJson with identifier 'NpcEntity' and version 2 is newer than current version of 1, cannot load"
+    assert nv.ok == false && nv.text == "VersionedJson with identifier 'NpcEntity' and version 2 is newer than current version of Just (1), cannot load"
     // Older version: upgrade stub returns the content unchanged.
     let older = ef_vjson("NpcEntity".clone(), 0i64, content.clone())
     let ov = ef_load_versioned_json(older.clone(), "NpcEntity")
@@ -74399,7 +74460,23 @@
     let sn = ef_store_versioned_json(EF_TYPE_PLANT, num.clone())
     let ln = ef_load_versioned_json(sn.vj.clone(), "PlantEntity")
     assert ln.ok == true && star_json_equal(ln.content.clone(), num.clone())
-}
+}
+
+test "bloodbound.E220c error precedence" {
+    let payload = std.json.Value.Null
+    let a = ef_load_versioned_entity(ef_vjson("pLaNtDrOpEnTiTy", 2i64, payload.clone()))
+    assert !a.ok && a.text == "VersionedJson identifier mismatch, expected 'PlantDropEntity' but got 'pLaNtDrOpEnTiTy'"
+    let b = ef_load_versioned_entity(ef_vjson("PlantDropEntity", 2i64, payload.clone()))
+    assert !b.ok && b.text == "VersionedJson with identifier 'PlantDropEntity' and version 2 is newer than current version of Just (1), cannot load"
+    let c = ef_load_versioned_entity(ef_vjson("PlantDropEntity", 1i64, payload.clone()))
+    assert !c.ok && c.text == "Don't know how to create entity type 'plantDrop' from disk store"
+    let d = ef_store_versioned_entity(ef_entity(2i64, 5i64))
+    assert d.ok && d.vj.identifier == "ProjectileEntity"
+    assert star_json_equal(d.vj.content.clone(), std.json.Value.Str { value: "vehicleDatabase.diskStore()".clone() })
+    let e = ef_load_versioned_entity(d.vj.clone())
+    assert !e.ok && e.text == "Don't know how to create entity type 'projectile' from disk store"
+}
+
 test "bloodbound.E220c versioned entity store load and dispatch quirks" {
     // storeVersionedEntity: identifier from entityType(), payload from runtime class.
     let pl = ef_store_versioned_entity(ef_entity(EF_TYPE_PLANT, EF_TYPE_PLANT))
@@ -74440,7 +74517,7 @@
     assert lc.ok == false && lc.text == "VersionedJson identifier mismatch, expected 'PlayerEntity' but got 'playerentity'"
     // Version check reaches loadVersionedJson before diskLoadEntity.
     let nvj = ef_load_versioned_entity(ef_vjson("NpcEntity".clone(), 5i64, any.clone()))
-    assert nvj.ok == false && nvj.text == "VersionedJson with identifier 'NpcEntity' and version 5 is newer than current version of 1, cannot load"
+    assert nvj.ok == false && nvj.text == "VersionedJson with identifier 'NpcEntity' and version 5 is newer than current version of Just (1), cannot load"
     // Quirk: declared type and runtime class may disagree. ItemDrop runtime class that
     // reports Plant is stored as PlantEntity with the itemDrop payload; loading feeds that
     // payload to the Plant constructor.
```
