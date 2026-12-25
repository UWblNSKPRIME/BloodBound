# E121 M19k: LuaConverter maybe/container/map rules

## Sources read (original)
- `OpenStarbound/source/core/StarLua.hpp:753-765` LuaConverter<bool>: LuaBoolean -> its value; LuaNil -> false; anything else -> true. Never fails.
- `OpenStarbound/source/core/StarLua.hpp:951-988` LuaConverter<Maybe<T>>: Nil -> outer Some(inner None); non-Nil converted -> Some(Some(v)); conversion failure -> outer None (throw at use site).
- `OpenStarbound/source/core/StarLua.hpp:990-1019` LuaMapConverter: value must be a table; iterates; any key/value conversion failure sets failed and stops -> whole conversion returns None.
- `OpenStarbound/source/core/StarLua.hpp:1021-1053` LuaContainerConverter: value must be a table; every key must be LuaInt (else fail); every value must convert (else fail); elements appended in iteration order.
- Scalar converter rules already ported in M19 (lua_to_bool/lua_to_i64/lua_to_f64/lua_to_str at main.blood:3597-3621) and composite converters in M19b; this part adds only the missing wrapper rules.

## Port
- `lconv_bool_maybe` mirrors LuaConverter<bool> exactly (always Some): tag bool -> payload, Nil -> false, everything else (incl. int 0, empty string) -> true.
- `lconv_maybe_i64/f64/str/bool` mirror LuaConverter<Maybe<T>>: (ok, inner) pairs - Nil -> (true, None), convertible -> (true, Some), non-Nil unconvertible -> (false, None).
- `lconv_container_i64/f64/str` mirror LuaContainerConverter over LuaKV: non-LuaInt key or any unconvertible element -> None for the whole container.
- `lconv_map_str_i64` mirrors LuaMapConverter<Map<String,i64>>: any key/value conversion failure -> None.

## Test
`test "E121 lua converter maybe container map"` - bool never-fails matrix (nil/int0/empty-string), Maybe Nil/convertible/failing for i64/f64/str/bool, container good/bad-key/bad-value for i64, f64 passthrough, str bad-key, map good/bad-value.

Gate: 184/184 tests, blood check, release build, priv-fn audit 0 unreferenced.
