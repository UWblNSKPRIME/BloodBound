# E205 / M04b8 — ForceRegions reconnaissance

## 1. Files read

Basenames below refer to OpenStarbound/source. Read both game/StarForceRegions.hpp:1–92 and game/StarForceRegions.cpp:1–199 in full with numbered lines. Supporting excerpts: core/StarJson.cpp:30–47,181–229,244–346,426–454,526–545,850–856,1016–1036; StarJsonExtra.cpp:23–45,135–160,238–275,310–315; StarJsonExtra.hpp:375–382; StarMaybe.hpp:56,107–109,273–295,357–364; StarSet.hpp:108–125,222–229; StarString.hpp:364–366; StarString.cpp:743–749; StarPoly.hpp:148–159,224–245,315–316,341–350,363–366,422–424,492–497; StarLine.hpp:29–56,66–111,126–128,265; StarRect.hpp:264–273,316–341,381–384,826–827; StarVector.hpp:11,220,281–283,325–339; StarArray.hpp:12–14,113–114; StarException_windows.cpp:224–237. Wire excerpts: StarDataStreamExtra.hpp:42–54,131–141,203–227,245–260,276–310,340–352; StarDataStream.hpp:204–215,328–343,365–373; StarDataStream.cpp:11–14,55–58,70–73,87–97,111–115,123–128,140–143,157–167,181–194,210–217,285–333; StarVariant.hpp:13–16,168–183,375–376,508–519,648–662; StarVlqEncoding.hpp:7–51. Consumer excerpts: game/StarMovementController.cpp:741–806 and producer references in §7.

No StarPoly.cpp or Poly1D was found in this source tree. Polygon aliases and implementation are in StarPoly.hpp:148–159,224–259. JSON conversion is via free functions, and the actual constructor conversion is PolyF(RectF). For polygon-to-box the relevant method is boundBox(). (StarJsonExtra.cpp:135–160,238–275; StarForceRegions.cpp:54–69; StarPoly.hpp:236–239,492–497; StarRect.hpp:324–341; StarLine.hpp:29–36.)

## 2. Types and defaults

| Type | Fields and defaults |
|---|---|
| PhysicsCategoryFilter | Type enum Whitelist = 0, Blacklist = 1. Constructor defaults to Blacklist, empty categories. Factories move the supplied set into the selected type. (StarForceRegions.hpp:9–23; StarForceRegions.cpp:7–16.) |
| Directional | Empty PolyF region, empty Maybe<float> xTargetVelocity/yTargetVelocity, float controlForce, default filter. (StarForceRegions.hpp:30–44; StarPoly.hpp:224; StarMaybe.hpp:107–109.) |
| Radial | Zero Vec2F center, float outerRadius/innerRadius/targetRadialVelocity/controlForce, default filter. (StarForceRegions.hpp:49–64; StarVector.hpp:11,220,325; StarArray.hpp:12–14,113–114.) |
| Gradient | Empty PolyF region, Line2F gradient with zero endpoints, float baseTargetVelocity/baseControlForce, default filter. (StarForceRegions.hpp:69–83; StarPoly.hpp:224; StarLine.hpp:29–36,265; StarVector.hpp:325; StarArray.hpp:113–114.) |
| PhysicsForceRegion | Variant of Directional, Radial, Gradient in that order. Default constructs FirstType(), a value-initialized Directional. (StarForceRegions.hpp:88; StarVariant.hpp:375–376.) |

Plain floats have no member initializer. Bare default initialization leaves them indeterminate, while value initialization zeroes them. Successful JSON construction assigns each float. (StarForceRegions.hpp:30–83; StarForceRegions.cpp:54–65,98–107,142–153.)

StringSet is HashSet<String> backed by FlatHashSet. hasIntersection iterates the other set and returns true at the first value found through contains. check returns intersection for Whitelist and its negation otherwise. Equality compares (type,categories). (StarString.hpp:364–366; StarSet.hpp:108–125,222–229; StarForceRegions.cpp:18–28.)

## 3. JSON

