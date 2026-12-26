# E199-T1 — ImageScaling closeout: аудит E32 / M07h (IMP, patch proposal)

- agent_id: `opencode-imp-01` · роль: IMP (Имплементер-ревьюер) · provider: `opencode` · model: `opencode/deepseek-v4.1-flash-free`
- task_id: `E199-T1` · client_request_id: `E199-T1-opencode-imp-01-r1` · HEAD: `85bf457`
- Оригинал: `OpenStarbound/source/core/StarImageScaling.hpp:1-20`, `StarImageScaling.cpp:1-162` (прочитан полностью).
- Порт: `BloodBound/main.blood:18441-18654` (E32/M07h) + вызовы в M07i `main.blood:19108-19114, 19390-19435`. Wiki: `wiki/m07h-image-scaling.md:1-29`.
- `main.blood`/wiki/оригинал не правились; записан только этот файл.

## 1. Сверка функций (функция → строки оригинала → строки main.blood → статус)

| Функция | Оригинал | main.blood | Статус |
|---|---|---|---|
| `scaledSize` | `StarImageScaling.cpp:9-14` (`round(size*scale)`, `max(...,1u)`) | `img_scaled_size` 18455-18461 | ok (round half-away-from-zero: `StarMathCommon.hpp:26,28`, `StarVector.hpp:306-313`; Blood `round` ties-away: `blood/compiler/std_tests/math_tests.blood:107-117`) |
| `scaleNearestWindow` (cardinality, empty-fill, real division) | `.cpp:20-43, 68-71` | `img_scale_nearest_window` 18485-18505 | ok: columns/rows `clamp(round((x0+x)/scale),0,max)`; empty src → нули (`.cpp:23-30`; 18487-18497) |
| copy-loop nearest | `.cpp:45-54`: `memcpy(destRow+x*bpp, srcRow+columns[x]*bpp, bpp)` по сырым байтам (`bytesPerPixel` 3/4/12/16: `StarImage.hpp:183-198`) | 18506-18517: `image_get_vec4` + `image_set_vec4` | **расхождение для float pf 4/5** (см. R2) |
| `bilinearPixel` структура | `.cpp:58-63`: `pos=vdiv((x,y),scale)`, `ipart=floor(pos)`, `fpart=pos-ipart`, 4 clamp-соседа, вложенный `lerp` | `img_bilinear_pixel` 18519-18531 | структура ok; `clamp`-выборка и `lerp` — расхождения (R3, R4) |
| `lerp` | `StarInterpolation.hpp:32-35`: `f0*(1-offset)+f1*offset` | `img_lerp_f` 18473-18475: `a+(b-a)*t` | **расхождение** (R4) |
| `scaleBilinear` | `.cpp:73-83` | 18536-18548 | форма ok; зависит от R3/R4 |
| `scaledCropFits` | `.cpp:85-90` (`wmin>=0, wsize>=0, min+size<=destSize`) | `img_scaled_crop_fits` 18549-18552 | ok |
| `scaleNearestCropped` | `.cpp:92-96` (`window.min()`, `window.size()`) | 18553-18557 | ok для валидных окон; отрицательный `wx/wy` порт клампит в 0, оригинал передаёт `int→unsigned` (UB/предусловие `hpp:12-15`) — допустимо |
| `scaleBilinearCropped` | `.cpp:98-108` (`wmin+x`) | 18558-18572 | ok для валидных окон (зависит от R3/R4) |
| `cubic4` (Catmull-Rom, форма весов) | `StarInterpolation.hpp:61-67`: `f1 + (f2-f0 + (f0*2-f1*5+f2*4-f3 + ((f1-f2)*3+f3-f0)*x)*x)*x*0.5` | `img_cubic4_scalar` 18476: `v1 + x*0.5*((v2-v0)+x*((2v0-5v1+4v2-v3)+x*(3*(v1-v2)+v3-v0)))` | **расхождение порядка операций**: группировка `3*(v1-v2)+(v3-v0)` vs `((f1-f2)*3+f3)-f0` (≈6% случайных входов дают 1 ULP; риск смены байта на границе усечения) (R5) |
| `scaleBicubic` / `bicubicPixel` | `.cpp:110-160`: `destSize` 111-114; позиция 120-122; 4×`cubic4` по строкам `ipart+0..+3` по X и Y (124-146); финальный `cubic4` 148; `clamp(result,0,255)` 150-155 | `img_bicubic_pixel` 18574-18589; `img_scale_bicubic` 18590-18600 | **расхождение индексации**: порт берёт `ix-1..ix+2` / `iy-1..iy+2` (18583-18586), оригинал `ipart+0..+3` (125-128, 131-134, …, 142-146). Также зависит от R3/R5 |
| вывод в `Vec4B` | `Vector` конвертирующий ctor `StarVector.hpp:336-339` → `StarArray.hpp:129-133` `std::copy` (static_cast, усечение); bicubic — `Vec4B(clamp(...))` | `img_byte_trunc`/`img_pix_from_f` 18465-18468, `img_clamp255` 18573 | ok (усечение к нулю; bicubic clamp [0,255]) |
| запись в dest (`Image::set(Vec4B)`) | `StarImage.cpp:338-364`: byte pf — сырые байты; float pf — `float(c[i])/255.0f` | `image_set_vec4` 643-653 → float через `image_set_f` + `byte_to_float` 116 | ok (для bilinear/bicubic и пустого nearest совпадает) |
| исключения/ассерты | нет своих `starAssert`/throw; `Image::set/get` throw `ImageException` только при OOB, но координаты в пределах dest и clamp; пустой src обработан явно (`.cpp:23-30`) | — | ok (порт OOB не создаёт) |

