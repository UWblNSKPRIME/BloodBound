# M25f — P2b real loopback TCP between two processes

Integrated 2027-01-01: `main.blood` 157 173–158 111. Draft `coord/reports/PLAN--midori-imp-p2b--r1.md`; ORC report `PLAN--orc-p2b--r1.md`.

- Transport `P2bEnd { fd, sock: PktSocket, tx_all, rx_all, recvs }` over `std.sys.Net` loopback; the P2a state machines (`p2b_srv_*`, `p2b_cli_*`) run on it with the P2a codecs and data.
- Two processes: the parent listens on `127.0.0.1:0` and spawns the same test binary through `std.sys.spawn_io`, passing `std.os.args()[0]`; the child takes the client branch on `BLOODBOUND_P2B_JOB` and writes its report to a temp file (distinct pids asserted).
- The wire bytes are checked against the P2a link reference from both sides (c→s 191 B sha256 `c6dc818c…4c54`, s→c 135 B sha256 `852320b0…3e3d`) plus ordinal vectors rx `[0,13,14]` / tx `[1,3,7,11,12,2]` and the packet fields.
- Partial reads: `recv_max` 1 byte to the client / 3 to the server gives exactly 135 client recv calls with the same ordinals and hashes.
- Version refusal (746) → `[0]/[1]` with `unsupported protocol version`; digest agreement → `[1,4]`; disconnect path covered.
- 31 new names, 0 collisions; 5 test blocks `bloodbound.P2b`.

## Gates (blood 0.0.28, `SDL_VIDEODRIVER=dummy`)

| Gate | Result |
|---|---|
| `blood check main.blood` | ok |
| targeted `bloodbound.P2b` | 5/5 |
| full suite | 703/703 passed, failed=0 |
| `blood lint main.blood` | 0 `: error lint` |
| release build / preview | ok · `OK 102 sources` |
| check-comments | 0 findings |
