# blood 0.0.28 migration gate — COMPILE-1/BLOO-27 — r1

Date: 2026-12-31
Repo: D:\Projects\BloodStarBound\BloodBound (branch main)
HEAD: db25684c86f5c241ba4ec32bba96aae01cb5b5de ("E226 r1: integrate window/context host value model (2 tests); record SDL3+OpenGL loader policy")
Toolchain: D:\Projects\BloodStarBound\.blood-0.0.28\bin\blood.exe — blood 0.0.28 (#905363dd, store vintage #b6a0044a)
Cache: BLOOD_CACHE_DIR='D:\Projects\BloodStarBound\.blood-0.0.28\gate-cache' (isolated, 281 MB at end of run)
Wrapper: bash /c/Users/freska/.capy/artifacts/captain-midori/scripts/blood-run.sh "<blood.exe>" <args> (2 slots, PID-based reclaim; BLOOD_CACHE_DIR respected)
Isolated copy: /tmp/midori/compile-1/gate (main.blood from `git show HEAD:main.blood`; package.blood, workspace.blood, pkg/, vendor/, scripts/ from `git archive HEAD`; no tests/ directory exists at HEAD — tests live in main.blood)
main.blood sha256 (HEAD blob == gate copy): 4a1a2c3ce54d16d154b9d089f3124651a5eeadb1adc1b3d834cc7da504fef4b1 (7,680,416 bytes)
Logs: /tmp/midori/compile-1/logs/

## Gate results

| # | Command (cwd /tmp/midori/compile-1/gate) | Exit | Duration | Evidence |
|---|-------------------------------------------|------|----------|----------|
| 1 | blood check main.blood | 0 | 27 s | `ok: check` |
| 2 | blood test --engine native main.blood | 0 | 70 s | `ok listed=0 picked=576 executed=576 passed=576 failed=0 skipped=0 refused=0` |
| 3 | blood lint main.blood | 1 (expected) | 18 s | 0 lines matching `: error lint`; 36,181 warnings; 70,356 output lines |
| 4 | blood build --release --opt 2 -o bloodbound.exe | 0 | 14 s | `ok: built bloodbound.main -> bloodbound.exe`; bloodbound.exe 854,528 bytes |
| 5 | ./gate/bloodbound.exe --workshop D:/Steam/steamapps/workshop/content/211820 (from /tmp/midori/compile-1) | 0 | <1 s | `OK 102 sources, resolved /interface/windowconfig/title.config` (104 output lines) |

### Exact invocations (step 4/5)

```bash
export BLOOD_CACHE_DIR='D:\Projects\BloodStarBound\.blood-0.0.28\gate-cache'
W=/c/Users/freska/.capy/artifacts/captain-midori/scripts/blood-run.sh
B="/d/Projects/BloodStarBound/.blood-0.0.28/bin/blood.exe"
cd /tmp/midori/compile-1/gate
bash "$W" "$B" check main.blood
bash "$W" "$B" test --engine native main.blood
bash "$W" "$B" lint main.blood
bash "$W" "$B" build --release --opt 2 -o bloodbound.exe
cd /tmp/midori/compile-1
./gate/bloodbound.exe --workshop D:/Steam/steamapps/workshop/content/211820
```

## Notes

- blood resolves workspace.blood/package.blood from the process CWD, so steps 1–4 ran inside `gate/`; the `-o bloodbound.exe` output therefore lands at `gate/bloodbound.exe`, matching step 5's `gate\bloodbound.exe` path.
- Step 4 reused compiled artifacts from steps 1–3 in the same isolated gate-cache, so it took 14 s instead of a cold ~45 min. At the prior HEAD (707eced4) the same sequence produced ok in 32 s. No cold-cache release build was run separately.
- Step 5 resolves OpenStarbound assets as `../OpenStarbound/assets/opensb` relative to CWD (main.blood:64807). In /tmp/midori/compile-1 a directory junction `/tmp/midori/OpenStarbound -> D:\Projects\BloodStarBound\OpenStarbound` provides that sibling path. Running the same binary from the BloodBound checkout works identically.
- Preview output: 102 sources (base packed.pak + 100 workshop paks + opensb dir), `Loaded /interface/title/starbound.png`, exit 0.

GATE PASS
