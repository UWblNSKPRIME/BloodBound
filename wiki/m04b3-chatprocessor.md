# E200/M04b3 — ChatProcessor model

Originals read: `game/StarChatProcessor.hpp` (1-86, full class), `game/StarChatProcessor.cpp` (1-292, full), `game/StarChatTypes.hpp` (17-63), `game/StarChatTypes.cpp` (15-23, 84-95), `core/StarGameTypes.hpp` (13, 133-134), `core/StarString.cpp` (11-18, 343-392, 415-420), `core/StarString.hpp` (47, 147, 159), `core/StarMap.hpp` (60-95, 165, 184, 192, 266-272), `core/StarBiMap.hpp` (via E198). Builds on the existing E95/M22q chat types in `main.blood` (`MsgCtx`, `ChatRecvMsg`, `chatrecv_empty_data()`, mode names) — unchanged.

Block marker in `main.blood`: `// ----- E200/M04b3: ChatProcessor model (StarChatProcessor.hpp:15-86, StarChatProcessor.cpp) -----`.

## Types

- `ConnectionId = u16`, `ServerConnectionId = 0` (StarGameTypes.hpp:133-134), `ServerNick = "server"` (cpp:5) — literals `0u16` / `"server"` in the model.
- `ChatCpClient { conn: u16, nick: str, pending: Vec<ChatRecvMsg> }` = `ClientInfo` (hpp:63-69).
- `ChatCpChan { name: str, members: Vec<u16> }` = `StringMap<Set<ConnectionId>>` entry (members kept in insertion order; upstream `Set` = sorted; observable only on a mid-loop `m_clients.get` error in `message` — the set of members already delivered to depends on iteration order, model = insertion order, upstream = sorted order).
- `ChatCpRule { command, kind: i64, text, promise_id: u64 }` — scripted replacement for `CommandHandler`; `ChatCpProm { id: u64, conn: u16, finished: bool, ok: bool, text: str }` — injected `RpcPromise<String>`; `ChatProc { clients, nicks: Vec<(str, u16)>, channels, handler_on: bool, rules, proms }` = the processor state.
- All mutators are functional: `(state, ..., err)` where `err == ""` means success, otherwise it is the text upstream would have thrown (`MapException`).

## Tokenizer helpers

- `chatcp_is_space(c: u32)`: 0x20, 0x09, 0x0a, 0x0d, 0xfeff (StarString.cpp:11-18).
- `chatcp_extract(s) -> (str, str)`: `String::extract("")` = `splitAny("", 1)` (StarString.cpp:343-360, 381-392). First whitespace-delimited token; remainder keeps everything after it except leading whitespace (trailing whitespace kept); a single token leaves an empty remainder; whitespace-only input returns `("", original s)` (upstream `l.size()==0` does not clear the string). `extract` mutates upstream, so the model returns both pieces.
- `chatcp_trim(s)`: strips the whitespace set from both ends (StarString.cpp:159). `chatcp_starts_with`, `chatcp_substr_from(s, start)`; all codepoint-based via `star_chars_vec`/`star_str_from_chars`. `chatcp_substr_from` is an internal slice helper only ever called as `String::substr(1)` on text starting with `/`; unlike `String::substr` (StarString.cpp:753-754) it has no `OutOfRangeException` edge contract (`start >= len` saturates to `""`).

## Methods (mirror hpp:22-75)

