# Gates and tests

The five gates over `main.blood` prove that the single code file still compiles, passes every test block, has no lint errors, builds in release mode, and launches the preview.

## Sub-features

- `gate-check` compiles `main.blood` with `blood check` and prints `ok: check`.
- `gate-targeted` runs the test blocks whose names match a prefix filter.
- `gate-full` runs every `bloodbound.*` test block in the file.
- `gate-lint` reports lint errors and warnings; errors must be zero.
- `gate-build` produces the release `bloodbound.exe`.
- `gate-preview` launches the built binary on Workshop assets (see the preview feature).

## How to get to it (user POV)

- Open a shell in `D:\Projects\BloodStarBound\BloodBound`.
- Run `blood.exe` with `BLOOD_CACHE_DIR` pointing at `D:\Projects\BloodStarBound\.blood-cache`.

## Driving it with shell

Preconditions:

- `.agents/skills/verify-bloodbound/scripts/doctor.sh` ended with `ok: check`.
- No other heavy `blood.exe` process is running on this machine.

- **Check.** Run `export BLOOD_CACHE_DIR='D:\Projects\BloodStarBound\.blood-cache' && "/d/Projects/RobloxExternal App/blood-runtime/bin/blood.exe" check main.blood`. Output ends with `ok: check`, exit code 0.
- **Targeted tests.** Run the same `blood.exe test --engine native main.blood -k 'bloodbound.E220f'`. Output line starts with `ok listed=0 picked=46 executed=46 passed=46 failed=0 skipped=0 refused=0`, exit code 0. For other prefixes replace `bloodbound.E220f` and record the actual picked/passed counts.
- **Full tests.** Run `blood.exe test --engine native main.blood`. Output line starts with `ok listed=0 picked=439 executed=439 passed=439 failed=0 skipped=0 refused=0`, exit code 0.
- **Lint.** Run `blood.exe lint main.blood > lint.log 2>&1; echo exit=$?; grep -c ': error lint' lint.log`. `exit=1` is expected because warnings exist; the `grep -c` line must print `0`.
- **Release build.** Run `blood.exe build --release --opt 2 -o bloodbound.exe`. Output ends with `ok: built bloodbound.main -> bloodbound.exe`; `sha256sum bloodbound.exe` and `ls -l bloodbound.exe` record the artifact (`c007d439696266cb716ef43b4fe868d3f00d3fc1b86dd1720d061d4f24215816`, 1 255 424 bytes on the E220f r9 snapshot).

## Gotchas

- `blood lint` exits 1 whenever warnings exist; count `: error lint` lines instead of trusting the exit code.
- `blood test -k` matches test names by prefix/substring; a filter such as `bloodbound.E220` selects several waves, so record the actual picked count instead of assuming one.
- Never run two heavy `blood.exe` runs (`test`, `lint`, `build`) at the same time on this machine.
- A scratch probe directory must contain exactly one `.blood` file at its root (plus `package.blood`, `workspace.blood`, `pkg/`); otherwise the workspace picks up every `.blood` file and fails.
- The release build may keep the same `bloodbound.exe` SHA when the new code is eliminated by DCE; an unchanged SHA is not a failed build.
