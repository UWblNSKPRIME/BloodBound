# E111 M18d: StatusController script lifecycle model

## Sources read (original)
- `OpenStarbound/source/game/StarStatusController.cpp:413-441` init/uninit (master-only script init).
- `OpenStarbound/source/game/StarStatusController.cpp:524-530` tickMaster: primary + unique script updates run BEFORE duration decay.
- `OpenStarbound/source/game/StarStatusController.cpp:616-621` receiveMessage: primary first, orMaybe chain over uniques.
- `OpenStarbound/source/game/StarStatusController.cpp:777-790` removeUniqueEffect invokes script "onExpire" (cpp:780) before uninit/removal.
- `OpenStarbound/source/game/StarStatusController.cpp:792-834` init/uninit script callback sets (primary: status/animator/movement; effect: effect/status/config/animator/movement).

## Port
- Callback-set descriptors `stc_script_callback_set_primary/effect` (+ uninit removal orders) mirroring cpp:792-834, animator namespace conditional on animator presence.
- `stc_script_tick_order` records the cpp:524-530 sequencing (scripts update before decay; the decay itself is E52/E74).
- `stc_script_receive_message` mirrors the cpp:616-621 orMaybe chain; `stc_script_on_expire` records the onExpire hook point; `stc_make_unique_effect_callbacks` is the descriptor-level "effect" namespace list.
- Lua execution remains injected outcomes (no live lua_State in Blood) - documented; script-body side effects are caller outcomes.

## Test
`test "E111 status controller script lifecycle model"` - callback sets with/without animator, uninit orders, tick-order log, message chain (primary wins, second effect, none), onExpire, effect callbacks.

Gate: 174/174 tests, `blood check`, release build, priv-fn audit 0 unreferenced.
