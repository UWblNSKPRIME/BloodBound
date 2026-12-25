# M22j NetElementSignal subset (E63)

Sources: core/StarNetElementSignal.hpp:1-145 (whole file; header-only template, no .cpp).

## Ported (NetSignal over i64 signals; original ds.write(signal) is type-specific, modelled as VLQ-signed)
- nsig_new/nsig_default: maxSignalQueue default 32 (hpp:15,47-49).
- nsig_send: append {version=current injected version, sig, received=false}; trim from front while size > maxq (hpp:126-130). nsig_set_version/nsig_init_version (init clears queue, cpp:52-55).
- nsig_receive: returns unreceived signals in order, marks all received (hpp:133-142).
- nsig_write_delta(s,from): None when no entries with version >= from; else VlqU(count) + signals in order (hpp:86-104).
- nsig_read_delta(s,data,interp_time): interp enabled && t>0 -> pend; if last pending delay > t, flush ALL pending first then append (hpp:113-118); else send immediately.
- nsig_tick: subtract dt, send from front while head <= 0 (hpp:77-83). nsig_disable: flush pending in order (hpp:70-74). nsig_enable sets flag.
- nsig_store_bytes empty / nsig_load_bytes identity: netStore/netLoad are no-ops (hpp:58-62).

## Stale notes fixed
M22d header "(pending queue ...) NOT ported" -> ported in E61/M22i. M22e header "Interpolation deferred" -> ported in E26/M22g (DynGroupI/NegI, verified: readyElement propagation, received-marking and blank sweep all present).

## Test
M22j netelement signal: send/receive once, queue trim to newest 2, version-filtered write delta, immediate read, interp pend/tick partial+full, earlier-time flush, disable flush (value semantics: receive on the pre-disable copy sees all 3), init clears queue, store/load no-ops.