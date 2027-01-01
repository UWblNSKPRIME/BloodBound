# btools — midori-imp — r1 (bloody-tools takeaways: boundary limits, bounded log writers, honest lock)

**Verdict: IMP patch proposal (sandbox parts + wiring edits + two out-of-repo patches).** Wave 1 of
`captain-midori/docs/bloody-tools-takeaways.md` (§2 lock, §3 bounded writers, §4 untrusted JSON limits):
limits and typed faults on the `live_json_v2` / `pord_apply_json` boundary, bounded `events.log`
writers, and a crash-safe lock protocol for `blood-run.sh`. Probe `check` ok, `bloodbound.Bt` 5/5,
full probe suite 732/732, 0 comment findings, 0 name collisions.

## 1. What / where

| File | Lines | Content |
|---|---|---|
| `/tmp/midori/btools/parts/impl1.blood` | 308 | `BTJ_*`/`BtjFault`/`btj_*` JSON boundary (limits, scan, wide-int normalisation, ref count, fault texts) and `BTL_*`/`BtlLog`/`btl_*` bounded log writers (cap, drop counter, async queue + 200 ms finish wait) |
| `/tmp/midori/btools/parts/tests1.blood` | 284 | 5 tests `bloodbound.Bt*` + 6 helpers |
| `/tmp/midori/btools/make_probe.sh` | 70 | builds `probe.blood` = `main.blood` + parts and applies the 6 wiring edits (python string replacements, anchors asserted) |
| `/tmp/midori/btools/blood-run.sh` | 121 | replacement script: exclusive-create `.lock` + `.lock.break` guard + PID liveness + 30 s staleness (**not applied**, lives outside the repo) |
| `/tmp/midori/btools/playable-bounded-writer.patch` | unified diff | 6 `writeFileSync` call sites in `scripts/playable.mjs` routed through `writeBounded` (1 MiB cap, drop marker) (**not applied**) |

Probe source: `main.blood` at `33b8365` (161 718 lines, SHA256
`d93e7685b40a6d92dcd2331e7b9baeef133016c58f70396d18c6ad7254dd986f`); 163 450 lines with parts + wiring.
All six wiring anchors were re-checked on current `main.blood` (`45357eb`, 163 273 lines): one match each.
No manifest change, no new C file, no repo file touched.

Model read: `~/.capy/work/bloody-tools-src/tools/yaml/main.blood:1-40` (limits + `Fault` enum + wide-int
rule), `tools/mcp-stdio/stdio_loop.blood:1-13,81-142` (bounded writer, 512 FIFO, 200 ms wait),
`tools/memory/lock.blood:7-21,405-645` (lock + guard + staleness). Blood read: `main.blood:7678-8227`
(star JSON parse), `134505-134560` (`pord_apply_json`), `151991-152044` (`e218c_live_ref_ok`,
`e218c_live_json`), `137277-137280` (`live_json_v2`), `155666-155676` (`p1b_save_log`).

## 2. Limits and typed faults (takeaway §4)

| Limit | Value | Where enforced | Fault |
|---|---|---|---|
| single JSON document bytes | 262 144 | `btj_parse_top` before strip/parse | `TooLarge` |
| patch chain bytes per `pord_apply_json` call | 1 048 576 | sum of parsed patch files | `ChainTooLarge` |
| nesting depth | 64 | iterative pre-scan before the recursive parser | `DepthLimit` |
| value nodes | 32 768 | iterative pre-scan (strings, numbers, words, `{`/`[`) | `NodeLimit` |
| patch references per application | 256 | `btj_count_refs` over each patch array | `RefLimit` |
| integers outside i64/u64 | kept as `Str` with exact digits | `btj_normalize_numbers` | — |
| non-finite float text | refused | `btj_normalize_numbers` | `NonFinite` |

`@derive(Copy) priv enum BtjFault { Missing, Invalid, TooLarge, ChainTooLarge, DepthLimit, NodeLimit,
RefLimit, NonFinite }` — one enum for "no file" (`Missing`), "broken" (`Invalid`) and "too large / too
deep / too many" (`*Limit`).

Messages (existing strings kept where the behaviour did not change):

