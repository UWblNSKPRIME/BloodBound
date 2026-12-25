# E136 M04t: Time conversions + Clock/Timer model

## Sources read (original)
- `OpenStarbound/source/core/StarTime.hpp:10-107` declarations: epoch/monotonic tick queries, tick<->second/ms/us conversions, printDuration/printDateAndTime, Clock (elapsedTicks + Maybe lastTicks + running), Timer (private Clock countdown).
- `OpenStarbound/source/core/StarTime.cpp:56-80` conversion arithmetic: ticksToSeconds = ticks/freq; ticksToMilliseconds rounds via ticksPerMs=(freq+500)/1000 then (ticks+ticksPerMs/2)/ticksPerMs; microseconds analogous ((freq+500000)/1000000); secondsToTicks = round(sec*freq); ms/us-to-ticks multiply by the rounded per-unit ticks.
- `StarTime.cpp:82-168` Clock: updateElapsed accumulates (now-last) only when running (:158-168); start sets running then updates (:113-117); stop clears last+running (:107-111); reset zeroes elapsed after update (:101-105); setTime/setMilliseconds update then set elapsed (:136-146); adjustTime = setTime(max(0, time+adj)) (:148-151) - clamped; adjustMilliseconds (:153-156) - NOT clamped.
- `StarTime.cpp:170-224` Timer: withTime/withMilliseconds set the negated amount then optionally start; default Timer is stopped at time-up (:186-188); restart = set(-left)+start; timeLeft/millisecondsLeft negate the clock reading and clamp at 0 unless negative=true; timeUp = clock time >= 0.
- `StarTime.cpp:27-50` printDuration: hour/minute/second parts only above thresholds, milliseconds = round(fmod(time,1)*1000), singular/plural suffixes, joined with ", ".

## Port
- `tm_*` conversions mirror the rounded-integer arithmetic exactly (including the truncation-toward-zero behaviour on negative ticks: -5000 ms at freq 10^6 reads back as -4999, matching C++ integer division).
- `TmClock` value model with injected frequency and current monotonic ticks (platform monotonicTicks() is OS-specific and not reproducible): update/start/stop/reset, time/millis reads returning the updated clock, set/adjust with the original clamp asymmetry (adjustTime clamps at 0, adjustMilliseconds does not), and Timer wrappers (with/restart/timeLeft/millisLeft/timeUp) over the same value.
- printDateAndTime and the epoch/monotonic platform queries are not modelled (OS-dependent formatting/calls); printDuration is ported.

## Test
`test "E136 time clock timer model"` - conversion rounding both directions and at the half tick, printDuration parts/plurals, clock running/stopped accumulation, set/reset, adjustTime clamp vs adjustMilliseconds negative, timer default time-up, withTime/withMilliseconds left values (with the negative-read rounding), restart, start/stop.

Gate: 199/199 tests, blood check, release build, priv-fn audit 0 unreferenced.
