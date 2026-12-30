# E226-T1 — midori-imp-e226 — r1

**Draft (spike + decision + first bounded part).** Backend decision settled: **SDL3 + OpenGL adapter loaded dynamically from the shipped `SDL3.dll`**, with **Win32/WGL proven as a viable fallback**. The first bounded sandbox part — a window/context lifecycle value model with an injected driver seam — is in `/tmp/midori/e226/parts/impl1.blood` + `tests1.blood` and probes green against `main.blood` snapshot `85b66d6c…` (116,537 lines). Integration into `main.blood`, wiki, gates and independent verification remain ORC's.

## Read
- Original (`OpenStarbound/source`, read-only):
  - `application/StarMainApplication_sdl.cpp:1-140` (Windows clipboard helpers, key mapping start), `:440-640` (`SdlPlatform` ctor: argv/+platform split, SDL_Init/metadata, startup, VIDEO/GAMEPAD/AUDIO, window flags, GL 4.6..3.1 probe, Show/Raise/GetWindowSize/Swap/VSync/StopTextInput, audio, renderer, cursors, ImGui), `:640-800` (dtor, audio input, run loop, shutdown, fatal path), `:800-1020` (Controller clipboard/window modes/VSync/cursor/text/audio), `:1020-1380` (rest of Controller, `processEvents`, `getAudioData`, `setVSyncEnabled`, cursor gate, clipboard data/image/file, state fields, `runMainApplication`).
  - `application/StarApplicationController.hpp:1-120` (`AudioFormat`, controller interface).
  - `application/StarApplication.hpp:1-100` (`WindowMode` at `:19-24`, `Application` interface).
  - `application/StarMainApplication.hpp:1-80` (Windows `WinMain` macro, `runMainApplication`).
  - `application/StarApplication.cpp:1-80` (base defaults).
  - `application/StarRenderer_opengl.hpp:1-120` (`OpenGlRenderer`, `setScreenSize`/`startFrame`/`finishFrame` at `:61-64`).
  - `application/StarRenderer_opengl.cpp:1-170` (default shaders `:10-100`, ctor GLEW/GL version log/clear/blend/white texture/internal effect `:106-131`).
  - `core/StarTickRateMonitor.hpp:1-76`, `core/StarTickRateMonitor.cpp:1-88` (rate formulas, `setTargetTickRate`/`setWindow`/`reset`).
- Blood:
  - `main.blood` snapshot `85b66d6cfb2b00bced6bee6258a6999d51d112dfa975929d2f0ecfbe668a3c9e`, 116,537 lines: `app_steps_behind` `:4734-4738`, `window_mode_name` `:4739-4744`, `InputEv`/`inev_*` `:40100-40157`, `TickmMon`/`TickmAp`/`tickm_*` `:40834-40867`, `thr_sleep_precise_plan` `:42642-42654`.
  - `package.blood:1-43`, `workspace.blood:1`, `pkg/lua/package.blood:1` (only package in `pkg/`).
  - Blood toolchain checkout `D:\Projects\BloodStarBound\blood` (read-only): `pkg/gpu/README.md:3-15`, `pkg/gpu/package.blood:1-7`, `pkg/ui/README.md:66-74`, `pkg/ui/package.blood:49-53`; guides `docs/guide/ffi.md:1-62`, `docs/windows-bootstrap.md:6-14,92-103,123-132`; runtime skill `.../blood-runtime/share/blood/skill/SKILL.md:99-115`, `references/language.md:503-505`.
- Wiki/reports: `coord/reports/E226-T1--codex-rcn-18--r1.md:1-116` (cited as recon), `coord/status-board.md:1-50`, `coord/tasks.json` (`E226-T1`), `wiki/00-plan-modules.md` (E226/M23g line), `docs/WORKFLOW.md:1-284`, `AGENTS.md:1-36`.

## Decision: backend

**Chosen: SDL3 + OpenGL adapter as the primary host, loading `SDL3.dll` dynamically through a small C shim (`extern service`). Win32/WGL is a proven fallback adapter, Deferred.**

