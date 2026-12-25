# M22o NetElementMapWrapper tail (E68)

Sources: core/StarNetElementContainers.hpp (475 lines, fully read). Core was ported in E61/M22i as NemMap (str -> f64 keys/values; original is templated Map wrapper NetElementMap/NetElementHashMap). This step closes the remaining methods.

## Ported tail
- nem_init_version (cpp:122-134): install new version, clear change log + pending, flush pending applies into base, log ClearChange then SetChange per entry (stamped at the new version).
- nem_insert (cpp:271-283): returns (map, inserted); existing key -> no change, no log. nem contains/size accessors (cpp:39-49).
- nem_take (cpp:340-357): maybeTake semantics - value out via Option, removal logged; missing key -> None unchanged (original take throws; documented).
- nem_clear (cpp:360-366): no-op on empty map (no change logged); otherwise ClearChange + updated.
- nem_reset (cpp:374-391): remove keys absent from the fresh map, set changed/new keys; updated flags via nem_set/nem_remove.
- nem_pull_updated (cpp:394-396): consume-and-clear updated flag.
- Compat gates (cpp:159,170,190,203 checkWithRules) as explicit compatible flags: nem_store_gated/load_gated/should_delta_gated/write_delta_gated (incompatible -> empty bytes / unchanged / false).

Already in M22i: set (== no-op), push (always logs), remove, change log with 100-version pruning (MaxChangeDataVersions), store/load with pending counted (cpp:160), coded deltas 0/1/2 (cpp:202-248), pending interp queue with earlier-time flush (cpp:455-461), tick (cpp:149-155), disable flush (cpp:142-146).

## Test
M22o netmap tail: insert present/absent semantics, pullUpdated consumption, take present/missing, empty-clear no-op, reset diff, init-version log rebuild, compat gates.