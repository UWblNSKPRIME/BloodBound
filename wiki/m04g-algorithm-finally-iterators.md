# E105 M04g: StarAlgorithm FinallyGuard + iterator adapters

## Sources read (original)
- `OpenStarbound/source/core/StarAlgorithm.hpp:327-331` take<T> (move out, leave default).
- `OpenStarbound/source/core/StarAlgorithm.hpp:343-388` FunctionOutputIterator (OutputProxy operator= calls f(value); operator*/++ are no-ops returning self).
- `OpenStarbound/source/core/StarAlgorithm.hpp:392-424` FunctionInputIterator (operator* calls f(); ++ no-op).
- `OpenStarbound/source/core/StarAlgorithm.hpp:427-446` ReverseWrapper (rbegin..rend).
- `OpenStarbound/source/core/StarAlgorithm.hpp:449-481` FinallyGuard (dismiss flag, move = transfer+cancel source, dtor runs functor unless dismissed, cancel()).

## Ported
- FinallyGuard as value struct over a non-capturing fn pointer: fin_guard_new/active/cancel/move/destroy. Blood has no RAII destructors; scope exit is the explicit fin_guard_destroy step (documented model, same convention elsewhere in the port). fin_scope is the one-call form.
- Output iterator: out_iter_apply_i64 applies f to each element in order (the OutputProxy assignment semantics).
- Input iterator: in_iter_deref_i64 / in_iter_collect_i64 with explicit state threading (fn pointers cannot capture) and a caller limit as the Blood safety bound for an otherwise unbounded generator.
- ReverseWrapper: rev_iter_collect_i64 / rev_iter_nth_i64.
- take<T> over Option: some_take_i64 (returns the value, leaves None).

## Notes
- The metaprogramming block (IndexSequence/tuple*/FunctionTraits, StarAlgorithm.hpp:483-656) remains deferred: no drop-in Blood analog without inventing APIs. M04b note updated accordingly.

## Test
`test "E105 algorithm finally/iterators"` - guard active/cancel/move/destroy semantics, output apply, input collect/deref, reverse collect/nth, take.

Gate: 168/168 tests, `blood check`, release build, priv-fn audit 0 unreferenced.
