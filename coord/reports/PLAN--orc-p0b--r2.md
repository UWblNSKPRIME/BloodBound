# PLAN — orc P0b — r2 (reference: asset after patches)

**Delivered in `scripts/playable.mjs`.** New baseline check `reference.title-config` runs `bloodbound.exe --json /interface/windowconfig/title.config --workshop D:/Steam/steamapps/workshop/content/211820`, extracts the JSON document from the output, writes it to `references/` and records in `manifest.json → references`:

- asset `/interface/windowconfig/title.config`
- bytes 1 844, sha256 `af878ccb4b6fe558465fdd65036f45049d1243e9f4b52a76a1b14899cc06b9cf`
- command `bloodbound.exe --json /interface/windowconfig/title.config --workshop D:/Steam/steamapps/workshop/content/211820`

**Run** `20261231T200355Z-42`: 8/8 checks pass (previously 7). The reference is the pinned expectation for the "asset after patches" element of the P0b triad; a later change to the merged document will show as a different hash rather than silently passing.

**Triad** — element 1 of 3 pinned; session entry and sector after write stay open until the `session`/`enter`/`persist` scenarios exist.
