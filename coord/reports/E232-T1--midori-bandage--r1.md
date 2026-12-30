# E232-T1 — midori (BLOO-29) — r1 (bandage trial)

**Verdict: ADOPT narrowly.** anveld-dev/bandage 0.3.2 builds cleanly from source on Windows with blood 0.0.28 (93 s, no port needed) and runs on BloodBound's 126,443-line `main.blood` in ~2 s cold (≈63 MB peak working set) versus ~30 s warm for `blood lint`. Use it as a fast local review helper (`dead-code`, `trace --cut`, `audit --base`) — not as a replacement for the project gates and not yet as a hard gate with its default config.

## Read
- Repo: https://github.com/anveld-dev/bandage, cloned `--depth 1` to `D:\Projects\BloodStarBound\.tools\bandage`, commit `547d8f9ad8336c69bc5f190b3ff0c09a27b27b17` (2026-12-30 11:36 -0600, "Release Bandage 0.3.2").
- `package.blood`: `name: "bandage"`, `version: "0.3.2"`, `entry: "bandage.main"`, `toolchain: "0.0.28"`, deps `toml`, `watch` (+ `verify` as test dep); `package.lock`: `toml`, `watch`, `walk`, `git.config`, `verify` from `anomalyco/blood@c3b7430d / refs/tags/v0.0.28`.
- Docs: `docs/development.md` ("Use the Blood version pinned in package.blood, Clang 16+ and lld; `blood pkg fetch`; `blood build --release`"), `docs/guide.md`, `README.md`.
- Source: 80,326 lines of `.blood` in `src/` (38,299 non-test) + 32 KB `main.blood` CLI.
- BloodBound: HEAD `main.blood` via `git show HEAD:main.blood` (126,443 lines, 7,312,952 bytes) into a scratch copy; working tree `main.blood` is modified by ORC (E220h WIP) and was not touched.
- Scratch: `/tmp/midori/bandage/` (`probe/`, `audit-probe/`, `logs/`).

## Build on Windows (blood 0.0.28)
All compiler runs through the lock wrapper (`bash /c/Users/freska/.capy/artifacts/captain-midori/scripts/blood-run.sh "<compiler>" <args>`); the wrapper's slot cache on `D:` was used (setting `BLOOD_CACHE_DIR` inside the checkout is rejected by blood: "cache directory ... is inside checkout").

| Step | Command | Result |
|---|---|---|
| Clone | `git clone --depth 1 https://github.com/anveld-dev/bandage.git` → `.tools/bandage` | ok, 4.1 s |
| Fetch deps | `blood-run.sh blood-0.0.28.exe pkg fetch` | ok, 47.6 s; "pkg: 5 verified dependencies" (`toml`, `watch`, `walk`, `git.config`, `verify`) |
| Release build | `blood-run.sh blood-0.0.28.exe build --release` | **ok, exit 0, 93 s**; `ok: built bandage.main -> bandage.exe`; `D:\Projects\BloodStarBound\.tools\bandage\bandage.exe` 5,615,616 bytes |
| Version | `bandage.exe --version` | `bandage 0.3.2` |
| Clang / BLOOD_CC | not needed | blood 0.0.28's bundled Windows toolchain compiled and linked the release binary as-is; no port, no flags, no installs on `C:` |

No build errors at all; the "no official Windows target" concern did not bite.

## Trial workspace
`/tmp/midori/bandage/probe/` = `main.blood` (`git show HEAD:main.blood`, 126,443 lines) + `package.blood` + `workspace.blood` + `pkg/` + `vendor/` copied from BloodBound (no `bandage.toml` — default config). Bandage sees 10 `.blood` files / 135,300 lines: `main.blood`, `package.blood`, and the 8 `pkg/lua/*.blood` files.

## Commands and outputs (all from `/tmp/midori/bandage/probe`, wall time, cold, no cache)

