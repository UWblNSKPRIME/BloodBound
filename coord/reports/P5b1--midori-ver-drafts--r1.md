# P5b-1 — midori-ver-drafts — r1 (mod matrix harness, integrated on main)

**Verdict: ACCEPT.** Verified on the integrated commit `a023ff3`: `main.blood` 172,395 lines, `scripts/playable.mjs` 879 lines. `blood check` ok on the committed blob, `bloodbound.P5b1` 3/3, full suite **797/797**. The repo exe already carries `--mods-run` and `bun scripts/playable.mjs mods --matrix g1` on main prints `mods: 7/7 passed; scenarios: 8/8 passed` with `report.md` verdict PASS, matching the author's table row for row.

## State verified

- Commit `a023ff3` (`feat: P5b-1 mod matrix harness (playable.mjs mods --matrix g1)`), parent `4b77f88`.
- `git diff 4b77f88 a023ff3 --numstat -- main.blood scripts/playable.mjs` = main.blood 481 added / 1 removed; scripts/playable.mjs 402 added / 3 removed. `main.blood` LF blob `68781229167341e39b37e699c5fe91b3e12ffe58f92307cad073fb8d95f71f1c`, 172,395 lines, 74 `p5b1_` hits.
- Probe `/tmp/midori/ver-drafts/r4/probe_p5b1m/probe.blood` = the committed blob (172,395 lines, LF) with one `.blood` at the root.
- Repo `bloodbound.exe` (built after the commit) answers `--help` with the `--mods-run` line.

## Commands (`SDL_VIDEODRIVER=dummy SDL_AUDIODRIVER=dummy`, lock wrapper, compiler 0.0.30)

| Command | Result |
|---|---|
| `blood check probe.blood` (committed blob) | `ok: check`, exit 0 |
| `test --engine native probe.blood -k 'bloodbound.P5b1'` | `ok listed=0 picked=3 executed=3 passed=3 failed=0 skipped=0 refused=0` |
| full suite `test --engine native probe.blood` | `ok listed=0 picked=797 executed=797 passed=797 failed=0 skipped=0 refused=0`, 196.5 s |
| `bun scripts/playable.mjs mods --matrix g1` in the repo (repo exe, `PLAYABLE_RUNS` in temp) | exit 0; 8 `ok` rows; `mods: 7/7 passed; scenarios: 8/8 passed`; `report.md` `Verdict: PASS`; run dir has `manifest.json`, `results.json`, `report.md`, `logs/`, `scenarios/`, `clean/`, `harness/` |

A first full-suite run overlapped with the matrix and one P4z test hit the 30 s per-test timeout (the suite took 460 s under that load); run alone the `bloodbound.P4z` block is 5/5 and the suite is 797/797. That was load, not a regression.

## Matrix on main (repo exe and repo `scripts/playable.mjs`)

```text
ok   json-patch.item mod=g1.jsonpatch order=1 actual=item=g1probe friendly=G1 JSON patched key=G1 JSON patched
ok   lua-patch.item mod=g1.luapatch order=1 actual=item=g1probe friendly=G1 Lua patched key=G1 Lua patched
ok   image.replace mod=g1.image order=1 actual=dims=2x2 sha=3c1b23407ae8867d bytes=71
ok   load-script.assets mod=g1.load order=1 actual=script=ok
ok   world-script.query mod=g1.world order=1 actual=result={"count":2}
ok   item.new mod=g1.depbase order=1 actual=item=g1dep friendly=Dep base key=Dep base
ok   dependency.chain mod=g1.dep order=2 actual=item=g1dep friendly=G1 dependency patched key=G1 dependency patched
ok   save.reopen mod=g1.jsonpatch order=1 actual=item=g1probe friendly=G1 JSON patched key=G1 JSON patched
mods: 7/7 passed; scenarios: 8/8 passed
```

Per-mod JSON records carry `version`, `hash` (sha256 over the mod's sorted files), `dependencies`, `order`, `expected`, `actual`, `clean`, `original`, `errors`, `saved`, `savedSlot`, `passed`. The clean column differs from the expected column on every row (e.g. `friendly=Base item` vs `G1 JSON patched`, `dims=1x1` vs `dims=2x2`, `missing` vs the item/result), and `g1.dep` gets `order=2` after `g1.depbase`.

## Read: harness and exe session

| Item | Where | Result |
|---|---|---|
| `--mods-run DIR` flag | `live_args` help line + value parse + branch before `--title-run` (main.blood delta) | Present in the committed blob and in the repo exe; the `--mods-plan` path and `pord_*` untouched. |
| Session request/log | `p5b1_read_req`, `p5b1_session` `impl:11-30, 196-257`: reads `DIR/request.json` (scenario, target, key, step, profile, item), writes `DIR/<step>.log` capped 65 536 B, summary `BloodBound: mods run ok scenario=… target=… effect=… errors=… saved=… exit=0` | Matches the observed logs and the tests. |
| Scenario effects | `item-config` via `e218c_live_json` → `idb_entry_from_config`/`idb_friendly` + key; `image` via `live_asset` → `png_read_metadata` + `sha256_digest`; `world` via `p3l_run` on a 2-entity `P3sSrv`; `load` from the `p5a1_run` script row | Observed effects equal the table values; `save.reopen` re-reads the saved profile (`p4u_store_open` / `p4z_slot_of`) and reports `saved slot=mainBag:0:<item>:1`. |
| Lua errors as rows | `p5b1_errors` `impl:123-153` turns failing script rows and `lua_error` lines into `error …` log rows; `errors=N` in the summary | Test 3 pins `effect=script=error`, `errors=2` and both `error script … boom from mod` and `error lua_error Exception while running postLoad scripts …`. |
| Harness | `scripts/playable.mjs` 879 lines: `SCENARIOS.mods`, `--matrix g1`, `runModsMatrix`; `ROOT`/`EXE`/`RUNS_DIR`/`STEAM`/`WORKSHOP` honour `BLOODBOUND_ROOT`/`BLOODBOUND_EXE`/`PLAYABLE_RUNS`/`BLOODBOUND_STEAM`/`BLOODBOUND_WORKSHOP` with the old defaults | Fixtures built under `<runDir>/harness/g1`, never the Steam profile; 8 scenarios × (probe + reopen + clean) driven through the exe. |
| `original` column | JSON-patch items: JS `mergeJson` of the mod's `.patch` over the base config; image: dims/len/sha of the fixture PNG bytes | `original == actual` on those rows; `lua-patch`/`load`/`world` declare the expected value. |

## Notes (non-blocking)

- The saved effect is the probe recomputed after reopening a saved player file, not a world-scenario save (declared Divergence).
- `g1.broken` stays a negative control outside the approved fractions; the real approved mod list and joint profiles are P5b-2 (declared Deferred).
- `g1.load` needs only the P5a-1 six base `assets.*` ops; the P5a-2 superset and the pkg/lua script are P5b-2.
- The matrix prints the missing-runner case as failed rows (`0/7`, `0/8`), as described.
- Not re-run by me: `check-comments.mjs` on the committed files, lint, release-build timing, `playable.mjs` scenarios other than `mods`.
