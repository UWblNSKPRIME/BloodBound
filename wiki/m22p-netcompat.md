# M22p NetCompatibilityRules (E69)

Sources: core/StarNetCompatibility.hpp (68 lines) + StarNetCompatibility.cpp (8 lines), fully read.

## Ported (NetCompat)
- netcompat_protocol_version() = 21 (cpp:5; comment: keep in sync with StreamCompatibilityVersion). netcompat_any_version() = 0xFFFFFFFF, netcompat_legacy_version() = 0 (hpp:9-10).
- netcompat_default/with_version/set/set_admin (hpp:15-19,33-51); is_legacy version==0 (hpp:53-55).
- netcompat_equal compares VERSION ONLY (hpp:57-59); netcompat_hash = version (hpp:61-66).
- netcompat_allows(element_version, rules): the checkWithRules gate used across M22k-M22o ported as per-element rule_items booleans; here as a standalone predicate (exact version match or AnyVersion rules).

## Test
M22p netcompat: constants, defaults, legacy, admin-insensitive equality/hash, setter field preservation, allows predicate.