### Why SDL3 + OpenGL
- The original is an SDL3 + OpenGL application: `StarMainApplication_sdl.cpp:1-21` includes `SDL3/SDL.h`, `imgui_impl_sdl3.h`, `imgui_impl_opengl3.h`; window creation `:511-518`; GL forward-compatible core probe 4.6..3.1 `:581-600`; renderer `OpenGlRenderer` (GLEW/GL, `StarRenderer_opengl.cpp:106-131`); recon records CMake including both `StarMainApplication_sdl.cpp` and `StarRenderer_opengl.cpp` (`E226-T1--codex-rcn-18--r1.md:5`).
- Every window/input/cursor/clipboard/text/gamepad semantic in the recon (`:15-57`) is SDL3 behavior. Loading the shipped `SDL3.dll` preserves those semantics; a raw Win32 host would have to reimplement them and risk diverging.
- The spike proved this route works on this device without SDL3 headers, import libs, vcpkg or installation: `D:\Steam\SDL3.dll` (3,099,800 bytes, FileVersion 11.36.18.21, ProductVersion 03.05.00.00) loads via `LoadLibraryW`, resolves all 25 needed symbols out of 1,335 exports, creates the window and a 4.6 core OpenGL context on the first attempt, swaps, and reads back the cleared framebuffer.
- Blood's C build supports Windows C sources and system libs: `Ffi { windows: Link { c_sources, c_flags, libs } }` (`docs/guide/ffi.md:5`; example `blood/pkg/ui/package.blood:49-53`); `extern service` + slices/`@ptr`/`CStr` (`docs/guide/ffi.md:7-26`). The spike compiles `gpu_spike_win.c` through this path and links `user32`, `gdi32`, `opengl32`.

### Why not pkg/gpu or pkg/ui
- `pkg/gpu` (in the local Blood checkout, not in BloodBound) is a pure-Blood, zero-FFI GPU contract plus in-memory `Gpu.Sim`; "Backend drivers (Metal, D3D12, Vulkan/wgpu, browser WebGPU) stay outside this package and own the hardware last mile" (`blood/pkg/gpu/README.md:3-15`; `caps: []`, no FFI in `blood/pkg/gpu/package.blood:1-7`). It cannot create a window or a GL context, so it is not a backend.
- `pkg/ui` is a retained UI toolkit with its own native hosts; on Windows it compiles `win/d3d12_win.c`, `win/text_win.c`, `win/shell_win.c`, `win/uia_win.c` and links `d3d12, dxgi, dwrite, dcomp, dwmapi, imm32, ole32, oleaut32, dxguid, user32, gdi32` (`blood/pkg/ui/package.blood:49-53`); README calls Windows experimental and says it uses Win32/Direct3D 12/DirectWrite (`blood/pkg/ui/README.md:66-74`). It is a different renderer/UI stack, not an OpenGL/SDL context provider, and it is not in BloodBound's workspace (`workspace.blood:1` lists only `.` and `pkg/lua`; `pkg/` contains only `lua`). Adoption is Deferred / not chosen.
- BloodBound's `package.blood:1-43` has only the local `lua` dependency and the `lua53_*` C FFI; no `pkg/gpu`, `pkg/ui`, SDL or Win32 binding exists today.

### Why Win32/WGL is fallback (Deferred, not chosen)
- The spike also proved a zero-external-DLL Win32/WGL host works: `CreateWindowExW` + `ChoosePixelFormat`/`SetPixelFormat` + `wglCreateContext` + `wglCreateContextAttribsARB` gave core 4.6 on attempt 1, `glCreateShader` loaded via `wglGetProcAddress`, clear/readback and `SwapBuffers` succeeded on the same GPU.
- Keeping it as fallback covers a machine without `SDL3.dll`, but the primary path stays SDL3 because the original contract is SDL3. The fallback adapter is not drafted.

### Constraints
- Runtime dependency on `SDL3.dll`. On this device it is at `D:\Steam\SDL3.dll` (the Steam/Starbound install already ships SDL3, as the original links SDL3). The production loader should try the executable directory / `PATH` first, then the configured Steam directory / `D:\Steam\SDL3.dll`; the spike loaded `D:\Steam\SDL3.dll` explicitly. No binary was copied into the repo.
- No SDL3 headers or import libraries were used; the spike declares the SDL3 ABI by hand (C `bool` returns, `Uint64` window flags, `SDL_GLattr` indices 17–20, flags `OPENGL=0x2`, `RESIZABLE=0x20`, `HIGH_PIXEL_DENSITY=0x2000`, `FULLSCREEN=0x1`, `BORDERLESS=0x10`, `MAXIMIZED=0x80`, `INPUT_FOCUS=0x200` from the SDL3 3.4.x `SDL_video.h`; `FORWARD_COMPATIBLE=0x2`, `PROFILE_CORE=0x1`). These matched the shipped DLL (ProductVersion 3.05.00.00) in the probe; the adapter part must re-verify against the DLL version it ships with.
- No software installed on `C:`; cache on `D:` via the lock wrapper; all heavy `blood.exe` runs went through `scripts/blood-run.sh`.
- The value model is backend-neutral: the SDL3 (or Win32/WGL) adapter supplies injected outcomes and executes the returned call log.

