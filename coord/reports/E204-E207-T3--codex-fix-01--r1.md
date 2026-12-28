# E204-T3 и E207-T2 · codex-fix-01 · r1

База BloodBound, HEAD при копировании 6fb7b85, SHA-256 main.blood FE64FA21CCE02F232B01A2FF9CE9583292D4BA1456128FA4C9AF510DB6D8A6E9. Sandbox C:/Users/freska/AppData/Local/Temp/opencode/e204-e207-fix/. Для ORC после E212–E214 подготовлены независимые E204.patch и E207.patch в этом каталоге. Каждый рассчитан от исходника. Номера «после» ниже относятся к общей проверенной копии main.blood. При сдвиге строк ориентироваться на функции и контекст патчей. Пути C++ даны от OpenStarbound/source/.

## E204-T3 · deathCount и order

Сверены coord/reports/E204-T3--freecode-rcn-05--r1.md:10,90–96 и wiki/m04b7-playerlog-collections.md:9–12,58,71.

- core/StarJson.cpp:200–208,444–446,491–496 возвращает int64_t, дробную часть отбрасывает, для order при отсутствии/null берёт default 0. game/StarPlayerLog.hpp:17–18,45 и game/StarPlayerLog.cpp:16,32,41–46 задают int для счётчика и аргумента. game/StarCollectionDatabase.hpp:21,24 и game/StarCollectionDatabase.cpp:19–22,89 задают int для order.
- main.blood:57313 → 57313 и 57373 → 57373. При чтении, для аргумента addDeathCount и результата суммы применено to_i32().to_i64(). Суммирование ведётся в i64. main.blood:57460 → 57461 и 57491 → 57492 делают то же сужение в явном конструкторе и JSON-ветке order. Хранение и сигнатуры i64 сохранены. Повторная конверсия в toJson:57361 не нужна, все записи уже дают знаково расширенный i32.
- Для целевых x64 берутся младшие 32 бита со знаком. Сужение вне диапазона в C++17 зависит от реализации. Переполнение знакового сложения в C++ имеет неопределённое поведение. Переход MAX → MIN в Blood фиксирует выбранную модель x64, а не переносимую гарантию C++.
- Уже исправлено до этой работы. Утверждение про обязательный проход через f64 устарело. main.blood:57231–57235,57249–57255 → 54449–54456 → 7635–7642 уже вызывают as_i64() первым. Общий парсер оставлен без изменений.
- Тест после исходных 57837 и 58048 → 57839–57845,58057–58061. Для обоих полей 9007199254740993 → 1 и 2147483648 → −2147483648, дополнительно сериализация, аргумент 4294967299 → 3, сумма 1 + INT_MAX, конструктор order с −2147483649 → 2147483647.

## E204-T3 · inventoryIcon

Отчёт E204-T3:11,289,312–318 и wiki/m04b7-playerlog-collections.md:12,71. game/StarCollectionDatabase.cpp:117–124 проверяет присутствие icon, иначе вызывает instanceValue с пустой строкой. game/StarItem.cpp:290–292, core/StarJson.hpp:341–363 дают этот default при отсутствии итогового значения после объединения конфигурации и параметров. core/StarAssetPath.cpp:129–135 присоединяет пустую строку к каталогу. Отдельный default в game/StarItem.cpp:24 здесь не используется.

Логика main.blood:57556–57566 → 57557–57567 уже верна. Уточнён контракт CollItemInfo (57450 → 57450–57451). None обозначает нестроковый результат, Some(пустая строка) обозначает пустую строку, включая default. Фикстуры 58130–58134 → 58143–58148 и проверки после 58150 → 58165–58168 различают nonstr → пустая иконка, empty → /items/, missing → /items/missing/, явный пустой icon перекрывает inv.png. Проверяется проекция CollItemInfo, само объединение сырых параметров предмета в эту модель не входит.

## E207-T2 · worldWidth

Сверены coord/reports/E207-T2--freecode-rcn-06--r1.md:17,55,76 и wiki/m13f-terrain-selectors.md:28,59,102. core/StarJson.cpp:210–218,448–450 даёт uint64_t. game/StarTerrainDatabase.hpp:22, game/StarTerrainDatabase.cpp:24,29,37 сохраняют ширину в unsigned и сериализуют уже суженное значение. game/terrain/StarRotateSelector.cpp:15 делит unsigned на 2 до преобразования во float.

main.blood:60121 → 60139, 60286/60289 → 60304/60307, 60302/60307 → 60320/60325, 60560 → 60578. Поле и нули u32, сужение при чтении, расширение только для JSON, делитель 2u32. Seed остаётся u64. Отдельный TrnSelParams уже корректен (исходные 69496,69523,69528,70034–70039), не менялся.

