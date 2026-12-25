# M24e JsonRpc model (E72)

Sources: core/StarJsonRpc.hpp (51 lines) + StarJsonRpc.cpp (116 lines), fully read.

## Ported (jrpc_* over std.json.Value; promises as RpcPJ Json-payload states from E71 pattern)
- jrpc_register/remove_handler/clear_handlers (cpp:13-33): duplicate register -> None (original throws), missing remove -> None.
- jrpc_invoke (cpp:35-49): id = next_id++ starting at 0; queues {command:"request", id, handler, arguments}; pending keeper registered.
- jrpc_send_pending/jrpc_send (cpp:51-64): send serializes the pending list as one container (ds_w_json) and clears the queue; empty queue -> empty bytes.
- jrpc_receive (cpp:66-113): reads a container list. command=request: known handler + injected success outcome -> queues {command:"response", id, result}; unknown handler or injected failure -> queues {command:"fail", id} (handler exceptions caught and logged in original cpp:85-94). command=response: fulfills pending keeper with result (cpp:96-102). command=fail: fulfills pending keeper with EMPTY OBJECT {} (cpp:104-110, fulfill({}) - not a failure). Unknown ids logged/skipped. Empty input no-op.
- Handler functions (Json->Json) modelled as injected per-tag outcomes (handler_results/handler_ok indexed by handler_tags) - documented convention.

Note: keeper fulfillment values are returned to the caller by jrpc_receive (last fulfilled promise + found flag) because states are immutable values here, unlike the original shared reference semantics.

## Test
M24e jsonrpc: duplicate register None, invoke id assignment + queue, send bytes/clear, full request->response round trip fulfilling with result 3, unknown-handler fail fulfilling with {}, remove/clear, empty receive no-op.