# E157 / M04ao — IODevice + InputEvent

The abstract random-access IO device base and the input-event model ported from original OpenStarbound: base-class default implementations over an in-memory byte device, plus key/mouse/controller enum names, KeyMod bits, and flat event structs.

## Sources read

- `StarIODevice.hpp:1-134`, `StarIODevice.cpp:1-154` (full).
- `StarInputEvent.hpp:1-321`, `StarInputEvent.cpp:1-210` (full).

## What was ported

- `IoDeviceM{data,pos,mode}`/`iodev_*` (StarIODevice): mode bits Closed 0 / Read 1 / Write 2 / ReadWrite 3 / Append 4 / Truncate 8 (hpp:12-19), IOSeek Absolute 0 / Relative 1 / End 2 (hpp:25-29), `iodev_mode_or/and` (hpp:21-22); constructor (mode, cpp:6-8), `open` mode-mismatch message `"Cannot reopen device '<name>'"` (cpp:43-46), `close` sets Closed, `resize` unsupported `"resize not supported"` (cpp:50-52), `size` `"Cannot call size() on IODevice"` (cpp:70), `deviceName` `"IODevice <{ptr}>"` (cpp:54-56); `readPartial`/`writePartial` clamps, `readFull`/`writeFull` EOF texts (cpp:22-25/34-37, code -2 at end), `readAbsolute`/`writeAbsolute` position restore (cpp:74-88), `readBytes` size-0 shortcut (cpp:112-114), `atEnd()` `pos >= size` (cpp:58-60). Concrete file/memory devices are subclasses outside this header; seek clamps negatives in the model (original delegates to the device).
- `key_name`/`key_names_table`/`key_by_name` (StarInputEvent): ordinals counted from the enum (hpp:10-152) — 139 entries, with F1–F15 at 96–110, F16–F24 appended AFTER Power at 130–138 (hpp:141-151), Backslash at 38; names transcribed from KeyNames (cpp:5-145, incl. Esc/Del/Ins/Keypad forms); out-of-range -> empty (EnumMap-miss model). CLI `keyNameFromU64` equivalent = `key_by_name` + table indexing.
- `keymod_or/and/not` (hpp:294-304, 16-bit mask) and `keymod_name` from KeyModNames (cpp:147-160; LGui/RGui read "LMeta"/"RMeta" there, not "LGui", and Scroll 32768 has no name entry).
- `mouse_button_name` (cpp:162-168), `mouse_wheel_name` (Up=0 -> MouseWheelUp, Down=1 -> MouseWheelDown, cpp:170-173), `controller_axis_name` (LeftX..TriggerRight, Invalid 255 -> empty in this table, cpp:175-182), `controller_button_name` (A=0..Touchpad=20 with Misc1 at 15, hpp:206-228; Invalid 255 -> "Invalid", cpp:206).
- `InputEv` flat struct with kind tags 0..9 in Variant order (hpp:281-292): KeyDown/KeyUp/TextInput/MouseMove/MouseButtonDown/Up/MouseWheel/ControllerAxis/ControllerButtonDown/Up, plus `inev_*` constructors carrying the payload fields.

## Test

`bloodbound.E157 iodevice inputevent model` — mode algebra, open-mismatch message, write/read round-trip and EOF code -2, absolute access position restore, close, error texts, key-table spot ordinals (Backslash 38, A 43, PageDown 95, F1 96, F15 110, Power 129, F24 138), keymod/meta names, mouse/wheel/controller names, event constructors.

