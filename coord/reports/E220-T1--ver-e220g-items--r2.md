# E220-T1 — ver-e220g-items — r2

**Verdict: ACCEPT.** Every r1 blocker B1–B9 in E220g part 3 (items, `ToolUser`, armor/tools/currency, `ItemDrop`, Lua bindings) is fixed in `main.blood` and matches the cited OpenStarbound C++ originals. The new regression block `bloodbound.E220g r2 blocker regressions` (`main.blood:116173-116378`) is real: on the pre-r11 `main.blood` (`ba33319`) it fails at the first B1 counterexample (`5.0 != 6.0`), and a 26-case per-blocker counterexample suite (one or more per B1–B9) fails 26/26 on `ba33319` and passes 26/26 on `c4bdbee`. No verified blocker or wrong test expectation remains in part 3.

Verified snapshot: `main.blood` 116 378 lines, SHA256 `1faa60fc099d7cd786a860ae4cdaf573ab2900e7716f4b3202f79d219c1d443a` (matches task); git HEAD `c4bdbee73fcf54c5f4f3b587c8f7fde1e8d90722`; `git diff ba33319..c4bdbee -- main.blood` = 551 changed lines (370 insertions, 181 deletions). No tracked source file was modified; scratch copies for the old-code regression runs lived under `~/.capy/work` only.

## Read

- **Blood (`main.blood`)**: diff `ba33319..c4bdbee` (`eg_color_from_json`, `arm_directives_nonempty`/`arm_build`, `tui_update_beam`, `tui_fire`, `tu_net_read_delta`, `idrop_throw_drop`, `idrop_epoch_json`/`idrop_disk_store`, `flua_call`, updated tests, appended r2 block); current code `95320-95400`, `96420-96720`, `97110-97820`, `99470-99525`, `99940-100085`, `100185-100270`; updated tests `111650-111710`, `111769-111835`, `112128-112225`; r2 block `116173-116378`; test helpers `110621-110714`, `111155`.
- **Original C++ (`OpenStarbound/source`, read-only)**: `game/interfaces/StarBeamItem.cpp:60-89,140-160`; `core/StarVector.hpp:290-313,525-537`; `core/StarMathCommon.hpp:23-38`; `game/StarGameTypes.hpp:163-166`; `base/StarWorldGeometry.hpp:210-232`; `game/items/StarTools.cpp:52-119,184-201,295-316,407-498,538-583,693-729`; `game/interfaces/StarToolUserItem.cpp:7-45`; `game/StarWiring.hpp:53-66`; `game/items/StarArmors.cpp:20-62,98-108`; `core/StarDirectives.cpp:1-176,189-239`; `game/StarHumanoid.cpp:558,580,606,628`; `core/StarMaybe.hpp:8,196-208,224-229`; `core/StarException.hpp:77-93`; `core/StarException_windows.cpp:158-193`; `game/scripting/StarFireableItemLuaBindings.cpp:139-144`; `game/StarNpc.cpp:1219-1221`; `game/StarPlayer.cpp:1684-1706`; `game/StarStatSet.cpp:192-199`; `game/StarToolUser.cpp:696-729`; `core/StarIODevice.hpp:10`; `core/StarIODevice.cpp:19-29`; `core/StarDataStreamDevices.cpp:39-42,125-129`; `core/StarColor.cpp:9-51,78-85,219-231,311-313,749-774`; `core/StarEncode.cpp:17-64`; `core/StarJsonExtra.cpp:212-226`; `core/StarJsonExtra.hpp:296-304`; `core/StarString.cpp:28-33`; `core/StarString.hpp:356-375`; `game/StarItemDrop.cpp:46-61,88-129`; `game/StarGameTimers.cpp:118-127`.
- **Reports/wiki**: `coord/reports/E220-T1--ver-e220g-items--r1.md`, `coord/reports/E220-T1--orc-impl--r11.md`, `wiki/m15g-npc-humanoid-items.md`, `wiki/m20h-brush-entity-damage.md` (round half away from zero note).

## Comparison

