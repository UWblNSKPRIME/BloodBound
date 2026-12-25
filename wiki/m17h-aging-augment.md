# M17h Item aging + augment application (E55)

Sources: game/StarItemDatabase.cpp:401-423 (applyAugment), :425-450 (ageItem); agingScripts loading :587-591.

## Ported (Lua invocations as injected outcomes, cf. E35/M17d)
- idb_aging_scripts_of(cfg, directory): itemAgingScripts string list, each entry made directory-relative (strip directory prefix when present, AssetPath::relativeTo behaviour for the common case cpp:591).
- idb_age_item(db, item, cfg, directory, assets, custom, builderOutcomes, outcome): null item -> (None,false); no aging scripts -> false unchanged; missing outcome -> false unchanged; outcome identical to current descriptor -> false unchanged (cpp:444); changed outcome -> re-instantiate via E53 idb_instantiate pipeline, (Some(new), true); re-instantiation failure -> false unchanged (documented; original throws from item()).
- idb_apply_augment(db, item, outcome): null -> (None,0); missing/null-descriptor outcome -> item unchanged, consumed 0 (cpp:414-419); valid outcome -> item replaced by the outcome descriptor (SItem value), consumed = outcome consumed ?? 1 (cpp:416 .value(1)). Full ItemDatabase::item() re-instantiation of the augmented descriptor is the E53 pipeline step and is left to the caller for the generic path; here the SItem carries the outcome descriptor directly (documented).

## Test
"M17h aging and augment": aging script relativization (2 scripts), null item, no-scripts, identical outcome, changed outcome re-instantiated count 9, augment null/failed/explicit-consumed/default-1.
