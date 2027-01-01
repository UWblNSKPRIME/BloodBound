# BLOOD-TOOLCHAIN — Midori — blood 0.0.29 / 0.0.30 trial on HEAD — r1

**Verdict: ACCEPT — migrate to 0.0.30 (0.0.29/0.0.30 both green), with one mechanical source change.** Both toolchains refuse `main.blood` as-is on exactly **2** definitions (`std.os.from_raw` now needs `std.os.Libc`); after propagating `std.os.Libc` through 25 functions + `main` and 26 tests (76 changed lines, no behavioural change) `check`, the full native suite (723/723), `lint` (0 errors), release build and `--workshop` preview all pass on 0.0.29 **and** 0.0.30. 0.0.30's new ownership/lending rules produce **0** findings on the 161,718-line snapshot. Warm gates are ~2× faster for `check` and ~27–31% faster for the full suite.

## Snapshot and toolchains

- Repo `D:\Projects\BloodStarBound\BloodBound`, branch `main`. Snapshot = 161,718-line `main.blood` (the 33b8365/b3a7500 HEAD named in the brief; sha256 `a8d4ee0759b477e01f23cb0c502cbabdebd290e160a7bb848aac68475c2336e1` of the LF blob, 723 `test "` blocks). `main.blood` was **not** touched; all runs used an isolated copy from `git archive HEAD` at `/tmp/midori/toolchain-trial/gate` (+ `gate-patch` with the `Libc` needs) and a `OpenStarbound` junction beside it for preview. The repo has since advanced to `fb11bf6` (163,866 lines), outside this trial.
- Compilers installed on D: like 0.0.28:
  - `D:\Projects\BloodStarBound\.blood-0.0.29\bin\blood.exe` — `blood 0.0.29 (#1d5852f2, store vintage #0a10e4f8)`, zip sha256 `d171ec135ccffc0ef69a218c25bcb349578775ad614adc26799cbc832d1388bb` = SHA256SUMS entry.
  - `D:\Projects\BloodStarBound\.blood-0.0.30\bin\blood.exe` — `blood 0.0.30 (#29ac5249, store vintage #0a10e4f8)`, zip sha256 `cd2afe5aeeb4a63d72cf7800b27bb349a99b069ddbae7592852778dbf9fddbec` = SHA256SUMS entry.
- Every heavy run went through `bash /c/Users/freska/.capy/artifacts/captain-midori/scripts/blood-run.sh` one at a time, cache on D: (`D:\Projects\BloodStarBound\.blood-0.0.29\cache-*`, `.blood-0.0.30\cache-*`, `.blood-0.0.28\cache-trial-029`), preview with `SDL_VIDEODRIVER=dummy SDL_AUDIODRIVER=dummy`.

## Comparison table (all gates, same snapshot)

`run_ms` = wall time measured around the lock wrapper (`/tmp/midori/toolchain-trial/logs/summary.txt`). 0.0.29/0.0.30 rows are on the `needs { std.os.Libc }`-patched copy; unpatched `check` is listed too.

| Gate | 0.0.28 (baseline) | 0.0.29 | 0.0.30 |
|---|---|---|---|
| `check` as-is | 0, ok: check | **exit 1, 2 definitions refused** | **exit 1, same 2 definitions refused** |
| `check` patched, cold cache | — | exit 0, 26.4 s (`ok: check`) | exit 0, 38.6 s |
| `check` patched, warm (steady) | 1.65 s | **0.82 s** | **0.83 s** |
| `test --engine native`, first (cold native build) | 397.8 s, 723/723 | 195.6 s (semi-warm), 723/723 | 245.6 s (after cold check), 723/723 |
| `test --engine native`, warm rerun | 105.8 s, 723/723 | **76.7 s**, 723/723 | **73.2 s**, 723/723 |
| `lint` | exit 1, 0 errors, 23.9 s; 44,519 warn / 41,893 advice | exit 1, 0 errors, 17.2 s; 44,519 warn / 41,627 advice | exit 1, 0 errors, 16.7 s; 44,519 warn / 41,627 advice |
| `build --release --opt 2` | exit 0, 34.3 s, 1,416,192 B | exit 0, 21.3 s, 1,342,464 B | exit 0, 23.5 s, 1,342,464 B |
| preview `--workshop D:/Steam/steamapps/workshop/content/211820` | exit 0, `OK 102 sources, resolved /interface/windowconfig/title.config` | exit 0, same line, 1.8 s | exit 0, same line, 1.8 s |