| Blocker | Original C++ | Blood (`c4bdbee`) | Result |
|---|---|---|---|
| B1 `BeamItem::update` dest | TileGroup `aimPosition().round()` = `std::round` half away from zero (`StarBeamItem.cpp:69-70`, `StarVector.hpp:306-313`, `StarMathCommon.hpp:28`); Object `centerOfTile` = `floor + 0.5` (`StarBeamItem.cpp:73-74`, `StarGameTypes.hpp:163-166`); `geometry().diff` subtracts position (`StarWorldGeometry.hpp:224-227`) | `std.f64.round` at `97608-97612`; `floor + 0.5` at `97616-97621`; subtract position; f64→f32→f64 on dest (`97622-97623`) | **Fixed**, matches |
| B2 `WireTool::fire` | `owner()` then `world()`; `if (ownerp && worldp && m_wireConnector)`; gate `isAdmin \|\| inToolRange`; `swing()` result: Connect(0), Mismatch(1), Protected(2) fire; Nothing(3) does not (`StarTools.cpp:295-316`, `StarWiring.hpp:55-60`) | `owner` error if `!has_owner`; skip if `!world_has \|\| !connector`; gate; fire if `wire_swing_result != 3` (`97766-97776`) | **Fixed**, matches on enum 0/1/2/3 |
| B3 tool fire gating/errors | Harvesting/Tilling/Wire call `owner()` first, then `world()`; BeamMining/Painting call `world()` first, then `owner()`; all four gate on `isAdmin \|\| inToolRange` and only fire when `used`; MiningTool no-ops when `!initialized()`; Painting Alt cycles before `world()`/`owner()` (`StarTools.cpp:52-119,184-201,407-498,538-583,693-729`, `StarToolUserItem.cpp:23-45`) | Harvesting/Tilling/Wire return `Not initialized in ToolUserItem::owner`; BeamMining/Painting return `...::world`; gate `(is_admin \|\| in_tool_range) && world_used` (+ `world_has` where C++ derefs/checks world); MiningTool stays `rt.initialized` no-op; Painting Alt branch before owner checks (`97731-97808`) | **Fixed**, matches |
| B4 `ownerFullEnergy` Maybe | `*resourcePercentage("energy")` throws `InvalidMaybeAccessException()`; `what()` = `(InvalidMaybeAccessException)` (`StarMaybe.hpp:8,227`, `StarException.hpp:84`, `StarException_windows.cpp:170-190`, `StarNpc.cpp:1219-1221`, `StarStatSet.cpp:192-196`) | returns `(InvalidMaybeAccessException)` at `100260` | **Fixed**, matches |
| B5 NetItem delta EOF | `ds.read<uint8_t>()` → `readData` → `readFull` → `EofException("Failed to read full buffer in readFull, eof reached.")`; `what()` = `(EofException) ...` (`StarToolUser.cpp:696-729`, `StarIODevice.cpp:19-29`, `StarDataStreamDevices.cpp:39-42,125-129`) | returns `(EofException) Failed to read full buffer in readFull, eof reached.` at `99517` | **Fixed**, matches |
| B6 `eg_color_from_json` string | `Color(String)`: `#` → `hexToVec4B` (3/4/6/8, non-hex nibbles decode 0; other sizes throw `Improper size N for hex string '<rest>' in Color::hexToVec4B`); otherwise 20 named colors ASCII case-insensitive (`Color::NamedColors`), else `Named color <name> not found` (`StarColor.cpp:9-51,221-231,311-313,749-774`, `StarEncode.cpp:17-64`, `StarString.cpp:28-33`) | delegates to `color_from_hex`/`color_from_name` (`95361-95374`), which implement the same 20 colors, ASCII folding, nibble-0 decode, sizes and error texts (`300-308`, `452-493`, `7326-7331`) | **Fixed**, matches |
| B7 armor `Directives` | `Directives` parses non-empty `?`-splits; all-`?`/empty is empty (`operator bool` false, `stringPtr()` null); if empty, replaced by `"?" + colorOptions.wrap(colorIndex)`; flip `+tail` joins `*directivesStr + tail` only when `directivesStr` non-null, else raw; `flipping()` = `m_flipDirectives.isValid()` (`StarArmors.cpp:29-45,98-108`, `StarDirectives.cpp:145-176,189-217,233-239`) | `arm_directives_nonempty` (`96429-96437`); normalize directives and flip to `""` when empty; explicit `?` fallback via colorOptions; `+` join only when `directives.len() > 0`; `has_flip=true` for any string flipDirectives (`96516-96558`) | **Fixed**, matches |
| B8 `throwDrop` zero direction | `if (direction != Vec2F()) setVelocity(velocity + vnorm(direction) * throwSpeed)`; otherwise velocity stays default `(0,0)` (`StarItemDrop.cpp:46-61`, `StarNetElementBasicFields.hpp:56`) | `if dir_x != 0.0 \|\| dir_y != 0.0 { ... }`; fresh `idrop_new` velocity `(0,0)` (`100013-100017`, `99951`) | **Fixed**, matches |
| B9 `ItemDrop::diskStore` timers | `m_dropAge.toJson()` / `m_ageItemsTimer.toJson()` = `{"lastEpochTime": jsonFromMaybe(Nothing)=null, "elapsedTime": <double>}` (`StarItemDrop.cpp:119-129`, `StarGameTimers.cpp:118-127`, `StarJsonExtra.hpp:296-304`) | `idrop_epoch_json` emits `{"lastEpochTime":null,"elapsedTime":<value>}` for both keys (`100064-100078`) | **Fixed**, matches |

