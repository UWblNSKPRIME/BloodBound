# E217a / M19q — Lua <-> Blood converters and the LuaEntityContext surface

Status: **implemented, awaiting independent verification** (ORC integration r1 2026-12-30). Draft by BLOO-6 (`E217-T1--midori-imp-e217--r1.md`), comment-cleaned by BLOO-20 (`E217-T1--midori-comments--r1.md`), draft-verified ACCEPT by BLOO-19 (`E217-T1--midori-ver-drafts--r2.md`). Report: `coord/reports/E217-T1--orc-impl--r1.md`.

Originals: `core/StarLua.hpp` (38-47, 753-1099, 1490-1534, 1620-1625, 1910-1979, 2052-2099, 2150-2194), `core/StarLua.cpp` (8-61, 137-207, 768-799, 1351-1579), `core/StarLuaConverters.hpp` (15-283), `core/StarLuaConverters.cpp` (6-59), `game/scripting/StarLuaEntityContext.hpp` (1-31), `game/scripting/StarLuaEntityContext.cpp` (22-970), `core/StarColor.cpp` (221-231), `core/StarRect.hpp` (344-348), `game/StarGameTypes.hpp` (134).

Wave split: E217a (this wave: converters + `LuaEntityContext` surface, prefix `luab_`), E217b `luac_`, E217c `luae_`, E217d `lroot_`, E217e `lworld_`, E217f `lgame_`, E217g `lua53b_`.

## Line map (`main.blood`, 121 869 lines)

| Part | Code | Tests |
|---|---|---|
| `luab_*` / `LuabVal` model, table and VM-key ops, scalar converters, fixed/variant/color/callbacks/userdata, JSON converters + jcont, `LuaEntityContext` descriptor table + dispatch | `119339-121224` | 8 blocks `121230-121869` |

## Semantics covered

- **Value model** (`StarLua.hpp:38-47`): tagged `LuabVal`, tags 0..8 (nil, bool, int, float, string, table, function, thread, userdata); host equality by tag + payload (`luab_val_eq`, detached content tables fall back to structural equality); VM key equality with integral-float normalization and nil/NaN key errors.
- **Scalar converters** (`StarLua.hpp:753-911, 1952-1959`): `luaMaybeTo<bool/int/double/String>` rules, `fmt::to_string` number formatting (Dragonbox digits, fixed for exponent -4..15), null-terminated string truncation, `Maybe<Maybe<T>>` shape, `luaTo<T>` error template `Error converting LuaValue to type '<T>'`.
- **Composite converters** (`StarLuaConverters.hpp:33-260`): pair, Vector<T,N>, Matrix3, Rect<T> (null rect <-> nil), Polygon<T> (1-based keys, LuaInt keys), Line<T,N>, Variant/MVariant first-success order.
- **Color** (`StarColor.cpp:221-231`): encode snaps byte-close channels and omits opaque alpha; decode 1..3 channels with alpha default 1; parse `#hex` or named color.
- **Callbacks and userdata**: `LuaCallbacks` encode as a table of wrapped functions; reverse conversion always fails (`StarLuaConverters.cpp:50-59`); userdata handles by owner/slot.
- **JSON** (`StarLua.cpp:137-207, 1351-1373`): type hint 1 array / 2 object, `__nils` markers, `__newindex` maintenance, integer key sorting, u32 key narrowing, list mode when hint 1 or max==count.
- **jcont ops** (`StarLua.cpp:1473-1563`): `jarray`/`jobject`/`jremove`/`jsize`/`jresize`.
- **Entity surface** (`StarLuaEntityContext.cpp:22-970`): 96-method descriptor table (`luab_entity_methods`), argument/return kinds, `callerConnection` -> `originConnection` or 0, wrapper-local error texts (`Entity $id does not exist`, `Unknown tool hand $hand`, `No interact permissions.`, `Entity not in world`), host seam `LuabHostReply`.

## Injected / deferred / divergences

- **Injected**: `LuabHostReply` — live entity/world reads and writes go through the host seam; no live Lua VM, world or entity objects.
- **Deferred**: live Lua 5.3 bridge (`E217g`), `LuaContext` paths/callbacks/methods/userdata registration (E217b), `LuaEngine` threads (E217c), Root/`sb`/`http` (E217d), World (E217e), Player/Item/ToolUser/StatusController/Movement and `StarLuaGameConverters` return kinds 27 `Drawable` and 28 `PhysicsMovingCollision` (E217f); payload ABI of the conversion error; JSON keys 0 and > 262144 guarded.
- **Divergences**: detached content tables compare structurally; error payload type name injected by caller rather than `typeid(T).name()`.

## Tests

8 blocks `bloodbound.E217a ...`: scalar converters; string formatting and nul; geometry converters; variant color callbacks; json decode encode; json containers jcont; entity context surface; entity dispatch conversion.

## Gates (ORC, 2026-12-30, r1)

| Gate | Result |
|---|---|
| `blood check main.blood` | `ok: check` |
| Targeted `-k 'bloodbound.E217a'` | 8/8 passed |
| Full `blood test --engine native main.blood` | 525/525 passed |
| `blood lint main.blood` | 0 `: error lint`, 33 207 warnings (exit 1 from warnings) |
| `blood build --release --opt 2 -o bloodbound.exe` | ok, SHA256 `7393ec9e1d9cea36af5b3ef6bac4a2dd94c3968e12fc35368ac5ad1eca338c5c` (unchanged — DCE) |
| `./bloodbound.exe --workshop D:/Steam/steamapps/workshop/content/211820` | exit 0, `OK 102 sources`, `Loaded /interface/title/starbound.png` |

Snapshot: `main.blood` 121 869 lines, SHA256 `e732532cdcaa29ae6a2890b093e4e6b6a97ed9636a5d15fb004f30d764bb3a91`. Append-only: 211 new top-level names, 0 collisions with `main.blood`.

## Verification

- Draft verification: `coord/reports/E217-T1--midori-ver-drafts--r2.md` (ACCEPT, 0 blockers; independent vector test passes).
- Independent wave verification: pending.