### What is Deferred (not in impl1)
- **Rendering integration**: full `OpenGlRenderer` (shaders `StarRenderer_opengl.cpp:10-100`, GLEW error `Could not initialize GLEW: {}` `:106-109`, blend/white texture/internal effect `:117-131`, framebuffers, effects, textures, atlases, ImGui draw), E225 headless-renderer seam wiring.
- **Input/events**: `SDL_PollEvent` + `SDL_ConvertEventToRenderCoordinates` + `ImGui_ImplSDL3_ProcessEvent` + key/mouse/wheel/gamepad/text filtering (`StarMainApplication_sdl.cpp:1074-1166`), `InputEv` routing (`main.blood:40100-40157`), window event queue.
- **Window mode transitions**: `setFullscreenWindow`/`setNormalWindow`/`setMaximizedWindow`/`setBorderlessWindow` and the Windows borderless HWND workaround (`StarMainApplication_sdl.cpp:854-956`).
- **Cursor images/clipboard/text buffer**: full `setCursorImage` pipeline (`:1192-1254`), clipboard MIME/PNG/DIB (`:804-834,1256-1306`); impl1 models only the cursor size gate and text-input transition state.
- **Audio**: playback/input streams, `enableAudio`/`disableAudio`, audio callback, mixer/voices (`:607-624,667-699,1012-1029,1168-1175`; E227).
- **Platform services/network**: Steam/Discord/P2P/desktop/statistics/UGC (`:505-507,1043-1065`; recon §5), fatal Windows MessageBoxW/abort path (`:778-787,1362-1375`), renderer recreation/`renderInit` re-entry (recon §7), DPI/coordinate edge cases, IME, sleep precision wiring (`thr_sleep_precise_plan` exists at `main.blood:42642`).

## Spike evidence (exact)
Files: `/tmp/midori/e226/spike/{package.blood,main.blood,gpu_spike_win.c}`; built `spike.exe` (121,856 bytes; SHA256 in `logs/spike-sha256.txt`).
`package.blood` uses root `ffi: Ffi { symbols: ["gpu_spike_*"] windows: Link { c_sources: ["gpu_spike_win.c"] c_flags: [...] libs: ["user32","gdi32","opengl32"] } }`. `main.blood` declares `extern service GpuSpikeHost` and prints both reports.

`gpu_spike_win.c` route 1 (Win32/WGL): `RegisterClassW` + `CreateWindowExW` (`WS_OVERLAPPEDWINDOW`, 320×200) → `ShowWindow`/`UpdateWindow` → `ChoosePixelFormat`/`SetPixelFormat` → legacy `wglCreateContext`/`wglMakeCurrent` → `wglCreateContextAttribsARB` loop 4.6..3.1 with core + forward-compatible → `glGetString`, `glCreateShader`, `glViewport`, `glClearColor(0.25,0.5,0.75,1.0)`, `glClear`, `glFinish`, `glReadPixels(0,0,1,1,RGBA,UNSIGNED_BYTE)`, `glGetError`, `SwapBuffers`, cleanup.
Route 2 (SDL3): `LoadLibraryW(L"D:\\Steam\\SDL3.dll")` → `GetProcAddress` for 25 symbols → `SDL_Init(0)` → `SDL_InitSubSystem(SDL_INIT_VIDEO)` → `SDL_CreateWindow("Starbound",800,600,0x2022)` → `SDL_GetWindowDisplayScale`, primary display/content scale → `SDL_GL_SetAttribute` flags/profile/core + versions 4.6..3.1 → `SDL_GL_CreateContext` → `SDL_ShowWindow`/`SDL_RaiseWindow`/`SDL_GetWindowSize` → `SDL_GL_SwapWindow` → `SDL_GL_SetSwapInterval(-1)` then `(1)` if failed → `SDL_StopTextInput` → `SDL_GetWindowProperties` + `SDL_GetPointerProperty("SDL.window.win32.hwnd")` → GL clear/readback via `SDL_GL_GetProcAddress` → `SDL_GL_SwapWindow` → destroy/quit.

