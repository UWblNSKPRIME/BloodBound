# E212-T2 / M13k DisplacementSelector — исправление B1 и B2 в sandbox

client_request_id: E212-T2-codex-imp-fix-01-r2

E212 остаётся открытым до независимого вердикта r2. Исходный отчёт — E212-T2--codex-ver-08--r1.md.

Копия в C:/Users/freska/AppData/Local/Temp/opencode/e212-fix содержит main.blood, package.blood, workspace.blood и pkg/lua из BloodBound на момент старта. База 6fb7b85, blob main.blood 31ca1414ef46620e75da09a5935030afa73f0ee1. Итоговый SHA256 main.blood в sandbox A0C5BA29336B2012EAD5AA1F56F9C231E45033A806D35C9004A3FA2E50463FB6.

## Границы переноса

В ходе работы в основном репозитории появился коммит 6b0a6f6. Сравнение всех четырёх фрагментов с git diff 6b0a6f6^ 6b0a6f6 -U0 -- main.blood показало полное совпадение после заголовков файлов. Повторно применять их поверх этого коммита не нужно. Я не менял основной код, wiki и другие файлы coord, не выполнял commit или push. Результаты ниже получены на изолированной базе 6fb7b85 с исправлениями, без последующих дополнений основной ветки.

| 6fb7b85 | sandbox | действие для исходной версии |
|---|---|---|
| 69530 | 69530 | заменить запись seed в dsp_params_to_json |
| 69584 | 69584–69587 | заменить только последнюю строку выражения dsp_octaves |
| после 69762 | 69766–69774 | добавить проверки в mapping and clamp |
| после 70062 | 70075–70093 | добавить проверки в store and load |

Всего +33/−2. Для переноса на старую базу использовать только эти фрагменты. Секция E213 от 70128 до EOF совпадает с текстом blob от маркера E213 до EOF в sandbox с 70159. В итоговой копии LF как в blob. Целиком заменять main.blood нельзя. Общий Perlin, parser errors и прочие тесты не менялись.

## Проверка поведения

- B1. В OpenStarbound/source/game/StarTerrainDatabase.cpp:28–38,107–121 параметры проходят через Json и getUInt. В core/StarJson.cpp:141–151,210–217 unsigned long long хранится как int64_t и читается как uint64_t. На 69530 используется существующий helper 7624–7627. В тесте взять parameters.seed из dsp_store и проверить as_i64() до dsp_load. Для 16745781535191484885u64 на 70080 ожидается −1700962538518066731, после загрузки на 70083 исходный u64. Для 18446744073709551615u64 на 70090 ожидается −1, на 70093 исходный u64. Подстановка при None имеет seed 42 и не удовлетворит проверкам.
- B2. Обе оси в game/terrain/StarDisplacementSelector.cpp:15–32 используют PerlinF. В core/StarPerlin.hpp:29,85,165–169,541–555,675–690 unsigned попадает в int m_octaves, цикл начинается с i=0. После прежних проверок dsp_octaves вычитает 2^32 при n >= 2^31. Строка 69765 сохраняет проверки NaN, −1 и 4294967296 → 0. На 69766 для 2147483520 проверяется только предел, get с ним не запускался. На 69771–69772 до get проверяются 2147483648 → −2147483648 и 4294967040 → −256 и условие выхода 0 >= octaves для обеих осей (общий цикл 6116–6124). На 69773–69774 при нуле итераций остаются смещения 1 и 2, leaf(1,2) возвращает 3.

## Запуски в sandbox

При занятом blood.exe ждал освобождения. На первом черновом check была syntax_error на 69767 из-за кавычек JSON. Исправил экранирование и выполнил всю последовательность успешно. Для отрицательного контроля временно вернул только строку 69530 к from_u64 в копии и повторил точечную команду store and load. Получил exit 1, picked=1 executed=1 passed=0 failed=1 skipped=0 refused=0 на 70080, 0 != -1700962538518066731. Ноль здесь — подстановка при отсутствии i64. После восстановления исправления и выравнивания окончаний строк по blob повторил полный порядок на итоговом файле.

~~~powershell
Set-Location C:/Users/freska/AppData/Local/Temp/opencode/e212-fix
'BLOOD_CC','VCToolsInstallDir','WindowsSdkDir','WindowsSDKVersion','UniversalCRTSdkDir','LIB','INCLUDE' | ForEach-Object { [Environment]::SetEnvironmentVariable($_, [Environment]::GetEnvironmentVariable($_,'User'), 'Process') }; if (!(Get-Command clang -ErrorAction SilentlyContinue)) { $env:PATH="D:/Apps/LLVM/bin;$env:PATH" }; $env:BLOOD_NO_VERDICT_CACHE='1'; 
blood check
blood test --engine native main.blood -k "bloodbound.E212 displacement mapping and clamp" --exact
blood test --engine native main.blood -k "bloodbound.E212 displacement parser errors" --exact
blood test --engine native main.blood -k "bloodbound.E212 displacement store and load" --exact
blood test --engine native *> full.log
git -c core.autocrlf=false diff --no-index -U0 ref/raw.txt main.blood
~~~

