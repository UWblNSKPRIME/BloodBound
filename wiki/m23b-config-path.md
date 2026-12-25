# M23b Configuration path variants (E45)

Source: base/StarConfiguration.cpp:29-64 (getPath/getDefaultPath/setPath),
.hpp:38. The M23 StarConfig is a flat key store; the original keeps
(default,current) JSON documents — this stage ports the document side
as StarConfigDoc { def, cur }.

## Ported
- cfgdoc_new(def, cur).
- cfgdoc_get_path(d, path, defv): current doc JsonPath query
  (star_json_query_or), caller default when missing (cpp:29-33).
- cfgdoc_get_default_path(d, path): default doc query, Null when
  missing (cpp:39-43).
- cfgdoc_set_path(d, path, val) -> Option<StarConfigDoc>:
  * guard — first segment of path.splitAny("[].") ==
    "configurationVersion" refuses (cpp:53-55; original throws, port
    returns None unchanged — same policy as cfg_set in M23);
  * Null value erases via star_json_erase_query (cpp:60,63);
  * otherwise star_json_set_query (setPath semantics: last-segment
    object keys are added, list index == size appends; intermediate
    missing segments fail -> None).

## Test note
"x[-]" list-append is not reachable through the M06e query parser
(bracket segments must be digits) — same documented parser limit as
the pointer parser; tested via index == size append instead.

## Deferred (unchanged)
Mutex/threading, file sinks; SDL/Steam/Discord platform impls.
