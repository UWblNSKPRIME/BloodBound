# M21 — headless layout math

Source: StarFlowLayout.cpp:7-27 (wrap when consumedW+child.w>size.x && consumedW!=0, row start (0,size.y), rowHeight=max), StarVerticalLayout.cpp:11-46,85-99 (size=(max w, sum h+(n-1)spacing), top-down positions), StarListWidget.cpp:105-124 (rows=ceil(n/cols), row=rows-i/cols-1, !fillDown adds spacing.y quirk reproduced), StarItemGridWidget.cpp:134-144 (Y-up row/col spacing formula), StarProgressWidget.cpp:27-50 (maxLevel>0 ? level/max : 1), StarPane.cpp anchors (BottomLeft offset, TopRight win-pane+off, Center (win-pane)/2+off). Widget relativeBound=withSize(pos,size), screenPosition=parent+child recursive sum. Deferred: all rendering/input/Lua GuiReader, FlowLayout alignment modes.

FlowLayout alignment: original StarFlowLayout has no alignment modes (verified, 37-line cpp); layout_flow_aligned extension ported in M21c (wiki/m21c-flow-alignment.md). Rendering/input/Lua GuiReader remain deferred.
