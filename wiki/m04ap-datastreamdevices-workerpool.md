# E158 / M04ap — DataStreamDevices + WorkerPool

The DataStream device adapters and the worker-pool handle/promise model ported from original OpenStarbound: function/IODevice/buffer/external-buffer streams over the E157 base, and the queued-work completion model with injected job outcomes.

## Sources read

- `StarDataStreamDevices.hpp:1-255`, `StarDataStreamDevices.cpp:1-183` (full).
- `StarWorkerPool.hpp:1-223`, `StarWorkerPool.cpp:1-171` (full).

## What was ported

- `dss_functions_read_msg`/`dss_functions_write_msg` (StarDataStreamDevices): the unset-reader/writer throw texts `"DataStreamFunctions no read function given"` / `"... no write function given"` (cpp:9-17). Actual reader/writer std::function bodies are injected, not ported.
- `dss_io_device_read/write`, `dss_read_full`/`dss_write_full` (cpp:39-45): DataStreamIODevice delegates to `readFull`/`writeFull` over its IODevice — here the E157 `IoDeviceM` defaults (`iodev_read_bytes`/`iodev_write_bytes`), including the EOF texts and position behaviour.
- `dss_buffer_*` (DataStreamBuffer over Buffer): constructors (empty / zero-filled size / from bytes, hpp:90-92, cpp:47-59), `resize` grow-zero-fill/shrink-truncate (cpp:61-63), `reserve` modelled as resize with a non-negative clamp (cpp:65-67; real Buffer capacity is unobservable), `clear` (cpp:69-71; pos reset is the model choice), `data`/`takeData` (cpp:77-87), `size`/`empty` (cpp:97-103), `seek`/`atEnd`/`pos` (cpp:105-115), `reset(size)`/`reset(bytes)` (cpp:117-123), `readData`/`writeData` -> full read/write (cpp:125-131). The serialize/deserialize template convenience wrappers (hpp:45-88, 154-252) are generic C++ and are represented by the existing `ds_w_*`/`dsr_*` packet codecs; `dss_serialize_str` exercises the VLQ-length-prefixed form.
- `dss_external_*` (DataStreamExternalBuffer): from-bytes constructor (hpp:129-133, cpp:135-141), `remaining() = size - pos` (cpp:167-169), `reset` (cpp:171-173), read/write full (cpp:175-180); writing goes through the owned model buffer (original writes into caller memory).
- `WpoolM`/`WpoolHandleM`/`WpoolPromiseM` + `wpool_*` (StarWorkerPool): stopped/started constructors (cpp:44-48), `start` reconfigures (stops old threads, clears, respawns — modelled as worker-count reset, cpp:57-68), `stop` clears workers but leaves pending jobs queued (cpp:70-83), `finish` drains the queue FIFO cooperatively then stops (cpp:85-103) as `wpool_finish_jobs`, `queueWork` append (cpp:164-168), `getWorkerCount` (cpp:127-129). Handle: `done` is the done flag alone (true even on exception, cpp:7-10), `wait` rethrows the stored exception else returns done (cpp:12-22, `poll` = wait(0)), `finish` same (cpp:28-38). Promise: `done` = result-or-exception (hpp:153-156), `wait` rethrows else returns result-present (hpp:159-172), `get` rethrows else returns the result (hpp:180-190) — modelled as `(code,value,msg)` with code -1 exception / -2 not-ready. Mutexes/condition variables and real threads are documented single-threaded model (as M24b); job bodies are injected outcomes (`wpool_handle_complete`/`wpool_promise_complete` stand in for the wrappers cpp:110-122 / hpp:206-217).

## Test

`bloodbound.E158 datastreamdevices workerpool model` — buffer write/read round-trip, EOF code -2 message, resize grow/shrink, takeData/reset/clear, external remaining/reset, IODevice-adapter read/write, VLQ string serialization, pool start/stop counts, FIFO finish drain, handle/promise done/wait/get outcomes incl. exception paths.