Actual output (`./spike.exe`, exit 0; full log `logs/spike-run.log`):
```text
=== Win32/WGL probe rc=0 ===
route=win32_wgl window=created
visible=1 client=304x161
wglCreateContextAttribsARB=resolved
context=core_profile requested=4.6 attempts=1
gl_version='4.6.0 NVIDIA 591.86'
gl_vendor='NVIDIA Corporation'
gl_renderer='NVIDIA GeForce GTX 1650/PCIe/SSE2'
gl_sl_version='4.60 NVIDIA'
glCreateShader=ok
viewport=304x161 clear=(0.25,0.5,0.75,1.0) readback_rgba=(64,127,191,255) glGetError=0x0
framebuffer_readback=ok
SwapBuffers=1
result=ok

=== SDL3.dll probe rc=0 ===
dll=loaded path=D:\Steam\SDL3.dll
symbols=all_resolved
video_driver='windows'
window=created flags=0x2022
display_scale=1.0000
primary_display=1 content_scale=1.0000
context=core_profile requested=4.6 attempts=1
window_size=800x600 window_flags=0x2022
input_focus=0 hidden=0
first_swap=1
vsync adaptive=1 full=0
win32_hwnd_property=non-null
gl_version='4.6.0 NVIDIA 591.86'
gl_vendor='NVIDIA Corporation'
gl_renderer='NVIDIA GeForce GTX 1650/PCIe/SSE2'
gl_sl_version='4.60 NVIDIA'
glCreateShader=ok
viewport=800x600 clear=(0.25,0.5,0.75,1.0) readback_rgba=(64,127,191,255) glGetError=0x0
framebuffer_readback=ok
second_swap=1
result=ok
```
Note: `0.5*255=127.5` reads back as 127 on this NVIDIA driver; the spike accepts 126..130. `input_focus=0` because the probe window is shown without activating; focus bit decoding is tested purely in `tests1.blood`. `vsync adaptive=1 full=0` means the first `SDL_GL_SetSwapInterval(-1)` succeeded, so the fallback `(1)` was not called (matches `StarMainApplication_sdl.cpp:1177-1190`).

## Comparison
| Item | Original | Blood draft (`impl1.blood`) | Result |
|---|---|---|---|
| Initial state | `StarMainApplication_sdl.cpp:1310-1353` | `wnd_state_new(now)` (impl1 `:45-71`) | Normal, 800×600, "Starbound", vsync on, maxFrameSkip 5, cursor visible+hardware, text/audio/quit off, scale 1, update 60/1 s, render 1 s, rates 0, borderlessWorkaround false |
| Window create flags | `:511-518` | `wnd_create_flags(macos)` | macOS 0x22; otherwise 0x2022 (OPENGL\|RESIZABLE\|HIGH_PIXEL_DENSITY) |
| GL context probe | `:581-600` | `wnd_gl_version_at`, `wnd_gl_select` | 4.6..3.1, forward-compatible core, first success wins, 10 attempts on total failure |
| Post-context order | `:594-605` | `wnd_startup_after_context` | Show, Raise, GetWindowSize, Swap, SetSwapInterval(-1), fallback 1 if adaptive fails, StopTextInput |
| Error/log texts | `:466,478,487,494,498,516,592,1180-1188` | `wnd_err_*`, `wnd_log_*` | Exact templates reproduced |
| VSync controller | `:958-963,1177-1190` | `wnd_set_vsync` | Repeat no-op; enable tries -1 then 1; disable calls 0 |
| Controller setters/query | `:836-1069` | `wnd_set_*`, `wnd_is_focused`, `wnd_mode_from_flags`, `wnd_*_rate` | Title, target rate, track window, maxFrameSkip, cursor flags/pos, text input/area, quit, focus bit, mode priority, rates/scale |
| Tick formulas | `StarTickRateMonitor.cpp:41-85`; `StarMainApplication_sdl.cpp:739-776` | Reuses `TickmAp`/`TickmMon`/`app_steps_behind`; `wnd_tick_update/render`, `wnd_reset_tickers`, `wnd_updates_behind`, `wnd_spare_milliseconds` | Behind steps 1/3/6, spare ms 2/0, approacher reset no-op quirk preserved |
| Cursor size gate | `:1192-1195` | `wnd_cursor_scaled`, `wnd_cursor_allowed` | 128 max side and 128² area; 64×64 scale 2 allowed; 65×64 scale 2 rejected; hardware off/scale 0 rejected |
| Text input area | `:985-1010` | `wnd_set_accepting_text_input`, `wnd_set_text_area` | Start/Stop only on transition; area skip on same pair even if window height changed; (xmin,H−ymax,w,h), caret; clear NULL,0 |
| Live window/context | `:481-605`; `StarRenderer_opengl.cpp:106-131` | Spike `gpu_spike_win.c` | Both SDL3.dll and Win32/WGL: 4.6 core context, GLSL 4.60, shader object, clear/readback, swap |
| `pkg/gpu`/`pkg/ui` | not used by original | Inspected local Blood packages | `gpu` has no driver; `ui` is D3D12/DirectWrite experimental and not in workspace |

