# E152 / M04aj — RandomSource tail + global Random

Remaining `RandomSource` methods and the global `Random` namespace ported from original OpenStarbound over the existing MWC core.

## Sources read

- `StarRandom.hpp:1-215`, `StarRandom.cpp:1-347` (full).

## Coverage

- Core MWC step was already ported earlier (`rs_new`/`rs_gen32`/`rs_randu64`/`rs_randuint`/`rs_randint_range`, main.blood:2194-2231); this tail adds `rs_randi32`, `rs_randf01` (mask 2^31-1 / 2^31), `rs_randd01` (mask 2^63-1 / 2^63), ranged `rs_randd_range`, checked int/uint ranges with `rs_bound_msg` (`"Maximum bound in {what} must be >= minimum bound!"`, cpp:97,103,109,115), `rs_randb` parity (cpp:119-127), `rs_rand_bytes` little-endian u32 fill (cpp:129-146), `rs_add_entropy` (cpp:44-57: seed xor randu64, carry mod, data xor with the init recurrence), Box-Muller `rs_nrandd` (cpp:161-171, rejection when distSqr >= 1), and `rs_stochastic_round` (cpp:173-179).
- Global `Random` (cpp:191-344): modelled as `RndGlobal` value threaded through calls; `produceRandomSeed` (ticks * 1099511628211 xor C rand) is injected via `rnd_global_produce_seed(ticks, hi, lo)`; the `srand(seed)` side effect and the mutex are not modelled (documented).
- `randFrom`/`randValueFrom`/shuffle: documented as covered behaviourally by `rs_randuint` index selection; the empty-container `RandomException("Empty container in randFrom")` is noted in the block header.

## Test

`bloodbound.E152 randomsource tail model` — randf/randd in [0,1), ranged double inside bounds and inverted-bounds flag+message, degenerate int/uint ranges, parity for 0/1/3/7, byte fill length 9 and 0, addEntropy shape/carry bound, nrandd runs, stochasticRound(5.0)==5, global init + produceSeed formula.

