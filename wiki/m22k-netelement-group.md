# M22k NetElementGroup + NetElementSyncGroup subset (E64)

Sources: core/StarNetElementGroup.hpp (66 lines) + StarNetElementGroup.cpp (155 lines); core/StarNetElementSyncGroup.hpp (52) + .cpp (93). Elements modelled as NetElD f64 values (M22a subset); compat versioning modelled per-element by rule_items[i] compatibility booleans (original: checkWithRules + m_elementCounts per VersionNumber, cpp:14-17,73,111-112).

## Ported: NetGroup
- negroup_add (append + propagate flag; cpp:5-18 without assert/clone semantics), negroup_clear (cpp:20-23; note: original does NOT clear interp flag - preserved).
- negroup_store_bytes / negroup_load_bytes: sequential compatible-element store/load (cpp:31-43); load keeps version stamp, value = q*base.
- negroup_expected == 0 -> write None / read None (cpp:75-77 no delta, :114-115 throws -> None here). == 1 -> single compatible element delta inline, no index codes (cpp:77-82,116-121). >= 2 -> VlqU(index+1) + element delta, terminated 0 (cpp:83-105); incompatible elements consume no code (cpp:90-92,129-132).
- negroup_read_delta mirrors cpp:122-144 walk: missed elements would get blankNetDelta when interp enabled - identity on NetElD values (documented); out-of-order readIndex -> None (cpp:140 throws).
- negroup_enable/negroup_disable/negroup_presented: flag + extrap stored (cpp:45-61; only propagate=true elements receive enable in original - presentation identity here).

## Ported: NetSync (SyncGroup wrapper)
- State: has_recent, recent_time, recent_blank (hpp:31-33); events recorded as loads: Vec<bool> (false delta-driven, true netLoad) and stores counter (callbacks as outcomes, consistent with project convention).
- nsync_read_delta (cpp:47-56): group read, hasRecent=true, time=interp_time, blank=false, needLoad(false).
- nsync_blank (cpp:58-68): first blank sets time + blank=true; needLoad(false) iff hasRecent && enabled.
- nsync_tick (cpp:17-27): time -= dt; needLoad(false) each tick while enabled; clear hasRecent when time<0 && blank.
- nsync_enable/nsync_disable (cpp:5-15): needLoad(false) iff hasRecent.
- nsync_store/nsync_write_delta (cpp:29-33,41-45): needStore then group op. nsync_load (cpp:35-39): group load then needLoad(true).
- NetElementCallbackGroup (hpp:38-49) is the same wrapper with std::function callbacks - modelled by the outcome vectors (documented). NetElementOverride (StarNetElementExt.hpp) NOT ported: needs function-typed member hooks replacing whole element ops; deferred.

## Test
M22k netelement group: add/present, store+load round trip, incompatible-skip store, coded delta (items 0 and 2 changed), single-compatible inline delta, empty-expected None, SyncGroup read/blank/tick-clear sequence, load/store/write callbacks, enable-with-recent, tick-while-enabled, clear.