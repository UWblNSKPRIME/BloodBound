# E191 / M04bw — StatusEffectDatabase + VehicleDatabase + PlayerCodexes models

Originals read in full: game/StarStatusEffectDatabase.hpp (46) + .cpp (71), game/StarVehicleDatabase.hpp (32) + .cpp (93), game/StarPlayerCodexes.hpp (39) + .cpp (88).

## UniqueStatusEffectConfig + StatusEffectDatabase (seff_*, seffdb_*)

- parseUniqueEffect: name; blockingStat optString -> None; effectConfig get default {}; defaultDuration getFloat 0.0f; scripts jsonToStringList default [] mapped by AssetPath::relativeTo(path, s); scriptDelta getUInt default 1; animationConfig optString mapped; label/description getString ""; icon optString mapped; includeBack getBool false.
- toJson: Maybe fields serialize as Null when invalid; scripts via string list; **includeBack is NOT serialized** (cpp:55-68 enumerates only 10 keys, no includeBack) — parse(toJson(x)) therefore resets include_back to false (test asserts key absent).
- Database: HashMap<UniqueStatusEffect (=String name), config>; duplicate -> `Duplicate stat effect named '{name}', config file '{file}'`; uniqueEffectConfig miss -> `No such unique stat effect '{name}'`; parse wrap `Error reading StatusEffect config` is caller-side (no failure injection here).

## VehicleDatabase (vehdb_*)

- Map name -> (file, baseConfig). Ctor: repeat name throws VehicleDatabaseException `Repeat vehicle name '{name}'` caught and re-wrapped `Error loading vehicle '{file}': {inner}` (cpp:21-27) — register models the composed text.
- create(name, extra): miss -> `No such vehicle named '{name}'`; hit -> Vehicle ctor deferred, merged config returned via star_json_merge(base, extra) (same injection line as StagehandDB E187).
- netStore: ds writes name (str-vlq) then dynamicConfig Json; netLoad reads both back (compatibility version/rules and Vehicle object deferred). diskStore {name, dynamicConfig, state} verbatim keys (cpp:58-64).
- diskLoad's Rebuilder retry chain (cpp:66-90) is NOT modelled here as a separate flow — the E187 rebuilder_run model is the reusable piece; documented.

## PlayerCodexes (pcodex_*)

- Map id -> (Codex, read bool). Json ctor: {id: bool} object resolved against the CodexDatabase (injected presence list `known`); missing codexes are skipped with a debug log upstream (modelled silently).
- learnCodex: only when NOT known; returns the codex on first learn, empty ptr (-> .None) when already known or unknown-to-database. markRead/markUnread return true only on an actual state flip (known + opposite current state).
- codexes(): sorted by tuple (read, title) ascending (cpp:32-36) — unread first, then alphabetical; insertion-sort model pcodex_sorted (first implementation looped forever — rewritten; test order c3(Mid,unread) < c1(Zeta,unread) < c2(Alpha,read) verifies tuple order, not title-only).
- firstNewCodex: first unread in MAP iteration order (insertion order here). learnInitialCodexes: species list from `/player.config:defaultCodexes.{species}` (injected Vec<str>) learned with markRead=true.
- toJson: {id: read} object (CodexEntry.second only, cpp:24-26).

Gate: blood test 254/254 (E191 covers seff parse incl. relativeTo scripts/icon + scriptDelta default 1 + toJson int + includeBack dropped, register dup verbatim, error text; vehdb register repeat wrapped text, create merge hp 10->99, create error, netStore/netLoad round-trip, diskStore keys; pcodex learn/known/read/mark flips incl. no-op false returns, tuple sort order, firstNew, toJson/fromJson round-trip, learnInitial with species list). blood check/build ok.