No regression found in the corrected functions: removed `eg_hex_val`/`eg_hex_nibble` have no dangling references; `color_from_hex`/`color_from_name` are pre-existing helpers matching C++ (`StarColor.cpp`, `StarEncode.cpp`); `arm_directives_nonempty` is only called from `arm_build`; `idrop_epoch_json` is only called from `idrop_disk_store`; no other test asserts the old error strings or old values.

## Independent recomputations (counterexample vectors)

Expected values are hand-derived from the cited C++ lines; "new actual" is the passing assertion on `c4bdbee`; "old actual" is the observed failure output from running the same vector against `ba33319` in a scratch workspace.

| Blocker | Input | Expected from C++ | Old `ba33319` actual | New `c4bdbee` actual |
|---|---|---|---|---|
| B1 TileGroup | aim `(5.7, 2.3)`, pos `(0,0)` | `std::round` = `(6, 2)` (`StarBeamItem.cpp:69-70`) | `beam_dest_x = 5.0` (`5.0 != 6.0`) | `(6.0, 2.0)` pass |
| B1 TileGroup negative/tie | aim `(-2.5, -0.5)` | `std::round(-2.5)=-3`, `std::round(-0.5)=-1` (half away from zero) | floor also gives `(-3,-1)` (passes; guards against ties-to-even) | `(-3.0, -1.0)` pass |
| B1 Object `centerOfTile` | aim `(5.0, 2.0)` | `floor + 0.5` = `(5.5, 2.5)` (`StarBeamItem.cpp:73-74`, `StarGameTypes.hpp:163-166`) | `(5.0, 2.0)` (`5.0 != 5.5`) | `(5.5, 2.5)` pass |
| B2 Connect | connector true, result `0`, range true | fires (`Connect` branch, `StarTools.cpp:306-308`) | no fire (bool fail) | fires pass |
| B2 Mismatch/Protected | result `1`/`2` | fires (`309-312`) | result 1 fires; result 3 fires wrongly | fires pass |
| B2 Nothing | result `3` | no fire | fires (`true != false`) | no fire pass |
| B2 range gate | result `1`, admin false, range false | no fire (`304`) | fires (`true != false`) | no fire pass |
| B2 admin bypass | result `0`, admin true, range false | fires | fires | fires pass |
| B2 connector missing | connector false, range true, result `0` | no fire (`302`) | no fire | no fire pass |
| B2 uninitialized | `has_owner=false` | `Not initialized in ToolUserItem::owner` (`StarToolUserItem.cpp:23-27`) | `""` (no error) | owner error pass |
| B3 Harv/Till/Beam/Paint range gate | admin false, range false, `world_used=true` | no fire (`StarTools.cpp:191,560,422,711`) | all four fire (`true != false`) | no fire pass |
| B3 admin bypass | admin true, range false | fires for all four | fires | fires pass |
| B3 world used | `world_used=false`, range true | no fire (`used` false) | no fire | no fire pass |
| B3 world missing | `world_has=false`, range true | no fire (`worldp` null) | no fire | no fire pass |
| B3 uninitialized owner order | dead owner, Harv/Till/Wire | `Not initialized in ToolUserItem::owner` (`188,544,299`) | `""` | owner error pass |
| B3 uninitialized world order | dead owner, BeamMining/Painting primary | `Not initialized in ToolUserItem::world` (`413,705`) | `""` | world error pass |
| B3 miner uninitialized | `tui_new(miner)`, dead owner | no-op, no error (`58`) | no-op, no error | pass |
| B3 painter Alt uninitialized | Alt, edge=true, dead owner, colorIndex 0 of 2 | cycles to index 1, no error (`697-701`) | cycles to 1 (passes) | cycles to 1 pass |
| B4 `ownerFullEnergy` | resource `energy` without maxValue | `(InvalidMaybeAccessException)` (`StarMaybe.hpp:227`, `StarException.hpp:84`, `StarException_windows.cpp:170-190`) | `InvalidMaybeAccessException` | `(InvalidMaybeAccessException)` pass |
| B5 empty/truncated delta | `[]`; `[{code:1,desc:null}]` | `(EofException) Failed to read full buffer in readFull, eof reached.` (`StarToolUser.cpp:699`, `StarIODevice.cpp:19-29`) | `Unexpected end of stream in NetItem::readNetDelta` | EofException text pass |
| B6 named colors | `orange`, `White`, `clear`, `cornflowerblue` | `(255,180,47,1)`, `(1,1,1,1)`, `(0,0,0,0)`, `(100,149,237,1)` (`StarColor.cpp:9-51,221-231`) | rejected (`Named color ... not found` / case-sensitive) | pass |
| B6 hex non-nibbles | `#zzzzzz`, `#zzz` | nibbles 0 → `(0,0,0,1)` (`StarEncode.cpp:17-64`, `StarColor.cpp:749-763`) | error rejected | pass |
| B6 hex error / unknown name | `#zz`, `nope` | `Improper size 2 for hex string 'zz' in Color::hexToVec4B`; `Named color nope not found` (`770`, `229`) | same (guard) | same pass |
| B7 no directives + `+flipy` | default directives/colorOptions, flip `+flipy` | directives `""`; flip `"+flipy"`; flipping true (`StarArmors.cpp:29-45`) | directives `"?"` (`"?" != ""`) | pass |
| B7 explicit `?` + colorOptions `["a"]` | directives `"?"`, colorIndex 0 | `Directives("?")` empty → `"?a"` (`StarArmors.cpp:33-35`, `StarDirectives.cpp:233-239`) | `"?"` (`"?" != "?a"`) | `"?a"` pass |
| B7 `"??"` + `+flipy` | directives `"??"`, flip `+flipy` | directives `""`; flip `"+flipy"` | directives `"??"` | pass |
| B7 `"?flipx"` + `+flipy` | directives `"?flipx"`, flip `+flipy` | `"?flipx"` / `"?flipxflipy"` (`41-42`) | `"?flipx"` / `"?flipxflipy"` (passes) | pass |
| B8 `throwDrop` zero direction | item sword, pos `(1,2)`, vel `(3,4)`, dir `(0,0)` | velocity stays `(0,0)` (`StarItemDrop.cpp:54-55`) | `3.0 != 0.0` | `(0,0)` pass |
| B8 non-zero direction | dir `(3,4)`, vel `(3,4)`, speed 20 | `(3,4)+vnorm(3,4)*20 = (15,20)` | same | `(15,20)` pass |
| B9 `diskStore` timers | zero state; `drop_age=1.25`, `age_items_timer=0.5` | `{"lastEpochTime":null,"elapsedTime":0.0}` / `1.25` / `0.5` (`StarGameTimers.cpp:118-127`) | plain numbers (`0.0` vs object fail) | epoch objects pass |

