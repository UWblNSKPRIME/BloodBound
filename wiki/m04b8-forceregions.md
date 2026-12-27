# E205/M04b8 — ForceRegions (PhysicsForceRegion)

Originals read: `game/StarForceRegions.hpp` (1-92, full), `game/StarForceRegions.cpp` (1-199, full; PCF 7-52, Directional 54-96, Radial 98-140, Gradient 142-185, `jsonToPhysicsForceRegion` 187-197), `core/StarJson.cpp` (`opt` 264-268/526-531, `optFloat` 276-280/540-545, `contains` 327-332, `get(index)` 334-338, `get(key)` 426-430, `getFloat` 436-438, `toDouble/toFloat` 181-192, `ptr` 1016-1024, `typeName`), `core/StarJsonExtra.cpp` (`jsonToVec2D` 23-28, `jsonToVec2F` 30-35, `jsonToRectD` 135-152, `jsonToRectF` 158-160, `jsonToPolyF` 247-254, `jsonToLine2F` 273-275, `jsonToStringSet` 310-315), `core/StarJsonExtra.hpp` (`fixInsideOutPoly` 375-382), `core/StarPoly.hpp` (Rect ctor 236-239, `translate` 363-366, `operator==` 422-424, `boundBox` 492-497), `core/StarLine.hpp` (Line2 ctor 35-36, `translate`), `core/StarRect.hpp` (`withCenter` 315-318), `core/StarDataStream.hpp` (enum 204-215, `writeContainer/readContainer` 329-344), `core/StarDataStreamExtra.hpp` (Vector/Box/Line/Set/Polygon/Variant 131-260, 338-345), `core/StarVariant.hpp` (`VariantTypeIndex` 15), `core/StarSet.hpp` (`hasIntersection` 222), `core/StarMaybe.hpp` (`operator==`).

Block marker in `main.blood`: `// ===== E205/M04b8: ForceRegions` at line 58225; types 58234-58238, defaults 58240-58260, PhysicsCategoryFilter helpers 58261-58288, JSON helpers 58289-58443, `pfr_*_from_json` 58444-58570, boundBox/translate 58571-58625, equality 58626-58670, DataStream 58671-58874, test helper `pfr_j` 58875, test `bloodbound.E205 forceregions` 58877-59214.

## Types (all private, value-style)

- `PfrPcf { kind: u32, categories: StrSet }` — `PhysicsCategoryFilter` (hpp:9-23): `kind` is the raw `Type` enum value (`0` Whitelist, `1` Blacklist, default `Blacklist, {}`); `categories` is `StringSet` modelled by `StrSet` (insertion order, no duplicates; upstream hash order is unspecified). Checking is done with `kind == 0` → Whitelist else Blacklist, so any raw enum value read from a stream behaves as non-Whitelist, like the upstream `type == Whitelist` test.
- `PfrDir { shape: PolyD, x_target_velocity: Option<f32>, y_target_velocity: Option<f32>, control_force: f32, category_filter: PfrPcf }` — `DirectionalForceRegion` (hpp:30-47). Field is named `shape` because `region` is a Blood keyword; it models `PolyF region`.
- `PfrRad { center_x: f32, center_y: f32, outer_radius: f32, inner_radius: f32, target_radial_velocity: f32, control_force: f32, category_filter: PfrPcf }` — `RadialForceRegion` (hpp:49-66).
- `PfrGrad { shape: PolyD, gradient: Line2, base_target_velocity: f32, base_control_force: f32, category_filter: PfrPcf }` — `GradientForceRegion` (hpp:68-85).
- `PfrVar { kind: i64, dir: PfrDir, rad: PfrRad, grad: PfrGrad }` — `typedef Variant<DirectionalForceRegion, RadialForceRegion, GradientForceRegion> PhysicsForceRegion` (hpp:88, type tags 0/1/2). All three payloads are always stored (default-initialized for inactive ones); `pfr_eq`, `pfr_bound_box`, `pfr_translate` and the DataStream codec look only at the active `kind`.

