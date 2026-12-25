# M21c FlowLayout alignment modes (E50)

Source check: windowing/StarFlowLayout.hpp (23 lines) +
StarFlowLayout.cpp (37 lines). The original FlowLayout has NO
alignment modes: rows are flush-left, children top-aligned in the
row (setPosition({consumedWidth, currentOffset.y - child.h})),
optionally wrapping (m_wrap default true) with spacing. The M21
deferred note "FlowLayout alignment modes" does not exist in the
original — closed honestly here as a documented extension.

## Ported
- layout_flow_aligned(sizes, cont, spacing, wrap, h_mode, v_mode)
  over layout_flow_i (M21b, byte-identical row breaking):
  h_mode 0 left (original) / 1 center / 2 right per row (shift from
  the row's consumed width incl. trailing spacing quirk of the base
  pass), v_mode 0 top (original) / 1 center / 2 bottom within the
  row height, y-up coordinates so center/bottom move children DOWN.
- h_mode=0,v_mode=0 returns layout_flow_i positions exactly (test).

## Deferred (unchanged)
All rendering/input/Lua GuiReader.