## Commands

All Blood commands used `BLOOD_CACHE_DIR='D:\Projects\BloodStarBound\.blood-cache'`, `PATH="/d/Apps/LLVM/bin:$PATH"`, `B="/d/Projects/RobloxExternal App/blood-runtime/bin/blood.exe"`, cwd `D:/Projects/BloodStarBound/BloodBound`.

| Command | Actual output |
|---|---|
| `git rev-parse HEAD`, `git status --short`, `sha256sum main.blood`, `wc -l main.blood` | `c4bdbee73fcf54c5f4f3b587c8f7fde1e8d90722`; status empty; `1faa60fc099d7cd786a860ae4cdaf573ab2900e7716f4b3202f79d219c1d443a *main.blood`; `116378 main.blood` |
| `git diff --stat ba33319..c4bdbee -- main.blood` | `main.blood \| 551 +++...` (`370 insertions(+), 181 deletions(-)`) |
| `"$B" check main.blood` | `ok: check`, exit 0, real `0m26.374s` |
| `"$B" test --engine native main.blood -k 'bloodbound.E220g'` | `ok listed=0 picked=56 executed=56 passed=56 failed=0 skipped=0 refused=0`, exit 0, real `0m26.722s` |
| `"$B" test --engine native main.blood` | `ok listed=0 picked=498 executed=498 passed=498 failed=0 skipped=0 refused=0`, exit 0, real `0m50.823s` |
| scratch `~/.capy/work/oldtest`: `git show ba33319:main.blood` (116 189 lines, SHA256 `1ab5bc0d...`) + r2 block `main.blood:116173-116378`; `"$B" test --engine native main.blood -k 'r2 blocker regressions'` | `bloodbound.bloodbound.E220g r2 blocker regressions ... fail ... (main.blood:116203)` `5.0000000000000000e+00 != 6.0000000000000000e+00`; `listed=0 picked=1 executed=1 passed=0 failed=1 skipped=0 refused=0`, exit 1, real `0m37.791s` |
| scratch old `ba33319` + 26 per-blocker counterexample tests (`-k 'r2old'`) | `listed=0 picked=26 executed=26 passed=0 failed=26 skipped=0 refused=0`, exit 1, real `0m18.262s`; outputs include `5.0 != 6.0`, `5.0 != 5.5`, `true != false` (B2/B3 gates), `"" != "Not initialized in ToolUserItem::owner"`, `"" != "...::world"`, `"InvalidMaybeAccessException" != "(InvalidMaybeAccessException)"`, `"Unexpected end of stream in NetItem::readNetDelta" != "(EofException) Failed to read full buffer in readFull, eof reached."`, `"?" != ""`, `"?" != "?a"`, `"??" != ""`, `3.0 != 0.0`, B6/B9 assert failures |
| scratch current `c4bdbee` + same 26 counterexample tests (`-k 'r2old'`) | `ok listed=0 picked=26 executed=26 passed=26 failed=0 skipped=0 refused=0`, exit 0, real `0m20.150s` |

