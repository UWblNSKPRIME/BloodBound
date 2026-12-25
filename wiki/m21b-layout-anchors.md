# M21b — FlowLayout wrap flag + VerticalLayout anchors

Sources: `OpenStarbound/source/windowing/StarFlowLayout.cpp`, `StarVerticalLayout.cpp` (base `StarLayout` is a trivial Widget subclass).

## FlowLayout
M21 ported only the default (wrap=true, cpp ctor `m_wrap(true)`). `layout_flow_i(..., wrap)` adds the `setWrapping(false)` path: no row breaks, children extend past container width on a single row. Wrap rule unchanged: break when `consumedW + child.w > size.x && consumedW != 0`, new row at `currentOffset.y -= rowHeight + spacing.y`.

## VerticalLayout (full model)
- Anchors: horizontal 0 Left / 1 Right / 2 HMid; vertical 0 Top / 1 Bottom / 2 VMid.
- `contentBoundRect`: min starts (0,0); Right shifts x by `-size.x`, HMid by `-size.x/2`; Top shifts y by `-size.y`, VMid by `-size.y/2`.
- Placement iterates members in REVERSE: fillDown starts at bounds.yMax and stacks downward (first member ends at bottom); fill-up starts at bounds.yMin and stacks downward in the walk (first member ends highest). Per-child x: Left = bounds.xMin, Right = bounds.xMax - w, HMid = `-w/2`.
- Size = (max child w, sum h + (n-1)*spacing) — same as M21 `vertical_size`.

## Deviations (documented)
- f64 pixels instead of Vec2I integers: HMid/VMid halves are exact `/2` (cpp integer division truncates toward zero for odd sizes).
- The cpp `setPosition(target - relativeBoundRect().min())` two-step (reset to 0,0 then offset) collapses to the direct target here, since our positions are already container-relative.
- `disableScissoring` in the ctor is a rendering flag — not modeled.

## Tests
Wrapped vector (M21 cpp vector) vs flat (wrap=false: third child at x=70); content-min for all anchor combos; fillDown Left/Top positions (-35/-20); fill-up reverse order; Right/HMid x placement.
