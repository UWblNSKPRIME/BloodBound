# btools — midori-ver-drafts — r1 (untrusted JSON limits, typed faults, bounded log writers)

**Verdict: ACCEPT.** At `4f6f86d` the appended `Btj`/`Btl` block and the six replacements in existing blocks do what the brief asks: every asset JSON and every patch file passes a size → depth → node pre-scan before the recursive parse, patch chains are bounded by total bytes and reference count, wide integers outside i64/u64 survive as exact text instead of a float, and the `events.log` writer is capped at 4,096 lines / 262,144 bytes with a dropped-line marker. The 5 `bloodbound.Bt` tests pass on a probe of the committed blob, the full suite is 735/735 headless, and three independent checks of my own (escaped quotes and brackets inside strings, node counting on nested arrays, overflowing exponent) confirm the boundaries behave as claimed.

## State verified

- Commit `4f6f86d` (`feat: untrusted JSON limits with typed faults and bounded log writers`); LF blob `23762548bbd554d085e41cf392b2714829cb5ac25b6a9af69e382f4b1a7122dc`, 163,866 lines.
- `git diff be1d000 4f6f86d --numstat -- main.blood scripts/playable.mjs` = 605/12 and 20/6. `main.blood` hunks: four replaced functions in three places (`pord_apply_json` `:134586`, `e218c_live_ref_ok` `:152069`, `e218c_live_json` `:152108`, `p1b_save_log` `:155966`) plus the append `163275..163866` (592 lines, 13 of the added lines being the in-place rewrites).
- Appended block: limits `BTJ_MAX_INPUT 262_144` / `CHAIN 1_048_576` / `DEPTH 64` / `NODES 32_768` / `REFS 256` (`:163278`), `BtjFault` enum, `btj_scan_text`, `btj_plain_int_text`, `btj_normalize_numbers`, `btj_parse_top`, `btj_parse_asset`, `btj_count_refs`, `btj_asset_fault_text`, `btj_patch_fault_text`; `BTL_MAX_BYTES 262_144` / `LINES 4_096` / `QUEUE_CAP 512` / `FINISH_WAIT_MS 200` (`:163464`), `BtlLog` + `btl_log_*`, `BtlAsync*` + `btl_async_*`.
- 5 tests at `:163648`, `:163705`, `:163733`, `:163787`, `:163842`: missing/broken/oversized/deep separation; wide integers as text; patch chain size/depth/ref limits; bounded buffer with drop marker; async queue backpressure and finish budget.

## Commands (all `SDL_VIDEODRIVER=dummy SDL_AUDIODRIVER=dummy`, lock wrapper, probe of the committed blob)

| Command | Result |
|---|---|
| `blood check probe.blood` | `ok: check`, exit 0 |
| `test --engine native probe.blood -k 'bloodbound.Bt'` | `ok listed=0 picked=5 executed=5 passed=5 failed=0 skipped=0 refused=0` |
| full suite `test --engine native probe.blood` | `ok listed=0 picked=735 executed=735 passed=735 failed=0 skipped=0 refused=0`, exit 0, 96 s |
| `bun scripts/check-comments.mjs main.blood` (ran by me on the committed tree) | exit 0, no findings |

## Independent checks (own tests appended to a copy of the probe, `-k 'bloodbound.Btiverify'`)

| Check | Outcome |
|---|---|
| A 70 `[` + escaped `\"` + 70 `]` + `\\` inside one string value | parses with no error and the string reads back 142 bytes — the pre-scan does not count brackets or quote escapes inside strings |
| Node limit on nested arrays: `[ ][ ]…` 32,768 vs 32,767 entries | 32,768 → `Asset JSON has more than 32768 nodes: /arr.json`; 32,767 → parses (both under the byte cap) |
| `{"a":1e999,"b":-1e999}` | parses with no fault and neither key yields a double (`double:none` for both) — an overflowing exponent stays an unrepresentable `Number`, so no non-finite value reaches a float path and the `NonFinite` branch is not triggered by it |

## Read: brief rules vs integrated

| Item | Rule / original | Blood | Result |
|---|---|---|---|
| Size/depth/node order | CREW "patterns we use": limits first, typed Fault (missing vs broken vs too large) | `btj_parse_top` checks `b.len() > BTJ_MAX_INPUT` before comment strip, then `btj_scan_text` (depth + node counting), then the parse, then number normalization | Order is right: no recursion on oversized input, no parse on over-deep/over-wide input. |
| Fault texts | distinct reasons per fault | `btj_asset_fault_text` gives `No such asset` / `Invalid JSON` / `Asset JSON too large: <p> (<n> bytes > 262144)` / `nesting exceeds 64 levels` / `more than 32768 nodes` / `non-finite number`; `btj_patch_fault_text` mirrors it for patches plus `JSON patch chain too large` and `… more than 256 references` | Match to the test expectations; `Invalid JSON <p>` and `Cannot parse json patch file: <p>` keep the pre-existing texts. |
| Wide integers | "64-bit ints never through float" | `btj_normalize_numbers` turns a plain-integer `Number` that is neither i64 nor u64 into `.Str` with its exact digits; `1.5`/`1e3` stay numbers | Match; test 2 pins `u64` max, `i64` min, a 30‑digit positive and a 30‑digit negative, and `1e3 → 1000.0`. |
| Patch chain bounds | limits across a chain, not per file | `pord_apply_json` accumulates `patch_bytes` and rejects before parsing the next file; `patch_refs` accumulates `btj_count_refs` over list patches | Match; test 3 covers a 1,250,000-byte chain failing at the fifth patch and a 256-ref chain passing. |
| Bounded log writer | "bounded, drop when full, never block the frame" | `btl_log_push` caps lines and bytes and counts drops; `btl_log_text` appends `... N lines dropped`; the async variant uses a 512-slot channel, `try_send`, and a 200 ms finish wait | Match; tests 4 and 5 cover the caps, the marker, the non-blocking push, the drop count summing to 600 and the written length equalling the file size. |
| `p1b_save_log` | unchanged contract `(bool, str)` with `Cannot write <path>` | now delegates to `btl_save_log`, same message | Match. |

## Injected / Deferred (non-blocking)

- Injected: the limits and the exact-wide-int rule are BloodBound's own (the original `StarJson` has no such caps — `core/StarJson.hpp:64-92`); the provenance comments cite the Captain's `bloody-tools-takeaways.md` models (`tools/yaml/main.blood:1-40`, `tools/mcp-stdio/stdio_loop.blood:1-13`), which are not files in this repository.
- `BtjFault.Missing` is never constructed by the parse path (the missing-asset case is reported before parsing, in `e218c_live_json`); it survives only in the text mapper.
- The pre-scan counts value nodes iteratively, so the node count is `1 + members` for a container; the author's and my tests use exactly that convention.
- Not re-run by me: `scripts/playable.mjs` (checked by reading the diff — all 6 write sites plus the helper go through `writeBounded` with a 1 MiB cap and a `[playable] N bytes dropped` marker, no `writeFileSync` outside the helper), lint, release build, preview.

## Next step

No change requested for btools.