Note: the r1 report recorded SHA256 `0379dc5e...` for the 116 189-line pre-fix snapshot; the `ba33319:main.blood` blob is 116 189 lines with SHA256 `1ab5bc0d...`, and its content matches all r1-cited line ranges (`97645-97658`, `100093-100102`, etc.). The old-code runs above used that blob (the exact `ba33319..c4bdbee` diff base).

## Findings

No blocking findings. All r1 part-3 blockers B1–B9 are resolved with C++-faithful code and real regression coverage:

- B1: `97608-97621` uses `std.f64.round` (half away from zero; verified with `-2.5/-0.5`) and `floor + 0.5`; r2 block asserts TileGroup `(5.7,2.3)→(6,2)`, negative `(-2.5,-0.5)→(-3,-1)`, Object `(5.0,2.0)→(5.5,2.5)`.
- B2: `97766-97776` gates on `is_admin || in_tool_range`, skips missing world/connector, fires for SwingResult 0/1/2, not 3, and errors `Not initialized in ToolUserItem::owner`; r2 block covers all cases.
- B3: `97749-97808` gates Harvesting/Tilling/BeamMining/PaintingBeam primary on `is_admin || in_tool_range`, honors `world_has`/`world_used`, matches C++ `owner()`/`world()` error order, keeps MiningTool no-op when uninitialized, and cycles PaintingBeam Alt before owner checks; r2 block covers range/admin/world flags, all five error cases, miner no-op and painter Alt.
- B4: `100260` returns `(InvalidMaybeAccessException)`; r2 block tests a resource with no maxValue.
- B5: `99517` and updated test `111697` return/assert `(EofException) Failed to read full buffer in readFull, eof reached.`; r2 block tests empty and truncated streams.
- B6: `95361-95374` delegates to C++-faithful `color_from_hex`/`color_from_name`; r2 block tests `orange`, `White`, `clear`, `cornflowerblue`, `#zzzzzz`, `#zzz`, `#zz` error, `nope` error.
- B7: `96429-96558` normalizes empty/all-`?` directives to `""`, replaces explicit empty directives via `?` + color option, joins `+` flip only for non-empty directives, and sets `has_flip` for any string `flipDirectives`; existing test `111813-111822` and r2 block cover d16a/d16b/d16c/d16d/d16e/`??`/`?flipx`.
- B8: `100013-100017` leaves velocity `(0,0)` for zero direction; test `112179-112184` updated and verified (`(0,0)` zero-dir, `(15,20)` non-zero dir).
- B9: `100064-100078` writes `EpochTimer` objects for `dropAge`/`ageItemsTimer`; test `112207-112218` asserts zero and non-zero values.

