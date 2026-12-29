# Lua 5.3.6 (vendored, unmodified)

Origin: `OpenStarbound/source/extern/lua` (Lua 5.3.6, MIT license, Copyright (C) 1994-2020 Lua.org, PUC-Rio).
Files copied byte-for-byte: 33 `*.c`, `lua.h`, `luaconf.h`, `lualib.h`, `lauxlib.h` and their internal headers.

`lua53_shim.c` / `lua53_shim.h` are the only added files: a thin C ABI that Blood calls through `extern service Lua53`
(`package.blood` `ffi` block). It wraps state creation, chunk loading, integer callbacks and a coroutine driver used
to serve host requests (`assets.exists`, `assets.json`, ...) from Blood without crossing Blood frames with Lua longjmp.

Do not edit the Lua sources; update them only by re-copying from the original tree.
