# M04c Maybe functor tail (E58)

Sources: core/StarMaybe.hpp:359-379 (apply/exec/sequence), :382-395 (operator<</hash noted).

## Ported
Originals are templates over a callable; Blood port passes concrete named functions (fn types) for the existing M04a specializations:
- maybe_apply_f64/i64/str: map - Nothing -> Nothing, else Some(f(v)) (cpp:359-364).
- maybe_sequence_f64/i64: monadic bind - f returns Option; Nothing short-circuits (cpp:375-379).
- maybe_exec_f64/i64: if-valid call (cpp:368-371) modelled as returning f(v) when valid else the caller default, so the call is observable without stored closures/side-effect state in this value model.
Named test functions: maybe_map_square_f64, maybe_map_inc_i64, maybe_map_upper_str (owned push), maybe_seq_half_f64, maybe_seq_pos_i64.

## Still deferred
Move/converting constructors, hash<Maybe<T>> (cpp:390-395, hash of contents - no Blood hash surface pinned), operator< (contents ordering), ostream/formatter output. These have no drop-in Blood analog without inventing APIs (M04a note, narrowed).

## Test
Extended test "maybe": apply Some/None for f64/i64/str, sequence hit/None/filtered-out, exec valid/invalid defaults.