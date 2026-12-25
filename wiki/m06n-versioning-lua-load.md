# M06n Versioning Lua callback loadVersionedJson (E73)

Sources: game/StarVersioningDatabase.hpp (92 lines) + .cpp (318 lines): makeVersioningCallbacks cpp:294-315; updateVersionedJson cpp:200-285 (sub-script loop cpp:218-243 verified against the M06l port).

## Ported
- vdb_lua_load_versioned: storagePath resolved under an injected base path, normalized (dot/dotdot segments resolved textually), must pass the beginsWith(base) prefix test (cpp:300-304, plain string prefix - sibling-prefix quirk preserved and documented).
- File reading injected as Option<Vec<u8>>: None models IOException -> Json Null (cpp:307-311). Bad magic/truncated file -> Null (readFile throws IOException in original, same catch).
- Success: vj_file_read (M06k) + vdb_update (M06l injected Lua outcomes) -> updated content.
- Outside-root: original throws VersioningDatabaseException (not caught by the IOException handler, propagates to the script); modelled as Null - documented divergence.
- path_normalize/path_split_slash: textual normalization helpers (empty/dot skipped, dotdot pops; leading slash collapses - documented).

## Test
M06n versioning lua load: happy path update chain, ../ escape rejected, in-root normalization allowed, missing file Null, normalize unit checks.