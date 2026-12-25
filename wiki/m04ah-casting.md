# E150 / M04ah — StarCasting helpers

Checked pointer-cast helpers ported from original OpenStarbound `StarCasting.hpp` over the E138 RefPtr model.

## Sources read

- `StarCasting.hpp:1-91` (full).

## Coverage

- `is` / `as` / `is const` / `as const` for raw pointers and `shared_ptr` (hpp:10-58) were already modelled by E138 `rp_is`/`rp_as` over the linear kind chain (`actual kind >= wanted kind`); this tail adds only the missing checked forms.
- `convert` (hpp:60-68) throws `PointerConvertException` on null (`"Could not convert from nullptr to {Type}"`) or mismatch (`"Could not convert from {From} to {To}"`); modelled as `(code, msg, ptr)` with code -1 on throw, 1 on success.
- `rconvert` (hpp:70-78) dereferences the cast without a check; modelled as `cast_rconvert_ok` (UB zone in C++ -> boolean flag).
- `ris` (hpp:30-38) is `rp_is` on a reference; `asWeak` (hpp:80-88) returns the same handle without touching counts.
- Type names are injected strings because `typeid(...).name()` is compiler-specific.

## Test

`bloodbound.E150 casting convert model` — ris true/false, rconvert ok/false/null, convert success (quote: returns same-object handle), mismatch and null messages byte-exact, asWeak identity, message builders.

