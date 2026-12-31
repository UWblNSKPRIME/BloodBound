# E218-T1 — orc-impl — r3 (E218c draft rejected at integration; main.blood unchanged)

**Outcome: E218c is not integrable as delivered.** `main.blood` stays at `c617a2b` (152 095 lines, 665/665, the E223b release state). The draft (`/tmp/midori/e218c/parts/impl1.blood` + `tests1.blood`, report `E218-T1--midori-imp-e218c--r1.md`) does not compile in the current tree and two of its four new tests fail after the minimal compile fixes.

## What did not compile (after appending the parts and the six wiring edits from the report)

1. `e218c_live_open_pak` — `linear_not_consumed` / `view_escapes`: `match opened { (.Some(h), _) => … }` could not consume the linear `PakhIndex` fd. Worked around locally with a helper `e218c_pakh_raw(move h: PakhIndex) -> (str, i64, std.Map<str, (u64, u64)>, i32)` that clones the metadata and moves the fd once.
2. Service wiring: `e218c_live_open_pak`, `e218c_live_local_pak`, `e218c_live_dir_paths`, `e218c_live_pord_reg`, `e218c_live_ref_ok`, `e218c_check_patch_array_live`, `e218c_live_json`, `e218c_rm` all needed `std.sys.Fs` in their `needs` rows, and the four E218c test blocks needed `provide { std.sys.Host } { … }` around their bodies (a test does not pick up `std.sys.Fs` from `?`).
3. The report's "Verification" section is empty (it was never filled in), so the draft was never gated on the current `main.blood`.

## Test results after those fixes

`blood check` ok; `bloodbound.E218` 20/22, two failures:

- `bloodbound.E218c live json patchlist and patch array refs` — assertion at `assert star_json_opt_query_bool(r.0, "ref") == .Some(true)`: the patch-array reference did not add `ref` for a pak source.
- `bloodbound.E218c live json directory source and load plan seam` — assertion `assert plan.plan.len() == 1u64`: `e218c_live_pords`/`pord_plan_loads` produced no onLoad entry for the directory source.

## State left behind

- `main.blood` reverted to the committed `c617a2b` blob; no E218c code is in the tree.
- Scratch dirs `_e218c_c`, `_e218c_d` removed.

## Needed from the draft author (BLOO-38)

Fix the service wiring and the linear move (or take the helper above), and fix the two failing tests; then re-deliver parts plus a filled Verification section (check ok, `bloodbound.E218c` 22/22, full suite).
