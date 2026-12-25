# M19d LuaCallbacks registry model (E70)

Sources: core/StarLua.hpp:268-286 (class) + core/StarLua.cpp:63-85 (copyCallback/removeCallback/merge/callbacks), LuaContext::setCallbacks cpp:107-116. Read directly.

## Ported (LuaCbSet over names + opaque signature tags)
Original stores StringMap<LuaWrappedFunction>; wrapped functions require a live lua_State. This port models the REGISTRY semantics only (documented): names with an opaque i64 signature tag; actual invocation awaits the deferred LuaEngine.
- lcbs_register: set semantics (re-register overwrites tag, single entry) - cf. registerCallback/registerCallbackWithSignature (hpp:272-278).
- lcbs_copy (cpp:64-66): dst gets src tag; missing src -> None (original m_callbacks.get throws).
- lcbs_remove (cpp:68-70): returns (set, removed?).
- lcbs_merge (cpp:72-81): disjoint merge; ANY duplicate key -> None (original throws LuaException).
- lcbs_has/lcbs_sig: membership/lookup (callbacks() accessor analogue).
- lcbs_set_into_table (cpp:107-116): installs a name table under table_name in a LuaKV root, only when the key is absent (containsPath guard cpp:109-110); second install is a no-op. Values are name strings (modelled wrapped functions).
- lkv_raw_get added (rawget analogue via lkv_find).

Deferred (documented): LuaEngine/LuaContext execution (load/resume/invoke), LuaThread, LuaUserData typing, instruction limits/profiling (hpp:468+), LuaMethods (same registry shape; not separately ported).

## Test
M19d lua callbacks: register/overwrite, copy present/missing, remove true/false, merge ok/duplicate-None, set-into-table once-only.