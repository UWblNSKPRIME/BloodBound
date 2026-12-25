# E162 / M04at — TickRateMonitor + Socket

The tick-rate monitor (exponential-ish window decay) and the base Socket lifecycle/poll semantics, ported from original OpenStarbound as value models with injected wall-clock time and OS-call outcomes.

## Sources read

- `StarTickRateMonitor.hpp:1-76`, `StarTickRateMonitor.cpp:1-88`, `StarSocket.hpp:1-96`, `StarSocket.cpp:1-273` (full).

## What was ported

- `TickmMon`/`tickm_*` (cpp:6-39): `reset` sets lastTick = now − window, ticks = 0; `tick(count, now)` — clock went backwards (lastTick > now) resets the window and counts fresh; `lastTick < now` decays `ticks -= timePast * (ticks/window)` floored at 0 via `max(0.0, …)` and sets lastTick = now; equal timestamps just add count. Returns ticks/window. `rate()` is a copy-and-tick(0) (cpp:37-39), transcribed as such.
- `TickmAp`/`tickm_ap_*` (cpp:41-85): `setWindow` only acts when the window actually changes — it constructs a fresh monitor and immediately ticks `target * window` (cpp:48-53); `reset()` calls `setWindow(window())`, which is therefore a NO-OP for any live approacher (bug-compatible, transcribed and tested: reset preserves chips and rate). `ticksBehind = (target − rate) * window`, `ticksAhead` its negation, `spareTime = ticksAhead / target`.
- `Sockm`/`sockm_*` (SocketMode Closed 0 / Shutdown 1 / Bound 2 / Connected 3, hpp:15-20): `isActive = mode > Shutdown`, `isOpen = mode != Closed` (cpp:192-198); ctor failure `"cannot create socket: {err}"` (cpp:218-219), success lands in Shutdown with default timeout 60000 and blocking (cpp:221-223); `checkOpen` `"Socket not open in {method}"` (cpp:232-235); bind mode mismatch `"Bind address does not match socket mode"` and bind failure `"Cannot bind socket to {}: {}"` (cpp:120-130) move mode to Bound; listen failure `"Could not listen on socket: '{}'"` (cpp:141); `doShutdown` only when mode > Shutdown and sets Shutdown first (cpp:237-252); `doClose` sets Closed first and zeroes a positive descriptor (cpp:254-270); `close` = doShutdown + doClose. Mutexes and the OS calls themselves are injected outcomes (single-threaded model).
- `sockm_poll` (cpp:7-107, Windows select branch transcribed): empty query -> no result; any closed socket -> exception entry AND effective timeout forced to 0; poll_ret < 0 -> `"Error during call to select, '{}'"` with the pre-seeded closed entries kept; poll_ret == 0 -> no result (closed entries dropped, as the original returns the empty Maybe before merging); exception on an open socket marks the shutdown flag (the original calls doShutdown).
- `sockm_poll_timeval` (cpp:46-49): `tv_sec = timeout − timeout % 1000`, `tv_usec = (timeout % 1000) * 1000` — BUG-COMPATIBLE: the seconds field receives raw milliseconds (60000 ms -> tv_sec 60000), transcribed verbatim and tested.

## Test

`bloodbound.E162 tickrate socket model` — monitor construction window offset, tick decay/equal/backwards-clock branches, rate as copy-tick(0), reset; approacher on-target zero behind/ahead/spare, off-target exact values (spare = 1/3), reset-is-no-op quirk, setWindow refill to target*window; socket create fail/success defaults, isActive/isOpen per mode, bind mismatch/failure/success, checkOpen text, listen failure text, setTimeout closed/success, setNonBlocking failure/success, doShutdown/doClose idempotence and descriptor zeroing, poll timeval quirk, poll empty/zero-ret/closed+timeout-0/error/ready+exception-shutdown cases.