| Command | Exit | Wall | Peak WS | Output |
|---|---|---|---|---|
| `bandage --color never --top 0` (all checks) | 1 | 2.11 s | 63 MB | **222 errors, 39,511 warnings, 35,848 suggestions in 10 files**; `2.4% duplicated`; `173 functions over the complexity limit`; 75,986 lines; 75,138 finding lines |
| `bandage dead-code --color never --top 0` | 1 | 1.01 s | — | 222 errors, 10,176 warnings in 10 files |
| `bandage architecture` | 0 | 0.54 s | — | `no findings in 10 files` (no import cycles) |
| `bandage duplication` | 0 | 0.49 s | — | 254 warnings, `2.4% duplicated` |
| `bandage complexity` | 0 | 0.47 s | — | 173 warnings over limit 35 |
| `bandage bugs` | 0 | 0.54 s | — | `no findings in 10 files` |
| `bandage trace bloodbound.live_args` | 0 | ~1.0 s | — | `live: production code reaches it`, `root bloodbound.main main.blood:6677 -> bloodbound.live_args main.blood:64804`, used by 1 |
| `bandage trace bloodbound.v2_dot` | 0 | ~1.0 s | — | `test-only: only tests reach it`, root test "vectors" main.blood:8316; used by 9 |
| `bandage trace bloodbound.sorted_by_f64` | 0 | ~1.0 s | — | `dead: no root reaches it` (main.blood:28157) |
| `bandage trace --cut bloodbound.v2_add` | 0 | ~1.0 s | — | `breaks 61 that use it` (lists main.blood callers, e.g. `bloodbound.rect_translate main.blood:906`) |
| `bandage trace --cut bloodbound.sorted_by_str` | 0 | ~1.0 s | — | `cut function ... (dead); breaks nothing; nothing else goes with it` |
| `bandage audit --base HEAD` (fresh git probe, one dead fn appended) | 1 | 3.17 s | — | `1 new error, 0 new warnings in 10 files since 272cee6bfb (HEAD)` — found `bloodbound.audit_probe_dead_fn main.blood:126445 unused-function`; `2.4% duplicated, 75754 already there` |
| `bandage --format json` | 1 | ~2 s | — | valid JSON, 31,127,607 bytes; `summary: {files:10, lines:135300, errors:222, warnings:39511, advice:35848, complex_functions:173}`, `duplication.percent 2.4000` |

### All-checks rule summary (default config, top 0)
| Severity | Rule | Count |
|---|---|---|
| error | `unused-function` | 202 |
| error | `unused-type` | 16 |
| error | `unused-const` | 4 |
| warn | `test-only-definition` | 10,014 |
| warn | `needless-clone` | 18,281 |
| warn | `redundant-self-copy` | 9,887 |
| warn | `clone-in-loop` | 846 |
| warn | `code-duplication` | 210 |
| warn | `unused-field` | 101 |
| warn | `unused-local` | 64 |
| warn | `duplicate-function` | 44 |
| warn | `unused-param` | 41 |
| warn | `unused-const` | 17 |
| warn | `unread-local` | 3 |
| warn | `silent-catch` | 2 |
| warn | `unchecked-hash-mul` | 1 |
| advice | `needless-clone` | 35,695 |
| advice | `unmarked-copy` | 137 |
| advice | `swappable-str-params` | 4 |
| advice | `discarded-allocating-call` | 3 |
| advice | `redundant-overflow-wrap` | 3 |
| advice | `unused-pure-result` | 1 |
| advice | `unused-needs` | 2 |
| advice | `large-copy-struct` | 1 |
| advice | `while-push-grow` | 2 |
| Total | | 222 errors, 39,511 warnings, 35,848 suggestions |

Per-file: 75,455 of 75,909 finding lines are `main.blood`; 453 lines in `pkg/lua/*.blood`. No unused-dependency findings. `dead-code` reported no unused files and no unused dependencies.

### Dead-code / duplicate examples (as reported by bandage)

