# E172 / M04bd — StarSet (Set/HashSet) + StarPeriodic (Periodic/RatePeriodic) value models

Originals read in full: core/StarSet.hpp (320 lines), core/StarPeriodic.hpp (96 lines). StarRootBase.hpp (24 lines, abstract singleton with pure-virtual assets()/configuration()) and StarVersionOptionParser.hpp (29 lines, parse-or-die wrapper over OptionParser + version name) carry no portable logic in the port and are documented-deferred in the E172 code header.

## Set (set_*) — std::set semantics over sorted Vec<i64>

- set_add/set_replace/set_add_all/set_from: sorted insertion via binary-search lower bound; add returns insert().second (already-present -> false, unchanged); replace removes then inserts and returns whether a value was replaced (hpp:129-133).
- set_remove/set_remove_all: erase-by-value as (set, erased?) (hpp:142-152).
- set_first/set_last/set_take_first/set_take_last: empty-set SetException messages transcribed as (value, ok, message) triples - "first called on empty set", "takeFirst called on empty set", "last called on empty set", "takeLast called on empty set" (hpp:154-219); the maybe* variants return Option and never error.
- set_has_intersection scans the argument (hpp:222-229); set_intersection/set_difference mirror std::set_intersection/set_difference over the sorted order; set_combination is copy + addAll (hpp:278-282); set_to_string is the ostream operator<< shape "(1, 3, 4, 5)" (hpp:232-241).

## HashSet (hset_*) — insertion-order model over Vec<i64>

- Same SetMixin surface (hpp:87-105, 113-229); iteration order is insertion order in this model (FlatHashSet bucket order is not observable-deterministic portably). hset_intersection deliberately iterates the ARGUMENT set and keeps members of this (hpp:291-299, comment "Can't use std::set_intersection, since not sorted"), so the result order follows the argument; hset_difference iterates this and drops members of the argument (hpp:302-310). replace removes and re-inserts at the end, matching SetMixin::replace (hpp:129-133).

## Periodic (periodic_*) — StarPeriodic.hpp:11-55

- periodic_new(every): counter starts 0. periodic_tick: every==0 -> false forever; counter==0 -> counter=every-1 and true; else counter-- and false. periodic_ready: every!=0 && counter==0. periodic_set_step_count: every==0 resets counter to 0, otherwise counter clamps to every-1.

## RatePeriodic (rateperiodic_*) — StarPeriodic.hpp:59-93

- rateperiodic_new(period, noise, ctor_draw): counter = period + ctor_draw where ctor_draw stands in for Random::randf(-noise, noise) - injected, per port discipline.
- rateperiodic_update consumes amount in order: sub = min(amount, counter); counter/elapsed/amount decrement; on counter<=0 it pushes elapsed to the output list (the callback argument), resets counter = period + next injected draw, elapsed = 0, and continues with the remainder (the original recurses - iterative transcription, same observable sequence). Draws past the supplied list read as 0.0.

Gate: blood test 235/235 (E172 single test covers sorted/hash sets incl. empty-set error strings, take/maybe variants, replace/remove/addAll, intersection argument-order for HashSet, operator<< shape, Periodic tick/ready/setStepCount clamp, RatePeriodic multi-fire consumption). blood check/build ok.