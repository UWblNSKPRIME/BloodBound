# E217-T1 (E217c) — midori-ver-drafts — r4

**Verdict: ACCEPT.** E217c (`896f0bd`, lines `146203..147292`) is integrated code-identical to the reported draft, its 5 tests pass on the wave-5 snapshot, and the engine factory / context load / eval code matches `core/StarLua.cpp` on the spots checked.

## State verified

- Commit `896f0bd`; `git show 896f0bd:main.blood` = 148,340 lines (LF blob SHA-256 `6f9ce7595c7b46379bb901799b15d4e42efdb72225312118a6610a0ba8001430`; ORC's `9efe1e72…` is the CRLF working copy).
- E217c block `146203..147292` (1,090 lines: impl `146203..146971`, tests `146973..147292`); draft `/tmp/midori/e217c/parts/impl1.blood` (769 lines, `e479f755…db91`) + `tests1.blood` (320 lines, `fa7c82ff…4112`). Non-comment code lines 949 = 949 identical.

## Read: original vs integrated

| Item | Original | Blood | Result |
|---|---|---|---|
| `createContext` | `StarLua.cpp:542-561`: new table, shallow-copied default env; context handle; `loadstring` installed via `createFunction` (next handle slot) with `loadstring: <name>` naming or plain `loadstring` | `LuaeEngine.create_context` (`main.blood:146644`) | Match: env copy, context handle slot, then a `loadstring` wrapped-function record; `loadstring_call` models the `env ? env : handleIndex` choice. |
| `contextLoad` | `:965-983`: `luaL_loadbuffer` → `handleError`; set `_ENV` upvalue to the context; `pcallWithTraceback` inside recursion guard; `handleError` | `LuaeEngine.context_load` | Match (compile seam → run → error mapping). |
| `contextEval` | `:985-1014`: try `"return " + lua` first, on syntax error recompile the plain statement; set env; guarded call; returns 0/1/many values | `LuaeEngine.context_eval` (two compile inputs + run) | Match. |
| `handleError` | `:685-713`: status 0 ok; else `Error code <res>, <msg>`, non-string → `<unknown error>`, `<eof>` suffix → incomplete-statement exception | `luae_handle_error` | Match (including the `<eof>` classification). |
| `countHook` / recursion / GC / null-term | `:400-449,563-604,610-683,1285-1301` | `LuaeEngine.count_hook_tick`, `increment/decrement_recursion_level`, `collect_garbage`, `set_*` | Match on the tested setters and the tick accounting; the real GC/instruction hooks are Deferred (VM). |
| `createWrappedFunction` | `:1115-1191`: argument conversions by `ArgGet`, errors on mismatch, recursion guard, return conversions | `luae_convert_spec`, `invoke_wrapped`, `call_function` | Match for the modelled specs; the real Lua VM remains the E217c Deferred seam. |

## Commands

| Command | Result |
|---|---|
| `check probe.blood` (`probe_w5`, committed `896f0bd` blob) | `ok: check`, exit 0 |
| `test --engine native probe.blood -k 'bloodbound.E217c' -k 'bloodbound.E222c'` | `picked=11 executed=11 passed=11 failed=0` (E217c 5/5, E222c 6/6) |
| block diff vs draft | code lines 949 = 949 identical |

## Deferred (unchanged)

Real `lua_State` VM calls, GC finalisers, instruction hooks/limits, ImGui helpers, actual bytecode.

## Next step

No change requested for E217c.
