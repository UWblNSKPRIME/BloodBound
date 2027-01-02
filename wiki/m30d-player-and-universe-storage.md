# M30d — P4b-2 player and universe storage over the p4s chunk layer

Integrated 2027-01-02: `main.blood` 166 482–167 281 (`p4u_*`/`P4u*`/`P4U_*`, 5 test blocks `bloodbound.P4u`). Draft `coord/reports/PLAN--midori-imp-p4b2--r1.md`; ORC report `PLAN--orc-p4b2--r1.md`.

- Character file `<player>/<stem>.player`: a `VersionedJson` PlayerEntity written through `p4s_write_atomic`, indexed by the uuid in the file body, metadata order preserved, `clearPlayerFiles`.
- `p4u_store_save`/`close`/`move_to_front`/`delete` and the character-select views; the shipworld is a `p4s` directory; `universe.dat`, `tempworlds.index` and `<uuid>.clientcontext` with `.fail` quarantine; the file classifier is `p4u_kind_of`/`p4u_dir_index` (`StarPlayerStorage.cpp:15-96`).

## Gates (blood 0.0.30, `SDL_VIDEODRIVER=dummy`)

| Gate | Result |
|---|---|
| `blood check main.blood` | ok |
| targeted `bloodbound.P4u` | 5/5 |
| full suite | 762/762, failed=0 |
| lint / release build / preview | 0 `: error lint` · ok · `OK 102 sources` |

## Verification finding fixed

`p4u_store_list_by_name` filtered by name prefix; the original (`StarPlayerStorage.cpp:149`) matches a substring anywhere in the name. Now `contains_str`, with mid-name queries ("nn", "a", "nna") in the select test.