| Blood | Upstream | Notes |
|---|---|---|
| `chatcp_new()` | ctor | empty clients/nicks/channels, handler off |
| `chatcp_connect(p, clientId, nick0) -> (p, nick, err)` | connectClient cpp:7-27 | empty nick → `Player_<clientId>`; `makeNickUnique`; notify every existing client `Player '<nick>' connected` (Broadcast, from 0, "server") before adding; duplicate id → err `Entry with key '<id>' already present.` (StarMap.hpp:266-272) **after** the notifications were appended (upstream appends first and throws at `m_clients.add`); new client gets no notification |
| `chatcp_disconnect(p, clientId) -> (p, Vec<ChatRecvMsg>, err)` | disconnectClient cpp:29-49 | leaves every channel first (`clientChannels` scans `m_channels`, no client lookup — a ghost membership is cleared even when the client is missing), then takes client — unknown → `Key '<id>' not found in Map::take()` with the channel cleanup kept in the returned state; removes nick; notifies remaining clients `Player '<nick>' disconnected`; returns the client's pending messages |
| `chatcp_clients(p)`, `chatcp_has_client(p, id)` | clients/hasClient cpp:51-58 | insertion order |
| `chatcp_reset(p)` | reset hpp:30 (comment: «Clears all clients and channels») | **declared in hpp, not defined in cpp** — model clears clients/nicks/channels only, keeps handler state, rules and promises, as the comment says; documented divergence, not invented behaviour |
| `chatcp_find_nick(p, nick) -> Option<u16>` | findNick cpp:61-68 | nicks map first; else `"server"` → `Some(0)`; case-sensitive |
| `chatcp_connection_nick(p, conn) -> (nick, err)` | connectionNick cpp:70-77 | 0 → "server"; unknown → `Key '<id>' not found in Map::get()` |
| `chatcp_renick(p, clientId, nick) -> (p, nick, err)` | renick cpp:79-89 | **upstream bug preserved**: removes old nick, computes `makeNickUnique(nick)` then discards it (cpp:85 overwritten by cpp:86) — raw nick stored, returned, and put into `m_nicks[nick] = clientId`; unknown client → Map::get error, nothing changed |
| `chatcp_join_channel(p, id, name) -> (p, bool)` | joinChannel cpp:91-96 | `m_channels[name].add(id)` — channel created on join; true only if membership changed |
| `chatcp_leave_channel(p, id, name) -> (p, bool)` | leaveChannel cpp:98-101 | `m_channels[name].remove(id)` — creates an empty channel entry when absent; true only if removed |
| `chatcp_client_channels(p, id) -> Vec<str>` | cpp:103-112 | channel order = creation order |
| `chatcp_active_channels(p) -> Vec<str>` | cpp:114-123 | non-empty members only |
| `chatcp_handler_on/off`, `chatcp_handler_add(p, command, kind, text, promise_id)` | setCommandHandler/clearCommandHandler cpp:208-216 | `handler_off` clears rules (like `m_commandHandler = {}`); `kind` 0 = String response, 1 = RpcPromise registered under `promise_id` |
| `chatcp_promise_complete(p, id, ok, text)` | RpcPromise completion | injected; unknown id is a no-op |
| `chatcp_handle_command(p, msg) -> (p, handled, msg, err)` | handleCommand cpp:227-271 | see below |
| `chatcp_broadcast(p, source, text, data) -> (p, err)` | cpp:125-142 | Broadcast ctx, from `connectionNick(source)`, portrait ""; handleCommand first (handled → nothing delivered; `//` → text without one slash, delivered); else append to every client |
| `chatcp_message(p, source, mode, channel, text, data) -> (p, err)` | cpp:144-163 | ctx `{mode, channel}`; handleCommand first; else append to every member of `m_channels[channel]` (`operator[]` creates the channel even with no members); source need not be a member; missing member → Map::get error mid-loop (earlier members already appended) |
| `chatcp_whisper(p, source, target, text, data) -> (p, err)` | cpp:165-184 | Whisper ctx, channel ""; handleCommand first; source resolved first, then appended (unless 0), then target appended — source missing → error before target; target missing → error after source got the message |
| `chatcp_admin_broadcast/message/whisper` | cpp:186-199 | source `0u16`, empty data |
| `chatcp_pull_pending(p, id) -> (p, Vec<ChatRecvMsg>)` | cpp:201-206 | returns and clears; unknown → empty |
| `chatcp_update_promises(p) -> (p, err)` | cpp:273-292 | finished promise → response = result text (ok) or `Error: <text>` (failed); non-empty → CommandResult appended to its client (missing → Map::get error, earlier finished promises already removed, current one stays); then removed; unfinished stay; empty response removed silently |

### handleCommand (cpp:227-271)

- not starting with `/` → `(p, false, msg, "")`.
- starting with `//` → one leading slash stripped, `(p, false, msg', "")` (delivered as a normal message).
- `commandLine = text.substr(1)`; `command = commandLine.extract()` (so `commandLine` becomes the remainder).
- `nick` → `renick(from, commandLine.trim())`, response `Nick changed to <newNick>` (no argument → nick `""`, response `Nick changed to `).
- `w` → `target = commandLine.extract()`; if `m_nicks.contains(target)` → recursive `whisper(from, nicks[target], commandLine.trim())` (the recursive call re-enters handleCommand, so `/w Bob /nick Eve` renicks the sender and no whisper is delivered); else response `No such nick <target>` (empty target → `No such nick `; empty text → whisper with "").
- else if handler engaged → rule lookup by exact command: kind 0 → response = rule text; kind 1 → promise `{promise_id, from, unfinished}`; no rule → empty response; non-command text is still delivered normally.
- else → `No such command <command>` (commands are case-sensitive; `/` → `No such command `).
- non-empty response → appended as CommandResult (mode 4, channel "", from 0, "server") to `m_clients.get(from)` — missing (e.g. server source 0) → Map::get error.
- returns `handled = true`.

## Error strings (verbatim, returned as the last `err` str)