- Dispatch uses getString("type"), then equalsIgnoreCase for DirectionalForceRegion, RadialForceRegion, GradientForceRegion in order. equalsIgnoreCase is compare(s, CaseInsensitive) == 0. Unknown types preserve their original spelling in the diagnostic. (StarForceRegions.cpp:187–197; StarString.cpp:743–749; StarJson.cpp:452–454.)
- Directional parses shape first. contains("polyRegion") checks key presence, including null, so a present but malformed polygon never falls back to rectRegion. Otherwise it gets rectRegion, converts to RectF, then PolyF. Next come optFloat xTargetVelocity, optFloat yTargetVelocity, getFloat controlForce, and one call to the category helper. (StarForceRegions.cpp:54–65; StarJson.cpp:327–331,426–438,540–545.)
- Radial reads opt("center").apply(jsonToVec2F).value(), then required floats outerRadius, innerRadius, targetRadialVelocity, controlForce, and filter last. apply uses “if (!isValid()) return {}; return function(get());”. The signature is T value(T def = T()) const, with body “if (m_initialized) return m_data; else return def;”. Missing and null center therefore give (0,0) without error. InvalidMaybeAccessException is thrown by get() on empty, a path skipped by apply. Present malformed center fails in jsonToVec2F. (StarForceRegions.cpp:98–107; StarJson.cpp:526–531,850–856; StarMaybe.hpp:56,273–295,357–364; StarVector.hpp:325; StarArray.hpp:113–114; StarJsonExtra.cpp:30–35.)
- Gradient uses the same shape precedence, then get("gradient") through jsonToLine2F, then getFloat baseTargetVelocity and baseControlForce, and filter last. Line adapter constructs Line2F(jsonToVec2F(v.get(0)), jsonToVec2F(v.get(1))). Extra outer entries are ignored. Endpoint roles follow indices, while C++ constructor argument evaluation order is unspecified. (StarForceRegions.cpp:142–153; StarJsonExtra.cpp:273–275; StarJson.cpp:334–337,1016–1024; StarLine.hpp:35–36.)
- Filter helper calls opt("categoryWhitelist") first, opt("categoryBlacklist") second. Directional invokes this helper once. Both non-null values conflict before conversion, even if both arrays are empty or values have wrong types. Null counts as absent. Neither present gives default empty Blacklist. One present calls jsonToStringSet, which iterates a required array and adds each entry.toString() to the set, deduplicating. Null entries fail. Missing keys never reach the converter. (StarForceRegions.cpp:42–52,63,105,151; StarJson.cpp:220–224,244–258,526–531,854–856; StarJsonExtra.cpp:310–315; StarSet.hpp:119–126.)
- Keyed opt/optFloat use ptr(key), test p && *p and return empty if missing/null. JSON bool conversion is !isNull(), so false, zero, and empty arrays are present. Non-object fails in ptr(key), with its get diagnostic. Unkeyed opt()/optFloat() check isNull directly. Keyed get returns explicit null and errors on missing keys. getFloat calls get().toFloat(), which casts toDouble(). toDouble accepts Float and Int only. getString accepts String only through toString. (StarJson.cpp:181–192,220–224,264–280,426–454,526–545,850–856,1026–1036.)
- RectF uses RectF(jsonToRectD(v)), narrowing endpoints. RectD accepts [xmin,ymin,xmax,ymax] through getDouble or [[xmin,ymin],[xmax,ymax]] through two sequential jsonToVec2D calls. Box stores its endpoints as supplied. Polygon(Box) emits min, (max.x,min.y), max, (min.x,max.y). The rectangle path does not run the winding fix. (StarJsonExtra.cpp:23–28,135–160; StarRect.hpp:324–341,826–827; StarPoly.hpp:236–239; StarForceRegions.cpp:56–59,144–147.)
- PolyD/F/I adapters are distinct. Each starts empty, iterates a required array, appends vertices through jsonToVec2D/F/I, then runs fixInsideOutPoly. Each vertex must be a two-element array. D uses double, F narrows to float, and I uses getInt/toInt with float truncation before int vector conversion. The fix reverses all vertices only when sides() > 2 and (side(1).diff() ^ side(0).diff()) > 0. (StarJsonExtra.cpp:23–45,238–263; StarJsonExtra.hpp:375–382; StarJson.cpp:181–207,340–355; StarPoly.hpp:315–316,341–350; StarLine.hpp:54–56.)

## 4. Methods

| Region | Bounds and translate | Equality field order |
|---|---|---|
| Directional | region.boundBox(); add offset to each vertex. (StarForceRegions.cpp:67–73; StarPoly.hpp:363–366,492–497.) | region, xTargetVelocity, yTargetVelocity, controlForce, categoryFilter (StarForceRegions.cpp:75–78) |
| Radial | withCenter(center, filled(outerRadius)) gives center ± outerRadius/2 per axis. Translate adds offset to center alone. (StarForceRegions.cpp:109–115; StarRect.hpp:316–318; StarVector.hpp:281–283.) | center, outerRadius, innerRadius, targetRadialVelocity, controlForce, categoryFilter (StarForceRegions.cpp:117–120) |
| Gradient | region.boundBox(); translate region and then both gradient endpoints. (StarForceRegions.cpp:155–162; StarPoly.hpp:363–366,492–497; StarLine.hpp:108–111.) | region, gradient, baseTargetVelocity, baseControlForce, categoryFilter (StarForceRegions.cpp:164–167) |