- Test lines for all versions: `ok listed=0 picked=723 executed=723 passed=723 failed=0 skipped=0 refused=0`.
- 0.0.29/0.0.30 binary hashes differ (`46bbed36…` vs `8eb044d8…`) though both are 1,342,464 B; 0.0.28 binary is 1,416,192 B.
- 0.0.30 run #1 of the suite and one 0.0.29 suite run are not cold-comparable: see Risks (ENOSPC).

## 1. `std.os.from_raw` — what replaced it

It is **not removed** in 0.0.29; its signature gained a capability (`0.0.29/share/blood/migrations/api-diff.txt:409-410`):

```
- fn std.os.from_raw(raw: i32) -> std.os.Fd
+ fn std.os.from_raw(raw: i32) -> std.os.Fd needs { std.os.Libc }
```

Migration note (`to-0.0.29.blood:310`, `UPGRADE.md:377`): "now requires needs { std.os.Libc } (matching std.os.DirFd.from_raw); use std.os.Fd.virtual and std.os.BorrowedFd.virtual_id for mock or in-memory descriptors". BloodBound's two call sites wrap a **real OS handle** obtained from `std.os.into_raw` (`e218c_pakh_raw` -> `fd_raw`), not a mock/in-memory descriptor, so the right replacement is the `needs { std.os.Libc }` capability (the compiler's own hint); `std.os.Fd.virtual` is only for the mock layers the migration note targets (BloodBound has none).

Refusal on HEAD (identical text on 0.0.29 and 0.0.30):

```
[check] rejected service_wiring: this call needs `std.os.Libc`, which the enclosing definition does not hold ... (bloodbound.e218c_pakh_view) at main.blood:151839:113
[check] rejected service_wiring: ... (bloodbound.e218c_live_close) at main.blood:151854:70
error: 2 definition(s) refused
```

Capability propagation (the compiler requires `needs`/`provide` on every caller in the chain), 76 changed lines, 0 logic changes:

- 25 functions + `main` gain `std.os.Libc` in `needs`: `e218c_pakh_view`, `e218c_live_close`, `e218c_live_local_pak`, `e218c_live_source_files`, `e218c_live_pord_reg`, `e218c_live_ref_ok`, `e218c_live_json`, `e218c_check_patch_array_live`, `live_local`, `live_asset`, `live_present`, `live_json`, `live_json_v2`, `live_lua53_patch`, `live_lua53_patch_v2`, `lua53x_origin`, `lua53x_host`, `lua53x_patch_run`, `lua53x_asset_json_value`, `lua53x_load_refs`, `p1b_title_load`, `p1b_img_load`, `p1bc_title_session`, `pord_apply_json`, `live_args`, `main` (lines 6670, 63815, 63826, 64205, 64289, 136926, 137021..., 151838, 151851, ...).
- 26 tests add `std.os.Libc` to their `provide { ... }` list (50 provide lines; tests take no `needs` clause).
- Full diff: `/tmp/midori/toolchain-trial/logs/from_raw-patch.diff` (also left at `~/.capy/artifacts/captain-midori/handoffs/BLOO-61/from_raw-libc-029.patch`).

*(The patch was produced iteratively from compiler diagnostics on the isolated copy; `gate` itself stayed pristine. A narrower per-call-site `provide { std.os.Libc }` is also possible but puts the capability at each call, not at the declaration.)*

## 2. New 0.0.30 ownership / lending rules — findings

**0 findings** on `main.blood` (161,718 lines). `check` on 0.0.30 reports the two `from_raw` wiring errors and nothing else; after the patch `ok: check` (cold 38.6 s, warm 0.83 s) and 723/723 tests. Neither the "rebind of a lent local while an inline slot borrow derived from it is live" rule nor `view buf<T>` from a lent local (`view_escapes`) fires anywhere in BloodBound. (Release notes: `to-0.0.30.blood`; the only other 0.0.30 change — `pkg/grammar` cumulative limits — is unused by BloodBound.)

