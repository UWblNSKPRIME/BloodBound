# M22l NetElementTop wrapper (E65)

Sources: core/StarNetElementTop.hpp (76 lines, header-only template); core/StarNetElementSystem.hpp:14 (NetElementTopGroup = NetElementTop<NetElementCallbackGroup>).

## Ported (NetTop over NetSync/NetGroup from E64; base ops store/load/delta/blank)
- nettop_new: version counter starts 0 (NetElementVersion m_version=0, StarNetElement.cpp current()/increment()).
- nettop_write_state(from=0): bool true + full store bytes; returns (bytes, increment()=1) - hpp:49-52.
- nettop_write_state(from>0): writes bool false + delta into buffer; if base writeNetDelta false -> (empty bytes, current version, wrote=false); else (bytes, increment(), wrote=true) - hpp:53-59. Note from_version is u64 here (original writeNetDelta takes uint64_t); group element versions are i64 in our NetElD subset - cast via to_i64 (documented).
- nettop_read_state: empty data -> blankNetDelta(interp_time) (hpp:64-65, routed to nsync_blank); leading bool true -> netLoad ignoring interp time (hpp:69-70); false -> readNetDelta(interp_time) (hpp:71-72). Malformed/truncated -> None (documented; original throws).
- Compat rules (checkWithRules/stream version) modelled by per-element rule_items as in M22k.

## Test
M22l netelement top: full write (bool+store, version 1, needStore recorded), empty delta (no bytes, current version, wrote=false), delta write (bool false, version 2), slave full read (values + needLoad(true)), slave delta read (values + recent state + needLoad(false)), blank read via empty data (time set once), truncated delta None.