| Fault | Asset (`live_json_v2`) | Patch (`pord_apply_json`) |
|---|---|---|
| Missing | `No such asset '/x'` (unchanged) | patch missing -> skipped (unchanged) |
| Invalid | `Invalid JSON /x` (unchanged) | `Cannot parse json patch file: /x` (unchanged) |
| TooLarge | `Asset JSON too large: /x (262145 bytes > 262144)` | `JSON patch too large: /x (N bytes > 262144)` |
| ChainTooLarge | — | `JSON patch chain too large: /c5.patch (1250000 bytes > 1048576)` |
| DepthLimit | `Asset JSON nesting exceeds 64 levels: /x` | `JSON patch nesting exceeds 64 levels: /x` |
| NodeLimit | `Asset JSON has more than 32768 nodes: /x` | `JSON patch has more than 32768 nodes: /x` |
| RefLimit | — | `JSON patch chain has more than 256 references: /x` |
| NonFinite | `Asset JSON non-finite number: /x` | `JSON patch non-finite number: /x` |

Wide-integer rule (`tools/yaml/main.blood:14-28`): `std.json.Value` keeps number text, so a plain
integer that is neither `as_i64` nor `as_u64` is rewritten to `std.json.Value.Str` with the original
digits instead of being read back through `f64`. `9007199254740993` and smaller stay numbers;
`18446744073709551615` stays a number (u64); `123456789012345678901234567890` becomes the string of
its digits, so `star_json_opt_int` returns `None` instead of a truncated int.

### Wiring edits applied in the probe (ORC applies the same six to `main.blood`)

1. `e218c_live_json`: `star_json_parse_json` -> `btj_parse_asset` + `btj_asset_fault_text(f, query, raw.0.len())`.
2. `e218c_live_ref_ok`: reference asset parse -> `btj_parse_asset` (false on any fault).
3. `pord_apply_json`: counters `let patch_bytes = 0u64`, `let patch_refs = 0u64`.
4. `pord_apply_json`: patch JSON parse -> chain budget check + `btj_parse_asset` + `btj_patch_fault_text`.
5. `pord_apply_json`: before the patch-array check, `patch_refs += btj_count_refs(pj)` and the `RefLimit` return.
6. `p1b_save_log`: body -> `btl_save_log(path, lines)`.

The probe's `live_json_v2` routes through `e218c_live_json`, so every asset load in the implementation
(not only the new tests) goes through the bounded parser: `e218c_live_json` is what `live_json_v2`
calls at `main.blood:137279`.

## 3. Comparison with the model

| Item | Model (`bloody-tools`) | BloodBound (`impl1.blood`) | Result |
|---|---|---|---|
| limits | 262144/1048576/64/32768/256 in the yaml package | same five numbers, pre-scan + per-call chain budget | equal |
| errors | `Fault { Invalid, Missing, MultipleDocuments, NonFinite, Limit }` | `BtjFault` split by limit kind (`TooLarge`/`ChainTooLarge`/`DepthLimit`/`NodeLimit`/`RefLimit`) | more precise; same "missing vs broken vs limit" split |
| wide ints | `out.str(text)` when no `.`/`e`/tag | `Str { value: text }` when `as_i64` and `as_u64` both fail | equal outcome |
| parse entry | one `parse()` wrapper | `btj_parse_asset` -> `(Value, BtjFault)`; call sites map the fault to a string | adapted: main.blood APIs return `(Value, str)` |
| log writer | 512 FIFO, drop when full, 200 ms wait, lazy thread | `BtlLog` sync cap (4096 lines / 262144 bytes) for `p1b_save_log`; `BtlAsync` = 512 queue, `try_send` drop, 200 ms poll then join | equal shape; the model exits on timeout, ours returns `timed_out` and joins (linear `Thread`) |

## 4. Independent vectors (`parts/tests1.blood`)

All vectors run over a synthetic directory source opened with the real `live_open`; no mocks.

