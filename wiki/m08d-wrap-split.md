# M08d — wrap-split прямоугольников по границе мира

Источник: game/StarTileSectorArray.hpp:472-498 (TileSectorArray::splitRect). Закрывает хвост M08 «wrap splitting» (wiki/m08-geometry.md). Вспомогательное: WorldGeometry::crossesWrap (base/StarWorldGeometry.hpp:42,187), pmod<int> уже портирован в M01 как pmod_i64.

## Что портировано
- wg_split_rect_i(world_w, RectI) -> Vec<RectISplit{rect,x_offset}>: rect шириной >= world_w -> один rect (0..world_w, offset 0) (:478-479); пустой -> [] (:481-482); xMin=pmod(xMin,w), xOffset=xMin0-xMin (:485-486); пересекает границу (xMin<w && xMax>w) -> две части [xMin,w) offset=xOffset и [0,xMax-w) offset=xOffset+w (:490-494); иначе одна часть (:496). Оригинал ассертит x в [-w, 2w] (TODO :474) — здесь pmod работает для любого x, внутри диапазона результат идентичен.
- wg_split_rect(g: WorldGeom, RectD) — f64-аналог; при g.w==0 (евклидов мир) — один неперерезанный rect, offset 0.

## Тесты
M08d wrap split rect: i64 — пересечение границы 8190..8194 при w=8192 -> 2 части (8190..8192 off 0; 0..2 off 8192); отрицательный старт -2..2 -> (8190..8192 off -8192; 0..2 off 0); внутри — 1 часть off 0; целиком за границей 8193..8195 -> 1 часть 1..3 off 8192; шире мира -> (0..8192, off 0); пустой -> []. f64: тот же сплит через wg_split_rect; евклид (w=0) без сплита; wg_crosses_wrap согласован.