## Independent recomputations
Expected values come from the cited C++ lines and recon §6; actual values are from `tests1.blood` (`passed=2`) and `./spike.exe`.

| Input | Expected | Blood actual | Method |
|---|---|---|---|
| `wnd_state_new(10.0)` | Normal/800×600/"Starbound"/vsync/skip 5/cursor on/off flags/scale 1/rates 0/target 60/window 1 | all asserted equal | test 1 |
| GL outcomes `[T,F,…]`, `[F,T,F,…]`, `[F…F,T]`, all false | 4.6@1, 4.5@2, 3.1@10, fail@10 (-1,-1) | asserted equal | test 1 |
| Post-context adaptive fail / success | 7 ops `[…,-1,1,StopTextInput]` / 6 ops `[…,-1,StopTextInput]` | asserted equal | test 1 |
| VSync repeat, disable, enable adaptive fail/success | `[]`, `[0]`, `[-1,1]`, `[-1]` | asserted equal | test 1 |
| Focus flags 0x200, 0, 0x1FF | true, false, false | asserted equal | test 1 |
| Mode flags 0x80\|0x1\|0x10, 0x1\|0x10, 0x10, 0 | Maximized, Fullscreen, Borderless, Normal | asserted equal | test 1 |
| Update target 30 + track window 2.0 at now 11 | target 30, window 2, ticks 60, last 11; repeat unchanged | asserted equal | test 2 |
| Tick counts 62 / 57.4 / 0 at now 10, skip 5 | behind steps 1 / 3 / 6; skip 0 → 1 | asserted equal | test 2 |
| Tick counts 60.096 / 60.024 at now 10 | spare ms 2 / 0 | asserted equal | test 2 |
| One update tick / render tick at now 10 | rate 1.0, last 10, ticks 1; reset at 12 leaves update no-op, render last 11/ticks 0 | asserted equal | test 2 |
| Cursor 64×64 scale 2; 65×64 scale 2; 128×128 scale 1; 129×1; hardware off; scale 0 | true; false; true; false; false; false | asserted equal | test 2 |
| Text input true,true,false,false | ops 1,0,2,0 | asserted equal | test 2 |
| Text area H=600 (10,20)..(40,60) caret 2; repeat at H=700; reset; reset again | op 1 (10,540,30,40,2); op 0; op 2 zeros; op 0 | asserted equal | test 2 |
| Spike clear (0.25,0.5,0.75,1.0) | readback ~ (64,127/128,191,255), GL error 0, shader object != 0 | (64,127,191,255), error 0, shader ok on both routes | `./spike.exe` |

## Commands
| Command | Result |
|---|---|
| `clang --target=x86_64-pc-windows-msvc -fsyntax-only -std=c17 -DWIN32_LEAN_AND_MEAN -DNOMINMAX -DUNICODE -D_UNICODE gpu_spike_win.c` | exit 0 (pre-check before Blood build) |
| `cd /tmp/midori/e226/spike && bash /c/Users/freska/.capy/artifacts/captain-midori/scripts/blood-run.sh "/d/Projects/RobloxExternal App/blood-runtime/bin/blood.exe" build --release --opt 2 -o spike.exe` | `ok: built gpu_spike.main -> spike.exe`, exit 0 (`logs/spike-build.log`) |
| `./spike.exe` | exit 0; both probes rc=0, output above (`logs/spike-run.log`) |
| Python PE export parse of `D:\Steam\SDL3.dll` | 3,099,800 bytes, 1,335 exports; all 25 required symbols present (`logs/sdl3_exports.txt`) |
| `cd /tmp/midori/e226/probe && bash .../blood-run.sh "$BLOOD" check probe.blood` | `ok: check`, exit 0 (`logs/check1.log`) |
| `cd /tmp/midori/e226/probe && bash .../blood-run.sh "$BLOOD" test --engine native probe.blood -k 'E226'` | `ok listed=0 picked=2 executed=2 passed=2 failed=0 skipped=0 refused=0`, exit 0 (`logs/target1.log`) |
| `cd /tmp/midori/e226/probe && bash .../blood-run.sh "$BLOOD" test --engine native probe.blood` | `ok listed=0 picked=500 executed=500 passed=500 failed=0 skipped=0 refused=0`, exit 0 (`logs/full1.log`); base snapshot was 498/498, +2 E226 tests = 500, no regressions |
| `sha256sum` main.blood / probe.blood | main `85b66d6cfb2b00bced6bee6258a6999d51d112dfa975929d2f0ecfbe668a3c9e` (116,537 lines); probe `648b4860ac078764ded28ce5b2f9774efe9d7a2b264b2470ec5bdbc3b4ba1feb` (116,947 lines = main + impl1 244 + tests1 166) |