Тесты main.blood:60943–61055 → 60961–61078 обновляют тип литералов ширины. После 60949 → 60968–60972 проверены −1 → 4294967295 с сериализацией, 4294967296 → 0 и seed 4294967297. После 61253 → 61277–61279 проверен центр rotate для 4294967307 → 11 → 5.

## Проверка

В sandbox скопированы также package.blood, workspace.blood и pkg/lua. blood check прошёл. blood test --engine vm -k E204 -k E207 и blood test --engine native -k E204 -k E207 прошли по 2/2, failed=0, skipped=0, refused=0. Выполнены существующие bloodbound.E204 playerlog collections и bloodbound.E207 terrain selectors с новыми проверками. Первый запуск без окружения LLVM получил refused=2 до исполнения. Для native повторно заданы BLOOD_CC и PATH с D:/Apps/LLVM/bin, LIB и INCLUDE для MSVC и SDK 10.0.26100.0 только в процессе. git apply --check обоих патчей прошёл на копии. Последовательное применение с core.autocrlf=false воспроизвело проверенный файл побайтово. Lint, build, commit и push не выполнялись.

Во время работы основное дерево обновилось. Дополнительно проверена свежая копия с E213 и E214 (SHA-256 до применения E4615A55C9C2B8CFACA63D60E2158B5569C31B7370710FAD4CD97BAB268ED9BB) в sandbox/verify. Оба патча прошли git apply --check, после применения blood check прошёл и VM повторно дала 2/2.

## Точные замены и вставки для ORC

Общий diff без контекста для сверки номеров. Для применения использовать два файла с контекстом в sandbox.

