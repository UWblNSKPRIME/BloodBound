# E161 / M04as — Buffer + ExternalBuffer

The concrete in-memory IODevice implementations ported from original OpenStarbound: Buffer (read-write) and ExternalBuffer (read-only view), including their exact seek semantics.

## Sources read

- `StarBuffer.hpp:1-126`, `StarBuffer.cpp:1-304` (full).

## What was ported

- `buf_seek_pos` (cpp:38-47/210-219): Absolute = offset, Relative = pos + offset, End = size − offset (NOTE: differs from the E157 abstract-model clamp; transcribed verbatim, so seek(0, End) lands at size and seek(3, End) on size 10 lands at 7).
- `buf_do_read` (cpp:168-181/289-302): len 0 -> 0 (checked BEFORE readability), non-readable -> `"Error, read called on non-readable Buffer"`, pos >= size -> 0, else `min(size-pos, len)` bytes.
- `buf_do_write` (cpp:183-195): len 0 -> 0 first, non-writable -> `"Error, write called on non-writable Buffer"` (EofException, cpp:188), grows with zero-fill to pos+len when needed, overwrites in place.
- `buf_open_mode` (cpp:85-91): mode set, Write+Truncate -> resize(0), Append -> seek(0, End) = size (End formula with offset 0).
- `buf_resize_data` (cpp:49-51), `buf_device_name`/`buf_external_name` `"Buffer <{ptr}>"` / `"ExternalBuffer <{ptr}>"` (cpp:93-95/247-249), the absolute-position range errors `"Error, readPosition out of range"` / `"...writePosition..."` (cpp:71-80/237-240), ExternalBuffer write throws `"Error, ExternalBuffer is not writable"` (cpp:231-233/243-245), and the bug-compatible `ExternalBuffer::operator bool` returning `size == 0` (cpp:267-269) as `buf_ext_bool`.
- `buf_clone_pos0` (cpp:277-282: clone copies mode/data, position reset to 0) and `buf_move_from_pair` (cpp:157-166: move-assign drains the source pos+bytes). ExternalBuffer clone logs `"Cloning ExternalBuffer from position {}"` (cpp:284-287) — documented, the model clone is pos-preserving per the copy ctor. Buffer construction/reserve/reset/clear/takeData ride on the E158 `dss_buffer_*` surface over the same `IoDeviceM` value.

## Test

`bloodbound.E161 buffer model` — seek Absolute/Relative/End formulas, doRead clamps and error texts incl. len-0-before-readable, doWrite grow/overwrite and non-writable error, resize grow/shrink, open Truncate/Append modes, device names, ExternalBuffer bool bug, clone pos-0, move-assign drain.

