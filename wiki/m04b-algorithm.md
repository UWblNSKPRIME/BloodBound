# M04b — StarAlgorithm subset

Оригинал: `OpenStarbound/source/core/StarAlgorithm.hpp` (656 строк). Карта символов — REA-саб-агент (инвентаризация с цитатами файл+строка).

## Перенесено (конкретные специализации f64/i64)
- identity :20-25; sum :281-284 и product :286-289 через fold1 :85-102.
- Квирк оригинала сохранён: product([]) == 0 (fold1 default value_type{}), не 1.
- containersEqual :333-339; sorted :211-216 (копия + std::less, дубликаты сохраняются); reverseCopy :270-274.
- Min/max/clamp здесь нет — они в StarMathCommon (M01 уже перенесён).

## Решения и отклонения
- i64 sum/product: в C++ переполнение signed — UB; здесь @overflow(wrap) (явное документированное расхождение, тесты overflow не покрывают).
- f64 sortedCopy: порядок NaN в оригинале не определён; тесты NaN исключают.
- Баг оригинала НЕ воспроизводим: comparator stableSorted вызывает обычный sort :204-209 (теряет стабильность) — перенесён только no-comparator sorted.

## Отложено
- Функции-как-значения: compose/swallow/construct/nothing, generic fold/filter/transform/zipWith/sortByComputedValue.
- Итераторные адаптеры (FunctionOutput/InputIterator, ReverseWrapper), FinallyGuard (нет деструкторов в Blood), take (move-семантика).
- Метпрограммирование :485-655 (IndexSequence, tuple/variadic helpers, FunctionTraits).
- intersect/mapsEqual/mapMerge — до решения по типам dict/set в Blood.