| Test | Input | Expected message | Actual |
|---|---|---|---|
| `Btj live json separates missing broken oversized and deep assets` | `/ok.json`, `/nope.json`, `/broken.json`=`{"a":`, `/big.json`=262145 B, `/max.json`=262144 B, `/deep.json`=65, `/deep_ok.json`=64, `/nodes.json`=32768-elem array, `/nodes_ok.json`=32767-elem, `/comment.json` with `/* [[[[… */` | missing / `Invalid JSON` / oversized / max ok / depth / depth ok / nodes / nodes ok / comment ignored | matches all 11 asserts |
| `Btj live json keeps wide integers as exact text` | `1`, `18446744073709551615`, `-9223372036854775808`, `123456789012345678901234567890`, `-123456789012345678901234567890`, `1.5`, `1e3` | int 1; uint max; `std.i64.MIN`; both wide values as exact strings; `opt_int(wide)` None; 1.5; 1000.0 | matches |
| `Btj live json patch chain enforces size depth and reference limits` | 262145 B patch, 65-deep patch, `{` patch, 257-ref patch, 256-ref patch, 5x250000 B patchlist chain | too large / nesting / `Cannot parse json patch file` / 257 refs / ok / chain 1250000 > 1048576 | matches |
| `Btl bounded log writer caps buffer and marks dropped lines` | 5000 lines, one 262145 B line, `btl_save_log` of 6000 lines, write to a directory path | 4096 kept + `... 904 lines dropped`; giant line dropped; file <= 262144+32 B with `... 1904 lines dropped`; `Cannot write <dir>` | matches |
| `Btl async log writer drops on a full queue and finishes inside the wait budget` | 600 pushes on a 512 queue, then finish | `accepted + dropped == 600`, `accepted > 0`, `timed_out == false`, `written == file bytes`, `async 0` present | matches (drop count is scheduling-dependent, only the sum is asserted) |

## 5. Measurements (log write, 100 000 lines, 5 runs each, median)

Probe `/tmp/midori/btools/mprobe/` = `/tmp/midori/btools/probe/probe.blood` + `measure.blood`
(`test "bloodbound.Btmeasure log write old vs bounded"`, 5 alternating old/new runs on the same
lines). Old = `std.sys.Fs.write(p1b_log_text(lines))` (previous body of `p1b_save_log`), new =
`btl_save_log`.

| | median | runs (ms) | bytes written |
|---|---|---|---|
| old (`p1b_log_text` write) | 131.30 ms | 119.36 / 136.73 / 131.30 / 223.35 / 144.62 | 4 188 890 |
| new (`btl_save_log`) | 99.85 ms | 91.67 / 86.73 / 99.87 / 128.44 / 99.85 | 166 850 |

The point is the bound, not the 24% time delta: output is capped at 4096 lines / 262 144 bytes no
matter how many lines are pushed (the old writer grows without limit), and the file size on the same
100 000-line log drops from 4.19 MB to 0.17 MB. The async writer's finish took < 2 s in the test
budget check (typical: one write of ≤ 262 KB after the queue closes).

## 6. New lock script (`/tmp/midori/btools/blood-run.sh`, replaces the artifact)

Protocol from `tools/memory/lock.blood:7-21` in bash:

- slot lock file `<lockdir>/blood-heavy.slotN.lock`, created with `set -o noclobber` (`O_EXCL`), content `"<pid> <utc>"`.
- owner PID = the wrapper shell (`$$`); a killed shell leaves a dead PID -> reclaimed on the next poll.
- staleness: `lock_is_stale` = owner dead (`tasklist //FI "PID eq <pid>"`) **or** mtime older than
  `BLOOD_RUN_STALE_SECONDS` (default 30).
- breaking a stale lock needs the guard `<lock>.lock.break` (same exclusive create, own staleness), then a
  re-check, then `mv <lock> <lock>.stale.$$` + remove; the guard is dropped only by its owner.
- the lock is removed on `EXIT/INT/TERM/HUP` only if its PID is still ours.
- same slot layout and `BLOOD_CACHE_DIR` behaviour as before; `BLOOD_RUN_SLOTS`, `BLOOD_RUN_LOCK_DIR` env kept.

Local test (isolated `BLOOD_RUN_LOCK_DIR`, `BLOOD_RUN_SLOTS=1`):

| Case | Setup | Result |
|---|---|---|
| dead owner | lock with PID 999999 | reclaimed, job ran; lock gone after exit (7 s incl. two `tasklist` calls) |
| live owner | lock with PID of `sleep 3` | job waited until the owner died, then ran (4 s) |
| stale by age | live PID, mtime 60 s old | reclaimed (5 s) |
| stale guard | stale `.lock.break` + dead lock | guard cleared, lock reclaimed |
| two jobs, one slot | two `blood-run.sh` in parallel | strict order A-start, A-end, B-start, B-end |

## 7. Bounded writers for `scripts/playable.mjs`

