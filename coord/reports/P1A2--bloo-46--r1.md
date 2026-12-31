# P1A2 — BLOO-46 — r1 (SDL3 dynamic loader, window + GL context, Win32/WGL fallback)

**Verdict: draft ready** — `blood check` ok, targeted `P1a2` 5/5 under `SDL_VIDEODRIVER=dummy`, 0 name collisions, 0 comment findings. Needs one ORC integration step: a new C source + a manifest/entry patch (below).

**Silence rule (owner, 2026-12-31, CREW.md "Tests must stay silent"):** every test, probe run and gate runs with `SDL_VIDEODRIVER=dummy`; no test opens a real window or touches the real display driver. The windowed live test runs only when `SDL_VIDEODRIVER=dummy` is set and asserts the clean dummy failure; the Win32/WGL live test is skip-by-default behind `P1A2_LIVE_WGL=1` (owner-only, by hand). ORC: do not run the title/playable gates without the dummy driver (`scripts/playable.mjs` already injects `SDL_VIDEODRIVER=dummy`), and never run the test binary against the real driver.

## 1. What / where

Parts (appended at the end of `main.blood`):
- `/tmp/midori/p1a2/parts/impl1.blood` — `Sdl3`/`Win32Gl` extern services, loader policy, bring-up.
- `/tmp/midori/p1a2/parts/tests1.blood` — 5 tests `P1a2 …`.
- `/tmp/midori/p1a2/parts/sdl3_shim.c` — **new repo file** `vendor/sdl3/sdl3_shim.c` (must be copied by ORC; not appended to main.blood).

ORC integration (repo already has an earlier cut of this block: `main.blood:152335-152843`, `vendor/sdl3/sdl3_shim.c`, `package.blood:7,46-50`, `scripts/playable.mjs`):
1. Replace `vendor/sdl3/sdl3_shim.c` with `parts/sdl3_shim.c` (adds `sdl3_env_equals` for the skip gates).
2. `package.blood`: `symbols: ["lua53_*", "sdl3_*", "p1a2_*"]` and `windows: Link { c_sources: ["vendor/sdl3/sdl3_shim.c"], libs: ["user32", "gdi32", "opengl32"] }` (already in place).
3. Replace the P1a-2 block in `main.blood` (`// ----- P1a-2:` … end, `152335-152843`) with the current `impl1.blood` + `tests1.blood` — the old two tests there run the real display driver and must go.
4. `main()`/`windowed_launch()` wiring (already in place): `if args.len() == 0u64 { return provide { Sdl3, Win32Gl } { windowed_launch()? } }` and `windowed_launch() -> u8 needs { std.sys.Host, Sdl3, Win32Gl } fails { std.sys.IoError } { p1a2_windowed_launch()? }`.

Why a C shim: `std.rt.WinKernelSys` is not reachable from a package (`unbound_name`), the manifest `ffi.symbols` whitelist rejects `LoadLibraryExW`/`@indirect`, and `std.rt.win_load_system_dll` is System32-only — so dynamic loading needs a C ABI shim, exactly as `wiki/m23g-window-gpu-backend.md` specifies ("loaded dynamically through a C shim"). The shim only does the OS calls; policy stays in blood.

### SDL3 symbols resolved (`sdl3_resolve`, 12; `sdl3_missing` lists what is absent)

`SDL_Init`, `SDL_Quit`, `SDL_GetError`, `SDL_GetCurrentVideoDriver`, `SDL_CreateWindow`, `SDL_DestroyWindow`, `SDL_GL_SetAttribute`, `SDL_GL_CreateContext`, `SDL_GL_MakeCurrent`, `SDL_GL_SetSwapInterval`, `SDL_GL_SwapWindow`, `SDL_GL_DestroyContext` (all present in `D:\Steam\SDL3.dll`, checked with `objdump -p`).

### DLL search order (`p1a2_search_candidates`)