| Case | Message |
|---|---|
| duplicate connect id | `Entry with key '<id>' already present.` (StarMap.hpp:266-272) |
| disconnect unknown client | `Key '<id>' not found in Map::take()` |
| connectionNick / renick / broadcast / message / whisper / handleCommand response / updatePromises unknown client | `Key '<id>' not found in Map::get()` (StarMap.hpp:184,192) |

## Divergences recorded

- **Insertion order**: upstream `m_clients` (`HashMap`), `m_nicks`/`m_channels` (`StringMap` = `HashMap`) iterate in unspecified hash order (`clients()`, `clientChannels()`, `activeChannels()`, notification order, promise order). The model fixes insertion order for clients, nicks, channels, rules and promises.
- **CommandHandler / RpcPromise**: Blood has no storable capturing closures and no `std::function`/`RpcPromise`; the handler is a rule table and promise completion is injected (`chatcp_promise_complete`). The handler receives only the command token here (upstream also gets the remaining command line); the rule lookup is exact-match-first-rule.
- **Uuid**: upstream picks a random `Uuid` for each promise (StarUuid.cpp); the model uses the caller-supplied `promise_id`.
- **RecursiveMutex / thread safety**: outside the model (upstream recursion via `/w` → whisper → handleCommand is modelled by plain recursion).
- **`reset()`**: defined only in hpp (see table).
- **Errors as strings**: upstream throws; the model returns the error text. On the `/nick` and `/w` error paths inside `chatcp_handle_command` the model returns `handled = true` together with the error text (upstream throws); callers ignore `handled` when `err != ""`.
- **Duplicate `promise_id`**: upstream picks a fresh random `Uuid` per kind-1 handler invocation, so promises are always distinct; in the model two kind-1 rules with the same `promise_id` produce two entries in `proms`, and `chatcp_promise_complete` / `chatcp_update_promises` address only the first match.
- **`chatcp_message` member order on error**: see type note above (insertion vs sorted `Set`); partial-delivery set on a missing member depends on that order.
- **`//` and whitespace-only command line**: `"/ "` → command `""`, commandLine `" "` (splitAny returns no token and upstream does not clear); model's `chatcp_extract` reproduces that.

## Deferred

- Real `Uuid` generation, live `RpcPromise<String>`, real `CommandHandler` closures (would need a Lua/script bridge), thread locking — out of scope, injected outcomes only.

## Tests

`test "bloodbound.E200 chatprocessor"`: connect sequence (A=1 "Alice", dup nick → "Alice_", default `Player_3`, "server" → "server_", "Alice" → "Alice__"), connected notifications to existing clients only, duplicate connect id → err `Entry with key '1' already present.` with `Player 'X' connected` appended to existing clients first; findNick (exact case, "server" → Some(0), "alice" → None), connectionNick (0 → "server", 9 → err, Player_3); renick bug (raw nick returned/stored, map entry moves to client 1 while client 2 keeps nick "Bob", `makeNickUnique("Bob") == "Bob_"`, unknown → err); channels (join idempotent, leave tmp, leave "never" creates invisible entry, join without client → true, active/clientChannels, ghost channel); broadcast/message/whisper/admin* deliveries incl. ctx mode/channel, source not in channel, message to new channel creates it, unknown source/target errors and source-before-target order; pullPending clears/order/unknown; commands without handler (`//hello` → "/hello", `/nick Carol`, `/w Bob hey`, `/w Zed hey`, `/w`, `/w Bob`, `/w Bob /nick Eve`, `/foo`, `/`, `/NICK x`, `/nick` → nick ""); handler on (rule response, empty response, non-command broadcast), handler off clears rules; promises (register, unfinished no-op, ok/failed/empty responses, `Error: ` for empty failure, unknown id no-op, missing client → err keeping the promise); server-source commands (`/foo`, `/nick x` → err, `//x` delivered, adminMessage command err and plain delivery); disconnect (leaves channels, returns pending, notifies remaining, repeat → Map::take err); tokenizer helpers; reset keeps handler state/rules/promises and clears clients/nicks/channels; branches added after E200-T3 review: whisper to self (double append), `//` → `/` delivery, handler kind other than 0/1 (no promise, no response), message with ghost member mid-loop (earlier members delivered then Map::get error), updatePromises with unfinished before finished promise.

Verification: independent VER by claude-ver-01 (opus, effort high), verdict **ACCEPT WITH NOTES** (3 minor, 4 info; no blockers/majors). All notes addressed in follow-up: disconnect channel cleanup before client lookup (code), substr test reachable cases only (test/comment), wiki notes for message member order, duplicate promise_id, error-path `handled`, StarMap.hpp:165 reference, plus extra test assertions for uncovered branches.

Gate: 264/264 native (follow-up; E200 suite +1), check ok, lint same warning classes as existing code (no errors; needless_clone advice like the rest of main.blood), build ok, audit 48 names 0 unref.
