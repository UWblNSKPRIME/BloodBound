# M22i NetElementMap interpolation pending queue (E61)

Sources: core/StarNetElementContainers.hpp:137-155 (enableNetInterpolation/disableNetInterpolation/tickNetInterpolation), :158-166 (netStore with pending), :228-248 (readNetDelta), :455-461 (addPendingChangeData), :463-470 (applyChange).

## Ported (NemMap extended with pending_t/pending/interp_enabled)
- nem_enable_interp: sets flag (cpp:137-139; extrapolationHint unused by this class in original).
- nem_add_pending(m,ch,t): if queue non-empty and t < last pending delay, flush ALL pending first (apply in order), then append (cpp:456-460).
- nem_tick_interp(m,dt): subtract dt from every pending delay, then apply from front while head <= 0 (cpp:149-155).
- nem_disable_interp: flush all pending in order, clear flag (cpp:142-146). nem_flush_pending shared helper.
- nem_read_delta_interp(m,data,interp_time): code 0 end; code 1 -> full load, pending cleared (cpp:235 netLoad clears at :173); code 2 -> nem_log_change first (cpp:238 addChangeData), then pending if interp_enabled && interp_time>0 else apply now (cpp:240-243). Plain nem_read_delta unchanged (immediate mode).
- nem_store_bytes_pending: count = base size + pending size, base Set entries then pending changes (cpp:158-166).
- All pre-existing NemMap literals updated to preserve pending/interp fields through set/apply/log paths (previously-reset fields fixed during bring-up).

## Test
M22i nem pending queue: enable, add pending 0.2 then earlier 0.1 flushes first, tick partial/full, disable flush, read_delta_interp pends then tick applies, store-with-pending non-empty.