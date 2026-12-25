# E85 M12c-tail: bug-compatible sequential Matrix3::invert

## Sources read (original)
- `OpenStarbound/source/core/StarMatrix3.hpp` — invert() 243-255; inverse() 258-262.

## Ported
- `mat3_invert_orig_seq` reproduces hpp:246-254 EXACTLY, including the in-place overwrite order: row 0 first, then row 1 reading the new row 0, then row 2 reading the new rows 0/1. Each output entry below is written from the current (possibly already overwritten) matrix state, exactly as the original expression evaluation order does.
- `mat3_invert` (M12) keeps the correct adjugate inverse — documented divergence from E44 stands; callers that need the original (buggy) result use the seq helper.

## Verified values (JS simulation of the sequential writes)
- Generic m=[[1,2,3],[0,1,4],[5,6,0]], det=1: seq = (-24,18,69 / 20,-15,1476 / 195,234,0). Correct inverse differs from entry (0,2) onward.
- Diagonal diag(2,4,5): seq m11 = 0.0625 (not 0.25) and m22 = 0.00078125 (not 0.2) — the bug bites even diagonal matrices because row1/col2 entries read overwritten values.

## Test
`test "E85 sequential invert"` — generic matrix full 9 entries, correct-inverse divergence check (m01=18 in the M12 port), diagonal bug values.

Gate: 148/148 tests, `blood check`, release build, priv-fn audit 0 unreferenced.
