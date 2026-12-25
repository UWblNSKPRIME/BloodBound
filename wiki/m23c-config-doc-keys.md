# M23c Configuration document key variants (E57)

Sources: base/StarConfiguration.cpp:10-27,:34-37,:44-53; StarConfiguration.hpp surface.

## Ported (over M23b StarConfigDoc{def,cur}, value pair; mutex omitted as before)
- cfgdoc_get(d,key,defv): CURRENT top-level key via star_json_opt_key; absent/Null -> caller default (cpp:24-27 Json::get(key,def)).
- cfgdoc_get_default_key(d,key): DEFAULT top-level key; absent -> {} empty object (cpp:34-37 getDefault returns m_defaultConfig.get(key, {})) - NOT Null; cfgdoc_get_default_path (M23b) already returns Null for paths, matching Json::query(path,{}) divergence documented there.
- cfgdoc_set_key(d,key,val): configurationVersion -> None (original throws, cpp:46-47); Null value erases key via jp_obj_erase (cpp:51-52); otherwise jp_obj_set (cpp:50).
- cfgdoc_print(d): std.json.Value.encode(cur) - documented approximation of printJson(2,true) pretty format (M06g FormattedJson is the exact pretty surface; this is the short form).
Note: star_json_opt_key treats an explicit Null value as absent (.None), so get() returns caller default for Null-valued keys - matches Json::get returning def for missing keys in the common case; explicit-Null stored values are a documented approximation.

## Test
M23c config doc keys: get missing -> default, get_default present/absent ({}), print non-empty, set theme + get, configurationVersion guard -> None, set Null erases.