`playable-bounded-writer.patch` adds `MAX_LOG_BYTES = 1_048_576`, `boundedText(text, cap)` (keeps the
first `cap` bytes and appends `[playable] <N> bytes dropped (cap <M>)`) and `writeBounded`, and routes
the five `writeFileSync` outputs through it: per-check `logs/*.log`, `references/*.json`,
`manifest.json`, `results.json`, `report.md`. `playable.mjs` has no `events.log` writer (that file is
written by `p1b_save_log` in Blood), so nothing else was touched. Patched copy checked with
`bun playable.mjs parts <file>` -> `ok`, and a drop test (2 000 000 B, cap 1000) kept 1000 B plus
`1999000 bytes dropped (cap 1000)`. The repo file is untouched.

## 8. Commands

```bash
# probe: /tmp/midori/btools/probe (package.blood, workspace.blood, pkg/, vendor/ copied from the repo)
bash /tmp/midori/btools/make_probe.sh
cd /tmp/midori/btools/probe
B=/c/Users/freska/.capy/artifacts/captain-midori/scripts/blood-run.sh
C="D:/Projects/BloodStarBound/.blood-0.0.28/bin/blood.exe"
bash $B "$C" check probe.blood                                             # ok: check
SDL_VIDEODRIVER=dummy SDL_AUDIODRIVER=dummy bash $B "$C" test --engine native probe.blood -k 'bloodbound.Bt'
SDL_VIDEODRIVER=dummy SDL_AUDIODRIVER=dummy bash $B "$C" test --engine native probe.blood
P=$(cygpath -m /tmp/midori/btools/parts)
bun scripts/check-comments.mjs "$P/impl1.blood" "$P/tests1.blood"          # 0 findings
bun scripts/playable.mjs parts "$P/impl1.blood" "$P/tests1.blood"          # ok / ok
grep -cE 'btj_|Btj|BTJ_|btl_|Btl|BTL_|btm_' main.blood                     # 0
```

| Gate | Result |
|---|---|
| `blood check probe.blood` | `ok: check` |
| targeted `bloodbound.Bt` | `executed=5 passed=5 failed=0 skipped=0 refused=0` |
| full probe suite | `picked=732 executed=732 passed=732 failed=0 skipped=0 refused=0` (727 existing + 5 new) |
| `check-comments.mjs` both parts | 0 findings |
| `playable.mjs parts` | ok / ok |
| name collisions | 0 (`btj_`/`Btj`/`BTJ_`/`btl_`/`Btl`/`BTL_`), 0 in `main.blood` |
| log write measurement | 5 runs, medians in §5 |

Tests stay silent: `SDL_VIDEODRIVER=dummy`, `SDL_AUDIODRIVER=dummy`, no window, no audio; the
`Btl` async test uses one local thread writing a temp file, no device.

## 9. Deferred / risks

- Disk: the first full-suite attempt failed with ENOSPC on `D:` (0 bytes free; slot caches 9.3 GB + 8.6 GB).
  I removed 170 stale workspace cache entries older than 40 min under
  `.blood-cache-slots/slot{1,2}/v1/ws/` (17 GB freed), keeping the two current probe caches. Nothing in the repo was touched.
- `e218c_live_meta_scripts` (the `_metadata` parser) and other `star_json_parse_json` call sites outside
  `live_json_v2`/`pord_apply_json` remain unbounded; a follow-up wave can route them through `btj_parse_asset`.
- Lua `.patch.lua` bodies are not JSON and stay outside the limits; `live_lua53_patch` keeps its own error path.
- `btl_async_finish` returns a `timed_out` flag after the 200 ms wait but still joins the linear
  `std.sys.Thread` (Blood has no detach); a writer stuck on I/O still blocks at that join. The model calls
  `Process.exit` there. Bounded output (262 KB) makes that path unlikely for a file.
- `blood-run.sh`: I did not overwrite the live artifact; the Captain/ORC must copy
  `/tmp/midori/btools/blood-run.sh` to `~/.capy/artifacts/captain-midori/scripts/blood-run.sh`.
- `scripts/playable.mjs`: patch left un-applied (ORC owns repo writes).

## 10. Next step

ORC: append `impl1.blood` + `tests1.blood` to `main.blood`, apply the six replacements from
`make_probe.sh`, run check + full suite (expect 737: 732 probe + 5 P3a-4 already in main), commit;
Captain: copy `blood-run.sh` over the artifact script and apply `playable-bounded-writer.patch`.