1. `<exe dir>\SDL3.dll` (from `sdl3_exe_dir`, `GetModuleFileNameW(NULL)`)
2. each `;`-separated `%PATH%` entry → `<entry>\SDL3.dll` (quotes stripped, whitespace trimmed, empty entries skipped; `/` endings kept)
3. `<steam dir>\SDL3.dll`, steam dir = `D:\Steam` (m23g)

Each candidate is tried with `LoadLibraryExW(path, NULL, LOAD_WITH_ALTERED_SEARCH_PATH)`; first non-zero handle wins; `sdl3_loaded_path` returns the real resolved path.

### Flow and diagnostics (`p1a2_bringup` → `P1a2Outcome`; `p1a2_windowed_launch` prints `message` and returns `code`)

| code | when | message |
|---|---|---|
| 0 | SDL3 path (or WGL fallback) completed window + GL + swap + teardown | `BloodBound: SDL3 windowed launch ok (driver=<driver>, GL <maj>.<min>)` / `BloodBound: windowed launch via Win32/WGL fallback (SDL3.dll not found; GL <maj>.<min>)` |
| 2 | no candidate loads, and WGL fallback failed or not allowed | `BloodBound: could not load SDL3.dll (searched: exe=<p>, path=<p>, …, steam=<p>)` optionally `; Win32/WGL fallback failed rc=<n> <error>` |
| 3 | library opened but required exports missing | `BloodBound: SDL3 symbols missing from <path>: <comma list>` |
| 4 | `SDL_Init(SDL_INIT_VIDEO)` false | `BloodBound: SDL_Init(SDL_INIT_VIDEO) failed: <SDL_GetError>` |
| 5 | `SDL_CreateWindow` NULL | `BloodBound: SDL_CreateWindow failed: <SDL_GetError>` |
| 6 | GL core probe 4.6→3.1 all fail | `BloodBound: SDL_GL_CreateContext failed after <n> attempts: <SDL_GetError>` |
| 7 | `SDL_GL_SwapWindow` false | `BloodBound: SDL_GL_SwapWindow failed: <SDL_GetError>` |

Window: title `Starbound`, 800x600, flags `OPENGL|RESIZABLE|HIGH_PIXEL_DENSITY` = 0x2022 (`StarMainApplication_sdl.cpp:511-513,1343-1345`); GL probe sets `FORWARD_COMPATIBLE`, `CORE`, major/minor for {4.6..3.1} (`:572-586`); then make-current, swap interval 1, one `SwapWindow`, destroy context/window/quit/free (`:640-664,783-797`).

Win32/WGL fallback (`p1a2_wgl_*`): hidden-register `WNDCLASSW` + `CreateWindowExW`, `Choose/SetPixelFormat`, legacy `wglCreateContext`, `wglCreateContextAttribsARB` core 4.6..3.1 probe with legacy fallback, `SwapBuffers`, full destroy. Used only when no SDL3 candidate loads.

Headless gates: `sdl3_env_equals(name, value)` reads a process env var; the windowed test requires `SDL_VIDEODRIVER=dummy`, the WGL test requires `P1A2_LIVE_WGL=1` (skipped otherwise, no window). `p1a2_env_is_dummy(driver)` is the pure predicate both use.

## 2. Verification (headless only)

Probe: `/tmp/midori/p1a2/probe/` (`probe.blood` = `git show HEAD:main.blood` 152337 lines + impl + tests; `package.blood` patched as above; `vendor/sdl3/sdl3_shim.c`; entry wired as §1.4).

