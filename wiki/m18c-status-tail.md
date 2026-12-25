# M18c StatusController tail (E74)

Sources: game/StarStatusController.cpp (906 lines; init 17-76, tickMaster 484-549, EffectAnimator 623-671, UniqueEffectMetadata 673-695), game/StarGameTimers.cpp (GameTimer tick/wrapTick 17-30), game/StarGameTypes.cpp:6 (GlobalTimestep = 1/60).

## Ported (stc_* over the M18b StcCtrl; world/liquid queries are injected outcomes, as in M14b/M15c)
- stc_wrap_timer: approach-to-zero then reset to period, mirroring GameTimer::wrapTick (StarGameTimers.cpp:24-30). stc_tick_in_apply runs the liquid branch (cpp:493-499: not immune && pct > minimumLiquidStatusEffectPercentage, strict >) and, on wrap, the entity/environment/weather branches (cpp:501-522: entities always set via setPersistentEffects; environment gated !immune && appliesEnvironmentStatusEffects; weather gated !immune && appliesWeatherStatusEffects). Liquid/weather effects carry (name, duration) from the injected conversion (jsonToEphemeralStatusEffect modelled by the caller - documented).
- stc_tick_master_in: stc_tick_in_apply then the same duration decay/expiry pass as M18b stc_tick_master (cpp:524-539 minus script updates).
- Directives: StcUnique gained `directives: Vec<str>`; stc_parent_directives appends primary first then each unique effect in order (cpp:541-547); stc_set_unique_directives setter (script setParentDirectives modelled).
- statusProperties compat (cpp:22-45): stc_props_net_store/load, stc_props_write_delta/read_delta. version<=1 writes/reads the whole JsonObject map and writeDelta returns true only when changed (shouldWriteNetDelta); newer versions use the modelled added/updated+removed-count HashMap delta over the JSON codec. interp parameter accepted and ignored in the <=1 branch (reset semantics).
- UniqueEffectMetadata (cpp:673-695): StcMeta over NegFloat with fixed point base 0.01 and lerp interpolator flag; absent duration stores -1.0; load maps >=0 to Some else None; stc_meta_tick decrements presented duration (cpp:528-529).
- EffectAnimator wire (cpp:632-647): stc_animator_store/load write animationConfig (maybe string), includeBack only when version>=19, then injected animator payload (NetworkedAnimator itself deferred - documented).

## Deferred (documented)
Lua effect scripts and animators (primaryScript/updateDt, cpp:524-531+836-903 callbacks), NetworkedAnimator internals, world queries (forEachEntity/environmentStatusEffects/weatherStatusEffects) and liquids DB - all injected outcomes here, execution needs the LuaEngine (M19).

## Test
M18c status tail: wrap-timer approach/reset, strict liquid >, immune gating, entities/environment categories on wrap, duration expiry via tick_master_in, directives append order, props legacy + newer round trips and delta change detection, metadata base-0.01 round trip and tick, animator v19 includeBack gate.