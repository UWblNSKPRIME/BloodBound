# M30b — P4b-1 world disk layer over WsStorage

Integrated 2027-01-02: `main.blood` 165 199–165 646 (`p4s_*`/`P4s*`/`P4S_*`, 4 test blocks `bloodbound.P4s`). Draft `coord/reports/PLAN--midori-imp-p4b1--r1.md`; ORC report `PLAN--orc-p4b1--r1.md`.

- A world is the directory `<universe>/<stem>.world` with `chunks/<hex>.chk` files written through the `ws_*` codecs, wrapped in an envelope `'P4S'` + u8 version. Reading returns `Value` / `Missing` / `Unsupported` / `Corrupt`.
- Writes are atomic: a `.new` file then `Fs.rename`. `p4s_exit_save` runs `ws_unload_all` + save + removal of stale files; `p4s_create_world`, `p4s_open_world` and `p4s_save_update` are the entry points.
- Tests write only under `std.sys.temp_dir()`; nothing touches the Steam profile.

## Gates (blood 0.0.30, `SDL_VIDEODRIVER=dummy`)

| Gate | Result |
|---|---|
| `blood check main.blood` | ok |
| targeted `bloodbound.P4s` | 4/4 |
| full suite | 748/748, failed=0 |
| lint / release build / preview | 0 `: error lint` · ok · `OK 102 sources` |