## 3. Did the gate get faster (0.0.29 dependency-closure scoping)?

Scoping does not apply to this workspace: `workspace.blood` is `Workspace { members: [".", "pkg/lua"] }` and both members are in the app's dependency closure, so 0.0.29 has nothing to leave out. Measured anyway (same snapshot, warm caches):

- `check` warm: 1.65 s (0.0.28) -> 0.82 s (0.0.29) -> 0.83 s (0.0.30): about 2× faster per unchanged run (store reuse), not from scoping.
- `test --engine native` warm: 105.8 s -> 76.7 s (0.0.29) -> 73.2 s (0.0.30): ~27–31% faster.
- `lint`: 23.9 s -> 17.2 s -> 16.7 s; `build --release --opt 2` (warm): 34.3 s -> 21.3 s -> 23.5 s.
- Cold `check`: 23.8 s (0.0.28) -> 26.4 s (0.0.29) -> 38.6 s (0.0.30) — no gain, 0.0.30's cold run is slower (cache format 52, one-off).

## 4. Commands

```bash
# install (D:), verify hashes
cd /d/Projects/BloodStarBound/.blood-0.0.29 && unzip -q blood-0.0.29-windows-x86_64.zip
cd /d/Projects/BloodStarBound/.blood-0.0.30 && unzip -q blood-0.0.30-windows-x86_64.zip
# isolated copy
cd /d/Projects/BloodStarBound/BloodBound && git archive HEAD | tar -x -C /tmp/midori/toolchain-trial/gate
# per run (one at a time, through the lock; cache pre-set on D:)
export BLOOD_CACHE_DIR='D:\Projects\BloodStarBound\.blood-0.0.30\cache-patch'
bash /c/Users/freska/.capy/artifacts/captain-midori/scripts/blood-run.sh \
  "D:\Projects\BloodStarBound\.blood-0.0.30\bin\blood.exe" check main.blood      # and test --engine native / lint / build --release --opt 2 -o bloodbound-0030.exe
cd /tmp/midori/toolchain-trial/gate-patch && SDL_VIDEODRIVER=dummy SDL_AUDIODRIVER=dummy \
  ./bloodbound-0030.exe --workshop D:/Steam/steamapps/workshop/content/211820
```

Logs: `/tmp/midori/toolchain-trial/logs/` (`base28-*`, `v29*`, `v30*`, `ap-check.log`, `from_raw-patch.diff`, `summary.txt`); binaries in `/tmp/midori/toolchain-trial/bin/`.

## Deferred / risks

- **Disk pressure (environment, not compiler).** One 0.0.29 suite run died at 226/723 with `I/O errno 28 (No space left on device)` writing `k2-objects/scratch/*.ll` in the D: cache while D: was at 99% (16 GB free); the immediate re-run passed 723/723 (min free seen 15.7 GB, 0.0.30 run min free 33.5 GB). Nothing wrong with the toolchain; schedule the ORC gate with some free space on D:.
- **Cold vs warm:** 0.0.29 and 0.0.30 both bump store/cache formats (`CACHE_FORMAT` 52, `SIG_HASH_DOMAIN` v18); the first run on a fresh cache rebuilds the store (0.0.30 cold check 38.6 s here).
- `blood rewrite --to` was not needed and not run; `blood load .` was not needed (the gate copy compiles from a fresh cache).
- Snapshot drift: the repo moved to `fb11bf6` (163,866 lines) after the copy was taken; numbers here are for the 161,718-line snapshot named in the brief.

## Next step

Migrate to **0.0.30** at the next wave boundary: apply the `std.os.Libc` propagation from `handoffs/BLOO-61/from_raw-libc-029.patch` (25 fns + `main`, 26 test `provide` lists), then the ORC gate: `check` -> `test --engine native` -> `lint` (0 errors) -> `build --release --opt 2` -> `--workshop` preview. Expect `ok: check`, `picked=723 ... passed=723 failed=0`, 0 lint errors, `OK 102 sources`, exit 0. No other source change is required by 0.0.29 or 0.0.30.