Unused functions (`unused-function`, 202 total; examples):
- `main.blood:6413 bloodbound.LightArrayS.obstacle_at`
- `main.blood:10183 bloodbound.wire_remove_conn`
- `main.blood:28157 bloodbound.sorted_by_f64`
- `main.blood:28173 bloodbound.sorted_by_str`
- `main.blood:33501 bloodbound.om_maybe`
- `main.blood:39993 bloodbound.iodev_size`
- `main.blood:48660 bloodbound.partdb_config`
- `main.blood:63604 bloodbound.live_pak`
- `main.blood:75199 bloodbound.te_mat_space`
- `main.blood:75583 bloodbound.td_status_harvested`
- `main.blood:76029 bloodbound.pl_spaces` / `:76030 pl_roots` / `:76031 pl_pieces`
- `main.blood:78161 bloodbound.oj_call`
- `main.blood:81864 bloodbound.stcv_json_from_stat_modifier`
- `main.blood:84712 bloodbound.mvc_x_position` / `:84713 mvc_y_position`
- `main.blood:89975 bloodbound.mon_set_position`
- `main.blood:95792 bloodbound.eg_item_type_of`
- `main.blood:100522 bloodbound.npc_state_from_variant`
- `main.blood:82182 bloodbound.stcv_hits_set_limit`
- `main.blood:83859 bloodbound.mvc_opt_str`

Unused types (16, first 12): `AstarMeta` :21279, `NetGroupOut` :22202, `StcScript` :31328, `FilemOpt` :41230, `TeMatSpace` :75192, `OjDmgReq` :77404, `OjDestroyRes` :77408, `MonVec2Res` :85999, `MonRectRes` :86000, `MonPolyRes` :86001, `MonVec3BRes` :86002, `MonCallSeam` :89480.
Unused consts (4): `RAD2DEG` :17, `DEG2RAD` :18, `SQRT2` :19, `LOG2E` :20 (plus 17 warn-level unused consts, e.g. `PL_SCAN_THRESHOLD` :75587).

Duplicate functions (`duplicate-function`, 44):
- `main.blood:3593-3596` = `bloodbound.hum_parse_f64` at :105225-105228
- `main.blood:3678-3682` = `bloodbound.luab_json_is_int` at :120292-120296
- `main.blood:3990` = `bloodbound.luab_args2` at :120770
- `main.blood:4748` = `bloodbound.vec_str_one` at :4988 (and 2 more: `vec_pack_str` :12105, `vec_new_str` :20292)
- `main.blood:5042-5049` = `bloodbound.vec_contains_str` at :13113 (and 2 more: `gp_registry_has` :31194, `wcl_has_str` :118236)
- `main.blood:6976` = `bloodbound.opt_str_or` at :7376 (and `sj_opt_str_or` :7691)
- `main.blood:957` = `bloodbound.ln2_lex_lt` at :45389
- `main.blood:17378-17380` = `bloodbound.mvc_opt_f64_json` at :83923
- `main.blood:17661-17666` = `bloodbound.mvc_str_vec_to_json` at :83906

Repeated blocks (`code-duplication`, 210):
- `main.blood:1535-1576` (42 lines, 281 tokens) repeated at :6296-6329
- `main.blood:2263-2279` (17 lines) in 4 places: :6015, :52958, :52999
- `main.blood:2242-2247` (6 lines) repeated at :52938-52943
- `main.blood:1389-1397` (9 lines) repeated at :1401-1409
- `main.blood:339-344` (6 lines, 77 tokens) repeated at :16385-16390

Unused fields (101, e.g.): `BtNode.invert` :10414, `Huff.lens` :13754, `ImgOp.erri` :18901, `StarEdge.jump_vel` :20955, `WpCommon.has_data` :31547, `WpButton.disabled_image` :31609.

Complexity (173 over 35): 157 in `main.blood`, 16 in `pkg/lua`; e.g. `pkg/lua/format.blood:726 lua.format_string` 239, `pkg/lua/format.blood:330 lua.render_fixed` 57.

