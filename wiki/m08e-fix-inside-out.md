# M08e — fixInsideOutPoly

Источник: core/StarJsonExtra.hpp:376-383; вызовы в jsonToPolyD/F/I (StarJsonExtra.cpp:244/253/262). Закрывает недоделку M14d («fixInsideOutPoly не портирован»).

## Что портировано
- fix_inside_out_poly(p: PolyD): если вершин > 2 и (side(1).diff() ^ side(0).diff()) > 0 — развернуть порядок вершин. side(i) — Line(v[i], v[i+1]) с wrap на последней; diff() = вторая минус первая (StarLine.hpp:34-56); кросс Vec2 = a.x*b.y - a.y*b.x (StarVector.hpp:917-919). Решение принимается только по первому углу: CCW сохраняется, CW разворачивается.
- poly_reverse: разворот списка вершин (std::reverse).
- Подключено в ap_json_to_poly (M14d): полигоны из JSON теперь нормализуются как в оригинале (jsonToPoly*).

## Границы
- Работает поверх f64 PolyD (наш внутренний тип M08); оригинальные PolyF/PolyI не моделируются отдельно — их jsonTo* идут тем же путём fixInsideOut.

## Тесты
M08e fix inside out poly: CCW-трек оставлен как есть, CW-трек развёрнут ([(1,0),(0,1),(0,0)]), 2 вершины не трогаются, интеграция через ap_from_json с collisionPoly в CW-порядке.

## Проверка
blood test 96/96, blood check ok, release build ok.
