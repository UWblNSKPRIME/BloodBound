# E175 / M04bg — PeriodicFunction exact + StarHash + StarIterator models

Originals read in full: core/StarPeriodicFunction.hpp (80 lines), core/StarHash.hpp (98 lines), core/StarIterator.hpp (435 lines).

## PeriodicFunction (pfx_*)

f64 instantiation of the template (hpp:14-77). `Random::randf(-1,1)` draws are injected as the `draws` Vec (values in [-1,1); exhausted reads 0.0, mirroring the E172 RatePeriodic convention).

- `pfx_new(period, min, max, periodVariance, magnitudeVariance, draws)`: halfPeriod = period/2, halfPeriodVariance = periodVariance/2, timerMax = halfPeriod, timer = 0, source = max + draw0*magVar, target = min + draw1*magVar, targetMode = true (hpp:39-52).
- `pfx_update(p, delta, draws)` returns (state, drawsConsumed): timer -= delta; only once, if timer <= 0: source = target; target = (targetMode ? max : min) + draw*magVar; flip targetMode; timerMax = halfPeriod + draw*halfPeriodVariance; timer = max(0, timer + timerMax). The single-step (non-loop) advance is deliberate upstream and preserved — a delta larger than the period still only advances one step (hpp:54-68). No clamping of target to [min,max] (unlike the simplified M10 pf_* model, which diverges and is kept only as a light-flicker approximation).
- `pfx_value_weights(p, w0, w1)` = target*w0 + source*w1 (hpp:72-77); `pfx_value_linear` uses the linear weight operator w(t)=(1-t, t), t = timer/timerMax.

## StarHash (hash_*/plh_*)

- `hash_combine(h, comb)`: `h ^= comb*2654435761 + 2654435769(0x9e3779b9) + (h<<6) + (h>>2)` with wrapping u64 arithmetic (hpp:14-16). Oracle: hash_combine(2654435769, 0) = 175247769566.
- `hash_pair` mirrors the pair specialization (first hashed, then combine with second, hpp:44-48); `hash_of3(a,b,c)` = combine(h_a, combine(h_b, h_c)) per hashOf variadic (hpp:90-95); the tuple specialization folds right-to-left identically (hpp:61-71).
- `hash_enum(v)`: underlying-type reinterpretation as u64 (hpp:74-83).
- `PLHasher`: `plh_new(initial)`, `plh_put(p, b)` with h = h*101 + b (hpp:19-35), `plh_hash`, `plh_put_bytes`. Oracle: PLHasher("") = 0, PLHasher("abc") = 999494. This closes the E173 deferral: `barr_hash_of(bs, initial)` = PLHasher over the bytes (StarByteArray.hpp hash()).

## StarIterator (sit_*/smit_*/smapit_*/smitmap_*)

Index-cursor models over owned Vec copies; every IteratorException message is verbatim, including the const SIterator::previous() text "prev() called on beginning" (hpp:73) vs the mutable "previous() called on begin" (hpp:192).

- SIterator (hpp:15-102): toFront curr=begin dir=0; next() sets dir=-1 and returns *curr++; previous() sets dir=+1 and returns *--curr; value() dispatches on dir ("value() called on end()" / "on begin()" / "without previous next() or previous()"). peekNext/peekPrevious copy then step. distFront = curr-begin, distBack = end-curr.
- SMutableIterator (hpp:110-226): insert(v) inserts at curr then ++curr with dir=-1 (so value() returns the inserted element); remove() erases *curr (dir=+1, curr stays) or --curr (dir=-1) and resets dir=0; setValue writes through value().
- SMapIterator (hpp:234-310): curr starts at end(); hasNext is true at end() iff the container is non-empty; first next() jumps to begin. key()/value() at end() throw "... called on begin()" (upstream wording). distBack = size-1-current (hpp:300-302, can go negative at end() — preserved).
- SMutableMapIterator (hpp:318-432): remCalled flag. remove() at begin() erases and moves curr to end() WITHOUT setting remCalled (so a second remove reports "remove() called at front", not "twice"); elsewhere erases and sets remCalled; next() after remove does not advance. key()/value() check remCalled first ("... called after remove()"). distFront/distBack apply the remCalled adjustments (hpp:405-417).

Gate: blood test 238/238 (E175 single test covers pfx ctor/update/value incl. single-step huge delta, hash_combine/PLHasher oracles, and all four iterator families incl. insert/remove/setValue, map first-next jump, remCalled paths and dist arithmetic). blood check/build ok.