Test-expectation audit: every wrong expectation listed in r1 is corrected to the C++ value (`nd5` EofException at `111697`; armor `d16a/d16c` at `111813-111822`; `throwDrop` zero-dir at `112181`; `ItemDrop` diskStore timers at `112207-112218`). No other part-3 test still asserts a pre-fix value; full suite passes 498/498.

## Deferred / risks

- Non-blocking r1 deferred items remain as documented (do not block E220g): `eg_j_arr_def` null handling for item `pickupSounds`/`itemTags`; bag out-of-range/throw differences; versioned wrapper error order; `idrop_new` `clientEntityMode` validation and `idconfig` defaults; `owning_entity` sentinel (`-1` vs C++ `NullEntityId=0`); `aw_net_load` net flags; f32 rounding of cooldown subtraction; `ItemDrop` physics/combine/update; tool world/sound side effects; drawables/particles; `Color` components stored f64 in `EgColor` (array branch unchanged; string branch now comes from f32 `StarColor`).
- Minor non-blocking observations from r2: `WireTool::fire` tests `wire_swing_result != 3i64`, so an out-of-enum value `4+` would fire where C++ explicit `Connect`/`Mismatch`/`Protected` branches would not; `WireConnector::SwingResult` only defines 0–3 (`StarWiring.hpp:55-60`) and no implementation returns other values, so behavior is equivalent for valid enum inputs.
- The r2 block's Object `centerOfTile` vector uses an integer aim `(5.0,2.0)→(5.5,2.5)`; negative/fractional Object aims (e.g. `(-2.5,-0.5)→(-2.5,-0.5)`) are verified statically (`floor + 0.5` matches `centerOfTile`) but not exercised as a test vector. Similarly the TileGroup negative vector `(-2.5,-0.5)` passes on old `floor` too; it guards the half-away-from-zero implementation, while `(5.7,2.3)` is the old-code discriminator.
- The model convention `tui_init` sets `rt.initialized = owner.has_owner`, while non-mining `tui_fire` branches check `owner.has_owner` and `MiningTool` checks `rt.initialized`; all production callers (`tu_tick`, `flua_call`) keep them consistent, and the r2 tests pair `tui_new(...)` with `has_owner=false` for uninitialized cases.
- `EpochTimer` JSON key order is insertion order in Blood vs C++ `JsonObject` map order; comparisons use `star_json_equal`.

## Next step

E220g part 3 is independently verified ACCEPT on `main.blood` `1faa60fc…` (`c4bdbee`). Close the items/ToolUser/armor/ItemDrop/Lua-bindings portion of E220g and proceed with the remaining E220g r2 verifications (Npc; Humanoid/Species), then E220h.
