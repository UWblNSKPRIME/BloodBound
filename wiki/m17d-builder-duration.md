# M17d — itemConfig builder step + recipe default duration (E35)

Source: game/StarItemDatabase.cpp:196-216 (itemConfig), :372
(duration default).

## Model
Blood value semantics over M17c ItemCfgRes. The original creates a Lua
context for the "builder" script, installs root/sb callbacks, and calls
build(directory, config, parameters, level, seed), expecting a
(Json, Json) tuple back. Without a Lua runtime the result is injected:
BuilderOutcome pairs (builderName, Option<(config, params)>).

## Ported
- item_config_apply_builder: no builder key -> unchanged; matching Some
  outcome -> config/params replaced; matching None outcome or missing
  outcome -> unchanged (original throws LuaException; documented
  divergence for a pure port).
- builder_outcome_some/none constructors.
- idb_default_craft_duration: defaultCraftDuration from a supplied
  defaults JSON (asset read /items/defaultParameters.config), absent
  or unparseable -> 0.0 (original toFloat would throw on missing key).
- idb_recipe_duration: config duration wins, else the default above.

## Deferred
Real Lua builder execution (depends on a Lua engine in M19), root/sb
callback tables, level/seed passing.