Reproduce:
```bash
# probe layout: /tmp/midori/e226/probe/{package.blood,workspace.blood,pkg/,vendor/,probe.blood}
# probe.blood = main.blood + /tmp/midori/e226/parts/impl1.blood + /tmp/midori/e226/parts/tests1.blood
BLOOD="/d/Projects/RobloxExternal App/blood-runtime/bin/blood.exe"
RUN="bash /c/Users/freska/.capy/artifacts/captain-midori/scripts/blood-run.sh"
cd /tmp/midori/e226/probe
$RUN "$BLOOD" check probe.blood
$RUN "$BLOOD" test --engine native probe.blood -k 'E226'
$RUN "$BLOOD" test --engine native probe.blood
```

## Patch proposal (for ORC)
- Append `/tmp/midori/e226/parts/impl1.blood` (244 lines, starts `// ----- E226/M23g: window/context host value model`) and `/tmp/midori/e226/parts/tests1.blood` (166 lines, two `test "E226 …"` blocks) to `main.blood` (after line 116,537 on snapshot `85b66d6c…`). Prefix `wnd_`/`Wnd*` is unused in `main.blood` (verified by grep); reuses existing `window_mode_name`, `app_steps_behind`, `TickmAp`/`TickmMon`/`tickm_*`.
- No changes to existing `main.blood` lines; no new package dependency or FFI needed for this part.
- Suggested wiki page: `wiki/m23g-window-gpu-backend.md` with this decision, line map, deferred list and spike evidence.

## Deferred / risks
- **SDL3.dll dependency and loader policy**: `D:\Steam\SDL3.dll` was used; the adapter must define search order (exe dir/PATH, then configured Steam dir/`D:\Steam\SDL3.dll`) and behavior when absent (Win32/WGL fallback or fatal `Couldn't initialize SDL: …`-style error). Not decided here; owner/ORC call.
- **SDL3 version drift**: hand-declared ABI matched ProductVersion 3.05.00.00 on this device; re-verify constants if the shipped DLL changes.
- **Value model encodes SDL3 flag bits** (`INPUT_FOCUS=0x200`, mode flags `0x80/0x1/0x10`) in `wnd_is_focused`/`wnd_mode_from_flags`; a Win32/WGL fallback adapter must map to the same contract or these helpers change.
- **Tick fractional count**: `tickm_tick` accepts `f64` while C++ `TickRateApproacher::tick(unsigned)` truncates (`recon §4`); tests use fractional counts only to construct behind/spare vectors. Existing core limitation, not introduced here; ORC to reconcile if desired.
- **Not in impl1**: window mode transitions, event queue/input mapping, cursor image cache, clipboard, audio, platform services, fatal path, renderer/ImGui integration, renderer recreation; see Deferred list above.
- **Author/verifier separation**: this draft has not been independently verified; ORC must assign a VER with original line references and independent vectors before closing E226.
- **Heavy lock contention**: checks/tests on the 6.7 MB probe share a machine-wide lock with other waves; timings vary. All runs above used the wrapper.

## Next step
1. ORC integrates `impl1.blood` + `tests1.blood` when E226 is claimed, writes `wiki/m23g-window-gpu-backend.md`, runs the gates, and assigns an independent VER.
2. Next bounded part (`impl2`): window mode transitions (`StarMainApplication_sdl.cpp:854-956`) and event queue/input mapping (`:1074-1166`) over `InputEv`; then the SDL3 adapter C shim (`extern service` wrapping dynamic `SDL3.dll`, real window/GL creation, error strings) and renderer seam; audio stays with E227.
3. If zero-external-DLL is preferred, the Win32/WGL fallback adapter is proven by spike route 1; otherwise ship with the `SDL3.dll` runtime dependency already present in `D:\Steam`.
