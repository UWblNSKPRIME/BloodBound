# M04a — Maybe (StarMaybe subset)

Оригинал: `OpenStarbound/source/core/StarMaybe.hpp` (401 строка).
Blood даёт `?T` (Option) нативно; слой m04a фиксирует имена/семантику оригинала для f64/i64/str.

## Перенесено
- Конструкторы none/some (:19-22), isValid/isNothing (:55-56), operator bool -> is_some проверки.
- value(def) :76-77 -> maybe_value_or_*; orMaybe :79-80 (первый валидный); operator==/~= :68-70 (None==None).
- get() :72-74 в оригинале бросает InvalidMaybeAccessException на Nothing; здесь безопасный maybe_get_f64 с явным default (panic-семантика не воспроизводится молча).
- take/put/set/reset (:82-96) — мутабельные операции над Maybe-записью; в Blood-value-стиле заменены чистыми функциями, отложены как прямые аналоги при появлении мутабельных полей.

## Отложено
- Move/конвертирующие конструкторы, exec/apply/sequence (функторы), hash<Maybe>, operator<, ostream<<.

## Использование
lerpWithLimit (StarInterpolation :38-43) переписан через настоящий Maybe: .Some(l) и |f1-f0|>l (строго) -> f1.

Примечание: read-borrow параметры str требуют `.clone()` при помещении в owned-результат (Blood-ownership, не расхождение с оригиналом).
