# M27a — untrusted JSON limits, typed faults and bounded log writers

Integrated 2027-01-02: `main.blood` 163 275–163 866 (`Btj`/`Btl`/`btj_*`/`btl_*`, tests from 163 583) plus six replacements in existing blocks, and `scripts/playable.mjs` routed through `writeBounded`. Draft `coord/reports/PLAN--midori-imp-btools--r1.md`; ORC report `PLAN--orc-btools--r1.md`.

- Limits at the untrusted boundary (`live_json_v2`, `pord_apply_json`): 262 144 B per document, 1 048 576 B per patch chain, depth 64, 32 768 nodes, 256 refs. `BtjFault` = `{ Missing, Invalid, TooLarge, ChainTooLarge, DepthLimit, NodeLimit, RefLimit, NonFinite }`; integers outside i64/u64 stay `Str` with their exact digits, never through float.
- Replacements: `e218c_live_json` and `e218c_live_ref_ok` parse through `btj_parse_asset`; `pord_apply_json` counts `patch_bytes`/`patch_refs` before each patch and returns the typed fault text; `p1b_save_log` delegates to `btl_save_log`.
- Bounded logs: `BtlLog` (4096 lines / 262 144 B plus a `... N lines dropped` marker) backs the title session log; `BtlAsync` (queue 512, ≤200 ms on completion). Measured on 100k lines: 131.30 ms / 4.19 MB old vs 99.85 ms / 166 KB new (author).
- `scripts/playable.mjs`: `boundedText`/`writeBounded` (cap 1 MiB plus a `[playable] N bytes dropped` marker) for check logs, reference JSON, manifest, results and report.

## Deferred (from the independent verdict)

Frames-file discovery has no `default.frames`/upward walk (`StarAssets.cpp:1038-1054`); an out-of-bounds `names` row and a missing alias target report the "No such frame" wording instead of the original exceptions.

## Gates (blood 0.0.28, `SDL_VIDEODRIVER=dummy`)

| Gate | Result |
|---|---|
| `blood check main.blood` | ok |
| targeted `bloodbound.Bt` | 5/5 |
| full suite | 735/735, failed=0 |
| lint / release build / preview | 0 `: error lint` · ok · `OK 102 sources` |
| `playable.mjs title --skip-gates` | 5/5 |

## Verification note

An overflowing exponent (`1e999`) parses without a fault and yields no double: it becomes a `Number` no float query can read, so `BtjFault.NonFinite` is not reached by that input; `BtjFault.Missing` is never constructed (a missing asset is reported before parsing). Probe limits confirmed: 70 `[` plus an escaped quote parses clean; the node limit trips at 32 768 and passes at 32 767.
