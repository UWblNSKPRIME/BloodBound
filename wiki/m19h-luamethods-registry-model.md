# E118 M19h: LuaMethods registry model

## Sources read (original)
- `OpenStarbound/source/core/StarLua.hpp:289-301` LuaMethods (registerMethod/registerMethodWithSignature/methods).
- `OpenStarbound/source/core/StarLua.hpp:1813-1829` registerMethod impls: duplicate insert throws LuaException (registered twice message); methods() returns the map.
- `OpenStarbound/source/core/StarLua.hpp:436-449` LuaUserDataMethods::make() default (empty) and LuaUserDataConverter.
- `OpenStarbound/source/core/StarLua.hpp:2052-2083` registerUserDataType: no-op if type already registered (:2054-2055); metatable fields __index=self (:2062-2063), __metatable=false (:2064-2065), __gc destructor (:2067-2074), then each method installed (:2076-2080), type added to registry map (:2082).
- `OpenStarbound/source/core/StarLua.hpp:2086-2095` createUserData registers the type lazily.

## Port
- LuaMethodsSet + lm_register/lm_register_sig mirror the insert-or-throw semantics (duplicate -> None outcome, no overwrite - contrast E70 LuaCallbacks where re-register overwrites).
- lm_install_fields returns the metatable field order: __index, __metatable, __gc, then methods in registration order.
- lm_register_ud_type mirrors the registry no-op/second-register behaviour over the E117 userdata model (re-registers return changed=false).
- Method bodies stay opaque signature tags (0=plain wrapMethod, 1=with-signature) - no live lua_State in Blood, as E70/E112/E117.

## Test
`test "E118 lua methods registry model"` - register plain and signatured, duplicate -> None for both paths, install-field order, empty methods, ud-type register idempotence, and E117 lud_is/lud_get over the resulting registry.

Gate: 181/181 tests, blood check, release build, priv-fn audit 0 unreferenced.