## 2. Расхождения/пробелы (с цитатами)

**R1. Bicubic: база индексов (подтверждено).** Оригинал `.cpp:124-128`: `cubic4(fpart[0], clamp(ipart[0],ipart[1]), clamp(ipart[0]+1,ipart[1]), clamp(ipart[0]+2,ipart[1]), clamp(ipart[0]+3,ipart[1]))`; аналогично `.cpp:131-146` с `ipart[1]+0..+3`. В порте `main.blood:18583-18586` — `ixi - 1i64 … ixi + 2i64`, `iyi - 1i64 … iyi + 2i64`. Следствия: (а) масштаб 1 у оригинала НЕ тождество: `cubic4(0,…)=f1`, финальный `f1` → `clamp(x+1,y+1)`, т.е. сдвиг +1 с клампом; у порта — тождество; (б) существующие ожидания теста `main.blood:18639-18647` (`cc00` ≈0, `mid` 40..60) закрепляют неверную семантику; (в) `wiki/m07h-image-scaling.md:12,18` («centred… ix-1..ix+2») и `wiki/00-plan-modules.md:165` («bicubicPixel/scaleBicubic centred 4x4») неверны.

**R2. Nearest для float-форматов: нет сырого копирования (подтверждено).** Оригинал копирует bpp байт `memcpy` (`.cpp:45-54`), для RGB_F/RGBA_F это 12/16 сырых байт float (`StarImage.hpp:183-198`), значения не клампятся и не квантуются. Порт `main.blood:18511-18512`: `image_get_vec4` (float: `float_to_byte_f32(f,true)` = clamp[0,1]*255→u8, 632-637) и `image_set_vec4` (float: `byte_to_float`, 643-647). Для byte-форматов (вкл. BGR: raw stored-order) эквивалентно.

**R3. Float-форматы в bilinear/bicubic: выборка идёт не через байтовый `Image::clamp` (подтверждено).** Оригинал `.cpp:63,125-146`: `Vec4F(srcImage.clamp(x,y))`; `Image::clamp` (`StarImage.cpp:493-501`) → `get()` → для float форматов `uint8_t(std::clamp(f*255,0,255))` (`StarImage.cpp:410-422`), для 3bpp alpha=255 (409), для пустого `{0,0,0,0}` (496-498). Порт `img_clamp_f_of` 18469-18472: `if image_is_float(img.pf) { return image_clamp_f(img, x, y) }` — сырые float [0..1] (и alpha=1.0 для пустого, 700-705). Итог: для pf 4/5 значения на входе и на выходе расходятся радикально (пример в §4).

