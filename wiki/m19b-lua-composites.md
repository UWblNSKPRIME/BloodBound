# M19b — Lua composite converters (pair/Vector/Matrix3/Polygon/Line/Variant)

Source: StarLuaConverters.hpp (pair :33-57, Vector<N> :60-78, Matrix3 :82-101, Rect :104-130 — done M19, Polygon :133-143, Line :146-165, Variant checkTypeTo :170-215, MVariant :218+).

Blood model unchanged (LuaVal struct tags, 1-based table Vec). New:

- `lua_table_at(v, i1)`: 1-based element or None (non-table/OOR) — mirrors table->get(n) Maybe semantics.
- `lua_vec2_to`/`lua_vec3_to`: Vector from() array table of floats. Vec2/Vec3 to() already existed (M19 lua_vec2/lua_vec3, all-or-nothing).
- `lua_mat3_from(m)`: table of 3 row Vec3 tables. `lua_mat3_to`: 3 row vec3 conversions, all required.
- `lua_poly_from(p)`: array table of vertex vec2 tables. `lua_poly_to`: every element must convert to vec2 else None (VertexList all-or-nothing).
- `lua_line_from(l)`: {vec2(min), vec2(max)} table. `lua_line_to`: both required.
- `lua_pair2_from/to`: pair<T1,T2> as {1,2}; to() needs both elements present (values themselves unchecked — generic pair over LuaVal here).
- `lua_try_vec(v)`: Variant-ordered try (Vec2 first, then Vec3) returning tag 1/2/0 — demonstrates checkTypeTo first-success order; full typed Variant chain needs per-call-site converter sets in Blood (no generics), documented.
- `lua_maybe_to/from`: Maybe<T> rule nil<->empty (StarLua.hpp:952-979 area, rechecked here): nil -> None, anything else Some; from None -> nil.

Deferred: LuaNullTermWrapper (engine null-terminate enforcer — no engine), userdata/thread/function tags (no runtime), MVariant empty-variant conversions beyond maybe rule.