Poly bounds start at Rect::null(), using max finite as min and lowest finite as max, then combine componentwise. Empty retains sentinel. Poly equality compares vertex sequence. Line equality compares ordered endpoints. (StarPoly.hpp:422–424,492–497; StarRect.hpp:272–274,381–384; StarLine.hpp:126–128.)

## 5. DataStream

| Payload | Read and write order | Source |
|---|---|---|
| Filter | type, categories | StarForceRegions.cpp:30–40 |
| Directional | region, xTargetVelocity, yTargetVelocity, controlForce, categoryFilter | StarForceRegions.cpp:80–96 |
| Radial | center, outerRadius, innerRadius, targetRadialVelocity, controlForce, categoryFilter | StarForceRegions.cpp:122–140 |
| Gradient | region, gradient, baseTargetVelocity, baseControlForce, categoryFilter | StarForceRegions.cpp:169–185 |
| Variant | uint8 tag 0 Directional, 1 Radial, 2 Gradient, followed by active payload. Out-of-range tags throw BadVariantType. | StarForceRegions.hpp:88; StarDataStreamExtra.hpp:245–260; StarVariant.hpp:13–16,168–183,513–515,648–662 |

- Enum uses std::underlying_type and reads with a cast without validation. Width/sign follow ABI. On a 32-bit enum ABI the tags 0/1 of the filter each take four bytes. Float is sizeof(float) bytes using configured byte order. Default big-endian. (StarForceRegions.hpp:10; StarDataStream.hpp:204–215; StarDataStream.cpp:11–14,87–97,111–115,157–167,181–185.)
- Vec2F writes fixed array x,y without count. Line2F and standalone RectF serialize min then max, each a Vec2F. Line min/max are endpoints in original order. A region sourced from rectRegion goes out as polygon. (StarVector.hpp:11,220; StarDataStreamExtra.hpp:42–54,215–227,340–352; StarLine.hpp:35–36,66–80; StarForceRegions.cpp:56–59,80–95,144–147,169–184.)
- PolyF writes unsigned VLQ count then Vec2F vertices in order. Reader clears and inserts directly, bypassing winding correction. Generic Polygon<DataT> codec covers D/I with their component scalar codecs. (StarDataStreamExtra.hpp:203–213; StarDataStream.hpp:328–343,365–373; StarPoly.hpp:157–159; StarJsonExtra.cpp:238–263.)
- Maybe<float> writes a bool byte 00/01 and a float only when present. Read treats any nonzero byte as true, and resets for zero. (StarDataStreamExtra.hpp:279–310; StarDataStream.cpp:55–58,123–128.)
- StringSet uses SetMixin. Unsigned VLQ count then String elements in hash iteration order, unsorted. Read clears and inserts. Each default String is unsigned VLQ byte length then UTF-8 bytes. Null-terminated mode uses bytes then 00 and reads through first 00. VLQ uses most significant seven-bit groups first with high-bit continuation. Invalid unterminated VLQ raises “Error reading VLQ encoded integer!” if enough bytes were available to reach the limit. (StarString.hpp:364; StarSet.hpp:108; StarDataStreamExtra.hpp:131–141; StarDataStream.hpp:328–343,365–373; StarDataStream.cpp:11–14,193–195,210–217,285–333; StarVlqEncoding.hpp:7–51.)

## 6. Validity

No region validity/check member. Filter check only tests categories. Parsing enforces conversions but has no constraints on radii, gradient length or polygon vertex count. Direct stream reads also lack those checks. (StarForceRegions.hpp:9–90; StarForceRegions.cpp:18–24,54–65,80–107,122–153,169–185.)

## 7. Deferred dependencies and injection points

