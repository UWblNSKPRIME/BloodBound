# Preview on Workshop assets

The release `bloodbound.exe` launches against the Starbound/Workshop content, resolves the title configuration and loads the title image, then exits 0.

## Sub-features

- `preview-launch` starts `bloodbound.exe` with `--workshop <path>` and exits 0.
- `preview-sources` lists the loaded content sources and prints `OK 102 sources`.
- `preview-title` resolves `/interface/windowconfig/title.config` and loads `/interface/title/starbound.png`.

## How to get to it (user POV)

- From a shell in `D:\Projects\BloodStarBound\BloodBound`, run `./bloodbound.exe --workshop D:/Steam/steamapps/workshop/content/211820`.

## Driving it with shell

Preconditions:

- `bloodbound.exe` exists in the repository root (build it with the release gate if missing).
- `D:/Steam/steamapps/workshop/content/211820` exists and contains `contents.pak` entries.

- **Launch.** Run `./bloodbound.exe --workshop D:/Steam/steamapps/workshop/content/211820 > preview.log 2>&1; echo exit=$?`. The output is `exit=0`.
- **Sources.** Run `grep -c '^\[' preview.log`. It prints `102`, and `grep 'OK 102 sources' preview.log` prints `OK 102 sources, resolved /interface/windowconfig/title.config`.
- **Title image.** Run `grep 'Loaded /interface/title/starbound.png' preview.log`. It prints `Loaded /interface/title/starbound.png`.
- **Cleanup.** Remove `preview.log` only after copying it to the evidence directory.

## Gotchas

- `bloodbound.exe` is ignored by git; do not commit it.
- The preview is headless and exits on its own; do not start it in the background or leave it running.
- The number of sources depends on the Workshop folder content; record the actual count in evidence if it differs from 102.
- Do not edit `OpenStarbound/source` or any Workshop asset during verification.