## Speed vs `blood lint`
- Bandage: **2.1 s wall, cold, no cache**, for the full all-checks run on 126,443-line `main.blood` + 8 `pkg/lua` files; peak working set ~63 MB; individual commands 0.5–1.0 s; `audit` 3.2 s.
- Reference from the brief: `blood lint` on `main.blood` ~30 s warm. Bandage is ~14× faster on a cold run and needs no cache warm-up (its internal scanner is pure Blood).
- The author's claim "21,404 of 21,408 lint findings matched on Blood's own code" was not re-verified here (we did not diff bandage's lint output against `blood lint` 0.0.28 on BloodBound; that would need a warm `blood lint` run, ~30 s, and result normalization).

## Deferred / risks
- Self-built Windows binary (upstream ships Linux/macOS only): pinned to bandage `547d8f9` / blood 0.0.28; rebuild takes ~93 s when blood moves; the binary lives in `.tools/bandage/bandage.exe` on `D:`, not in the repo.
- Default config on BloodBound is noisy: 39,511 warnings + 35,848 suggestions, dominated by `needless-clone` (18,281 + 35,695 advice), `redundant-self-copy` (9,887) and `test-only-definition` (10,014). The last reflects `main.blood`'s tests-in-the-same-file layout, not a port defect. Needs `--baseline` (`--save-baseline`) and/or a `bandage.toml` (`entry = [...]`, rule severities) before any gate use.
- Exact equivalence to `blood lint` 0.0.28 findings was not independently checked.
- Suggestion-only rules (`unmarked-copy`, `swappable-str-params`, etc.) are not project policy; ignore them in triage.
- One 126k-line single file is fine: no timeout, no memory issue (63 MB), no per-file truncation observed (unused-function listed all 202 entries with `--top 0`).

## Next step / verdict: ADOPT (narrow, local review helper)
1. Keep `D:\Projects\BloodStarBound\.tools\bandage\bandage.exe` (0.3.2, commit `547d8f9`, built with blood 0.0.28). Rebuild after compiler bumps with `blood pkg fetch` + `blood build --release` through `blood-run.sh` (~2.5 min total).
2. During review/deletion work use: `bandage dead-code --fail-on error` (222 actionable unused functions/types/consts), `bandage trace --cut <fn>` before deleting definitions (lists the 61 callers of `v2_add` in ~1 s), and `bandage audit --base origin/main` on PRs (3.2 s, reports only new findings).
3. If wired into CI, start from a baseline (`bandage --save-baseline bandage-baseline.json` or rules in `bandage.toml`) and use `--format sarif`/`--format github` for annotations; do not make the default all-checks run (exit 1 with 39.5k warnings) a blocking gate yet.
4. Optional follow-up if ORC wants the dead-code list: 18 UNUSED functions/type/const groups above are candidate cleanup items; ORC should confirm dynamic/`@export` entry points (none set in `bandage.toml`; `entry = ["bloodbound.main"]` is the default root).

## Reproduce
```bash
# build (once)
cd /d/Projects/BloodStarBound/.tools/bandage
bash /c/Users/freska/.capy/artifacts/captain-midori/scripts/blood-run.sh \
  "/d/Projects/BloodStarBound/.blood-0.0.28/bin/blood.exe" pkg fetch
bash /c/Users/freska/.capy/artifacts/captain-midori/scripts/blood-run.sh \
  "/d/Projects/BloodStarBound/.blood-0.0.28/bin/blood.exe" build --release

# probe (see /tmp/midori/bandage/probe)
cd /tmp/midori/bandage/probe
/d/Projects/BloodStarBound/.tools/bandage/bandage.exe --color never --top 0
/d/Projects/BloodStarBound/.tools/bandage/bandage.exe dead-code --color never --top 0
/d/Projects/BloodStarBound/.tools/bandage/bandage.exe trace --cut bloodbound.v2_add
/d/Projects/BloodStarBound/.tools/bandage/bandage.exe duplication --color never --top 0
```
Logs: `/tmp/midori/bandage/logs/` (`build-release.log`, `bandage-all.log`, `deadcode.log`, `architecture.log`, `duplication.log`, `complexity.log`, `bugs.log`, `audit.log`, `all.json`).