~~~diff
diff --git a/main.blood b/main.blood
index bae1edd..6814d67 100644
--- a/main.blood
+++ b/main.blood
@@ -57313 +57313 @@ priv fn plog_from_json(cfg: std.json.Value) -> (PlogM, str) {
-    p.deaths = dc.0.clone()
+    p.deaths = dc.0.clone().to_i32().to_i64()
@@ -57373 +57373 @@ priv fn plog_add_death_count(p: PlogM, deaths: i64) -> PlogM {
-    let q = p.clone(); q.deaths = q.deaths.clone() + deaths.clone(); q.clone()
+    let q = p.clone(); q.deaths = (q.deaths.clone() + deaths.clone().to_i32().to_i64()).to_i32().to_i64(); q.clone()
@@ -57449,0 +57450 @@ priv struct CollableM { name: str, order: i64, title: str, description: str, ico
+// Effective inventoryIcon: missing/null defaults to Some(""); None means a non-string.
@@ -57460 +57461 @@ priv fn collable_new(name: str, order: i64, title: str, description: str, icon:
-    CollableM { name: name.clone(), order: order.clone(), title: title.clone(), description: description.clone(), icon: icon.clone() }
+    CollableM { name: name.clone(), order: order.clone().to_i32().to_i64(), title: title.clone(), description: description.clone(), icon: icon.clone() }
@@ -57491 +57492 @@ priv fn coll_parse_generic(name: str, config: std.json.Value) -> (CollableM, str
-    c.order = or.0.clone()
+    c.order = or.0.clone().to_i32().to_i64()
@@ -57837,0 +57839,7 @@ test "bloodbound.E204 playerlog collections" {
+    let wide_dc = plog_from_json(jp_obj_set(tj0.clone(), "deathCount".clone(), std.json.Value.from_i64(9007199254740993i64)))
+    assert wide_dc.1 == "" && plog_death_count(wide_dc.0.clone()) == 1i64
+    let sign_dc = plog_from_json(jp_obj_set(tj0.clone(), "deathCount".clone(), std.json.Value.from_i64(2147483648i64)))
+    assert sign_dc.1 == "" && plog_death_count(sign_dc.0.clone()) == -2147483648i64
+    assert plog_key_int_req(plog_to_json(sign_dc.0.clone()), "deathCount".clone()).0 == -2147483648i64
+    assert plog_death_count(plog_add_death_count(p0.clone(), 4294967299i64)) == 3i64
+    assert plog_death_count(plog_add_death_count(wide_dc.0.clone(), 2147483647i64)) == -2147483648i64
@@ -58048,0 +58057,5 @@ test "bloodbound.E204 playerlog collections" {
+    let wide_ord = coll_parse_generic("w".clone(), e204_j("{\"order\":9007199254740993}".clone()))
+    assert wide_ord.1 == "" && wide_ord.0.order == 1i64
+    let sign_ord = coll_parse_generic("s".clone(), e204_j("{\"order\":2147483648}".clone()))
+    assert sign_ord.1 == "" && sign_ord.0.order == -2147483648i64
+    assert collable_new("n".clone(), -2147483649i64, "".clone(), "".clone(), "".clone()).order == 2147483647i64
@@ -58130 +58143 @@ test "bloodbound.E204 playerlog collections" {
-    its.push(("nodata".clone(), e204_item("NoIcon".clone(), "".clone(), .None, "/items/".clone())))
+    its.push(("nonstr".clone(), e204_item("NoIcon".clone(), "".clone(), .None, "/items/".clone())))
@@ -58132,0 +58146 @@ test "bloodbound.E204 playerlog collections" {
+    its.push(("missing".clone(), e204_item("Missing".clone(), "".clone(), .Some("".clone()), "/items/missing/".clone())))
@@ -58134 +58148 @@ test "bloodbound.E204 playerlog collections" {
-    ifiles.push(e204_file("i1".clone(), "{\"name\":\"it\",\"type\":\"Item\",\"collectables\":{\"a\":{\"order\":3,\"item\":\"money\"},\"b\":{\"item\":\"money\",\"icon\":\"/custom.png\"},\"c\":{\"item\":\"nodata\"},\"d\":{\"item\":\"abs\"},\"e\":{\"item\":\"empty\"}}}".clone()))
+    ifiles.push(e204_file("i1".clone(), "{\"name\":\"it\",\"type\":\"Item\",\"collectables\":{\"a\":{\"order\":3,\"item\":\"money\"},\"b\":{\"item\":\"money\",\"icon\":\"/custom.png\"},\"c\":{\"item\":\"nonstr\"},\"d\":{\"item\":\"abs\"},\"e\":{\"item\":\"empty\"}}}".clone()))
@@ -58150,0 +58165,4 @@ test "bloodbound.E204 playerlog collections" {
+    let missing_inv = coll_parse_item("f".clone(), e204_j("{\"item\":\"missing\"}".clone()), its.clone())
+    assert missing_inv.1 == "" && missing_inv.0.icon == "/items/missing/"
+    let override_inv = coll_parse_item("g".clone(), e204_j("{\"item\":\"money\",\"icon\":\"\"}".clone()), its.clone())
+    assert override_inv.1 == "" && override_inv.0.icon == ""
@@ -60121 +60139 @@ test "bloodbound.E206 modstorage" {
-priv struct TlrParams { world_width: u64, base_height: f32, seed: u64, commonality: f32 }
+priv struct TlrParams { world_width: u32, base_height: f32, seed: u64, commonality: f32 }
@@ -60286 +60304 @@ priv fn tlr_params_default(seed: u64) -> TlrParams {
-    TlrParams { world_width: 0u64, base_height: 0.0f32, seed: seed.clone(), commonality: 1.0f32 }
+    TlrParams { world_width: 0u32, base_height: 0.0f32, seed: seed.clone(), commonality: 1.0f32 }
@@ -60289 +60307 @@ priv fn tlr_params_zero() -> TlrParams {
-    TlrParams { world_width: 0u64, base_height: 0.0f32, seed: 0u64, commonality: 0.0f32 }
+    TlrParams { world_width: 0u32, base_height: 0.0f32, seed: 0u64, commonality: 0.0f32 }
@@ -60302 +60320 @@ priv fn tlr_params_from_json(v: std.json.Value) -> (TlrParams, str) {
-    (TlrParams { world_width: w.0.clone(), base_height: b.0.clone(), seed: s.0.clone(), commonality: c.0.clone() }, "".clone())
+    (TlrParams { world_width: w.0.clone().to_u32(), base_height: b.0.clone(), seed: s.0.clone(), commonality: c.0.clone() }, "".clone())
@@ -60307 +60325 @@ priv fn tlr_params_to_json(p: TlrParams) -> std.json.Value {
-    o = jp_obj_set(o.clone(), "worldWidth".clone(), std.json.Value.from_u64(p.world_width.clone()))
+    o = jp_obj_set(o.clone(), "worldWidth".clone(), std.json.Value.from_u64(p.world_width.to_u64()))
@@ -60560 +60578 @@ priv fn tlr_create_type(tree0: TlrTree, typ: str, config: std.json.Value, params
-        n.center_x = (params.world_width.clone() / 2u64).to_f32()
+        n.center_x = (params.world_width.clone() / 2u32).to_f32()
@@ -60943 +60961 @@ test "bloodbound.E207 terrain selectors" {
-    assert pr.1 == "" && pr.0.world_width == 101u64 && pr.0.seed == 42u64 && pr.0.base_height == 12.5f32 && pr.0.commonality == 0.25f32
+    assert pr.1 == "" && pr.0.world_width == 101u32 && pr.0.seed == 42u64 && pr.0.base_height == 12.5f32 && pr.0.commonality == 0.25f32
@@ -60949 +60967,6 @@ test "bloodbound.E207 terrain selectors" {
-    assert pr2.1 == "" && pr2.0.world_width == 101u64 && pr2.0.base_height == 12.5f32 && pr2.0.seed == 42u64 && pr2.0.commonality == 0.25f32
+    assert pr2.1 == "" && pr2.0.world_width == 101u32 && pr2.0.base_height == 12.5f32 && pr2.0.seed == 42u64 && pr2.0.commonality == 0.25f32
+    let neg_width = tlr_params_from_json(std.json.Value.parse("{\"worldWidth\":-1,\"baseHeight\":0,\"seed\":4294967297,\"commonality\":1}")?)
+    assert neg_width.1 == "" && neg_width.0.world_width == 4294967295u32 && neg_width.0.seed == 4294967297u64
+    assert tlr_cfg_uint_req(tlr_params_to_json(neg_width.0.clone()), "worldWidth".clone()).0 == 4294967295u64
+    let wrap_width = tlr_params_from_json(std.json.Value.parse("{\"worldWidth\":4294967296,\"baseHeight\":0,\"seed\":4294967297,\"commonality\":1}")?)
+    assert wrap_width.1 == "" && wrap_width.0.world_width == 0u32
@@ -60952 +60975 @@ test "bloodbound.E207 terrain selectors" {
-    assert ws.seed == 9u64 && pr.0.seed == 42u64 && ws.world_width == 101u64 && ws.base_height == 12.5f32 && ws.commonality == 0.25f32
+    assert ws.seed == 9u64 && pr.0.seed == 42u64 && ws.world_width == 101u32 && ws.base_height == 12.5f32 && ws.commonality == 0.25f32
@@ -60954 +60977 @@ test "bloodbound.E207 terrain selectors" {
-    assert wc.commonality == 0.0f32 - 0.5f32 && pr.0.commonality == 0.25f32 && wc.seed == 42u64 && wc.world_width == 101u64
+    assert wc.commonality == 0.0f32 - 0.5f32 && pr.0.commonality == 0.25f32 && wc.seed == 42u64 && wc.world_width == 101u32
@@ -60957 +60980 @@ test "bloodbound.E207 terrain selectors" {
-    assert pd.seed == 77u64 && pd.world_width == 0u64 && pd.commonality == 1.0f32 && pd.base_height == 0.0f32
+    assert pd.seed == 77u64 && pd.world_width == 0u32 && pd.commonality == 1.0f32 && pd.base_height == 0.0f32
@@ -60985 +61008 @@ test "bloodbound.E207 terrain selectors" {
-    assert cfn.params.seed == 5u64 && cfn.params.base_height == 12.5f32 && cfn.params.world_width == 0u64
+    assert cfn.params.seed == 5u64 && cfn.params.base_height == 12.5f32 && cfn.params.world_width == 0u32
@@ -61029 +61052 @@ test "bloodbound.E207 terrain selectors" {
-    assert lyn.params.seed == 5u64 && lyn.params.base_height == 12.5f32 && lyn.params.world_width == 0u64 && lyn.params.commonality == 1.0f32
+    assert lyn.params.seed == 5u64 && lyn.params.base_height == 12.5f32 && lyn.params.world_width == 0u32 && lyn.params.commonality == 1.0f32
@@ -61055 +61078 @@ test "bloodbound.E207 terrain selectors" {
-    assert csn.params.seed == 9u64 && csn.params.world_width == 0u64 && csn.params.commonality == 1.0f32
+    assert csn.params.seed == 9u64 && csn.params.world_width == 0u32 && csn.params.commonality == 1.0f32
@@ -61253,0 +61277,3 @@ test "bloodbound.E207 terrain selectors" {
+    let odd_width = tlr_params_from_json(std.json.Value.parse("{\"worldWidth\":4294967307,\"baseHeight\":0,\"seed\":4294967297,\"commonality\":1}")?)
+    let wide_rot = tlr_create_type(tlr_tree_empty(), "rotate".clone(), rcl.clone(), odd_width.0.clone())
+    assert odd_width.1 == "" && wide_rot.2 == "" && wide_rot.0.clone().nodes[1u64].clone().center_x == 5.0f32
~~~