**f32 storage convention.** Upstream geometry is `Vec2F`/`PolyF`/`Line2F`/`RectF` (float) while Blood reuses the f64 `V2`/`PolyD`/`Line2`/`RectD`. Values are stored widened into f64, but every point where the original computes in float rounds through f32 first: JSON parse (`jsonToVec2F`, `PolyF(RectF)`), `translate`, radial `boundBox`, and DataStream write. Comparisons are exact on the f32-widened values, matching upstream float `operator==`.

## Functions — PhysicsCategoryFilter

| Upstream | Blood | Notes |
|---|---|---|
| `whitelist/blacklist` (cpp:7-13) | `pfr_pcf_whitelist(categories)`, `pfr_pcf_blacklist(categories)` | kind 0 / 1. |
| default ctor (hpp:15) | `pfr_pcf_default()` | `kind: 1u32`, empty set. |
| `check(other)` (cpp:18-24) | `pfr_pcf_check(f, other) -> bool` | intersection of exact case-sensitive strings; Whitelist → has intersection, else → !has intersection. Empty whitelist matches nothing; empty blacklist matches everything. |
| `operator==` (cpp:26-28) | `pfr_pcf_eq(a, b) -> bool` | `tie(type, categories)`: kind equal and set-equality (order-insensitive, `pfr_strset_eq`/set size + containment). |
| — | `pfr_pcf_has_intersection(a, b) -> bool` | helper mirroring `SetMixin::hasIntersection` (StarSet.hpp:222). |

## Functions — JSON conversion (StarForceRegions.cpp + StarJsonExtra)

