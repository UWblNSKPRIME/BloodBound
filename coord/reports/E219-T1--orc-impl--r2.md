# E219-T1 — orc-impl — r2 (E219d B1 fix: WorldGeometry::yclamp bound)

**Verdict: WIP (implementation report).** The single blocking defect from `ver-e219d r1` (B1) is fixed: `mv_limit_f32` now clamps Y to `(float)nextafter((double)(unsigned)height, 0)` as the original `WorldGeometry::yclamp` does, with top-boundary regression tests. E219d re-verification is pending; E219c is closed ACCEPT with divergences D1/D2 recorded as task-specified.

## Read

- Report: `coord/reports/E219-T1--ver-e219d--r1.md` (REJECT, B1), `coord/reports/E219-T1--ver-e219c--r1.md` (ACCEPT, D1/D2), `coord/reports/E219-T1--codex-gap-25--r1.md`.
- Original: `OpenStarbound/source/base/StarWorldGeometry.hpp:179-185` (`yclamp`: `clamp<float>(y, 0, std::nextafter(m_size[1], 0.0f))` with `Vec2U m_size`), `core/StarMathCommon.hpp:150-152` (`clamp`), `game/StarMovementController.cpp:477-696`.
- Blood: `main.blood:72500-72508` (`mv_limit_f32`), new test block `73263-73295`.

## Fix

```blood
priv fn mv_limit_f32(p: LV2, width: i64, height: f32) -> LV2 {
    let x = if width == 0i64 { p.x } else { pfmod_f32(p.x, width.to_f32()) }
    let hi = if height > 0.0f32 { std.f64.from_bits(height.to_f64().to_bits() - 1u64).to_f32() } else { 0.0f32 }
    LV2 { x: x, y: lfclamp(p.y, 0.0f32, hi) }
}
```

`std::nextafter(unsigned, 0.0f)` resolves to the `double` overload, so the bound is `(float)(double predecessor of the integer height)` — the height itself for integer heights up to 2^24 (`32.0f`, bits `42000000`), and `0` for height 0. The previous code took the f32 predecessor (`31.9999981f`, bits `41ffffff`) and was wrong for every integer height.

## Regression tests (`bloodbound.E219d limit top boundary`, `main.blood:73263-73295`)

- `mv_limit_f32((4,32), 8, 32)` -> `y == 32.0f32` and bits `0x42000000`.
- `mv_limit_f32((4,32.025), 8, 32)` -> `y == 32.0f32`, `x` unchanged.
- `mv_limit_f32(y=5, h=0)` -> `0`; `mv_limit_f32(y=-1, h=32)` -> `0`.
- Tick counterexample 1 (verifier): pos `(4,31.9)`, vel `(0,1)`, dt 0.125, world_g 16 -> `pos.y == 32.0`, vel `(0,-1)`.
- Tick counterexample 2 (verifier): pos `(4,32)`, resting, rest_ticks 2, surf (5,3), moving slot (17,3) at (5,3), world_g 0 -> zero carry keeps `pos.y == 32.0`, countdown to `rest_ticks == 1`, still resting.

## Wiki wording

- `wiki/m14r-tick-snapshot.md`: line row 19 corrected to `(float)nextafter((double)height, 0)` with the unsigned-argument note; divergence bullet added for the fixed bound; status updated.
- `wiki/m14r-collision-candidates.md`: D1 reworded as task-specified (confirmed ORC 2026-12-30), D2 added as task-specified divergence (zero-extent region early return pinned by the `zero-width region` test).

## E219c closure

`ver-e219c r1` ACCEPT on snapshot `c6232bee` — all 15 contract vectors match and gates are green. Divergences confirmed as task-specified and left in code: D1 (`width == 0` nearest image returns `t` directly), D2 (zero-extent region returns empty early). Recorded in the wiki divergence list, not code changes.

## Commands (lock wrapper, 0.0.23)

| Command | Result |
|---|---|
| `blood check main.blood` | `ok: check`, exit 0 |
| `blood test --engine native main.blood -k 'bloodbound.E219d'` | 7/7 passed (6 prior + new limit top boundary) |
| `blood test --engine native main.blood` | 517/517 passed |
| `blood lint main.blood` | 0 `: error lint`, 32 745 warnings (exit 1 from warnings) |
| `blood build --release --opt 2 -o bloodbound.exe` | ok, SHA256 `7393ec9e1d9cea36af5b3ef6bac4a2dd94c3968e12fc35368ac5ad1eca338c5c` (unchanged — DCE) |
| `./bloodbound.exe --workshop D:/Steam/steamapps/workshop/content/211820` | exit 0, `OK 102 sources`, `Loaded /interface/title/starbound.png` |

Snapshot: `main.blood` 119 337 lines, SHA256 `7a1c298b1f9ab37504439cecd4d3c210850fea658be03d5c008ad51af9ea795e`.

## Next step

Message Captain to wake BLOO-5 for E219d re-verification on snapshot `7a1c298b…`; E219c closed ACCEPT.
