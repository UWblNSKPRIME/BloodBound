# E156 / M04an — Font + DynamicLib + IODeviceCallbacks + Udp + HttpClient

Five small core surfaces ported from original OpenStarbound: the FreeType font facade, the dynamic-library loader, the ogg-vorbis IO callbacks, the UDP sockets, and the HTTP client.

## Sources read

- `StarFont.hpp:1-52`, `StarFont.cpp:1-171` (full).
- `StarDynamicLib.hpp:1-36`, `StarDynamicLib_unix.cpp:1-47`, `StarDynamicLib_windows.cpp:1-45` (full).
- `StarIODeviceCallbacks.hpp:1-38`, `StarIODeviceCallbacks.cpp:1-39` (full).
- `StarUdp.hpp:1-39`, `StarUdp.cpp:1-85` (full).
- `StarHttpClient.hpp:1-45`, `StarHttpClient.cpp:1-97` (full).

## What was ported

- `FontM`/`font_*` (StarFont): pixel size normalised `0 -> 1` (cpp:59-60), no-op when unchanged, `height()` returns the pixel size (cpp:73-75), `font_width_round` reproduces `(advance + 32768) / 65536` (cpp:83), width cache keyed by (char, pixel size) with hit/miss codes and the empty-buffer throw modelled as code -1 + `font_buffer_err()` (cpp:91-92; also `font_load_err()` cpp:96, `ft_init_err()` cpp:17-18), `font_alpha_byte` reproduces the alpha-threshold rule (cpp:131-133), `font_render_offset` the bearing formula `Vec2I(left-1, (top-height) + pixelSize/4 - 1)` (cpp:161), `font_img_dims` the +2 padding (cpp:123). FreeType glyph rasterisation itself is a library body and not ported; `font_exists` uses the injected glyph set.
- `DynLibM`/`dynlib_*` (StarDynamicLib): extensions `.dll`/`.dylib`/`.so` (win:28 / unix:25-31), `loadLibraryBase` appends the extension (hpp:31-33), load failure -> None (win:33-36 / unix:34-38), `currentExecutable` (win:39-42 / unix:40-44), symbol presence via `dynlib_func_ptr`. dlopen/LoadLibrary/GetProcAddress are injected outcomes.
- `IoDevM`/`iocb_*` (StarIODeviceCallbacks): constructor opens the device for Read when closed (cpp:8-10); `readFunc` returns bytes/size integer division (cpp:18) — partial final element truncated; `seekFunc` seek whence with non-negative clamp in the model (original delegates to the device, cpp:23) and always returns 0; `tellFunc` returns pos (cpp:29); `setupOggCallbacks` flags (read/seek/tell set, close null, cpp:32-37). StarIODevice itself is not yet ported, so the device here is an injected byte value.
- `udp_*` (StarUdp): `MaxUdpData = 1460` (hpp:12); recv/send outcome classification transcribing cpp:20-27/44-51 — success returns len, inactive socket -> `"Connection closed"`, interrupt -> len 0 silently, other errors -> `"udp recv error: {}"` / `"udp send error: {}"`; `UdpServerM` listening mirrors `isActive()` (cpp:80-82), close clears it (cpp:76-78). Socket syscalls are injected.
- `HttpReq`/`HttpResp`/`http_*` (StarHttpClient): default timeout 30 s (hpp:16) and `timeout * 1000` ms (cpp:28); method dispatch GET/POST/PUT/DELETE/PATCH with `Unsupported HTTP method: {}` (cpp:66-67), transport error -> `HTTP error: {}` (cpp:71-72), exception -> `HTTP exception: {}` (cpp:83), success fills status/body (cpp:75-76); headers are not modelled (flat struct; the cpr header copy cpp:78-80 is documented). The cpr transport and the 4-thread WorkerPool are injected/immediate in the model.

## Test

`bloodbound.E156 font dynlib iocallbacks udp http model` — pixel-size normalisation and no-op, width rounding/cache hits, alpha-byte rule, render offset/dims, extension/load-base/current-executable, ogg read/seek/tell arithmetic, UDP outcome classes, HTTP dispatch/error/exception mapping.