| Upstream | Blood | Notes |
|---|---|---|
| `json.opt(key)` (StarJson.cpp:526-531) | `pfr_opt(cfg, key) -> (Value, str)` | non-object → `Cannot call get with key on Json type <t>, must be Object type`; missing or null value → `(Null, "")` (absent marker); else the value. |
| `json.optFloat(key)` (cpp:540-545) | `pfr_opt_f32(cfg, key) -> (Option<f32>, str)` | absent/null → `None`; present → `liq_to_f32` (`toFloat = (float)toDouble()`, so ints are accepted and errors keep the "double" wording). |
| `json.contains(key)` (cpp:327-332) | `pfr_contains(cfg, key) -> (bool, str)` | non-object → `contains() called on improper json type`; else key presence (null value counts as present). |
| `jsonToVec2D` (cpp:23-28) | `pfr_vec2d(v) -> (V2, str)` | size exactly 2, elements `getDouble`; else `Json not an array of size 2 in jsonToVec2D`. Used for `rectRegion` size-2 inner positions only. |
| `jsonToRectD`/`jsonToRectF` (cpp:135-160) | `pfr_rectd(v) -> (RectD, str)` | non-array → `Json not an array in jsonToRectD`; size != 4 && != 2 → `Json not an array of proper size in jsonToRectD`; size 4 → `RectD(x0,y0,x1,y1)` as mn/mx with **no reorder**; size 2 → two `jsonToVec2D` corners (mn, mx), inner errors wrapped as `Inner position not well formed in jsonToRectD: <inner>`. |
| `jsonToPolyF` (cpp:247-254) | `pfr_poly_from_json(v) -> (PolyD, str)` | strict: `iterateArray` (`Improper conversion to JsonArray from <t>`), each vertex `spt_vec2f` (`Json not an array of size 2 in jsonToVec2F`, then `toDouble`), widened f32→f64, then `fix_inside_out_poly` (existing helper: len > 2 and cross > 0 → reversed). |
| `PolyF(RectF)` (StarPoly.hpp:236-239) | `pfr_poly_from_rect(rd) -> PolyD` | vertices `(min), (max.x,min.y), (max), (min.x,max.y)`, rect coordinates rounded through f32, no inside-out fix. |
| `Json::get(index)` (StarJson.cpp:334-338, 1016-1024) | `pfr_index_get(v, i) -> (Value, str)` | non-array → `Cannot call get with index on Json type <t>, must be Array type`; out of range → `Json::get(<i>) out of range`. |
| `jsonToLine2F` (cpp:273-275) | `pfr_line2f_from_json(v) -> (Line2, str)` | `v.get(0)` → `jsonToVec2F` → `v.get(1)` → `jsonToVec2F` in that order; `Line2(min=a, max=b)` keeps the given orientation; extra elements ignored. |
| `jsonToStringSet` (cpp:310-315) | `pfr_stringset_from_json(v) -> (StrSet, str)` | `iterateArray`, each `toString()`, deduplicated into `StrSet` (insertion order). |
| `jsonToPhysicsCategoryFilter` (cpp:42-52) | `pfr_pcf_from_json(cfg) -> (PfrPcf, str)` | `opt("categoryWhitelist")` then `opt("categoryBlacklist")`; both non-null → `Cannot specify both a physics category whitelist and blacklist`; whitelist → `pfr_pcf_whitelist`; blacklist → `pfr_pcf_blacklist`; else default. Null values count as absent (so whitelist + `categoryBlacklist: null` is valid). Non-object config fails on the first `opt`. |
| region part (cpp:56-59, 144-147) | `pfr_region_from_json(cfg) -> (PolyD, str)` | `contains("polyRegion")` → `get("polyRegion")` → `pfr_poly_from_json`; else `get("rectRegion")` → `pfr_rectd` → `pfr_poly_from_rect`. `polyRegion` wins even when its value is null (→ `Improper conversion to JsonArray from null`); neither key → `No such key in Json::get("rectRegion")`. |
| `DirectionalForceRegion::fromJson` (cpp:54-65) | `pfr_dir_from_json(cfg) -> (PfrDir, str)` | read order: region → `optFloat("xTargetVelocity")` → `optFloat("yTargetVelocity")` → required `getFloat("controlForce")` (`liq_key_f32_req`) → category filter. |
| `RadialForceRegion::fromJson` (cpp:98-107) | `pfr_rad_from_json(cfg) -> (PfrRad, str)` | `center = opt("center").apply(jsonToVec2F).value()`: missing/null → `(0,0)` without error, present must be a size-2 array (`spt_vec2f`; non-array also gives the size-2 text); then required `outerRadius`, `innerRadius`, `targetRadialVelocity`, `controlForce` (in that order) → category filter. No radius validation (negative outer radius, inner > outer accepted). |
| `GradientForceRegion::fromJson` (cpp:142-153) | `pfr_grad_from_json(cfg) -> (PfrGrad, str)` | read order: region → required `get("gradient")` → `pfr_line2f_from_json` → required `baseTargetVelocity` → `baseControlForce` → category filter. |
| `jsonToPhysicsForceRegion` (cpp:187-197) | `pfr_from_json(cfg) -> (PfrVar, str)` | `getString("type")` (`liq_key_str_req`), case-insensitive compare via `sv_equals_ignore_case` against `DirectionalForceRegion`/`RadialForceRegion`/`GradientForceRegion`; unknown → `No such physics force region type '<type>'` echoing the original string; fields are not inspected for unknown types. Errors return a default `PfrVar` plus the verbatim text (`""` = ok). |

## Functions — boundBox / translate / equality

