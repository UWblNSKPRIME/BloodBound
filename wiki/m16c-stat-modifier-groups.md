# M16c StatModifier groups in StatSet (E62)

Sources: game/StarStatSet.cpp:43-101 (group API), :214-260 (update two-phase over groups), game/StarStatSet.hpp:48-58,146, game/StarStatusTypes.hpp:50-56 (StatModifier=MVariant<Value/BaseMult/EffMult>, StatModifierGroupId=uint32_t, StatModifierGroupMap=IdMap<...>), core/StarIdMap.hpp:90-118 (nextId/add/clear).

## Finding
M16 ported StatSet flat (base/mods/resources) with modifiers applied by a mutating ss_add_modifier list and a stale note "Modifier groups are flattened (ids deferred to M18/M22)". The original has NO flat modifier list: all modifiers live in m_statModifierGroups (IdMap<uint32, List<StatModifier>>), and update() iterates the map (ascending id) twice - first BaseMult/Value phase, then EffMult phase (cpp:235-260), matching the existing ss_compute_effective two phases.

## Change (StatSet extended: groups: Vec<SsGroup{id,mods}>, next_gid: u64; flat mods kept)
- ss_all_modifiers: flat mods (port extension, stored order) then groups ascending id; ss_compute_effective now runs both phases over that list (all_mods). Empty groups = previous behaviour exactly (M16 test unchanged).
- IdMap allocation (StarIdMap.hpp:80-99): default min=0, max=4294967295, m_nextId starts 0; nextId cycles increment (wrapping max->min) past present ids and stores cycleIncrement(chosen) as next. ss_group_alloc mirrors this (ss_group_cycle). Full-space throw not modelled (documented).
- ss_add_group_auto(s,mods)->(StatSet,id) cpp:43-49; ss_add_group_id(s,id,mods) cpp:59-64 (duplicate id throws in original -> unchanged here, documented); ss_group_ids/ss_group_get/ss_all_groups cpp:51-57,92-94 (missing get throws -> None).
- ss_set_group(s,id,mods)->(StatSet,bool) cpp:66-75: true iff list changed; missing id -> (unchanged,false) instead of throw. ss_remove_group cpp:77-83. ss_clear_groups cpp:85-90 + IdMap::clear resets nextId to min (hpp:115-118).
- ss_set_all_groups(s,gs)->(StatSet,bool) cpp:96-101: sorts by id, rejects duplicate ids as unchanged/false (impossible in a Map, documented), true iff different.
- All 12 pre-existing StatSet literals updated to preserve groups/next_gid (including M18b status-col Mnested literal near line 12615 using col.stats).

## Test
M16c stat modifier groups: auto id 0, phases 200->270->540, explicit id 5 effMult stacking order, duplicate-id rejection, set changed/unchanged/missing, remove true/false, alloc skip taken id, clear resets nextId, setAll replace/same, flat+group interaction, clear flat keeps groups. M16 stat set unchanged.