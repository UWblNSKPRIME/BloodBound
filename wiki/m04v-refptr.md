# M04v — RefPtr / RefCounter model (E138)

Source: `OpenStarbound/source/core/StarRefPtr.hpp` (301 lines),
read in full before porting.

## Model

`RefPtrI { ptr: i64 }` is a handle-only pointer (-1 = null) over a
`RefStore` of counters/kinds/liveness. The original is template code over
raw `T*` with intrusive `refPtrIncRef`/`refPtrDecRef`; Blood has no such
pointers, so the store models the reference-counted heap. Kinds form one
linear chain (0 = base): `rp_is`/`rp_kind` succeed when the actual kind is
>= the wanted kind, which covers single-inheritance `is`/`as` checks;
unrelated hierarchies are out of model scope.

## Ported surface

- `RefCounter`: starts at 0 (hpp:297-298); inc is `++count` (:288-290);
  dec decrements and deletes at zero (:292-295) — `rp_counter_inc`,
  `rp_counter_dec` returning (counter, deleted).
- Constructors: `rp_null`, `rp_from_ptr` (delegates to reset with
  addRef, :124-141), `rp_copy` (addRef, :144-147), `rp_move` (steal +
  null source, :149-152), `rp_make` for `make_ref` (:278-281).
- Assignment: `rp_assign_copy` = reset(src) (:170-174);
  `rp_assign_move` decRefs own then steals (:176-182, converting form
  :180-182 identical).
- `rp_reset_ptr` (:189-201): same pointer is a no-op; decRef old; store
  new; incRef when non-null and addRef. `rp_reset` (:184-187),
  `rp_drop` destructor (:165-168), `rp_inc_ref`/`rp_dec_ref` (:288-295).
- Access: `rp_get`/`rp_bool` (:213-221); null dereference is UB in the
  original, modelled as a guard (`rp_deref_ok`) instead of a deref.
- Comparisons on raw handles: `rp_eq`/`rp_ne`/`rp_lt` (:223-256).
  `rp_is`/`rp_is_const`/`rp_as`/`rp_as_const` dynamic_cast stand-ins
  (:258-276); a failed `as` yields null (:269-271).
- `rp_hash` forwards the pointer hash (:283-286), modelled as the handle.

## Tests

`bloodbound.E138 refptr model` walks the full lifecycle and checks the
counter after every mutation: make (1), copy (2), as (3), as_const (4),
failed as (null, count unchanged), move (source nulled), assign_copy (5),
reset (4), from_ptr with addRef=false (4), drop (3), inc_ref (4),
same-pointer reset no-op (4), dec_ref on null (no deletion).

Gate at commit: 201/201 tests, check ok, release build ok, 31 block fns
with no unreferenced priv helpers.
