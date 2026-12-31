# PLAN — orc P1a-1 — r2 (entry split: windowed launch vs preview CLI)

**Delivered in `main.blood`.**

- `pub fn main()` (`main.blood:6677`): with no arguments it calls `windowed_launch()`; any argument keeps the previous path (`live_args`), so the preview CLI and the G8 command are byte-identical.
- `windowed_launch()` prints `BloodBound: windowed launch is not wired yet (P1a-2); use --help for the preview CLI` and returns 2 — honest until the SDL3 adapter wave lands.

**Harness.** `scripts/playable.mjs` now runs any scenario from the same table; the `title` scenario (r1) checks `entry.noargs` (diagnostic + exit 2), `entry.help` (`--help` still lists the preview flags) and `entry.preview` (`--check --workshop …` → `OK 102 sources`). `session`, `enter`, `release` remain stubs (exit 2).

**Gates** (blood 0.0.28): check ok, 671/671, lint 0 `: error lint`, release build ok, preview `OK 102 sources`, `bun scripts/playable.mjs title` 3/3.

**Next waves** (from `PLAN--orc-p1a--r1.md`): P1a-2 SDL3 dynamic loader + window/GL context (needs an author draft), P1a-3 event/update/present loop, P1a-4 first GL frame driven by the E12r render model.