| Upstream | Blood | Notes |
|---|---|---|
| `DirectionalForceRegion::boundBox` (cpp:67-69) | `pfr_dir_bound_box(d)` | `poly_bound_box(shape)` (existing helper: rect_null combined with each vertex); empty poly → null rect. |
| `RadialForceRegion::boundBox` (cpp:109-111) | `pfr_rad_bound_box(r)` | `RectF::withCenter(center, Vec2F::filled(outerRadius))` = `Box(center - size/2, center + size/2)` in f32 (side length = outerRadius); negative radius gives min > max, no reorder. |
| `GradientForceRegion::boundBox` (cpp:155-157) | `pfr_grad_bound_box(g)` | `poly_bound_box(shape)`; gradient is not included. |
| — | `pfr_bound_box(v) -> RectD` | dispatch on `kind`; unknown kind → `rect_null()`. |
| `translate` (cpp:71-73, 113-115, 159-162) | `pfr_dir_translate`, `pfr_rad_translate`, `pfr_grad_translate`, `pfr_translate(v, dx, dy)` | Directional: `pfr_poly_translate_f32` (each vertex `(v + d)` in f32); Radial: `center_x/y += d` in f32; Gradient: polygon **and** gradient line move (`pfr_line2_translate_f32`: mn and mx each `+= d` in f32), scalars unchanged. Value semantics: returns a new `PfrVar`; unknown kind returned unchanged. |
| `operator==` (cpp:75-78, 117-120, 164-167) | `pfr_dir_eq`, `pfr_rad_eq`, `pfr_grad_eq`, `pfr_eq(a, b)` | Directional: shape + both Maybe + controlForce + filter; Radial: center + 4 floats + filter; Gradient: shape + gradient line + 2 floats + filter. `Maybe<float>` equality (`pfr_opt_f32_eq`): both absent or both present and equal — `Some(0.0) != None`. `Polygon::operator==` is vertex-list equality, **order-sensitive** (`pfr_poly_eq`); `Line2` equality is mn == and mx == (`pfr_line2_eq`, orientation matters). `pfr_eq` requires same `kind` and equal active payload; unknown kind → false. |

## DataStream layout (big-endian; cpp:30-40, 80-96, 122-140, 169-185)

Writer `pfr_ds_w_variant(data, v)` / reader `pfr_dsr_variant(mr)` (returning `(remaining, Option<PfrVar>)`); per-type writers/readers `pfr_ds_w_dir/rad/grad`, `pfr_dsr_dir/rad/grad`, building blocks `pfr_ds_w_poly`, `pfr_ds_w_vec2f`, `pfr_ds_w_strset`, `pfr_ds_w_pcf`, `pfr_dsr_poly`, `pfr_dsr_vec2f`, `pfr_dsr_strset`, `pfr_dsr_pcf`, `pfr_dsr_line2`; `Maybe<float>` reuses existing `ds_w_maybe_f32b`/`dsr_maybe_f32b` (bool + f32be).

