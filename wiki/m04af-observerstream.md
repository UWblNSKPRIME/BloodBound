# M04af - ObserverStream model (E148)

Source: `OpenStarbound/source/core/StarObserverStream.hpp` (96 lines), read in full before porting. Used in the original by StatusController for recent hits/damage streams (StarStatusController.hpp:239-241).

## Model

`ObserverStream<T>` is a deque of (step, value) pairs. Each `add` stamps the value with the current abstract step, then ticks the step by 1 (:61-65). Observers query with a saved step and get all newer values plus the current next step (:75-87). The model stores i64 values with parallel step/value vectors (deque front = index 0).

## Ported surface

- Constructor (:46-48): nextStep 0, given history limit.
- add (:61-65) and tick (:67-73): tick advances m_nextStep by delta and drops front entries with step < nextStep - min(nextStep, historyLimit).
- BUG-COMPATIBLE: the header comment (:17-21) says a history limit of 0 means nothing is forgotten, but the formula with limit 0 yields removeBefore = nextStep, so every add is immediately trimmed away. Transcribed as written and covered by a dedicated test.
- setHistoryLimit (:55-59): stores the limit then tick(0) re-trims under the new limit.
- query (:75-87): lower_bound by the since step over the (sorted by construction) steps, returns the tail values and m_nextStep.
- reset (:89-93): step back to 0, values cleared; the history limit is kept.

## Tests

`bloodbound.E148 observerstream model`: limit-3 sliding window over adds, query from 0/1/at-end, front trim on overflow with step stamps, big tick clearing, setHistoryLimit re-trim, the limit-0 bug-compatible behaviour, reset preserving the limit, and post-reset adds.

Gate at commit: 211/211 tests, check ok, release build ok, 19 block fns with no unreferenced priv helpers.
