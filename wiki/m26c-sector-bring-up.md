# M26c — P3a-3 sector bring-up over the P2a session

Integrated 2027-01-02: `main.blood` 160 325–161 718 (`p3s_*`/`P3s*`/`P3S_*`, 86 definitions, 0 collisions, 5 test blocks `bloodbound.P3s`). Draft `coord/reports/P3a-3--BLOO-56--r1.md`; ORC report `PLAN--orc-p3a3--r1.md`.

- Sector request: the client sends `WorldClientStateUpdate` (46) every `state_every` ticks; the server ignores it until `WorldStartAcknowledge` (48), then computes active sectors from `monitoringRegions` and queues new ones as pending (`StarWorldServer.cpp`).
- Chunk delivery: the server tick sends `UniverseTimeUpdate` (7), `StepUpdate` (61) and one `TileArrayUpdate` (26) per pending sector (32×32, y-major `NetTile`), then the E220h entity packets; the client unpacks into its own `P3tGrid`. An untouched sector is filled through `p3t_prepare_tile`; pending clears after the send.
- Player spawn: the client answers `WorldStart` with the ack and creates the Master through `wcl_add_entity` in the client id space (−65536 for client 1) → `EntityCreate` (50) → `wsv_handle_entity_create` (Slave); server entities leave through `wsv_queue_update_packets`.
- Ticks come only from `UniverseTimeUpdate` (`dt = t − last_clock > 0` → `p3s_cli_tick` with `wcl_world_step`); no system clock is read.

## Deferred / Injected (from the draft)

Injected: the world exchange after the `p2a_session` universe login runs on a fresh P2a queue pair for the same client id; `p3s_fill_sector` stands in for `WorldStorage` activation and the P3a-2 generator (P3a-1 `p3t_prepare_tile` path, one chunk load); entity stores are opaque bytes with `P3sSrv.seams` supplying the entity spec; window/presence borders, sizes, `state_every`, `clock_every`, `remote_every`, permissions and universe time are parameters; the WorldStart template JSON and sky/weather deltas are placeholders.
Deferred: tile/liquid/damage update packets, client `SpawnEntity` for tile entities, layout/environment/weather packets, `ClientSubWorld` wrapping, sub-world connection ids, multi-client world ticks, script and entity-message teardown in `removeClient`, client tile prediction, the P2b TCP variant of the world exchange.
Divergence: server-side fill happens inside the tick that sends the chunk (no separate `sectorActive` storage state); client tiles are the P3a-1 `P3tGrid` (no ClientTile damage/light); entity updates use `remote_every` (default 1) as the `entityUpdateTimer` stand-in; the tick loop is one-connection with `wsv_end_tick` per tick.

## Gates (blood 0.0.28, `SDL_VIDEODRIVER=dummy`)

| Gate | Result |
|---|---|
| `blood check main.blood` | ok |
| targeted `bloodbound.P3s` | 5/5 |
| full suite | 723/723, failed=0 |
| lint / release build / preview | 0 `: error lint` · ok · `OK 102 sources` |
| check-comments / `playable.mjs parts` | 0 findings |
