# M18b StatusController core (E52)

Sources: game/StarStatusController.cpp (diskStore :78, diskLoad :113, persistent categories :234-289, ephemeral :295-354, tickMaster :524-539, updatePersistentUniqueEffects :708-736, addUniqueEffect blocking :747) and StarStatusTypes.hpp. Built over M16b StatCollection groups + M18 StatusFx.

## Ported
- StcCtrl value model: persistent categories {group_id (0=none), mods, uniques set} wired to StatCollection groups (auto id from next_gid, add/set/clear semantics, empty set removes group + category).
- Ephemeral unique effects StcUnique{name,duration Option,max_duration,source_id Option,blocking_stat,known}: refresh extends duration AND source only when new > remaining, maxDuration always maxes; finite existing effects ignore null-duration re-add (cpp:304; port uses default_duration only when >0, else durationless).
- Persistent uniques strip duration of existing ephemeral effect; durationless effects not in any persistent category removed on update pass (cpp:708-736).
- Blocking: finite adds gated by statusImmunity stat, named blockingStat gates by its stat (cpp:747); tickMaster expires on immunity/blocking.
- Tick master (cpp:524-539): collection tick, durations -= dt, expire <= 0.
- Active summary: finite -> duration/maxDuration, infinite -> None (rendered 1.0 by callers, cpp:345-354).
- Status properties map (null erases), diskStore/diskLoad keys statusProperties / persistentEffectCategories (mods {statName,valueModifier|baseMultiplier|effectiveMultiplier} + unique names as strings) / ephemeralEffects ({uniqueEffect,duration}) / resourceValues / resourcesLocked (bool via as_bool).
- Stepped damage history rings (keep default 120) with since-queries.

## Deferred
Lua scripts/animators/directives/particles, netStore/netLoad (M22), env/weather world queries, resource Lua bindings. Unknown effect names via known flag (original throws) - injected outcome.

## Test
"M18b status controller": persistent mod group (100*1.5 kind-0), group id, ephemeral refresh/source/max, tick expiry, immunity blocking (kind-1 additive), persistent-unique strip + clear removal, removeEphemeral durationless=false, disk round trip (property + resource 40 + ephemeral), history since.