**R4. `lerp` в bilinear: форма f32 (подтверждено).** Оригинал `StarInterpolation.hpp:34`: `f0 * (1 - offset) + f1 * (offset)`. Порт 18474: `a + (b - a) * t`. Отличие на 1 ULP меняет усечённый байт: при `t=f32(1/3)` alpha `255*(1-t)+255*t = 254.99998 → 254`, а порт даёт `255`; `3→0` даёт `1.9999999 → 1` vs `2.0 → 2`.

**R5. `cubic4`: порядок операций (новое).** Оригинал `StarInterpolation.hpp:66`: `f1 + (f2 - f0 + (f0*2 - f1*5 + f2*4 - f3 + ((f1 - f2)*3 + f3 - f0)*x)*x)*x*0.5`. Порт 18476 группирует `3.0f32 * (v1 - v2) + v3 - v0` (то есть `3t+v3` затем `-v0`? нет: `(3*(v1-v2)+v3)-v0` — совпадает) — но `+ x * 0.5` применяется до внешней суммы и иначе сгруппирован `v2-v0`; эмпирическая сверка f32-эмуляцией: ~6% случайных входов дают отличие на 1 ULP. Влияние на байт не доказано (не искали контрпример), но для строгого parity формулу лучше переписать дословно.

**Пробелы тестов (не покрыто):** pf 4 и 5 для all трёх scale + cropped; пустой float-src; точная f32-форма lerp (существующие допуски ±1 скрывают R4); реальное деление nearest на границе .5 (R6/риск); bicubic на нетривиальных дробных весах, overshoot за [0,255] и краевых клампах; инвариант «cropped == subImage(full)» для nearest/bilinear.

**Производительность (не parity):** в цикле nearest/bicubic на каждый пиксель `image_set_vec4(out.clone(), …)` (18512, 18596) клонирует весь буфер — O(N²) против O(N) оригинала; в `img_scale_bilinear` 18544 без clone. Не блокер, отметить.

## 3. Deferred (float-output буфер и прочее): закрыть

**Закрыть, не откладывать.** В оригинале нет полноточного float-выхода для bilinear/bicubic: результат `Vec4B` пишется `Image::set(Vec4B)`, который для float форматов делает `float(c[i])/255.0f` (`StarImage.cpp:352-363`); порт через `image_set_vec4`→`image_set_f`+`byte_to_float` (643-647, 681-691, 116) уже воспроизводит это точно. Отдельный «float-output буфер» оригиналу не нужен. Единственное, что действительно требует float-пути — nearest, который в оригинале сырое `memcpy` (R2): закрывается веткой `image_get_f`/`image_set_f` (сырые fdata) в `img_scale_nearest_window`. После патчей R1–R5 непокрытых float-сценариев не остаётся; пункт Deferred из `wiki/m07h-image-scaling.md:27-29` и `PLAN.md:134,149` снять и заменить на «float: bilinear/bicubic квантуют через byte-clamp как оригинал; nearest — raw copy».

## 4. Предлагаемые тесты (векторы; значения посчитаны f32-эмуляцией оригинала)

A = 2×2 RGBA32 (pf 1): `(0,0)=(0,0,0,255)`, `(1,0)=(100,0,0,255)`, `(0,1)=(0,100,0,255)`, `(1,1)=(100,100,100,255)` (как в текущем тесте 18603-18604).