Keep polygon construction, winding, ordered equality, translation, bounds, and ordered line endpoints at the geometry boundary. Defer polygon overlap/area and World geometry behavior to the consumers. Injection seams are jsonToPhysicsForceRegion at producers and the PhysicsEntity/World force lists at MovementController. PhysicsObject, Projectile, Vehicle, Monster and ActiveItem provide authored data. WorldClient and WorldServer append directional regions. (StarPoly.hpp:224–245,363–366,422–424,492–497; StarJsonExtra.hpp:375–382; StarLine.hpp:35–56,108–111; StarForceRegions.cpp:187–197; objects/StarPhysicsObject.cpp:14,86–90; StarProjectile.cpp:978; StarVehicle.cpp:67; StarMonster.cpp:629; items/StarActiveItem.cpp:463–470; interfaces/StarWorld.hpp:134; StarMovementController.cpp:741–806; StarWorldClient.cpp:2524–2526,2824–2870; StarWorldServer.cpp:2725–2727,3080–3124.)

## 8. Test vectors and exact diagnostics

Derived expected results, not executed against a native build.

- Directional {"type":"dIrEcTiOnAlFoRcErEgIoN","rectRegion":[1,2,5,8],"xTargetVelocity":0,"yTargetVelocity":null,"controlForce":4} gives [(1,2),(5,2),(5,8),(1,8)], X present zero, Y absent, default filter. Nested rectangle [[1,2],[5,8]] gives the same region. Offset (3,-1) gives bounds (4,1)–(8,7). (StarForceRegions.cpp:42–73,187–197; StarJson.cpp:540–545,854–856; StarJsonExtra.cpp:135–160; StarPoly.hpp:236–239,363–366,492–497.)
- Use polyRegion [[0,0],[0,2],[4,2]] with rectRegion [10,10,20,20]. Polygon wins and reverses to [(4,2),(0,2),(0,0)], bounds (0,0)–(4,2). For D/F/I exercise [[1.75,-2.75],[3,4]], first vertex (1.75,-2.75) for D/F and (1,-2) for I. An empty polygon has null bounds. (StarForceRegions.cpp:54–69; StarJsonExtra.cpp:23–45,238–263; StarJsonExtra.hpp:375–382; StarJson.cpp:200–207; StarPoly.hpp:492–497.)
- Radial {"type":"RadialForceRegion","center":[10,20],"outerRadius":8,"innerRadius":2,"targetRadialVelocity":-3,"controlForce":4} has bounds (6,16)–(14,24). Offset (-2,3) gives center (8,23), bounds (4,19)–(12,27). Null or absent center gives (0,0), bounds (-4,-4)–(4,4). (StarForceRegions.cpp:98–115; StarJsonExtra.cpp:30–35; StarMaybe.hpp:56,290–295,359–364; StarRect.hpp:316–318; StarVector.hpp:325; StarArray.hpp:113–114.)
- Gradient {"type":"GradientForceRegion","rectRegion":[1,2,5,8],"gradient":[[2,3],[2,9]],"baseTargetVelocity":6,"baseControlForce":2}. Offset (3,-1) gives endpoints (5,2),(5,8) and bounds (4,1)–(8,7). Reversing endpoints changes equality. (StarForceRegions.cpp:142–167; StarJsonExtra.cpp:273–275; StarLine.hpp:108–111,126–128.)

Category check expectations (StarForceRegions.cpp:18–24,42–52; StarSet.hpp:222–229; StarString.hpp:364–366).

| Other set | Whitelist {ship} | Blacklist {ship} | Empty whitelist | Empty blacklist |
|---|---|---|---|---|
| {} | false | true | false | true |
| {ship} | true | false | false | true |
| {air} | false | true | false | true |
| {air,ship} | true | false | false | true |
| {SHIP} | false | true | false | true |

Round-trip all three fixtures as concrete and variant values. Compare equality and require full consumption. Decode over a populated polygon/set/Maybe to exercise clear/reset. Under default settings and 32-bit enum/binary32 ABI, Whitelist {ship} is hex 00000000 01 04 73686970 and empty Blacklist is 00000001 00. Directional polygon prefix is 04 3f800000 40000000 40a00000 40000000 40a00000 41000000 3f800000 41000000. Directional suffix is 01 00000000 00 40800000 00000001 00. Radial is 41200000 41a00000 41000000 40000000 c0400000 40800000 00000001 00. Gradient uses the same polygon prefix then 40000000 40400000 40000000 41100000 40c00000 40000000 00000001 00. Variant prepends 00/01/02 respectively. (StarForceRegions.cpp:26–40,75–96,117–140,164–185; StarDataStreamExtra.hpp:42–54,131–141,203–227,245–260,279–310,340–352; StarDataStream.hpp:204–215,328–343; StarDataStream.cpp:11–14,55–58,87–97,111–115,285–333; StarVariant.hpp:15,168–183.)

