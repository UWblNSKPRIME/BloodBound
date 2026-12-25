# M16b — StatCollection subset over StatSet

Sources: `OpenStarbound/source/game/StarStatCollection.hpp/.cpp`, `StarStatSet.hpp/.cpp` (resource percentages, modifier groups).

## Config ctor (StarStatCollection.cpp:7-45)
- stats: name -> {baseValue=0}; added in object order via ss_add_stat.
- resources: name -> {maxStat|maxValue, deltaStat|deltaValue}; stat-name wins over literal (same precedence as StatSet Either parsing, M16 ss_resolve).
- Initial value: initialValue sets raw value and stores a raw (Left) default; else initialPercentage sets pct and stores a percentage (Right) default; else pct=1.0 when a max exists, raw 0.0 otherwise.
- Resource net states are registered in ALPHABETICALLY sorted resource order (cpp comment: same order on master/slave) — sc_sorted_res_names sorts plain ss_resource_names.

## API (functional clones over M16 StatSet)
statNames/stat/statPositive (effective), resourceNames/isResource/resource/resourcePositive, set/modify/give/consume/overConsumeResource, resourceLocked/setResourceLocked, resourceMax, resourcePercentage, set/modifyResourcePercentage, tickMaster=update(dt), tickSlave=update(0).

## resetResource (cpp:117-127)
Unlocks first, then re-applies the stored default: raw via setResourceValue, percentage via setResourcePercentage. resetAllResources walks resourceNames order.

## Modifier groups
StatSet stores groups by id (StatModifierGroupMap, cpp:1227-2560); M16 flattened them into mods. M16b keeps explicit ScGroup{id, mods} list + auto counter from 1, and rebuilds the flattened StatSet.mods (then ss_update(0.0)) on every edit:
- addStatModifierGroup(list) -> new id; addStatModifierGroup(id,list) upserts (cpp add overwrites same id).
- setStatModifierGroup: only when list differs (elementwise kind/name/val), returns whether changed; missing id -> false (cpp throws on get()).
- removeStatModifierGroup: missing -> false.
- clearStatModifiers, allStatModifierGroups (setAll: equality-gated replace, cpp:2532).
Empty-group add skips the update in cpp; here rebuild+update(0) is a no-op for empty lists, same result.

## Networking (netElementsNeedLoad/Store, cpp:144-164)
Store snapshot = sorted keys + values + locks + all groups (ScSnap). Load order mirrors cpp: groups first (setAllStatModifierGroups), then resource values, then locks — applied through the normal setters, so clamping and effective-stat resolution still apply. The cpp pullUpdated gate on the modifiers map is not modeled (snapshot load always sets groups; equality gate inside setAll makes it a no-op when unchanged).

## Deviations (documented)
- Throws on missing resource / max-less percentage ops -> unchanged/0/None (consistent with M16). Missing resource names in net maps are silently skipped by setters.
- Modifier group ids are plain u64 (cpp StatModifierGroupId is a strong typedef over the map key generator); auto ids start at 1.
- StatSet itself unchanged: group membership lives in StatCollection, flattened view rebuilt into StatSet.mods.

## Tests
Config parse: healthMax 120 base; health maxValue 100 initialValue 40; energy initialPercentage 0.5 -> 25; mana delta-only (no max, pct None); armor maxStat healthMax -> 120 full. Reset: raw after consume, percentage after modify, unlock-on-reset, armor pct default 1.0. Max-less percentage set unchanged. modifyPercentage +0.1 on health -> 50. Master tick mana delta*2=2, slave holds. Give 100 onto 40/100 -> +60; overConsume 250 -> 0. Groups: auto id 1, baseMult 1.5 -> 180; set-same false; set 2.0 -> 240; remove restores 120; remove-missing false; clear. Net snapshot sorted keys (armor first), restore after damage+lock (health 40, energy unlocked, stat 180).
