# M32a — P6a two players in one world (server + two client processes)

Integrated 2027-01-02: `main.blood` 174 474–176 042 (`p6a_*`/`P6a*`/`P6A_*`, 93 definitions, 3 test blocks `bloodbound.P6a`). Draft `coord/reports/PLAN--midori-imp-p6a--r1.md`; ORC report `PLAN--orc-p6a--r1.md`.

- `p6a_*` is the cooperative world role model over the accepted P2a/P2b transport, P3a-1/P3a-3 sector bring-up, P3b-1 position deltas, `chatcp_*` and the `pkt_*` codecs: a server state with per-client worlds, a single-connection P2a service and two client sides.
- Packet ordinals match `StarNetPackets.hpp:29-137`; the flow follows `StarUniverseServer.cpp:2093-2370` (accept, chat dispatch `:758-778`, `:1336-1342`, disconnect `:2480-2560`), `StarWorldServer.cpp:459-530,621-640,1267-1275,2356-2371,2399-2449,2554-2561` and `StarWorldClient.cpp:948-1009,1755-1788,2052-2075,1354-1368`.
- Interpolation follows `StarInterpolationTracker` defaults (disabled, extrapolationHint 0, lead 0); the tolerance is fixed before the run (compare after `EntityUpdateSet`, server step-8 snapshot, tolerance 0.0).
- Three-process test: the parent is the server, children A and B are clients with separate journals — connect, world, sector, entity create/update/destroy (players at −65536/−131072, NPC 1), tile 17,17, mutual chat, `/ping` → `pong`, `/nope` rejected silently, interaction with one entity. Journal runs live in `~/.capy/artifacts/captain-midori/logs/p6a-coop/`.
- Independent verification recomputed the server counters from the journals (srv-tx:A 43, srv-rx:A 34, client A 48/36, B 47/35) and reproduced the journals byte for byte.

## Gates (blood 0.0.30, `SDL_VIDEODRIVER=dummy`)

| Gate | Result |
|---|---|
| `blood check main.blood` | ok |
| targeted `bloodbound.P6a` | 3/3 |
| full suite | 809/809, failed=0 |
| lint / release build / preview | 0 `: error lint` · ok · `OK 102 sources` |
