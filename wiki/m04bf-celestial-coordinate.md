# E174 / M04bf — CelestialCoordinate full model

Originals read in full: game/StarCelestialCoordinate.hpp (96 lines) + game/StarCelestialCoordinate.cpp (185 lines).

## Model

Value model over the existing E101 `CelCoord {x,y,z,porbit,sorbit}` plus its wire codecs `celcoord_write/read` (Vec3I location + 2 x int32be orbits, cpp:168-182). Prefix `celc_*`.

- Constructors: `celc_null` (empty ctor, cpp:10), `celc_new` (cpp:12-15), `celc_from_json_obj(loc, planet, satellite)` — the Object form (cpp:41-44): location from a caller-supplied Vec3I (no jsonToVec3I helper exists in main.blood; component extraction is the caller's), planet/satellite default 0 upstream via getInt, and NO range validation on this path.
- `celc_from_string` models the String ctor (cpp:17-40): "null" (any case) or empty -> null coordinate. Otherwise split on any of `" _:"`, then lexicalCast<int> per part via `lx_try_i64`. BUG-COMPATIBLE range semantics: the `planetaryOrbitNumber <= 0` and `satelliteOrbitNumber < 0` checks run INSIDE the try (cpp:33-36) with the not-yet-loaded fields at 0, so a plain 3-part string "10:20:30" (porbit stays 0) and "10:20:30:0" both fail with the wrapped message `Error parsing CelestialCoordinate from '<id>'`, never the range text. Satellite 0 is legal here (a planet coordinate written with an explicit trailing ":0" still requires a positive planet part first).
- Predicates (cpp:51-65): `celc_is_null` (all five fields zero), `celc_is_system` (!null && porbit==0), `celc_is_planetary_body` (!null && porbit!=0 && sorbit==0), `celc_is_satellite_body` (!null && porbit!=0 && sorbit!=0), `celc_bool` = !isNull (operator bool, hpp).
- Hierarchy with verbatim CelestialException texts as (value, ok, msg): `celc_system` (cpp:71-75), `celc_planet` (77-83), `celc_orbit_number` (85-94: satellite -> sorbit, planet -> porbit, system -> 0, null -> error), `celc_parent` (cpp:96-108 equivalent: satellite -> planet form, planet -> system form, else error), `celc_child` (110-122 equivalent: system -> planet form, planet -> satellite form, else the "child called on null or satellite coordinate" text — note upstream message omits the parentheses).
- `celc_to_json`: null -> Json null (cpp:112-113 convertToJson); otherwise Object {location:[x,y,z], planet, satellite} via `vec_json3i`.
- `celc_id` is operator<< (cpp:140-166): "null" if null, else `x:y:z` plus `:porbit` when nonzero and `:sorbit` when both orbit parts are nonzero. `celc_filename` replaces ':' with '_' (cpp:124-133).
- `celc_distance` uses ONLY location[0] and location[1] (cpp:125-127 upstream uses `m_location[0..2]` pairwise — z and orbits are ignored; a 3-4-5 triangle on x/y gives 5.0 regardless of z).
- Comparisons (cpp:168-182 + hpp): `celc_cmp` tie-breaks (location x,y,z, porbit, sorbit), `celc_lt/eq/ne` wrap it.

Gate: blood test 237/237 (E174 single test covers null/system/planet/satellite predicates, id/filename forms, hierarchy incl. verbatim error texts, orbitNumber all four cases, distance ignoring z, cmp ordering, JSON object/null forms, string parse valid 4/5-part + mixed separators + "null"/"" + wrapped errors for 3-part/zero-planet/negative-satellite/non-numeric, wire roundtrip via celcoord_write/read). blood check/build ok.