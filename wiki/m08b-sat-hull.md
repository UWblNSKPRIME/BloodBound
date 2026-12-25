# M08b — SAT intersection, directional SAT, convexHull, containsEpsilon

Источник: core/StarPoly.hpp и core/StarRect.hpp (см. ниже). Закрывает отложенные хвосты M08 («SAT/directionalSat, convexHull, containsEpsilon» из wiki/m08-geometry.md).

## Что портировано
- `poly_sat_intersection(a, b) -> SatHit{intersects, overlap}` — StarPoly.hpp:545-606. По каждой нормали стороны (rot90, normalized; у первого полигона ось инвертируется): overlap = projHigh(b) - projLow(a); минимальный выигрывает; intersects = overlap > 0; overlap = sepDir * overlap.
- `poly_directional_sat(a, b, dir, choose_sign)` — :608-697. Разделение только вдоль заданного направления: при overlap <= 0 обновляет минимум, иначе projOverlap = overlap / dot(dir, axis); без chooseSign берётся только projOverlap >= 0, с chooseSign — наименьший |projOverlap| со знаком proj/abs.
- `poly_convex_hull(points)` — :162-189, monotone chain: сортировка лексикографически, cross <= 0 выбрасывает коллинеарные точки с обеих цепочек, хвосты обрезаются. Пустой вход -> пустой полигон.
- `rect_contains_epsilon_pt/box(r, p/b, eps)` — StarRect.hpp:775-788: точка внутри И не nearEqual ни к одной границе (mc_near_equal_f64 из M01b, eps по умолчанию 2 в оригинале).

Тип данных — существующие f64 PolyD/V2 (оригинальные тесты на PolyF); тестовые значения подобраны точными в f64.

## Тесты
`M08b sat hull containsEpsilon`: пересекающиеся квадраты (overlap.x = ±0.5, y = 0), непересекающиеся (intersects=false), направленный SAT вверх с chooseSign=false (overlap.y = 3.5) и true (-0.5 — кратчайший по модулю), hull квадрата с лишними точками на рёбрах/внутри (4 вершины, площадь ±4), containsEpsilon: центр true, на границах/вне false.

## Границы
- Как в оригинале: нормали только по существующим сторонам (нулевые стороны пропускаются), пустой полигон даёт overlap = max (intersects=true при пустом sepDir=0 — поведение оригинала сохранено).
