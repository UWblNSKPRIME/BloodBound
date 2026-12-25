# M12b — Matrix3: in-place операции, orthogonalize, скалярные операции

Источник: core/StarMatrix3.hpp. Закрывает хвост M12 («Matrix3 rotate» из wiki/m08-geometry.md / m12-render-math.md).

## Что портировано
- `mat3_rotated(m, angle, pivot)`, `mat3_translated(m, point)`, `mat3_scaled_pt(m, sx, sy, pivot)`, `mat3_scaled_uniform(m, s, pivot)` — :287-304: this = Op * this (глобальные координаты). В проекте Mat3 — Copy-значение, поэтому операции возвращают новую матрицу.
- `mat3_orthogonalize(m)` — :265-278: Gram-Schmidt по строкам 0→1→2 (normalize, вычитание проекции на предыдущую нормализованную строку, normalize).
- `mat3_trace(m) -> V3{m00, m11, m22}` — :61.
- `mat3_eq`, `mat3_scalar_mul`, `mat3_scalar_div`, `mat3_neg` — :83-95.

## Тесты
`M12b mat3 ops`: rotate/translate/scale на identity (точки (1,0)->(0,1) при π/2 с допуском, точные значения для translate/scale), trace translation == (1,1,1), равенство/неравенство, neg == mul(-1), div/mul круговую проверку, orthogonalize диагональной (2,1,1) -> identity и перекошенной -> строки ортогональны и единичны.

## Границы
- Как в оригинале: orthogonalize на нулевой строке даёт нулевую строку (normalize без защиты от нуля в Vector — здесь returns input при mag==0, задокументировано).
- f64 Mat3 (оригинал templated; тесты M12 — на f64).
