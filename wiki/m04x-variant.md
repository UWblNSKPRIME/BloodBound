# M04x — Variant / MVariant model (E140)

Source: `OpenStarbound/source/core/StarVariant.hpp` (957 lines),
read in full before porting.

## Model

`VarI { idx, vi, vs, vf, valid }` models `Variant<First, Rest...>` with three
payload kinds (0 = i64, 1 = str, 2 = f64) and `valid == false` for the
invalidated state (`InvalidVariantType = 255`). `MVarP { idx, ... }` with
`idx == -1` models `MVariant<...>` (the `MVariantEmpty` alternative); its
`mv_type_index` is 0 when empty and 1..n otherwise, exactly like the
original. Throws (`BadVariantCast`, `BadVariantType`) become Option/bool
results.

## Ported surface

- Construction: `var_default_i` (First() default, :374-376), `var_from_i/s/f`,
  `var_invalidate`, `var_destruct` (:581-595 — index becomes 255 even when
  destruction would throw).
- Access: `var_is`, `var_type_index`, `var_invalid`, `var_get_*` (None where
  the original throws BadVariantCast, :449-463), `var_maybe_*` (:465-471),
  `var_call_kind` (-1 when invalid, where `call` would throw
  BadVariantType, :610-644).
- Assignment: `var_assign_i/s/f` (in-place for same type, destruct+construct
  otherwise, :597-608), `var_assign_from`/`var_move_from` copy/move-assign
  semantics with self-assign no-op (:390-447), `var_make_type` (:646-662).
- Comparisons: `var_eq`/`var_ne`/`var_lt` over (index, value) (:522-557);
  per-type `var_eq_i/s/f`, `var_ne_*`, and `var_lt_*` preserving the
  original quirk at :573-579 — `operator<(T)` returns `*p == x` when the
  held type matches, not a less-than.
- MVariant: `mv_empty`/`mv_from_*`, `mv_of_var`/`mv_to_var` (invalid Variant
  becomes empty), `mv_reset`, `mv_type_index`, `mv_is_*`, `mv_get_*`,
  `mv_maybe_*`, `mv_take_i/s/f` (moves out and empties, :841-847),
  `mv_take_value`/`mv_value` (None where the original throws, :849-872),
  `mv_assign_*` / `mv_assign_mv` / `mv_move_assign_mv` (source emptied,
  :706-770), `mv_make_type` (:901-909), `mv_call_kind` (-1 on empty,
  :889-899), and `mv_eq`/`mv_ne`/`mv_lt` (+ per-type forms) with
  `MVariantEmpty` semantics: equal to itself, never less (:911-919).

## Tests

`bloodbound.E140 variant model` exercises defaults, get/maybe on matching
and mismatching types, assign/move/self-assign, invalidation and
destruction, makeType in/out of range, every comparison form including
the `operator<(T)` equality quirk, and the full MVariant surface (empty
checks, take/takeValue, move-assign emptying the source, empty ordering).

Gate at commit: 203/203 tests, check ok, release build ok, 81 block fns
with no unreferenced priv helpers.
