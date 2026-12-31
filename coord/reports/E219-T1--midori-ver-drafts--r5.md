# E219-T1 — midori-ver-drafts — r5

**Verdict: ACCEPT.** E219-T1 is closed on the current HEAD: the E219 window is code-identical to the snapshot `E219-T1--ver-e219d--r2.md` accepted at `81cb45a`, the B1 fix that closed the earlier REJECT is present, and the E219 tests plus the E219d oracle pass on the HEAD blob. The REJECT in the G3 audit table comes from `E219-T1--ver-e219d--r1.md` (B1, fixed in `81cb45a`); it is superseded by `ver-e219d--r2.md` and reconfirmed here.

## State verified

- Repo HEAD `8d616176894f172cf5e4e077234f2218e51774fc`; committed `main.blood` = 152,327 lines, LF SHA-256 `594ce2dfb2cc55ad5be998f4036693a60f686a64c4f0fec2127a0509cc5343a0` (`git show HEAD:main.blood | tr -d '\r'`; the working copy differs by two in-flight files, `main.blood` and `scripts/playable.mjs`, and was not used).
- E219 window `71146..72693` (from `priv fn mv_collision_separate` to the end of the last `bloodbound.E219…` test block; 1,410 non-comment code lines) is **code-identical** to the same window in `81cb45a` (`71751..73298`, 1,548 lines, same 1,410 code lines).
- B1 fix present at HEAD: `mv_limit_f32` `main.blood:71899` — `hi = if height > 0.0f32 { std.f64.from_bits(height.to_f64().to_bits() - 1u64).to_f32() } else { 0.0f32 }`, matching `WorldGeometry::yclamp` `StarWorldGeometry.hpp:179-185` (`nextafter(double(m_size[1]), 0.0)` narrowed back to f32 = `H` for integer `H`). The r1 pre-fix form (`std.f32.from_bits(height.to_bits() - 1u32)` = `H − 1 ULP`) is gone.
- Report chain for the card: `E219-T1--ver-e219c--r1.md` ACCEPT (E219c), `E219-T1--ver-e219d--r1.md` REJECT (blocker B1), `E219-T1--orc-impl--r2.md` (fix commit `81cb45a`), `E219-T1--ver-e219d--r2.md` ACCEPT (B1 closed), and this r5 ACCEPT on HEAD.

## Commands

Lock wrapper `bash /c/Users/freska/.capy/artifacts/captain-midori/scripts/blood-run.sh "/d/Projects/RobloxExternal App/blood-runtime/bin/blood.exe" …`, probes cut from committed blobs under `/tmp/midori/ver-drafts/r4/`.

| Command | Result |
|---|---|
| `check probe.blood` (`probe_head` = `git show HEAD:main.blood`) | `ok: check`, exit 0 |
| `test --engine native probe.blood -k 'bloodbound.E219'` | `ok listed=0 picked=23 executed=23 passed=23 failed=0 skipped=0 refused=0`, exit 0 (2 E219a + 7 E219b + 7 E219c + 7 E219d incl. the B1 top-boundary block) |
| `node /tmp/midori/ver-e219d/e219d_oracle.mjs` (independent f32 oracle written from the C++ original, rerun as-is) | `ALL E219d VECTOR CHECKS PASSED`; `CE yclamp C++ pos 4 32 bits 42000000 vel 0 -1`; `CE carry C++ pos 4 32 resting true ticks 1 vel 0 0` |
| window compare `81cb45a` vs HEAD | 1,410 code lines identical |

## Note for the audit table

`scripts/g3-audit.mjs` `verdictOf()` reads the first six lines of every `*ver*` report for the card and returns `REJECT` if **any** of them says REJECT. For E219-T1 the set is `{ver-e219c--r1: ACCEPT, ver-e219d--r1: REJECT, ver-e219d--r2: ACCEPT}` (+ this r5 ACCEPT), so the table keeps showing REJECT even though the blocker was fixed and re-verified in r2 and again here. The table will only flip to ACCEPT if the script ranks the latest report per card (e.g. by `--rN`) instead of giving REJECT veto power over later reports.

## Residual, non-blocking (unchanged from ver-e219d r2)

f64 `== 0.0` tests on `MoveParamsX` fields, `0.0001f32` vs double literal in the rest test, documented zero-speed bounce guard, bool sticking, flat present-only moving list, fixed `frame.world_g`/`liquid_pct`, `updateForceRegions` deferred, E219c D1/D2 inherited; live world/cache/entity queries, `CollisionGenerator`, moving velocity history, cross-frame id persistence and force regions remain deferred.

## Next step

No change requested for E219-T1. ORC: update the audit table verdict logic (latest report per card) and the E232-T1/E232-T2 rows after the two reports in this pass.
