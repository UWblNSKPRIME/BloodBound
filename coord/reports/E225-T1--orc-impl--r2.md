# E225-T1 — orc-impl — r2 (E225b append)

**Scope.** Append the comment-cleaned E225b TextPainter draft (`coord/reports/E225-T1--midori-imp-e225b--r1.md`).

## Integration

- `main.blood` 142 341–144 030: impl 142 341–143 554 (`tp_*` / `Tp*` / `TP_*`), tests 143 636–144 030 (7 blocks `bloodbound.E225b`).
- 86 new top-level names, 0 collisions against the pre-append `main.blood`.
- `main.blood` after: 144 030 lines, SHA-256 `d9bd376fabb4a4ff3009c674006cdd6162d5ba86d17b9166bf3c3db0c439c1f4`.

## Gates (blood 0.0.28, cache `.blood-0.0.28\cache`)

| Gate | Result |
|---|---|
| `blood check main.blood` | ok |
| targeted `bloodbound.E225b` | 7/7 |
| full suite | 632/632 passed, failed=0, skipped=0, refused=0 |
| `blood lint main.blood` | 0 `: error lint` |
| release build | ok, `bloodbound.exe` SHA-256 `610a2adc4492fe4b8027d2a4c799768ee8f5bc178555af11fcbb71384c90a7ce` |
| `./bloodbound.exe --workshop D:/Steam/steamapps/workshop/content/211820` | exit 0, `OK 102 sources`, `Loaded /interface/title/starbound.png` |

## Docs

- `wiki/m12r2-textpainter-metrics.md`
