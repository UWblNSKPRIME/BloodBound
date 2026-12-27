# E217-T1 — Lua values, converters and bindings

Read-only source inspection. No VM, Blood build or tests were run. Source references are relative to OpenStarbound/source. H = core/StarLua.hpp, C = core/StarLua.cpp, CH = core/StarLuaConverters.hpp, CC = core/StarLuaConverters.cpp.

## 1. Inventory and public API

The requested rg file scan finds four top-level core implementation files (H, C, CH, CC). No separately named StarLuaUtils, StarLuaMath, StarLuaValue, LuaEngine or LuaContext units appeared. It also finds core/scripting/StarUtilityLuaBindings.hpp/.cpp, the game bindings below, test/lua_test.cpp, test/lua_json_test.cpp and the bundled Lua VM (extern/lua.h:18–19 identifies Lua 5.3). Lua integer/float default to long long/double, subject to build overrides (extern/luaconf.h:144–149).

| Symbol | Location |
|---|---|
| LuaEnginePtr, LuaException, LuaIncompleteStatementException, LuaInstructionLimitReached, LuaRecursionLimitReached, LuaConversionException | H:15–36 |
| LuaNilType, LuaBoolean, LuaInt, LuaFloat, LuaValue, LuaNil, stream operator and fmt formatter | H:38–47,125,266,2245. C:8–38 |
| LuaVariadic, luaUnpack, LuaTupleReturn constructors/assignment, luaTie, luaTupleReturn | H:49–98,1537–1616 |
| LuaHandle, LuaFunctionReturn, LuaWrappedFunction | H:101–120,1101–1139 |
| LuaReference constructors/assignment, equality, engine, handleIndex | H:130–147,1618–1634 |
| LuaString ptr/length/toString/view and symmetric string comparisons | H:150–175,1636–1706. C:768–799 |
| LuaTable get/set/contains/remove, including C-string overloads | H:177–199,1709–1736. C:40–46,802–855 |
| LuaTable length/rawLength, iterate/iterateWithSignature, getMetatable/setMetatable, rawGet/rawSet | H:201–224,1739–1766. C:48–61,857–916 |
| LuaFunction invoke, LuaThread Status/resume/pushFunction/status, LuaUserData is/get | H:227–264,1769–1796. C:517–540 |
| LuaCallbacks copyCallback/registerCallback/removeCallback/registerCallbackWithSignature/merge/callbacks | H:268–285,1800–1808. C:64–85 |
| LuaMethods registerMethod/registerMethodWithSignature/methods | H:289–300,1813–1828 |
| LuaContext RequireFunction, inherited table operations, getPath/containsPath/setPath, load/eval/setRequireFunction/setCallbacks/invokePath | H:306–351,1832–1852. C:87–116,918–1081 |
| LuaContext luaFrom/luaMaybeTo/luaTo, createString/createTable/createArrayTable/createFunction/createFunctionWithSignature/createUserData | H:356–387,1854–1907. C:118–128 |
| LuaNullTermWrapper, LuaNullEnforcer, LuaConverter, LuaUserDataMethods, LuaUserDataConverter, LuaProfileEntry | H:390–466,1910–1926. C:130–135. CH:14–30 |
| LuaEngine create/destructor, instruction/measuring/recursion/profiling settings, getProfile | H:472–516. C:209–449 |
| LuaEngine compile/debugInfo, luaFrom/luaMaybeTo/luaTo, createString/createTable/createArrayTable | H:525–559,1929–1979. C:451–508 |
| LuaEngine createFunction/createFunctionWithSignature/createWrappedFunction/createRawFunction/createFunctionFromSource/createThread/createUserData/createContext | H:565–585,1981–1990,2085–2099. C:510–515,542–560,1115–1191 |
| LuaEngine getGlobal/setGlobal/collectGarbage/setAutoGarbageCollection/tuneAutoGarbageCollection/memoryUsage/nullTerminate/setNullTerminated/addImGui | H:589–616,2102–2147. C:563–604 |
| bool, integral (including int), floating (including double) converters | H:753–765,768–816,819–843 |
| String/std::string/C-string/char array/Directives/LuaString, strict handle conversions, LuaValue/Maybe | H:846–911,915–988 |
| LuaMapConverter/LuaContainerConverter and List/HashSet/StaticList/SmallList/StringList/Set/Map/HashMap specializations | H:991–1080 |
| Json/JsonObject/JsonArray and insertJsonMetatable/jsonContainerToTable/tableToJsonContainer/jarrayCreate/jobjectCreate/jarray/jobject/jcontRemove/jcontSize/jcontResize/asInteger | H:1083–1099,1490–1534. C:137–207,1351–1579 |
| Pair/Vector/Matrix3/Rect/Polygon/Line/Variant/MVariant/Color/LuaCallbacks converters | CH:33,60,82,104,133,146,170,217,275,281. CC:13–59 |
| RpcPromise and AutoFailRpcPromiseKeeperPtr converters and userdata method factories | CH:287–325 |

Game wiring (paths below are relative to game/scripting unless indicated otherwise):

- Root: StarLuaComponents.cpp:9–15 installs sb/root/http. StarRootLuaBindings.hpp:13 and .cpp:72–80 build the root registry. Its assetJson is registered as Json(String) and forwards to the asset service (.cpp:465–467).
- World: StarLuaComponents.hpp:419 passes world and caller into makeWorldCallbacks (StarWorldLuaBindings.hpp:26–27; .cpp:243–254). entityPosition is Maybe<Vec2F>(int), returning position or absent (.cpp:617,1551–1557).
- Player: game/items/StarActiveItem.cpp:75 installs makePlayerCallbacks(player). StarPlayerLuaBindings.hpp:10 and .cpp:22 define the factory. uniqueId captures player and forwards uniqueId() (.cpp:289). Exact payload type unverified here.
- StarLuaComponents.cpp:37–51,161–169 rejects duplicate groups, installs immediately when a context exists, removes the context field on removal, and installs its groups after self/threads setup. StarLuaRoot.cpp:95–121 separately creates the context, sets require with a _SBLOADED guard marked before load, loads scripts, then installs its registered groups.
- StarLuaGameConverters.hpp/.cpp add per-game types. Header examples include InventorySlot/CollisionKind/CollisionSet (20/26/32), Path/PathFinder/Parameters (38/43/51), damage and liquid types (86/92/98), Drawable/Collection/Collectable (104/110/116) and BlackboardWeakPtr/AudioInstancePtr (145/153). Per-type behavior remains unverified in this core recon.
