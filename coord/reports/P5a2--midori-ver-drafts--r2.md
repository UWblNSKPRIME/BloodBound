# P5a-2 — midori-ver-drafts — r2 (leading-dot fix re-check)

**Verdict: ACCEPT.** `assets.by_extension` now strips a leading `.` before the case-insensitive extension compare (`impl:317-320`: `raw_ext = p5a2_lower(arg)`, `ext = raw_ext[1..]` when it starts with `.`), which is what `Assets::scanExtension` (`base/StarAssets.cpp:563-567`) does. My counterexample passes on r2, the author added the same case as a regression assert, and the rest of the block is unchanged.

## State verified

- Parts: `impl1.blood` 813 lines (+1 vs r1), `tests1.blood` 150 lines (+2: `tests1.blood:43-44`, `assets.byExtension('.object')`).
- Probe `probe_p5a2r2` = `43be5b3` main.blood (169,238) + wiring 1 (prelude `code.push(p5a2_assets_lua())`) + wiring 2 (`p5a2_host_ops` before the unknown-op error) + parts = 170,207 lines; `blood check` ok.
- Counterexample probe `probe_p5a2r2_i` = the same + my `bloodbound.P5a2verify` test (dotted `byExtension`, `.OBJECT`, the configurationVersion guards, `getConfigurationPath('title')`, `getConfiguration('titlex')`).

## Commands (`SDL_VIDEODRIVER=dummy SDL_AUDIODRIVER=dummy`, lock wrapper, compiler 0.0.30)

| Command | Result |
|---|---|
| `blood check probe.blood` (r2, check probe) | `ok: check`, exit 0 |
| `test --engine native probe_p5a2r2_i/probe.blood -k 'bloodbound.P5a2verify'` | `ok listed=0 picked=1 executed=1 passed=1 failed=0 skipped=0 refused=0` |
| `test --engine native probe_p5a2r2/probe.blood -k 'bloodbound.P5a2' -k 'bloodbound.P5a1'` | `ok listed=0 picked=5 executed=5 passed=5 failed=0 skipped=0 refused=0` |

On r1 the same counterexample failed with `dotted ext count 0`; on r2 it passes, including the upper-case dotted form. The `byExtension("object")` plain form and `byExtension("")` behaviour are unchanged.

## Notes

- Non-blocking notes from r1 stand (`assets.image` non-PNG wording, per-run config doc, two JSON apply paths). Full suite with r2 not re-run (r1 was 782/782).
- Combined-tree note from r1 stands: the repo at check time is `43be5b3` (169,238 lines); P5a-3 is not in it.
