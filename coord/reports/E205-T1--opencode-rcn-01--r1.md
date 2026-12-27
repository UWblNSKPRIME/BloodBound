# E205/M04b8 — ForceRegions read-only recon report

- Scope: read-only contract recon of OpenStarbound `StarForceRegions` plus its immediate helpers/consumers. No source or `main.blood` changes were made.
- Path convention: all `game/`, `core/`, `base/` paths are relative to `D:\Projects\BloodStarBound\OpenStarbound\source\`; `main.blood` is `D:\Projects\BloodStarBound\BloodBound\main.blood`.

## 1. Files read and line ranges

- Primary: `game/StarForceRegions.hpp` (1-92, full), `game/StarForceRegions.cpp` (1-199, full).
- JSON: `core/StarJson.cpp` (24-58, 180-299, 320-599, 1004-1048), `core/StarJsonExtra.cpp` (20-49, 130-279, 289-324), `core/StarJsonExtra.hpp` (368-384), `core/StarJson.hpp` (1-376), `core/StarException_windows.cpp` (215-259).
- DataStream: `core/StarDataStream.hpp` (36-275, 320-349), `core/StarDataStream.cpp` (1-139, 255-335), `core/StarDataStreamExtra.hpp` (40-373), `core/StarVlqEncoding.hpp` (1-103).
- Geometry/containers: `core/StarPoly.hpp` (205-304, 360-374, 468-502), `core/StarRect.hpp` (310-351, 720-749), `core/StarLine.hpp` (1-60, 100-134), `core/StarArray.hpp` (100-154), `core/StarVector.hpp` (458-512, 655-704), `core/StarMaybe.hpp` (150-174, 245-295, 350-379), `core/StarVariant.hpp` (1-22, 40-109, 498-540, 644-678), `core/StarSet.hpp` (80-124, 214-235), `core/StarFlatHashSet.hpp` (1-30, 470-494), `core/StarFlatHashTable.hpp` (1-120, 285-424, 455-554), `core/StarString.hpp` (340-384, 492-511), `core/StarString.cpp` (20-59, 740-769), `core/StarHash.hpp` (1-97).
- Consumers/helpers: `base/StarWorldGeometry.cpp` (238-291), `game/StarMovementController.cpp` (28-69, 105-134, 185-254, 408-465, 738-812), `game/StarMovementController.hpp` (selected declarations: 67, 119, 174-178), `game/interfaces/StarPhysicsEntity.hpp` (20-58), `game/interfaces/StarPhysicsEntity.cpp` (1-20), `game/objects/StarPhysicsObject.cpp` (1-100), `game/items/StarActiveItem.cpp` (445-476), `game/StarWorldClient.cpp` (2820-2874), `game/StarWorldServer.cpp` (3076-3130), `game/StarWorldParameters.hpp` (18-54), `game/scripting/StarLuaGameConverters.cpp` (548-577).
- Blood reference points: `main.blood` (18131-18144, 47005-47025, 54382-54405, 57230-57249); style reference `BloodBound/coord/reports/E203-T1--orchestrator-01--r1.md` (1-19).

## 2. Types, fields, defaults, constructors

| Type | Fields in declaration order | Construction/defaults |
|---|---|---|
| `PhysicsCategoryFilter` (`game/StarForceRegions.hpp:9-23`) | `enum Type { Whitelist, Blacklist }` (unscoped; values 0, 1); `Type type`; `StringSet categories` (`hpp:10,21-22`) | Only user ctor: `PhysicsCategoryFilter(Type type = Blacklist, StringSet categories = {})` (`hpp:15`). Default construction => `Blacklist` + empty set. Factories `whitelist(StringSet)` and `blacklist(StringSet)` move the set into the ctor (`cpp:7-16`). |
| `DirectionalForceRegion` (`hpp:30-44`) | `PolyF region`; `Maybe<float> xTargetVelocity`; `Maybe<float> yTargetVelocity`; `float controlForce`; `PhysicsCategoryFilter categoryFilter` (`hpp:39-43`) | Implicit default ctor; no member initializers. `PolyF` empty, `Maybe`s empty, `categoryFilter` default Blacklist/empty, `controlForce` indeterminate until assigned (`hpp:39-43`; `cpp:54-65` assigns all fields). |
| `RadialForceRegion` (`hpp:49-64`) | `Vec2F center`; `float outerRadius`; `float innerRadius`; `float targetRadialVelocity`; `float controlForce`; `PhysicsCategoryFilter categoryFilter` (`hpp:58-63`) | Implicit default ctor; scalar floats indeterminate until assigned (`cpp:98-107`). |
| `GradientForceRegion` (`hpp:69-83`) | `PolyF region`; `Line2F gradient`; `float baseTargetVelocity`; `float baseControlForce`; `PhysicsCategoryFilter categoryFilter` (`hpp:78-82`) | Implicit default ctor; scalar floats indeterminate until assigned (`cpp:142-153`). |
| `PhysicsForceRegion` (`hpp:88`) | Alias `Variant<DirectionalForceRegion, RadialForceRegion, GradientForceRegion>` | Tagged payload indices are 0 = Directional, 1 = Radial, 2 = Gradient (`hpp:88`; variant `doMakeType` index subtraction in `core/StarVariant.hpp:655-662`). `VariantTypeIndex` is `uint8_t`, invalid = 255 (`core/StarVariant.hpp:15-16`). |

- `PhysicsCategoryFilter::Type` is unscoped (`hpp:10`). Its underlying integer type is not pinned in the header; DataStream uses `std::underlying_type<EnumType>::type` (`core/StarDataStream.hpp:204-216`), so wire width for `type` is compiler-defined (commonly 4-byte `int`).
- `StringSet` is `HashSet<String>` (`core/StarString.hpp:364`), i.e. `HashSetMixin<FlatHashSet<String,...>>` (`core/StarSet.hpp:107-108`), with `PLHasher` string hashing (`core/StarString.hpp:499-504`; `core/StarHash.hpp:19-35`).

## 3. Method contracts (exact behavior/formulas)

### PhysicsCategoryFilter

- `whitelist(categories)` / `blacklist(categories)`: construct `(Whitelist, move(categories))` / `(Blacklist, move(categories))` (`game/StarForceRegions.cpp:7-13`).
- `check(otherCategories)` (`cpp:18-24`):
  - `intersection = categories.hasIntersection(otherCategories)`; `hasIntersection` is true iff any element of `otherCategories` is contained in `this.categories` (`core/StarSet.hpp:221-229`).
  - `Whitelist` => return `intersection`; `Blacklist` => return `!intersection`.
  - Consequences: default `(Blacklist, {})` returns `true` for every input; `(Whitelist, {})` returns `false` for every input; membership is case-sensitive (default `std::equal_to<String>`/string hash, `core/StarSet.hpp:107-108`).
- `operator==`: `tie(type, categories) == tie(rhs.type, rhs.categories)` (`cpp:26-28`). `FlatHashSet::operator==` compares `m_table` (`core/StarFlatHashSet.hpp:484-487`), and `FlatHashTable::operator==` compares same-size tables by iterating both in bucket order and elementwise comparing (`core/StarFlatHashTable.hpp:462-479`). Therefore set equality is iteration-order/table-layout sensitive, not merely membership equality.

### DirectionalForceRegion

- `fromJson`: see §4; reads `polyRegion` or `rectRegion`, optionals `xTargetVelocity`/`yTargetVelocity`, required `controlForce`, then category filter (`cpp:54-65`).
- `boundBox()` => `region.boundBox()` (`cpp:67-69`); empty poly gives null rect (`core/StarPoly.hpp:491-497`).
- `translate(pos)` => `region.translate(pos)` (`cpp:71-73`), which adds `pos` to every vertex (`core/StarPoly.hpp:362-366`).
- `operator==`: tie of `(region, xTargetVelocity, yTargetVelocity, controlForce, categoryFilter)` (`cpp:75-78`). `Maybe` equality requires both empty or both set and values equal (`core/StarMaybe.hpp:250-257`); float comparison is `==`.

### RadialForceRegion

- `fromJson`: see §4 (`cpp:98-107`).
- `boundBox()` => `RectF::withCenter(center, Vec2F::filled(outerRadius))` (`cpp:109-111`), where `withCenter(c,size)` returns `(c - size/2, c + size/2)` (`core/StarRect.hpp:315-318`). Thus the box is a **square of side `outerRadius` (half-extent `outerRadius/2`)**, ignoring `innerRadius`; it does not enclose the radius-`outerRadius` circle. Negative/zero `outerRadius` produces a negative/degenerate rect.
- `translate(pos)` => `center += pos` (`cpp:113-115`).
- `operator==`: tie of `(center, outerRadius, innerRadius, targetRadialVelocity, controlForce, categoryFilter)` (`cpp:117-120`).

### GradientForceRegion

- `fromJson`: see §4 (`cpp:142-153`).
- `boundBox()` => `region.boundBox()` (`cpp:155-157`).
- `translate(pos)` => translates **both** `region` and `gradient` (`cpp:159-162`; line translate adds to min/max, `core/StarLine.hpp:108-111`).
- `operator==`: tie of `(region, gradient, baseTargetVelocity, baseControlForce, categoryFilter)` (`cpp:164-167`).

### jsonToPhysicsForceRegion dispatcher

- `type = json.getString("type")` (required) (`cpp:187-188`).
- Compares in order with `equalsIgnoreCase`: `"DirectionalForceRegion"`, `"RadialForceRegion"`, `"GradientForceRegion"` (`cpp:189-194`). `String::equalsIgnoreCase` is ASCII-only lowercasing (A-Z map to a-z; `core/StarString.cpp:28-33,42-46,747-749`); no trimming.
- Else throws `JsonException::format("No such physics force region type '{}'", type)` (`cpp:195-196`).

## 4. JSON loading

### Read order and required/defaulted keys

- `jsonToPhysicsCategoryFilter(json)` (`cpp:42-52`):
  1. `whitelist = json.opt("categoryWhitelist")`, then `blacklist = json.opt("categoryBlacklist")` (`cpp:43-44`). `opt(key)` calls `ptr(key)`, returns empty for missing key or JSON `null`, else the value; non-object receiver throws from `ptr` (`core/StarJson.cpp:526-531,1026-1035`).
  2. If both are set (non-null) throws `JsonException::format("Cannot specify both a physics category whitelist and blacklist")` (`cpp:45-46`).
  3. If whitelist set => `PhysicsCategoryFilter::whitelist(jsonToStringSet(*whitelist))`; else if blacklist set => `blacklist(jsonToStringSet(*blacklist))`; else return default `PhysicsCategoryFilter()` (Blacklist + empty) (`cpp:47-51`).
- `DirectionalForceRegion::fromJson(json)` (`cpp:54-65`):
  1. `json.contains("polyRegion")` (`cpp:56`; non-object receiver => `"contains() called on improper json type"`, `core/StarJson.cpp:327-331`).
  2. If true: `region = jsonToPolyF(json.get("polyRegion"))`; else `region = PolyF(jsonToRectF(json.get("rectRegion")))` (`cpp:56-59`). `polyRegion` wins if both keys exist; a present-but-null `polyRegion` still selects the poly branch and fails conversion.
  3. `xTargetVelocity = json.optFloat("xTargetVelocity")`, then `yTargetVelocity = json.optFloat("yTargetVelocity")` (`cpp:60-61`). Missing/null => empty `Maybe`; present value converted via `toFloat` (`core/StarJson.cpp:540-545`).
  4. `controlForce = json.getFloat("controlForce")` required (`cpp:62`; getter `core/StarJson.cpp:426-430,436-438`, accepts Int or Float via `toDouble`, `181-192`).
  5. `categoryFilter = jsonToPhysicsCategoryFilter(json)` (`cpp:63`).
- `RadialForceRegion::fromJson(json)` (`cpp:98-107`):
  1. `center = json.opt("center").apply(jsonToVec2F).value()` (`cpp:100`). `opt` is empty for missing or null; `apply` runs only when present; `Maybe::value()` default-constructs `Vec2F()` (default arg `T()`, `core/StarMaybe.hpp:56,289-295`), value-initialized via `Array()` => `(0,0)` (`core/StarArray.hpp:113-114`). Present non-null invalid value throws from `jsonToVec2F`.
  2. Required `getFloat`: `outerRadius`, `innerRadius`, `targetRadialVelocity`, `controlForce` in that order (`cpp:101-104`).
  3. `categoryFilter` (`cpp:105`).
- `GradientForceRegion::fromJson(json)` (`cpp:142-153`):
  1. Same `contains("polyRegion")` => `polyRegion` else `rectRegion` branch (`cpp:144-147`).
  2. `gradient = jsonToLine2F(json.get("gradient"))` required (`cpp:148`).
  3. Required `getFloat`: `baseTargetVelocity`, then `baseControlForce` (`cpp:149-150`).
  4. `categoryFilter` (`cpp:151`).
- `jsonToPhysicsForceRegion(json)` reads required `getString("type")` first, dispatches as in §3, then each type's `fromJson` runs in the order above (`cpp:187-197`). Extra/unknown JSON keys are never inspected.

### JSON helper behavior used by these loaders

| Helper | Behavior |
|---|---|
| `jsonToVec2F(v)` (`core/StarJsonExtra.cpp:30-35`) | Requires `v.type()==Array && size()==2`, else exact `"Json not an array of size 2 in jsonToVec2F"`. Elements via `getFloat(0)`, `getFloat(1)` (Int accepted as double; wrong types throw `toDouble` error). |
| `jsonToRectF(v)` (`core/StarJsonExtra.cpp:158-160`) | Wraps `jsonToRectD(v)`: non-array `"Json not an array in jsonToRectD"`; size not 4 and not 2 `"Json not an array of proper size in jsonToRectD"`; size 4 reads doubles 0..3 (`135-143`). Size 2 reads two 2D points via `jsonToVec2D`; any inner `JsonException` is rethrown as `"Inner position not well formed in jsonToRectD: " + outputException(e, true)` (`145-151`). |
| `jsonToPolyF(v)` (`core/StarJsonExtra.cpp:247-254`) | Iterates `v.iterateArray()` (non-array => `arrayPtr` error), converts each vertex with `jsonToVec2F`, adds to poly, then `fixInsideOutPoly` (`253`). Empty array => empty poly. Empty/1/2-vertex polys pass unchanged. |
| `fixInsideOutPoly(p)` (`core/StarJsonExtra.hpp:375-382`) | If `sides()>2` and `(p.side(1).diff() ^ p.side(0).diff()) > 0`, calls `reverse(p.vertexes())`; otherwise unchanged. |
| `jsonToLine2F(v)` (`core/StarJsonExtra.cpp:273-275`) | Returns `Line2F(jsonToVec2F(v.get(0)), jsonToVec2F(v.get(1)))`. No own outer-array/size-2 check: `get(index)` requires an array (`ptr`), missing indices throw out-of-range, elements must each be size-2 arrays. Outer elements beyond index 1 are ignored. |
| `jsonToStringSet(v)` (`core/StarJsonExtra.cpp:310-315`) | `iterateArray` then `entry.toString()` for every element, inserting into a `StringSet` (duplicates collapse). Non-array => `arrayPtr` error; non-string element => `toString` error. |

- `iterateArray()` requires Array (`core/StarJson.cpp:256-258,244-248` `"Improper conversion to JsonArray from <t>"`).
- JSON type names used in error messages: `"float"`, `"bool"`, `"int"`, `"string"`, `"array"`, `"object"`, `"null"` (`core/StarJson.cpp:30-47`).

### Null handling summary

- `opt(key)`/`optFloat(key)`: missing key OR JSON `null` => empty (`core/StarJson.cpp:526-531,540-545`); any other type is converted and can throw. Thus `xTargetVelocity:null`, `yTargetVelocity:null`, `categoryWhitelist:null`, `categoryBlacklist:null` behave as absent; `controlForce:null` fails.
- `center`: missing or `null` => `Vec2F(0,0)`; `center` present non-null must be a size-2 array.
- `polyRegion`: presence is tested with `contains`, so `"polyRegion": null` takes the poly branch and then fails `iterateArray`; it does not fall back to `rectRegion`.
- Category lists: both keys non-null => conflict error before any list conversion. One key null and the other valid => the valid one is used. Explicit empty array on whitelist => `(Whitelist, {})` (rejects all); absent both => default blacklist empty (allows all).
- Required fields (`type`, `controlForce`, radial radii/target/force, `gradient`, gradient velocities/force, region key) are never defaulted; missing key throws `No such key in Json::get("<key>")`.

## 5. DataStream format

- `StarForceRegions.cpp` defines read and write operators in the same field order for every type; there is no version field, feature flag, or assert in this file (`game/StarForceRegions.cpp:30-40,80-96,122-140,169-185`).
- Global default stream compatibility version is `CurrentStreamVersion = 21` (`core/StarDataStream.cpp:9`), default byte order is BigEndian (`core/StarDataStream.cpp:11-14`), default string mode is length-prefixed (not null-terminated) (`core/StarDataStream.cpp:11-14,325-333`). These serializers never inspect stream version; bytes follow the stream's current byte order/string flags.

| Serialized object | Exact byte order | Cite |
|---|---|---|
| `PhysicsCategoryFilter` | `type` (enum underlying integer, BE) then `categories` (`StringSet`) | `game/StarForceRegions.cpp:30-40` |
| `DirectionalForceRegion` | `region` (`PolyF`), `xTargetVelocity` (`Maybe<float>`), `yTargetVelocity` (`Maybe<float>`), `controlForce` (`float`), `categoryFilter` | `cpp:80-96` |
| `RadialForceRegion` | `center` (`Vec2F`), `outerRadius`, `innerRadius`, `targetRadialVelocity`, `controlForce`, `categoryFilter` | `cpp:122-140` |
| `GradientForceRegion` | `region` (`PolyF`), `gradient` (`Line2F`), `baseTargetVelocity`, `baseControlForce`, `categoryFilter` | `cpp:169-185` |
| `PhysicsForceRegion` (`Variant`) | 1-byte `VariantTypeIndex` (`uint8_t`), then payload of Directional(0)/Radial(1)/Gradient(2); invalid index throws `BadVariantType` | `core/StarDataStreamExtra.hpp:248-260`; `core/StarVariant.hpp:15-16,646-662` |

- Primitive encodings: bool writes/reads one byte (`uint8_t`, writes 0/1; read casts byte to bool) (`core/StarDataStream.cpp:55-58,123-128`); signed/unsigned 16/32/64 and `float`/`double` write raw bytes converted to stream byte order (`core/StarDataStream.cpp:65-121`); `float` is 4 bytes, `double` 8 bytes by C++ `sizeof` (`87-121`).
- `Vec2F`/`Vec2D` through `Array<T,2>` writes two scalar elements in order (`core/StarDataStreamExtra.hpp:42-54`; `Vec2F` = `Vector<float,2>`, `core/StarVector.hpp:220`).
- `PolyF` writes VLQ unsigned vertex count then all vertices as `Vec2F` (8 bytes each at default float32) (`core/StarDataStreamExtra.hpp:203-213`; `core/StarDataStream.hpp:328-344`). Read does not validate vertex count/convexity.
- `Line2F` writes `min()` then `max()` (two `Vec2F` = 4 floats, 16 bytes) (`core/StarDataStreamExtra.hpp:340-352`).
- `Maybe<float>` writes one bool byte, then 4 float bytes only if set; unset is single byte 0; read consumes float only when bool byte is nonzero (`core/StarDataStreamExtra.hpp:279-311`).
- `StringSet` delegates to `SetMixin`/`writeContainer`: VLQ unsigned element count then each `String` (`core/StarDataStreamExtra.hpp:131-141`; `core/StarDataStream.hpp:328-344`). A `String` is VLQ unsigned UTF-8 byte length + UTF-8 bytes unless null-terminated mode is enabled (`core/StarDataStream.cpp:285-293,295-333`). Iteration order is the FlatHashSet bucket/table order, hash/table-layout dependent, not lexical or insertion order (`core/StarFlatHashTable.hpp:301-304`; `core/StarString.hpp:499-504`).
- VLQ unsigned format: 7 bits per byte, most-significant group first; high bit set on all but final byte; values 0..127 take one byte (`core/StarVlqEncoding.hpp:7-25`).
- Enum serialization casts to `std::underlying_type<EnumType>::type`, writes that integer, and read casts it back (`core/StarDataStream.hpp:204-216`). For `PhysicsCategoryFilter::Type` values: Whitelist=0, Blacklist=1.
- Read/write symmetry: each field's read order equals write order (`cpp:30-40,80-96,122-140,169-185`). `PolyF` read clears/refills vertices via `readContainer` (`core/StarDataStream.hpp:335-344`). No semantic validation or asserts in these operators.
- Worked byte vector (assumptions: default BigEndian, enum underlying `int` = 4 bytes, non-null-terminated strings): Directional region with 1-vertex poly `(1.0,2.0)`, xTarget `Some(2.5)`, yTarget `None`, controlForce `3.0`, default filter (`Blacklist, {}`):
  `00 | 01 | 3f800000 40000000 | 01 40200000 | 00 | 40400000 | 00000001 | 00` (25 bytes). Fields: variant 0; poly count 1 + vertex; Maybe true + 2.5f; Maybe false; 3.0f; Blacklist enum 1; set count 0. If the stream's enum underlying width differs, only the enum field width changes.

## 6. `check()`, `translate()`, and other runtime behavior

### Direct method behavior

- `check()` intersection is independent of the filter's `type`; only the final truth test depends on type (`game/StarForceRegions.cpp:18-24`). `StringSet` deduplication means duplicates in either compared set do not affect membership (`core/StarString.hpp:364`; `core/StarFlatHashSet.hpp:1-30`).
- `translate()`:
  - Directional: vertices only (`cpp:71-73`; `core/StarPoly.hpp:362-366`).
  - Radial: center only (`cpp:113-115`).
  - Gradient: both poly vertices and both line endpoints (`cpp:159-162`; `core/StarLine.hpp:108-111`).
- `boundBox()`: Directional/Gradient = poly bounding box (`cpp:67-69,155-157`; `core/StarPoly.hpp:491-497`); Radial = centered square of side `outerRadius` (`cpp:109-111`; `core/StarRect.hpp:315-318`). Radial `innerRadius` never affects bounds.
- `operator==` is exact field tie (`game/StarForceRegions.cpp:26-28,75-78,117-120,164-167`); `Variant` equality first compares type index then contained value (`core/StarVariant.hpp:522-534`). `Maybe` empty==empty, set==set with value==; set vs empty false (`core/StarMaybe.hpp:250-257`).

### Consumer: `MovementController::updateForceRegions` (`game/StarMovementController.cpp:741-806`)

- Per tick: `geometry = world()->geometry()`, `pos = position()`, `body = collisionBody()`, `boundBox = body.boundBox()`; `m_appliedForceRegion = false` (`741-747`).
- Handle list for each physics entity from `world()->query<PhysicsEntity>(boundBox)` (skip ids in `m_ignorePhysicsEntities`), then world-level `world()->forceRegions()` (`798-805`). `PhysicsEntity::forceRegions()` is virtual (`game/interfaces/StarPhysicsEntity.hpp:50-55`).
- Per force:
  1. `categoryCheck = fr.categoryFilter.check(m_parameters.physicsEffectCategories.value())`; skip if false (`750-754`). `physicsEffectCategories` is `Maybe<StringSet>` (`StarMovementController.hpp:67`); missing => default empty set via `Maybe::value()` (`StarMaybe.hpp:56,289-295`).
  2. `boundsCheck = geometry.rectIntersectsRect(collisionBoundBox(), fr.boundBox())`; skip if false (`756-760`). Bounds test splits rects across world wrap and uses strict `Rect::intersects` (no edge-only touching) (`base/StarWorldGeometry.cpp:241-249`; `core/StarRect.hpp:732-742`).
  3. Set `m_appliedForceRegion = true` **before** any subtype math (`762`). Thus category+bounds passing sets the flag even if the subtype applies no velocity change (e.g. Directional with both targets absent; Radial out of radius).
- Directional subtype (`763-768`):
  - `forceEffect = geometry.polyOverlapArea(region, body) / body.convexArea()` (`764`; overlap is sum of clipped convex-area pieces after local translation, `StarWorldGeometry.cpp:264-278`; area formula `core/StarPoly.hpp:279-293`).
  - If `xTargetVelocity` set: `approachXVelocity(*xTargetVelocity, controlForce * forceEffect)` (`765-766`).
  - If `yTargetVelocity` set: `approachYVelocity(*yTargetVelocity, controlForce * forceEffect)` (`767-768`).
- Radial subtype (`770-781`):
  - `direction = geometry.diff(pos, center)`; `distance = vmag(direction)` (`771-772`).
  - Only if `distance > 0 && distance < outerRadius` (`773`): `incidence = min(1.0f - (distance - innerRadius)/(outerRadius - innerRadius), distance / innerRadius)` (`774`). If `targetRadialVelocity < 0`, negate `direction` (`775-776`). Call `approachVelocityAlongAngle(direction.angle(), abs(targetRadialVelocity), controlForce * incidence, true)` (`777-780`).
  - Edge divisions: `distance==0` skipped (`773`); `innerRadius==0` gives `distance/0 = +inf` for positive distance, so `min` selects the first term (which is `1 - distance/outerRadius` when inner=0); `outerRadius==innerRadius` divides by zero; negative/zero radii can yield non-finite values. No guards.
- Gradient subtype (`782-794`):
  - `overlapFactor = geometry.polyOverlapArea(region, body) / body.convexArea()` (`783`).
  - `gNorm = gradient.direction()` = normalized `(max-min)` (`785`; `core/StarLine.hpp:38-40`); `pDiff = geometry.diff(pos, gradient.min())` (`786`); `projected = pDiff[0]*gNorm[0] + pDiff[1]*gNorm[1]` (`787`).
  - `gradientFactor = 1.0 - clamp(projected / gradient.length(), -1.0f, 1.0f)` (`788`; length is `|diff|`, `core/StarLine.hpp:42-44`). Range is [0,2]; zero-length gradient causes division by zero / zero direction.
  - `approachVelocityAlongAngle(gradient.angle(), baseTargetVelocity * overlapFactor * gradientFactor, baseControlForce * overlapFactor * gradientFactor, true)` (`790-793`).
- Approach solver (`412-460`):
  - `axis = Vec2F::withAngle(angle, 1.0f)` (`437`); `velocityAlongAxis = velocity() * axis` (dot); `diff = targetVelocity - velocityAlongAxis` (`439-440`).
  - Return if `diff == 0`; return if `positiveOnly && diff < 0` (`441-444`). `positiveOnly` therefore refuses to reduce a projection already above target.
  - `maximumAcceleration = maxControlForce / mass() * m_timeStep` (`446`); `diffMagnitude = fabs(diff)`; `clampedMagnitude = clamp(diffMagnitude, 0, maximumAcceleration)` (`448-449`); `velocity += axis * diff * (clampedMagnitude / diffMagnitude)` (`451`). No force when angle-axis projection is already at/above target for `positiveOnly`.
  - `approachXVelocity` = angle 0; `approachYVelocity` = angle `pi/2`; both call the 4th arg default `false` (`454-460`; default `StarMovementController.hpp:174`).
  - `approachVelocity` (unused by force regions) similarly moves full vector toward target (`412-427`).

### Other consumers

- `PhysicsObject` ctor: iterates `configValue("physicsForces", JsonObject()).iterateObject()`; for each `(name, json)` parses `jsonToPhysicsForceRegion(json)` and sets `enabled` from `json.getBool("enabled", true)` (`game/objects/StarPhysicsObject.cpp:11-16`). `enabled` is external to the force-region parser; missing => true, present must be bool (`core/StarJson.cpp:440-442`). `forceRegions()` returns copies of enabled regions translated by object `position()` (`StarPhysicsObject.cpp:86-96`); init combines each region's `boundBox()` into the object's meta bound box (`66-69`).
- `PhysicsMovingCollision::fromJson` reuses `jsonToPhysicsCategoryFilter(json)` (`game/interfaces/StarPhysicsEntity.cpp:7-14`); `PhysicsMovingCollision` carries `PhysicsCategoryFilter` (`StarPhysicsEntity.hpp:20-27`).
- `ActiveItem` callbacks `setForceRegions`/`setItemForceRegions` take `Maybe<JsonArray>` and map each element through `jsonToPhysicsForceRegion`; non-array callbacks are rejected by Lua conversion before the callback body (`game/items/StarActiveItem.cpp:461-473`).
- World-edge regions are built manually as `GradientForceRegion` (not via JSON): client whitelist `{"player","monster","npc","vehicle"}` (`game/StarWorldClient.cpp:2823-2872`), server additionally `"itemdrop"` (`game/StarWorldServer.cpp:3079-3126`). Top and bottom polygons and vertical gradient lines use `worldEdgeForceRegionHeight/Force/Velocity` config floats (`2829-2871`, `3085-3125`).
- Lua converter for `PhysicsMovingCollision` serializes the filter as `"categoryWhitelist"` for `Whitelist` and `"categoryBlacklist"` otherwise (`game/scripting/StarLuaGameConverters.cpp:555-568`).

## 7. Deferred dependencies and Blood injection points

### Deferred/upstream dependencies

- `Json` + `JsonException`/`outputException` formatting (`core/StarJson.cpp:181-254,327-337,426-430,526-545,1016-1035`; `core/StarJsonExtra.cpp:135-151`). Exact outer wrapper for malformed 2-point rects depends on `outputException(e, true)` (`core/StarException_windows.cpp:231-237`).
- Geometry/container semantics: `Vec2F`/`PolyF`/`RectF`/`Line2F`; `PolyF::convexArea`, `boundBox`, `translate` (`core/StarPoly.hpp:279-293,362-366,491-497`); `RectF::withCenter` (`core/StarRect.hpp:315-318`); `Line` direction/length/angle/translate (`core/StarLine.hpp:38-44,108-111`); `WorldGeometry::rectIntersectsRect` and `polyOverlapArea` (`base/StarWorldGeometry.cpp:241-249,264-278`).
- `StringSet` ordering/equality/hash (`core/StarString.hpp:364,499-504`; `core/StarFlatHashSet.hpp:484-487`; `core/StarFlatHashTable.hpp:301-304,462-479`).
- `DataStream`, `ByteOrder`, VLQ, `Maybe`, `Array`, `Polygon`, `Line`, `Variant` serializers (`core/StarDataStream.cpp:9-14,55-121,285-333`; `core/StarDataStreamExtra.hpp:42-54,131-141,203-213,248-260,279-311,340-352`; `core/StarVlqEncoding.hpp:7-25`; `core/StarVariant.hpp:15-16,646-662`).
- Consumers: `MovementController` physics effect categories + approach solver; `PhysicsObject` config/entity translation; `ActiveItem` Lua callbacks; world client/server edge-region builders; network serialization via DataStream.
- Asset/config surface: `physicsForces` object in object config (`game/objects/StarPhysicsObject.cpp:11-16`), worldserver/world config keys (`game/StarWorldClient.cpp:2837-2841`; `game/StarWorldServer.cpp:3093-3095`), world parameter `worldEdgeForceRegions` (`game/StarWorldParameters.hpp:25-31`).

### Proposed Blood model / injection points (not implemented; names provisional)

- Pure data model: `PhysicsCategoryFilterM { kind (Whitelist/Blacklist), categories: StrSet }`; `DirectionalForceRegionM { region: PolyM, x_target: Option<f32>, y_target: Option<f32>, control_force: f32, filter }`; `RadialForceRegionM { center: Vec2M, outer_radius, inner_radius, target_radial_velocity, control_force, filter }`; `GradientForceRegionM { region, gradient: LineM, base_target_velocity, base_control_force, filter }`; `PhysicsForceRegionM` as tagged union `kind = 0/1/2` with payload (`game/StarForceRegions.hpp:30-44,49-64,69-83,88`). Existing Blood `StrSet` (`main.blood:47005-47012`) is a usable carrier but its order is not upstream FlatHashSet order; the model must decide whether DataStream order/equality must mimic upstream hash-table order or whether only round-trip semantics are required (see §9).
- JSON injection: reuse Blood strict key/error helpers (e.g. `spt_*` at `main.blood:54382-54405`, string-set helper at `57230-57249`) and implement the exact read order/error text from §4/§8; inject `json_to_physics_force_region` at the `PhysicsObject` loader/config path (`StarPhysicsObject.cpp:11-16`), `ActiveItem` Lua setter (`StarActiveItem.cpp:461-473`), and `PhysicsMovingCollision` filter parse (`StarPhysicsEntity.cpp:7-14`).
- Serialization injection: add codec for `PhysicsCategoryFilterM` `(kind, categories)` and each region in §5 field order; composite `PhysicsForceRegionM` codec writes a 1-byte tag 0/1/2 then payload. Keep the codec independent of global stream version except matching the other Blood stream version conventions.
- Simulation injection: `update_force_regions` equivalent should reproduce `MovementController` order/category/bounds/flag/subtype math (`StarMovementController.cpp:741-806`) and `approach_*` (`412-460`). World-edge builders can either construct `GradientForceRegionM` directly (`WorldClient.cpp:2845-2871`; `WorldServer.cpp:3099-3125`) or be supplied by world config; preserve client/server category list difference (`WorldClient.cpp:2842`; `WorldServer.cpp:3096`).
- Keep JSON parse success independent of `PhysicsObject`'s `enabled` flag (the region parser never reads `enabled`; `StarPhysicsObject.cpp:11-16`).

## 8. Test vectors, JSON error table, quirks, divergences/leniencies

### 8.1 JSON error table (exact texts)

| Condition / example | Exact text (after `JsonException::format`/`strf`) | Cite |
|---|---|---|
| Key lookup on non-object receiver, e.g. `jsonToPhysicsForceRegion([])` or `DirectionalForceRegion::fromJson([])` first `getString`/`opt` | `Cannot call get with key on Json type <t>, must be Object type` | `core/StarJson.cpp:1026-1028` |
| `contains()` on non-object receiver, e.g. direct `DirectionalForceRegion::fromJson([])` / `GradientForceRegion::fromJson([])` | `contains() called on improper json type` | `core/StarJson.cpp:327-331` |
| Required key missing, e.g. `{}` or Directional missing `rectRegion`/`controlForce` | `No such key in Json::get("<key>")` | `core/StarJson.cpp:426-430` |
| `getFloat` / numeric conversion on non-number, e.g. `"controlForce":"x"`, `null`, `true` | `Improper conversion to double from <t>` (t = `string`/`null`/`bool`) | `core/StarJson.cpp:181-188` |
| `getString("type")` non-string, e.g. `1`, `null` | `Cannot convert from <t> to string` | `core/StarJson.cpp:220-224,452-454` |
| Iterating a non-array, e.g. `"polyRegion":{}` or `"categoryWhitelist":1` | `Improper conversion to JsonArray from <t>` | `core/StarJson.cpp:226-230,244-248`; `core/StarJsonExtra.cpp:247-254,310-315` |
| Non-string set element, e.g. `"categoryWhitelist":[1]` | `Cannot convert from <t> to string` | `core/StarJson.cpp:220-224`; `core/StarJsonExtra.cpp:310-315` |
| `jsonToVec2F` non-array or size != 2, e.g. `"center":[1]` or `[0,0,0]` | `Json not an array of size 2 in jsonToVec2F` | `core/StarJsonExtra.cpp:30-35` |
| `jsonToLine2F` on non-array, e.g. `"gradient":{}` | `Cannot call get with index on Json type <t>, must be Array type` | `core/StarJson.cpp:1016-1018`; `core/StarJsonExtra.cpp:273-275` |
| `jsonToLine2F` array length 0 or 1, e.g. `"gradient":[]` | `Json::get(0) out of range`; for length 1 `Json::get(1) out of range` | `core/StarJson.cpp:334-338`; `core/StarJsonExtra.cpp:273-275` |
| `jsonToLine2F` element not size-2 array (e.g. `"gradient":[[0,0],[1]]`) | `Json not an array of size 2 in jsonToVec2F` | `core/StarJsonExtra.cpp:30-35,273-275` |
| `jsonToRectD` non-array, e.g. `"rectRegion":{}` | `Json not an array in jsonToRectD` | `core/StarJsonExtra.cpp:135-137` |
| `jsonToRectD` array length not 2 or 4, e.g. `"rectRegion":[0,0,1]` | `Json not an array of proper size in jsonToRectD` | `core/StarJsonExtra.cpp:139-140` |
| `jsonToRectD` size-2 with malformed inner point, e.g. `"rectRegion":[1,[0,0]]` | `Inner position not well formed in jsonToRectD: ` + `outputException(e, true)`; inner `jsonToVec2D` text is `Json not an array of size 2 in jsonToVec2D` | `core/StarJsonExtra.cpp:145-151,23-27` |
| Both category lists present and non-null, e.g. `{"categoryWhitelist":["player"],"categoryBlacklist":[]}` | `Cannot specify both a physics category whitelist and blacklist` | `game/StarForceRegions.cpp:42-46` |
| Unknown force type, e.g. `"type":"Foo"` | `No such physics force region type 'Foo'` | `game/StarForceRegions.cpp:195-196` |
| Type names in `<t>` | `float`, `bool`, `int`, `string`, `array`, `object`, `null` | `core/StarJson.cpp:30-47` |

### 8.2 Numeric test vectors

- `check()` matrix:
  - default `PhysicsCategoryFilter()` (Blacklist, `{}`): any input, including `{}`, `{"player"}`, `{"x"}` => `true` (`cpp:15,18-24`).
  - Whitelist `{"player","monster"}`: input `{"monster","npc"}` => `true`; `{"npc"}` => `false`; `{}` => `false`; `{"Player"}` => `false` (case-sensitive) (`cpp:18-24`; `StarSet.hpp:221-229`; `StarString.hpp:364`).
  - Blacklist `{"player"}`: input `{"monster"}` => `true`; `{"player","npc"}` => `false`; `{}` => `true` (`cpp:18-24`).
  - Whitelist `{}`: every input => `false`; Blacklist `{}`: every input => `true` (`cpp:18-24`).
- Directional JSON vector: `{"type":"DirectionalForceRegion","rectRegion":[0,0,10,5],"xTargetVelocity":2.5,"yTargetVelocity":null,"controlForce":3}` => region poly vertices `[(0,0),(10,0),(10,5),(0,5)]` (rect ctor order, `core/StarPoly.hpp:236-239`), `xTargetVelocity=Some(2.5f)`, `yTargetVelocity=None`, `controlForce=3.0f`, default Blacklist empty filter; `boundBox()=[(0,0),(10,5)]` (`cpp:54-69`; `StarPoly.hpp:491-497`). `yTargetVelocity` omitted gives the same None (`cpp:60-61`; `StarJson.cpp:540-545`); explicit `yTargetVelocity:0` gives `Some(0.0f)`.
- `boundBox`/translate numeric vector: Radial `center=[3,4]`, `outerRadius=8`, `innerRadius=2` => `withCenter((3,4),(8,8))` => min `(-1,0)`, max `(7,8)`; translate `[1,-2]` => `center=[4,2]`, new box `(0,0)-(8,4)` (`cpp:109-115`; `StarRect.hpp:315-318`). The box does not reach `(11,4)` even though `distance 8` is the radius cutoff used by simulation (`StarMovementController.cpp:770-774`).
- Radial incidence vector: `center=(0,0)`, `outer=10`, `inner=2`, `pos=(6,0)` => `distance=6`, `incidence=min(1-(6-2)/(10-2), 6/2)=min(0.5,3)=0.5`; `pos=(1,0)` => `min(1-(-1)/8,1/2)=0.5`; `pos=(0,0)` => skipped (`distance>0` false) (`StarMovementController.cpp:770-781`). With `inner=0, outer=10, distance=5`: `distance/inner=+inf`, first term `0.5` => `0.5`.
- Gradient factor vector: `gradient=[[0,0],[0,4]]`, `pos=(0,0)` => `gNorm=(0,1)`, `projected=0`, `factor=1`; `pos=(0,2)` => `factor=0.5`; `pos=(0,4)` => `factor=0`; `pos=(0,6)` => `1-clamp(1.5,-1,1)=0`; `pos=(0,-2)` => `1-(-0.5)=1.5` (`StarMovementController.cpp:782-793`; `StarLine.hpp:38-48`). Overlap factor multiplies both target velocity and control force (`791-792`).
- Approach vector: angle 0, target 5, current velocity `(2,7)`, maxControlForce 10, mass 2, `dt=0.1` => `maxAccel=10/2*0.1=0.5`; diff=3; clamped=0.5; delta velocity `(0.5,0)` (axis dot only changes x) (`StarMovementController.cpp:429-452`). With `positiveOnly=true` and current x projection 6 > target 5, diff=-1 => early return, no braking.
- DataStream vector: see §5 worked 25-byte example `00 01 3f80...`; `Maybe<float> None` encodes `00`, `Some(2.5)` encodes `01 40 20 00 00` (`core/StarDataStreamExtra.hpp:279-311`; float 2.5 = `0x40200000`); whitelist `{"a"}` encodes enum `00 00 00 00` + count `01` + string length `01` + byte `61` (assuming 4-byte enum) (`cpp:30-40`; `StarDataStream.hpp:328-344`; `StarDataStream.cpp:325-333`).

### 8.3 Quirks, divergences, leniencies

- **Default filter is allow-all**: no category keys => `(Blacklist,{})`, `check()` always true; whitelist empty always false (`StarForceRegions.cpp:15,18-24,51`).
- **Category conflict check precedes conversion**: both non-null keys throw even if their values are malformed; null keys are treated as absent (`StarJson.cpp:526-531`; `StarForceRegions.cpp:43-51`).
- **Wrong optional numeric type still throws**: `xTargetVelocity`/`yTargetVelocity` only make missing/null optional; a present string/bool/array errors via `toDouble` (`StarForceRegions.cpp:60-61`; `StarJson.cpp:540-545,181-187`).
- **`center` null/missing silently defaults** to `(0,0)` via `opt(...).apply(...).value()`, unlike all other malformed center inputs which throw (`StarForceRegions.cpp:100`; `StarMaybe.hpp:56,289-295`; `StarArray.hpp:113-114`).
- **`polyRegion` presence beats `rectRegion`** even when `polyRegion` is null or malformed (`StarForceRegions.cpp:56-59,144-147`).
- **Lenient region encodings**: rect accepts either 4 numbers or 2 size-2 points (`StarJsonExtra.cpp:135-151`); poly accepts arbitrary vertex count including 0/1/2 and reverses inside-out tris/polys when the cross expression is >0 (`StarJsonExtra.cpp:247-254`; `StarJsonExtra.hpp:375-382`); `gradient` ignores third+ outer elements (`StarJsonExtra.cpp:273-275`); all unknown keys ignored.
- **Strict vs lenient types**: numbers accept JSON Int and Float (`toDouble`, `StarJson.cpp:181-188`), but strings/bools/arrays are not coerced.
- **ASCII-only case-insensitive type dispatch**, no whitespace trim; unknown type error embeds original string with no quote escaping (`StarForceRegions.cpp:187-196`; `StarString.cpp:28-33,747-749`).
- **Radial bounding-box surprise**: square side `outerRadius` (not 2*outerRadius), ignores `innerRadius`; bounds check can reject collisions that are inside the circular outer radius, and can accept points in square corners outside the circular cutoff (`StarForceRegions.cpp:109-111`; `StarMovementController.cpp:756-760,770-774`; `StarRect.hpp:315-318`).
- **`m_appliedForceRegion` is optimistic**: category+bounds passing sets it even when directional has no target axes, radial is outside annulus/at center, or gradient produces zero/blocked effect (`StarMovementController.cpp:747-763,765-794`).
- **Radial division edges**: `innerRadius==0` produces `+inf` second term; `outerRadius==innerRadius` divides by zero; `distance==0` is skipped; no validation of negative radii (`StarMovementController.cpp:773-774`).
- **Gradient math**: `gradientFactor` clamps ratio to [-1,1] then computes `1-ratio`, so factor range is [0,2], not [0,1]; zero-length line divides by zero and has zero `direction` (`StarMovementController.cpp:785-788`; `StarLine.hpp:38-44`).
- **`positiveOnly` suppresses braking / negative targets**: radial and gradient pass `true`; approach returns when `diff<0` (`StarMovementController.cpp:443-444,777-780,790-793`). Directional X/Y default to `false`, so they may decelerate or reverse toward target (`StarMovementController.cpp:454-460`; `StarMovementController.hpp:174`).
- **Set semantics differ from ordinary set equality**: `StringSet` iteration is bucket order (`StarFlatHashTable.hpp:301-304`), `FlatHashTable::operator==` is order-sensitive (`462-479`), and DataStream emits that iteration order (`StarDataStreamExtra.hpp:131-141`); JSON duplicates collapse (`StarJsonExtra.cpp:310-315`). Two semantically equal sets built with different layouts may serialize/compare differently.
- **Variant tag/width**: `PhysicsForceRegion` payload tag is 1 byte 0/1/2; invalid tags throw on read; enum filter `type` uses compiler-dependent underlying width (`StarVariant.hpp:15-16,646-662`; `StarDataStreamExtra.hpp:248-260`; `StarDataStream.hpp:204-216`).
- **No per-region stream version**: change detection relies on global stream compatibility version (currently 21); these operators accept any stream version and do not assert (`StarDataStream.cpp:9-14`; `StarForceRegions.cpp:30-40,80-96,122-140,169-185`).
- **World edge whitelist differs by side**: client excludes `"itemdrop"`, server includes it (`StarWorldClient.cpp:2842`; `StarWorldServer.cpp:3096`).
- **`enabled` is outside the region contract**: `PhysicsObject` reads it after parsing the force region and defaults missing to true (`StarPhysicsObject.cpp:11-16`); a key `"enabled"` inside a force-region JSON is ignored by `jsonToPhysicsForceRegion`.

## 9. Risks and open questions

- **Blood model naming/layout undecided**: `PhysicsCategoryFilterM`/region structs above are proposals. The main semantic choice is whether to reuse insertion-ordered `StrSet` (`main.blood:47005-47012`) or emulate upstream FlatHashSet order-sensitive equality (`StarFlatHashSet.hpp:484-487`; `StarFlatHashTable.hpp:462-479`) for exact original behavior. Without a decision, DataStream bytes for multi-element category sets and `operator==` results can diverge.
- **Fixture availability**: in the asset tree searched during this recon (`starbound-no-packed-assets/assets`, max file size 3M), no JSON fixture containing `DirectionalForceRegion`/`RadialForceRegion`/`GradientForceRegion`/`physicsForces` was located; base/packed assets were not exhausted, so canonical community configs should be obtained before declaring JSON coverage complete. World-edge regions are constructed in code (`StarWorldClient.cpp:2845-2871`; `StarWorldServer.cpp:3099-3125`), not parsed from a force-region JSON fixture.
- **Floating edge behavior**: zero/negative radii, degenerate/empty polys, zero-area/zero-mass collision bodies, NaN/Inf, and very large coordinates depend on upstream `Vec2F`/geometry behavior (`StarMovementController.cpp:764-793`; `StarWorldGeometry.cpp:264-278`); decide whether Blood preserves these exactly as raw `f32` operations (suggested for parity) or guards them.
- **`RectF`/`PolyF` empty bounds**: `PolyF::boundBox()` returns `Rect::null()` for empty vertex lists (`StarPoly.hpp:491-497`), and `RadialForceRegion` with negative radius can produce negative rects; `rectIntersectsRect` interaction with null/negative boxes was not specifically enumerated and needs explicit vectors if empty polys/negative radii are allowed in data.
- **Exception rendering**: the 2-point rect wrapper embeds `outputException(e, true)` (`StarJsonExtra.cpp:150`), whose stack-trace/prefix details depend on exception implementation (`StarException_windows.cpp:231-237`); Blood tests should match the wrapper prefix + inner message according to Blood's existing JSON error convention, not platform stack traces.
- **API/error surface**: upstream throws `JsonException` (directly or wrapped); Blood's strict JSON helpers return/format error strings (as seen at `main.blood:54382-54405,57230-57249`) or may use a result type. Confirm whether callers such as object config loading expect exceptions vs diagnostics, and whether error text must be byte-for-byte identical in logs.
- **Geometry dependency scope**: `geometry.diff` and `geometry.polyOverlapArea` perform world-wrap splitting/local-frame clipping (`StarWorldGeometry.cpp:241-278`); implementing only plain AABB/polygon intersection would diverge on wrapped worlds. Also `collisionBody()`/`convexArea()` source must be wired at the simulation injection point (`StarMovementController.cpp:281-295,741-806`).
- **Integration order**: verify load-order effects if first-error selection matters for a config with multiple malformed forces. `PhysicsObject` parses each region before reading `enabled` (`StarPhysicsObject.cpp:11-16`), and `JsonObject` is `StringMap<Json>` (`core/StarJson.hpp:18`), whose iteration order was not established in this recon; `StringMap` is a `HashMap` (`core/StarString.hpp:368-369`).
