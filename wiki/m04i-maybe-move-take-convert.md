# E109 M04i: Maybe move/take/converting tail

## Sources read (original)
- `OpenStarbound/source/core/StarMaybe.hpp:133-151` move ctor (src reset) and converting ctor `Maybe<T>(Maybe<T2> const&)`.
- `OpenStarbound/source/core/StarMaybe.hpp:251-271` operator==/!=/< semantics.
- `OpenStarbound/source/core/StarMaybe.hpp:305-338` take()/put()/set().
- `OpenStarbound/source/core/StarMaybe.hpp:389-395` hash<Maybe<T>> (None -> 0, else hasher(*m)).

## Port
- `maybe_move_resets_i64/f64/str` (move ctor: dst gets value, src Nothing), `maybe_take_i64/f64/str` (take out value; original throws on Nothing, port returns (default,false) - documented), `maybe_convert_i64_to_f64` / `maybe_convert_f64_to_i64` (converting ctor widening/truncation), `maybe_set_i64` (set/emplace).
- operator</hash were already ported in E90 (`maybe_lt_*`, `maybe_hash_*`); the M04a deferred note overstated the gap and is now closed by this tail.

## Test
`test "E109 maybe move take convert"` - move-reset for all three specializations, take present/absent, i64<->f64 conversion incl. -2.9 truncation, set overwrite.

Gate: 172/172 tests, `blood check`, release build, priv-fn audit 0 unreferenced.
