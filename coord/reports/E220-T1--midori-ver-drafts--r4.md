# E220-T1 (E220h) — midori-ver-drafts — r4

**Verdict: ACCEPT.** E220h r13 (World roles and net deltas, `wsv_*`/`wcl_*`) is integrated unmodified from the report's snapshot, its 18 tests pass on the v0.1.0 tag, a side-by-side read of the server and client handlers against `StarWorldServer.cpp`/`StarWorldClient.cpp`/`StarGameTypes.cpp` matches branch-for-branch, and my own independent vector test (connection-space arithmetic, two-client `removeEntity` ordering, tile hook order, client `resendEntity`, interpolation-delay timers, not-in-world timer skip) passes 19/19 with the integrated tests.

## State verified

- Tag `v0.1.0` = `cb1b14f`; `main.blood` committed blob = SHA-256 `a88a17c5687dc645d664760474bc2b934b31f0b3f5a30f4faa94946cb386e538`, 138,224 lines (same blob at `6e794c8`).
- E220h is unchanged from its own commit `6d31704` (main.blood SHA-256 `ec2f16d80390f66e4690c61dfd2aa0438f0fdd03ba207d5e8401f4cf539ab49a`, 119,297 lines, which is the `e5893950…` snapshot named in `coord/reports/E220-T1--orc-impl--r13.md`, modulo the repo's CRLF checkout).
- Integrated block in the tag: lines `116435..119337` (E220h shared model, server, server fixtures/tests, client, client fixtures/tests; next block header `E217a` at `119339`). All tested from a probe copy of the committed blob (`/tmp/midori/ver-drafts/r4/probe_cb1/`), not the working tree.

## Read (original vs integrated)

| Item | Original | Blood | Result |
|---|---|---|---|
| Connection entity space | `StarGameTypes.cpp:66-76`, constants `StarGameTypes.hpp:133-141` (Server 0 → 1..2^31-1; clients 1..32766 → `-id*65536 .. -id*65536+65535`; else `StarException("Invalid connection id in clientEntitySpace(N)")`) | `wsv_conn_space` `116468-116483` | Match; 32766 and 32767 edges asserted independently. |
| Entity→connection | `StarGameTypes.cpp:83-88`: `id>0 → 0`, else `(-id-1)/65536+1` truncating | `wsv_connection_for_entity` `116484-116488` | Match (`0 → 1`, `-65536 → 1`, `-65537 → 2`, `-2147352577 → 32767`). |
| `what()` text | `StarException_windows.cpp:170-193`: `(Type)` + optional `" message"`; empty → `""` | `wsv_what` `116461-116466` | Match. |
| Incoming `EntityCreatePacket` | `StarWorldServer.cpp:646-665`: id-space check fatal (WorldServerException, before the try); duplicate → log error + `removeEntity(id,false)`; load, read(0.0), init Slave, addEntity, enableInterp; failures only warn | `wsv_handle_entity_create` `116907-116981` | Match on statement order and error channel. |
| Incoming `EntityUpdateSetPacket` | `:666-675`: per map entity where `connectionForEntity == sender`, `readNetState(deltas.value(id), leadTime)`; release starAssert; `pendingForward=true` after loop; read exceptions escape the handler | `wsv_handle_entity_update_set` `116982-117018` | Match (missing delta = empty bytes, pendingForward only after success). |
| Incoming `EntityDestroyPacket` | `:677-692`: outer `admin || own || server` check before entity lookup; inner server-space gate `canModify || originConnection == sender`; read final state → disableInterpolation → removeEntity(id, death) | `wsv_handle_entity_destroy` `117019-117068` | Match. |
| `removeEntity` | `:2625-2647`: lookup → tile cleanup → `destroy(nullptr)` if andDie → per client `maybeTake(version)` + final `writeNetState(version)` + `EntityDestroyPacket(..., andDie)` → map remove → `uninit()` | `wsv_remove_entity` `116808-116906` | Match; ordering asserted independently with two clients at versions 2 and 4. |
| `queueUpdatePackets` entity pass | `:2399-2449`: out-of-region tracked ids → destroy(empty,false) and dropped; update sets for ServerConnectionId when `sendRemoteUpdates || local`, and for other clients with `pendingForward`; tracked entity writes only if an update set exists for its connection, via `m_netStateCache[(rules,id,version)]`; empty delta not added but version still advances; untracked non-`masterOnly` → write(0) + add version + netStore + create; packets appended after both loops | `wsv_queue_update_packets` `117069-117168` | Match. |
| `update` cleanup | `:1093-1096`: clear net cache, reset `pendingForward` | `wsv_end_tick` `117169-117186` | Match. |
| Server `update` entity pass | `:981-1010,1069-1070`: sorted by entityType, update, tile hook for tile types, entity info, master destroy queue removed after the pass | `wsv_world_step` `117187-117275` | Match for the modelled phases; script/damage/wiring/weather/liquid/storage phases are documented Deferred. |
| Client `EntityCreatePacket` | `StarWorldClient.cpp:958-979`: duplicate → error log with trailing period + `removeEntity(old,false)`; load, read(0.0), init Slave, add; if interp enabled → enableInterpolation + startupHidden + `timer(leadTime)` | `wcl_handle_entity_create` `118397-118485` | Match (timer skipped when `!inWorld`, via `WorldClient::timer` `:282-287`). |
| Client `EntityDestroyPacket` | `:991-1009`: read final state; if interp enabled && death → `timer(leadTime)` that disables interp and removes with the death flag; else immediate disableInterp + remove | `wcl_handle_entity_destroy` `118486-118520` | Match. |
| Client timers | `:1354-1368`: subtract dt, erase `<= 0`, run collected actions in order | `wcl_advance_timers` `118521-118558` | Match. |
| `resendEntity` / `removeEntity` / `notifyEntityCreate` | `:223-233`, `:235-268`, `:2244-2253` | `wcl_resend_entity`, `wcl_remove_entity`, `wcl_notify_entity_create` | Match (version taken before final write; create then store order per original statement order). |
| Client `queueUpdatePackets` | `:1755-1788`: notifyEntityCreate for all, then when `sendEntityUpdates` write tracked masters (insertion order) and append the update set even if empty | `wcl_queue_update_packets` `118559-118599` | Match. |

## Independent test (my vectors, not the worker's)

File `/tmp/midori/ver-drafts/r4/indep_e220h.blood`, appended to a copy of the committed `main.blood` (`probe_cb1i`, 138,367 lines); probe `check` ok; `test --engine native probe.blood -k 'bloodbound.E220h'` → `picked=19 executed=19 passed=19 failed=0` (18 integrated + 1 mine).

| Vector | Expected (derived from the original lines above) | Result |
|---|---|---|
| `wsv_conn_space(32766)` | `(-2147352576, -2147287041)`; `32767` → StarException `Invalid connection id in clientEntitySpace(32767)` | pass |
| id-space / connection mapping edges | `-65537` in space 2, `-131073` not; `connection(0)=1`, `(-65536)=1`, `(-65537)=2`, `(-2147352577)=32767`, `(2147483647)=0` | pass |
| `wsv_what` | `(A) b`, `(A)`, `""` | pass |
| `wsv_remove_entity(id=1, andDie=true)` with clients 1/2 tracked at versions 2/4 | events `destroy:1:false:1:2`, `write:1:2:r1->12:8`, `write:1:4:r2->14:8`, `map.remove:1`, `uninit:1`; destroys = 2 with final states `d:1:2:r1`, `d:1:4:r2`, death=true; version lists emptied | pass |
| Tile entity (type 1) add/remove | add emits `tile:2:add`; remove order `tile:2:remove` → `destroy:2:false:1:2` → `map.remove:2` → `uninit:2` | pass |
| `wcl_add_entity` Master (-3) + `wcl_resend_entity` | create `first_state=d:-3:0:R`, `store=s:-3:R`, version 10; resend → destroy `final_state=d:-3:10:R` death=false + fresh create; 7 events; version back to 10 | pass |
| `wcl_handle_entity_destroy` death=true, lead 0.2, interp on | 1 timer kind 1 delay 0.2, entity kept; after 0.1 still kept; after 0.1 removed, destroy `d:-3:10:R` death=true, `disableInterp` → `destroy:-3:true:1:2` → `write:-3:10:R->20:9` → `map.remove:-3` → `uninit:-3` | pass |
| `!inWorld` death timer | no timer, entity kept (`WorldClient::timer` early return) | pass |
| death=false with interp on | immediate removal, destroy packet death=false | pass |

## Commands

All via the lock wrapper `bash /c/Users/freska/.capy/artifacts/captain-midori/scripts/blood-run.sh "/d/Projects/RobloxExternal App/blood-runtime/bin/blood.exe"`.

| Probe | Command | Result |
|---|---|---|
| `probe_cb1` (committed `cb1b14f` main.blood) | `check probe.blood` | `ok: check`, exit 0 |
| `probe_cb1` | `test --engine native probe.blood -k 'bloodbound.E220h' -k 'bloodbound.E216f' -k 'bloodbound.E218'` | `picked=42 executed=42 passed=42 failed=0` (E220h 18 + E216f 6 + E218 18) |
| `probe_cb1i` (`probe_cb1` + my test) | `check probe.blood`; `test --engine native probe.blood -k 'bloodbound.E220h'` | `ok: check`; `picked=19 executed=19 passed=19` |

Reproduce:
```
cd /tmp/midori/ver-drafts/r4/probe_cb1i
bash /c/Users/freska/.capy/artifacts/captain-midori/scripts/blood-run.sh "/d/Projects/RobloxExternal App/blood-runtime/bin/blood.exe" test --engine native probe.blood -k 'bloodbound.E220h'
```

## Deferred / notes (non-blocking)

- As documented by the implementer: payload bytes are opaque (byte-level NetGroup/NetElement bodies, per-type net stores, monitoring regions, tile arrays, intermediate update phases, client render/audio/particle side effects, `removeClient`/`clearWorld`, message/damage/interact routing, adapters from the existing entity value models).
- Events are model instrumentation, not C++ output; ordering of the out-of-region destroy loop follows the model's vector rather than C++ `HashSet` order (unspecified upstream).
- `wsv_queue_update_packets` writes the first update before `netStoreEntity`; C++ evaluates `writeNetState(0)` as an argument expression to `EntityCreatePacket`, so the order is unspecified there — the model picks the safe deterministic order.

## Next step

No change requested for E220h. The wave can be closed from the verification side.