- Variant tag: 1 byte `VariantTypeIndex` (`0` Directional, `1` Radial, `2` Gradient), then the active payload. Unknown tag → reader returns `None` with cursor unchanged (Blood divergence: upstream `makeType` throws).
- `PhysicsCategoryFilter`: `enum Type` as underlying int32 BE (4 bytes, raw value kept on read, unchecked like StarDataStream.hpp:210-215) then `StringSet` = vlq count + each String (vlq byte length + UTF-8 bytes, existing `ds_w_str_vlq`/`dsr_str_vlq`). Default PCF = `00000001 00`; Blacklist{\"player\"} = `00000001 01 06 "player"`.
- Polygon/`PolyF`: container of vertices = vlq vertex count + each vertex as 2 x f32be (no present-bool prefix, unlike `ds_write_poly`).
- Box/Line2F: min Vec2F (2 x f32be) then max Vec2F.
- `Maybe<float>`: `00` absent, `01` + f32be present.
- Field orders: Directional `shape, xTargetVelocity, yTargetVelocity, controlForce, categoryFilter`; Radial `center, outerRadius, innerRadius, targetRadialVelocity, controlForce, categoryFilter`; Gradient `shape, gradient, baseTargetVelocity, baseControlForce, categoryFilter`.
- No version checks or range asserts upstream and none here. StringSet iteration order is insertion order here vs hash order upstream (documented divergence; single-element sets are byte-identical).
- Readers never partially consume on failure: truncated input returns `None` with the input cursor unchanged; `pfr_dsr_pcf` truncation, truncated strset (count > available strings), and unknown tag are all covered.

## Divergences / notes

- `f32` math is emulated through `f32` locals and widened `f64` storage; f32 rounding on JSON parse / translate / radial boundBox / DataStream write matches upstream float behaviour, while all geometric storage stays in the shared `PolyD`/`Line2`/`RectD` types.
- `PfrVar` stores defaults for inactive variants (no tag-checked union); behaviour matches the upstream Variant for every operation implemented here.
- `StrSet` insertion order vs upstream `StringSet` hash order (affected only by multi-category DataStream byte layout).
- `region` field is called `shape` (`region` is a Blood keyword).
- Errors are returned as `(default, text)` tuples instead of exceptions; texts are verbatim from Json/JsonExtra, including `Inner position not well formed in jsonToRectD: <inner>`.

## Deferred

`MovementController::updateForceRegions` force math (StarMovementController.cpp:741-806: per-region target velocity/control force integration, category queries against entity categories), World/physics queries and callers (`PhysicsObject`, `Projectile`, `Vehicle`, `ActiveItem`), Lua bindings (`setForceRegions`, `setItemForceRegions`, `setPhysicsForces`), DataStream versioning/compatibility checks, `outputException` stack traces/prefixes, unknown Variant tag handling (upstream throws; Blood returns `None`).

## Tests

`test "bloodbound.E205 forceregions"` (line 58877-59214, helper `pfr_j` 58875): PCF default/factories/check on defaults, empty & listed sets, empty whitelist/blacklist, case-sensitive `"Player"` vs `"player"`, set-order-insensitive equality, raw kind `7` behaves as non-Whitelist; `pfr_pcf_from_json` default/whitelist/blacklist/dedupe/null-as-absent/both-present (even empty)/whitelist with null blacklist ok/5 error texts/non-object config (`[]`, `null`); directional fromJson rect-to-poly vertex order, absent/null/Some velocities (int and float input), case-insensitive type names, all controlForce/velocity/region error texts, error precedence, `polyRegion` over `rectRegion` incl. null → `Improper conversion to JsonArray from null`, inside-out reversal `[[0,0],[0,10],[10,10],[10,0]]` → `[(10,0),(10,10),(0,10),(0,0)]`, 2-vertex not reversed, poly strictness errors, empty poly → null boundBox; rectRegion `5`/`{}`/size 3/size 5/non-number/order-preserving reversed rect `[10,20,0,0]`/size-2 corners/three wrapped `Inner position not well formed in jsonToRectD: ...` errors; radial default center, `[3,4]` center, null center, three center error texts, four missing-key errors, negative radius accepted, both-categories error, null radius `Improper conversion to double from null`, whitelist filter; gradient full parse, extra gradient elements ignored with orientation kept, 10 gradient/field error texts (missing key, null/object/out-of-range index texts, `Json::get(1) out of range`, non-array/bad vertex texts, missing base fields, field order); dispatch unknown type echo, `{}`, int/null type, non-object, `RADIALFORCEREGION`, lowercase `gradientforceregion`; boundBox directional poly, radial center(10,20) r=8 → (6,16)-(14,24), negative radius (2,2)-(-2,-2), gradient ignores gradient line; translate directional (vertices move, velocities/force kept), radial center only, gradient region+line move with scalars kept, value semantics, unknown kind passthrough (null boundBox, `kind 9`, empty bytes, `pfr_eq` false); equality: reflexive, re-parsed copy, cross-kind false, `Some(0.0)` vs `None` false, controlForce diff, clockwise vs ccw vertex list order-sensitive, filter presence/set differences, whitelist order-insensitive equal, radial diff/identical, gradient reversed-line false, baseControlForce/baseTargetVelocity diffs; DataStream: PCF byte vectors for default/blacklist/whitelist/raw kind 7 + roundtrip, Maybe `00` / `013fc00000` + roundtrip, directional variant 45-byte hex layout (tag, poly vlq, Maybe x2, f32 force, PCF) + roundtrip + position 45, radial 30-byte layout (tag, center, radii, velocity, force, PCF) + roundtrip, gradient 63-byte layout + roundtrip, directional with both velocities present 53 bytes + roundtrip, `pfr_dsr_poly` and `pfr_dsr_line2` roundtrips, truncated variant (cursor stays 0), truncated PCF, unknown tag 9 → None, truncated strset (count 2, one string) → None.

Gate: 268/268 native, check ok, lint 0 errors, release build ok; dead-name audit: all 71 new `pfr_*`/`Pfr*` names referenced at least twice.