1. **Bicubic A, scale (1,1):** все 4 пикселя `(100,100,100,255)` (оригинал: выбор `clamp(x+1,y+1)`). Заменить ошибочные assert 18641-18642.
2. **Bicubic A, scale (2,1):** 4×2; `(1,0)=(106,100,106,255)`, остальные `(100,100,100,255)`. Заменить 18646-18647 (было 40..60).
3. **Bicubic overshoot/clamp:** 4×1 RGBA32 r=`[0,255,255,0]`, g=b=0, a=255; scale (2,1) → 8×1 r=`[255,255,255,127,0,0,0,0]`; зеркальный `[255,0,0,255]` → `[0,0,0,127,255,255,255,255]`. Также 3×2 B (пиксели `(10,20,30,255),(40,50,60,255),(70,80,90,255),(110,120,130,255),(140,150,160,255),(170,180,190,255)`): scale (2,2), 6×4, `(0,0)=(140,150,160,255)`, `(1,0)=(156,166,176,255)`, `(3,0)=(171,181,191,255)`, `(1,1)=(163,173,183,255)`, `(5,3)=(176,186,196,255)`; scale (1,1): `(0,0)=(140,150,160,255)`, `(1,0)=(170,180,190,255)`.
4. **Lerp f32 (bilinear):** A scale (3,3) (6×6): `(1,0)=(33,0,0,254)`, `(0,1)=(0,33,0,254)`, `(1,1)=(33,33,11,254)`. И 2×1 RGBA32 r=`[3,0]`, a=255; scale (3,1) → строка r=`[3,1,0,0,0,0]`, alpha `[255,254,255,255,255,255]` (порт сейчас даёт `[3,2,1,0,0,0]`).
5. **Nearest float raw copy:** RGBA_F (pf 5) 2×1: `px0=(0.123456,1.5,-0.25,0.75)`, `px1=(0.2,0.3,0.4,0.5)` (заполнять `image_set_f`); scale (2,1) → 4×1: cols 0,1 == px0 точно, cols 2,3 == px1 точно; `img_scale_nearest_cropped(...,1,0,2,1)` → `[px0, px1]`. RGB_F (pf 4) `(2.5,-1.0,0.001)`: значения сохраняются, чтение alpha = 1.0.
6. **Bilinear float (byte-clamp):** RGBA_F 2×1 `px0=(0.0,1.0,0.5,1.0)`, `px1=(1.0,1.0,0.5,1.0)`; scale (2,2) → 4×2; `(0,0)=(0.0,1.0,127/255,1.0)`, `(1,0)=(127/255,1.0,127/255,1.0)`, `(2,0)=(1.0,1.0,127/255,1.0)` (127/255=`0.49803922f`). Порт сейчас даёт `(0, 1/255, 0, 1/255)`.
7. **Bicubic float:** RGBA_F 2×1 `(0,0,0,0)` и `(1,1,1,1)`, scale (1,1) → оба пикселя `(1.0,1.0,1.0,1.0)` (у порта `(0,0,0,0)` на `(0,0)`).
8. **Nearest real division:** RGBA32 40×1, r=i (0..39), a=255; `sx = 3.0f32 / 19.5f32` (0.15384616f), `sy=1.0f32`; размер 6×1; r по x = `[0,6,13,20,26,33]`, в частности `(3,0).r == 20` (`3/sx = 19.5 → 20`; reciprocal-mul `3*(1/sx)=19.499998 → 19`). Crop (1,0,2,1) → r `[6,13]`.
9. **Пустой float-src:** RGBA_F 0×0 (pf 5) `img_scale_nearest`/`_bilinear`/`_bicubic` при scale (2,2) → 1×1, все каналы 0.0 (включая alpha; у билинейного порта сейчас alpha=1/255).
10. **Инвариант cropped==subImage(full):** для 3×3 цветного RGBA32 и scale (2,2)/(3,3) сверить `scaleNearestCropped`/`scaleBilinearCropped` с окном (1,1,2,2) против `scaleNearest`/`scaleBilinear`.
11. **Остаются зелёными:** все прочие assert `M07h image scaling` 18605-18638, 18643, 18648-18653 (nearest 1x/2x, bilinear 2x2 допуски 49..51/24..26, crop nearest (1,1)=100,100,100, crop bilinear (0,0)≈(50,50,25), scaled_crop_fits true/false×2, bicubic (1,1)=100,100,100, empty nearest, tiny 0.1) и `M07i image processing` 20032-20033 (`?scalenearest=2` → 4×4).

## 5. Рекомендация ORC (мини-патч словами; main.blood не редактировался)