| Failure | Exact message or template | Source |
|---|---|---|
| Non-object keyed get/opt/optFloat | Cannot call get with key on Json type {}, must be Object type | StarJson.cpp:426–429,526–545,1026–1036 |
| Direct Directional/Gradient on non-object | contains() called on improper json type | StarJson.cpp:327–332; StarForceRegions.cpp:54–59,142–147 |
| Missing required key, e.g. rectRegion, gradient, type, controlForce | No such key in Json::get("{}") | StarJson.cpp:426–454; StarForceRegions.cpp:54–63,98–105,142–151,187–189 |
| Null type | Cannot convert from null to string | StarJson.cpp:220–224,452–454 |
| Unknown type | No such physics force region type '{}' | StarForceRegions.cpp:187–197 |
| Null selected polyRegion; direct jsonToStringSet(null) | Improper conversion to JsonArray from null | StarJson.cpp:244–258; StarJsonExtra.cpp:247–254,310–315; StarForceRegions.cpp:56–59 |
| rectRegion null / [1,2,3] | Json not an array in jsonToRectD / Json not an array of proper size in jsonToRectD | StarJsonExtra.cpp:135–160 |
| rectRegion [[1],[3,4]] | Inner position not well formed in jsonToRectD: {} wrapping Json not an array of size 2 in jsonToVec2D via outputException(e, true) | StarJsonExtra.cpp:23–28,145–151; StarException_windows.cpp:231–237 |
| Malformed F/D/I vector shape | Json not an array of size 2 in jsonToVec2F / Json not an array of size 2 in jsonToVec2D / Json not an array of size 2 in jsonToVec2I | StarJsonExtra.cpp:23–45 |
| gradient {} / [[0,0]] | Cannot call get with index on Json type object, must be Array type / Json::get(1) out of range | StarJson.cpp:334–338,1016–1024; StarJsonExtra.cpp:273–275 |
| Required float null / optFloat string / bool float component | Improper conversion to double from null / Improper conversion to double from string / Improper conversion to double from bool | StarJson.cpp:181–192,344–346,436–438,540–545 |
| PolyI null component | Improper conversion to int from null | StarJson.cpp:200–207,352–354; StarJsonExtra.cpp:41–45,256–263 |
| Both lists non-null including [] and false | Cannot specify both a physics category whitelist and blacklist | StarForceRegions.cpp:42–51; StarJson.cpp:526–531,854–856 |
| Sole list false / [null] | Improper conversion to JsonArray from bool / Cannot convert from null to string | StarJsonExtra.cpp:310–315; StarJson.cpp:220–224,244–258 |
| Both lists null / null plus [] blacklist / null plus [] whitelist | Empty Blacklist / empty Blacklist / empty Whitelist | StarForceRegions.cpp:42–52; StarJson.cpp:526–531,854–856 |

Precedence tests: a missing or invalid type fails before shape. Directional polyRegion null beats invalid X and a list conflict. Once shape is valid, bad X beats bad Y, and missing controlForce beats the list conflict. Radial center [] beats missing outerRadius, while null center permits the missing-radius error. Gradient missing gradient beats missing baseTargetVelocity after valid shape. Avoid fixing argument error order for two independently malformed arguments to the same constructor. Substitution names are lowercase and rendered wrapper context can vary. (StarForceRegions.cpp:54–65,98–107,142–153,187–197; StarJsonExtra.cpp:23–45,142–151,273–275; StarJson.cpp:30–47; StarException_windows.cpp:224–237.)

## 9. Open questions and risks

- Preserve the radial half-extent for parity. Consumer broad phase uses boundBox() and can miss overlap with the outer part of the full radius used in its later distance test. (StarForceRegions.cpp:109–111; StarRect.hpp:316–318; StarMovementController.cpp:756–760,770–780.)
- Degenerate shape, equal radii, zero inner radius and zero gradient length are accepted by parsing. Consumer divisions involve those values and body area. Review the degenerate-data policy at that boundary. (StarForceRegions.cpp:54–65,98–107,142–153; StarMovementController.cpp:763–793.)
- Verify ABI and stream settings before adopting the hex fixtures for interoperability. For multi-element sets, assert semantic equality or take an actual original-runtime fixture if byte order of entries matters. (StarForceRegions.hpp:10; StarSet.hpp:108; StarDataStream.hpp:204–215,328–343; StarDataStream.cpp:11–14.)