| Gate | Result |
|---|---|
| `SDL_VIDEODRIVER=dummy blood check probe.blood` (0.0.28 via blood-run.sh) | `ok: check` |
| `SDL_VIDEODRIVER=dummy blood test --engine native probe.blood -k 'P1a2'` | `picked=5 executed=5 passed=5 failed=0 refused=0` |
| `SDL_VIDEODRIVER=dummy ./p1a2probe.exe` (no args) | `BloodBound: SDL_CreateWindow failed: OpenGL support is either not configured in SDL or not available in current SDL video driver (dummy) or platform`, exit 5 (no window) |
| `SDL_VIDEODRIVER=dummy ./p1a2probe.exe --workshop D:/Steam/steamapps/workshop/content/211820` | `OK 102 sources, resolved /interface/windowconfig/title.config`, `Loaded /interface/title/starbound.png`, exit 0 (G8/preview unchanged) |
| `bun scripts/check-comments.mjs` on impl1/tests1 | 0 findings |
| name collisions (`p1a2_*`, `P1a2*`, `Sdl3`, `Win32Gl`, `P1A2_*`) vs `HEAD:main.blood` | 0 |

Tests (all run under `SDL_VIDEODRIVER=dummy`; no real display is touched):
1. `P1a2 search candidate order and path normalization` — order exe→path→steam, quote strip, empty entry skip, `/` and `\` endings, empty inputs, `p1a2_env_is_dummy`.
2. `P1a2 missing SDL3 diagnostic names searched candidates` — bogus drives, `allow_wgl: false` → code 2, backend 0, message names all three candidates.
3. `P1a2 live SDL3 load bind init under dummy driver` — skips unless `SDL_VIDEODRIVER=dummy`; real `D:\Steam\SDL3.dll` via steam candidate, `loaded_kind == "steam"`, resolved, driver `dummy`, code 5 + `SDL_CreateWindow failed`, `gl_major == 0`.
4. `P1a2 resolve reports missing symbols for a foreign DLL` — `kernel32.dll` opens, `sdl3_resolve` > 0, missing list contains `SDL_Init`/`SDL_CreateWindow`; nonexistent path returns 0 with `GetLastError=` text.
5. `P1a2 win32 wgl fallback path` — skipped unless `P1A2_LIVE_WGL=1` (owner-only; would open a real window). When skipped it opens nothing.

Reproduce (probe):
```bash
cd /tmp/midori/p1a2/probe
SDL_VIDEODRIVER=dummy bash /c/Users/freska/.capy/artifacts/captain-midori/scripts/blood-run.sh "/d/Projects/BloodStarBound/.blood-0.0.28/bin/blood.exe" check probe.blood
SDL_VIDEODRIVER=dummy bash /c/Users/freska/.capy/artifacts/captain-midori/scripts/blood-run.sh "/d/Projects/BloodStarBound/.blood-0.0.28/bin/blood.exe" test --engine native probe.blood -k 'P1a2'
```

## 3. Deferred / seams

- Event/present loop, resize/focus handlers, frame counter → P1a-3; this wave is a single bring-up frame then teardown.
- First GL frame (clear/quad via E12r), GL version string readback, vsync state → P1a-4.
- Audio, gamepad, cursors, `SDL_SetAppMetadataProperty` (StarMainApplication_sdl.cpp:453-458) not wired.
- The `Sdl3`/`Win32Gl` services are provided at `main()` root around `windowed_launch()`; the old stub text "windowed launch is not wired yet (P1a-2)" disappears — `playable.mjs` `entry.noargs` expectation was updated by ORC (under dummy: `/SDL_CreateWindow failed/`, exit 5).
- Real-display success path (`driver=windows, GL 4.6`, exit 0) and the live Win32/WGL window were observed in the first draft before the owner's silence rule; they are no longer part of any gate. Owner-only by hand: run `p1a2probe.exe` without `SDL_VIDEODRIVER` or with `P1A2_LIVE_WGL=1` to exercise the real paths.
- Win32/WGL fallback is inherently a real window (no headless path); covered by the skipped-by-default test only.
- Non-Windows targets get stub shim symbols (`#else` block) returning failure; not exercised.

## 4. Next step

ORC: apply §1 (updated shim file, replace the P1a-2 block in `main.blood` with the updated impl1/tests1, keep the manifest/entry/playable changes), run check + full suite + build + `playable.mjs title` under `SDL_VIDEODRIVER=dummy`.