1. `img_lerp_f` (18473-18475): заменить на `let o = 1.0f32 - t` и `a.r * o + b.r * t` (и g/b/a) — дословно `StarInterpolation.hpp:34`.
2. `img_clamp_f_of` (18469-18472): удалить ветку `image_is_float`→`image_clamp_f`; всегда `img_pix_to_f(image_clamp_pix(img.clone(), x, y))` (= `Vec4F(srcImage.clamp(...))`, `StarImage.cpp:493-501,410-422`).
3. `img_bicubic_pixel` (18583-18586): заменить все `ixi - 1i64 … ixi + 2i64` → `ixi, ixi + 1i64, ixi + 2i64, ixi + 3i64`; `iyi - 1i64 … iyi + 2i64` → `iyi, iyi + 1i64, iyi + 2i64, iyi + 3i64` (порядок строк a,b,c,d — X-проход/`fx` по строкам Y, затем финальный `fy` — сохранить; соответствует `.cpp:124-148`).
4. `img_cubic4_scalar` (18476): переписать дословно: `v1 + (v2 - v0 + (v0 * 2.0f32 - v1 * 5.0f32 + v2 * 4.0f32 - v3 + ((v1 - v2) * 3.0f32 + v3 - v0) * x) * x) * x * 0.5f32`.
5. `img_scale_nearest_window` (18506-18517): перед байтовым циклом добавить ветку `if image_is_float(img.pf)`: для каждого `(xx,yy)` брать `let f = image_opt_pix4f(image_get_f(img.clone(), cols[xx], rows[yy]), Pix4F{0.0,0.0,0.0,0.0})` и писать `out = image_set_f(out.clone(), xx.to_i64(), yy.to_i64(), f)` (сырые fdata; RGB_F пишет 3 канала, RGBA_F — 4). Байтовый цикл оставить как есть (эквивалент memcpy для pf 0-3).
6. Тест `M07h image scaling`: обновить 2 ожидания bicubic (18641-18642, 18646-18647) по §4 п.1-2 и добавить векторы §4 п.3-10 (можно отдельным `test "M07h image scaling parity"`).
7. Документы (ORC): `wiki/m07h-image-scaling.md` — убрать «centred/ix-1..ix+2», переписать Deferred (§3), дополнить тесты; `wiki/00-plan-modules.md:165` — убрать «centred»; `PLAN.md:134,149` — снять Deferred float-output.
8. Гейт после патча: `blood test`, затем `blood check`/`blood lint`/release — по AGENTS.md (этот агент их не запускал).

## 6. Риски, открытые вопросы

- **Fast-math / real division (nearest):** оригинал защищается `volatile float scaleX/scaleY` (`.cpp:32-37,41,43`); в порте `img_nearest_col` (18480-18484) деления в цикле могут быть превращены в умножение на обратное, если сборка включает fast-math. Флаги сборки BloodBound не проверялись (не запускал сборку/тулчейн). Вектор §4 п.8 — регрессионный детектор.
- **`.round()` в Blood** принят как `std::round` (half away from zero) по `blood/compiler/std_tests/math_tests.blood:107-117` и комментарию `blood/pkg/audio/tests/vocoder_tests.blood:148-152`; прямого теста метода `.round()` на f32 не читал.
- **R5 (cubic4 1 ULP):** доказано отличие промежуточного f32 от оригинала; контрпример смены итогового байта не найден (поиск прерван по таймауту) — исправление безопасно (дословная формула), тест-вектор можно не выделять.
- **Bilinear `Vec4B(Vec4F)`:** оригинал делает `static_cast<uint8_t>` без явного клампа (`.cpp:65`, `StarVector.hpp:338-339`, `StarArray.hpp:129-133`); при значениях чуть выше 255 из-за округления это UB оригинала; порт клампит (`img_byte_trunc` 18465) — принятое безопасное отличие.
- **Cropped при отрицательном окне:** оригинал полагается на предусловие `hpp:12-15` (`scaledCropFits`), порт для nearest клампит в 0, для bilinear `to_u64` даёт wrap; вне предусловия не тестировать.
- **Производительность:** `.clone()` на каждый пиксель в 18512/18596 (и 18566) — кандидат на отдельную оптимизацию (не parity, не смешивать с E199).
- **Open question к ORC:** включать ли правку R5 и удаление лишних `.clone()` в тот же коммит E199 или отдельным коммитом (AGENTS.md: одна логическая часть = один коммит + одна wiki-страница).