check — ok: check, exit 0. Каждый из трёх --exact — exit 0, listed=0 picked=1 executed=1 passed=1 failed=0 skipped=0 refused=0. Полный native — exit 0, listed=0 picked=313 executed=313 passed=313 failed=0 skipped=0 refused=0. ref/raw.txt получен из git cat-file blob 6fb7b85:main.blood без перекодирования. Ниже точный diff без заголовков путей.

~~~diff
@@ -69530 +69530 @@ priv fn dsp_params_to_json(p: TrnSelParams) -> std.json.Value {
-    o = jp_obj_set(o.clone(), "seed".clone(), std.json.Value.from_u64(p.seed.clone()))
+    o = jp_obj_set(o.clone(), "seed".clone(), std.json.Value.from_i64(star_json_u64_as_i64(p.seed.clone())))
@@ -69584 +69584,4 @@ priv fn dsp_octaves(v: f32) -> i64 {
-    v.to_i64()
+    // Perlin stores the unsigned argument in int m_octaves (StarPerlin.hpp:85,169).
+    let n = v.to_i64()
+    if n >= 2147483648i64 { return n - 4294967296i64 }
+    n
@@ -69762,0 +69766,9 @@ test "bloodbound.E212 displacement mapping and clamp" {
+    assert dsp_octaves(2147483520.0f32) == 2147483520i64
+    let cfgWrap = std.json.Value.parse("{\"xType\":\"perlin\",\"xOctaves\":2147483648,\"xFreq\":1,\"xAmp\":1,\"xBias\":1,\"yType\":\"perlin\",\"yOctaves\":4294967040,\"yFreq\":1,\"yAmp\":1,\"yBias\":2,\"source\":{\"type\":\"leaf\"}}")?
+    let wrapSel = dsp_create("displacement".clone(), cfgWrap.clone(), prm.clone(), leafs.clone())
+    assert wrapSel.1.clone() == ""
+    // Check both loop bounds before sampling. Zero iterations leave only the biases.
+    assert wrapSel.0.xf.octaves == -2147483648i64 && wrapSel.0.yf.octaves == -256i64
+    assert 0i64 >= wrapSel.0.xf.octaves && 0i64 >= wrapSel.0.yf.octaves
+    let wrapGet = dsp_get(wrapSel.0.clone(), 0i64, 0i64)
+    assert wrapGet.3.clone() == "" && wrapGet.1 == 1i64 && wrapGet.2 == 2i64 && wrapGet.0 == 3.0f32
@@ -70062,0 +70075,19 @@ test "bloodbound.E212 displacement store and load" {
+    let selBig = dsp_create("displacement".clone(), cfgA.clone(), pBig.clone(), leafs.clone())
+    assert selBig.1.clone() == ""
+    let stBig = dsp_store(selBig.0.clone())
+    let paramsBig = star_json_get_key(stBig.clone(), "parameters".clone()) ?? std.json.Value.Null
+    let seedBig = star_json_get_key(paramsBig.clone(), "seed".clone()) ?? std.json.Value.Null
+    assert (seedBig.as_i64() ?? 0i64) == -1700962538518066731i64
+    let ldBig = dsp_load(stBig.clone(), leafs.clone())
+    let backBig = ldBig.0 ?? sA.clone()
+    assert ldBig.1.clone() == "" && backBig.params.seed == 16745781535191484885u64
+    let pMax = TrnSelParams { world_width: 5u32, base_height: 1.5f32, seed: 18446744073709551615u64, commonality: 1.0f32 }
+    let selMax = dsp_create("displacement".clone(), cfgA.clone(), pMax.clone(), leafs.clone())
+    assert selMax.1.clone() == ""
+    let stMax = dsp_store(selMax.0.clone())
+    let paramsMax = star_json_get_key(stMax.clone(), "parameters".clone()) ?? std.json.Value.Null
+    let seedMax = star_json_get_key(paramsMax.clone(), "seed".clone()) ?? std.json.Value.Null
+    assert (seedMax.as_i64() ?? 0i64) == -1i64
+    let ldMax = dsp_load(stMax.clone(), leafs.clone())
+    let backMax = ldMax.0 ?? sA.clone()
+    assert ldMax.1.clone() == "" && backMax.params.seed == 18446744073709551615u64
~~~
