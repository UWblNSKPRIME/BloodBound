# M22g — NetElement interpolation for DynamicGroup

Источник: core/StarNetElementFloatFields.hpp (NetElementFloating — интерполируемое семейство), core/StarNetElementBasicFields.hpp (семейство с задержкой без интерполяции — значения не сглаживаются, только откладываются), core/StarNetElementDynamicGroup.hpp:139-158,251-325.

## Что портировано
- NegI{enabled, extrap, points, linear} — машина точек данных float-семейства поверх нашего скалярного NetElD (f64): enable сидит {0, current} (:104-110), disable берёт последнее ожидающее значение (:113-118), tick вычитает dt, срезает голову при size>2 && points[1].time<=0 и представляет interpolate() (:121-131).
- negi_apply_delta повторяет readNetDelta float-семейства: время назад -> clear, иначе append {interpolationTime, v} (:167-181).
- negi_blank: тот же приём, что float blankNetDelta — последняя точка переносится на новое время (append или замена при откате) (:184-196).
- negi_interp_of: inverseLinearInterpolateUpper(0) + getBound2 Extrapolate (:217-245): линейная ветка с stepDist=max(dist,1) и clamp offset в [0, 1+extrap/stepDist]; шаговая ветка (без интерполятора) при offset<1 берёт левую точку.
- Группа (DynGroupI{g, interp, received}): enable/disable/tick fan-out по элементам (:139-158); readDelta: коды >1 помечают id полученным, после цикла enabled-и-не-полученные получают blankNetDelta(interpolationTime), received очищается (:287-294); blankNetDelta группы — fan-out всем при включённой интерполяции (:299-304); readyElement: новый элемент сидируется текущим состоянием группы (:319-325).

## Границы (документировано)
- Наше значение элемента одно (NetElD f64): хранимый value = последнее принятое, presented = interpolate() точек; tick/disable/blank записывают presented обратно в value — в оригинале это m_value.
- Delayed-семейство BasicField (pending без сглаживания) не моделируется рядом: у группы один режим enabled/disabled, как в оригинале на уровне группы.
- В negi_read_delta сначала вызывается M22e neg_read_delta (строгий разбор/ошибки), затем поток перечитывается для интерполяции — повторный проход.

## Тесты
M22g dynamic group interpolation: enable сидит точку; apply c t=0.5, tick 0.25 -> 150, tick ещё 0.25 -> 200; откат времени очищает точки; disable берёт последнее; blank append; шаговая ветка до/после offset 1; группа: delta обновления (с версии 1) после enable даёт stored 4000 при presented 3000, tick 0.25 -> 3500, disable -> 4000; blank_group добавляет точку.

## Проверка
blood test 92/92, blood check ok, release build ok.
