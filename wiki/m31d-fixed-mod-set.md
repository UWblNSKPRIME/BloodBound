# M31d — P5b-2 fixed mod set (real workshop profile, `mods --matrix g1-real`)

Integrated 2027-01-02: `main.blood` 173 901 → 174 473 (`p5b2_*`, 3 test blocks `bloodbound.P5b2`), `--mods-run` now calls `p5b2_session`, and `scripts/playable.mjs` replaced with the P5b-2 harness. Draft `coord/reports/PLAN--midori-imp-p5b2--r1.md`; ORC report `PLAN--orc-p5b2--r1.md`.

- The harness gains `--matrix g1-real`: the fixed set is read from the owner's workshop sources only as a copy inside the run directory (never in place) and covers a JSON-patch mod, a Lua-patch mod, an image-change mod, an item script, an object script, a world scenario and the `pkg/lua` load-script example (`opensb_base`, `script=ok added=21`), plus dependency chains and a joint profile.
- Measured on the integrated build (run `20270102T170155Z-42-mods-real`): **mods 7/7, scenarios 13/13** (7 standalone + 6 joint). The fixture matrix stays **7/7 and 8/8** (run `20270102T170149Z-42-mods`).
- Each record carries id, version, hash, dependencies, order, scenario, expected, actual, clean, original, errors, saved and savedSlot, plus `passed`.

## Notes

The draft was written before the P5a-2 r3 performance fix; the `sb.parseJson`/`sb.printJson` helpers it adds in its own prelude stay until P5a-4 adds `assets.parseJson` on the host-op level.

## Gates (blood 0.0.30, `SDL_VIDEODRIVER=dummy`)

| Gate | Result |
|---|---|
| `blood check main.blood` | ok |
| targeted `bloodbound.P5b` | 6/6 (P5b1 3 + P5b2 3) |
| full suite | 806/806, failed=0 |
| lint / release build / preview | 0 `: error lint` · ok · `OK 102 sources` |
| `playable.mjs mods --matrix g1` | 7/7 mods, 8/8 scenarios |
| `playable.mjs mods --matrix g1-real` | 7/7 mods, 13/13 scenarios |
