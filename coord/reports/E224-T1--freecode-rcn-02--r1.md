# E224-T1 — recon: Chat / commands / quests (freecode-rcn-02, r1)

Read-only recon. Source of truth: `D:\Projects\BloodStarBound\OpenStarbound\source`. Nothing in the original was modified.
Files actually read (line ranges in text):
- `game/StarCommandProcessor.hpp` (1-70 full), `game/StarCommandProcessor.cpp` (1-1120, full incl. tail 800-1120)
- `game/StarChatProcessor.cpp` (1-292 full); `StarChatProcessor.hpp/.cpp` behaviour taken from the already-verified E200 model/wiki `wiki/m04b3-chatprocessor.md`, cross-checked against the cpp text read here
- `game/StarQuests.hpp` (full), `game/StarQuests.cpp` (1-300, 300-630, 605-790)
- `game/StarQuestManager.hpp` (full), `game/StarQuestManager.cpp` (full)
- `game/StarQuestDescriptor.hpp` (full), `game/StarQuestDescriptor.cpp` (full)
- `game/StarQuestTemplateDatabase.hpp` (full), `game/StarQuestTemplateDatabase.cpp` (full)
- `game/StarUniverseServer.cpp` (275-300, 1280-1370, 2280-2305, grep for chat/command), `game/StarUniverseClient.cpp` (360-405, 630-655, 1095-1125, 1190-1210, grep)
- `game/StarPlayer.cpp` (815-887, 1330-1355, 1515-1575, grep quests)
- `server/StarServerRconClient.cpp` (1-70)
- `assets/opensb/help.config.patch`, `assets/opensb/universe_server.config.patch`, `assets/opensb/scripts/opensb/servercommands/servercommands.lua` (1-120), `assets/opensb/scripts/opensb/player/commands.lua` (full)
- Existing BloodBound models: `main.blood` E95 chat types (28186-28320 grep), E200 ChatProcessor (53345+), E149 ShellParser (`wiki/m04ag-shellparser.md`), `wiki/m04b3-chatprocessor.md`

Assets caveat: this checkout contains only `assets/opensb/*` (patches + scripts). Base `help.config`, `universe_server.config`, `/quests/quests.config`, `*.questtemplate` are NOT in the tree → their data values are **Deferred**; all schema facts below come from the C++ readers.

---

## 1. CommandProcessor (`StarCommandProcessor.hpp/.cpp`)

### 1.1 Types and entry points
- `ServerCommandResult = Variant<String, RpcPromise<String>>` (StarGameTypes.hpp:13).
- Class members (hpp:14-69): `UniverseServer* m_universe`, `ShellParser m_parser`, own `LuaRootPtr m_luaRoot` + `LuaBaseComponent m_scriptComponent` (separate Lua root because CommandProcessor is called from multiple threads, hpp:62-64), `mutable Mutex m_mutex`, static `CaseInsensitiveStringMap<std::function<String(CommandProcessor*, ConnectionId, String)>> s_commandMap`.
- ctor cpp:29-45: reads `/universe_server.config` (`luaGcPause`, `luaGcStepMultiplier`, `commandProcessorScripts`), registers Lua callbacks `universe` + `celestial` (normal + thread), `CommandProcessor` = `makeCommandCallbacks()` (only `adminCheck`, cpp:1106-1111), `luaEngine().setNullTerminated(false)`, `init()`.
- `adminCommand(command, argString)` cpp:47-50: locks `m_mutex`, `handleCommand(ServerConnectionId, command, argString)`.
- `userCommand(clientId, command, argString)` cpp:52-57: locks; if `clientId == ServerConnectionId` throws `StarException("CommandProcessor::userCommand called with ServerConnectionId")` (verbatim, cpp:55); else `handleCommand`.
- `handleCommand` cpp:1059-1079:
  1. `s_commandMap.find(command)` — case-insensitive map → call handler, return its `String` (implicitly a `ServerCommandResult` String).
  2. else invoke Lua script `command(command, connectionId, jsonFromStringList(m_parser.tokenizeToStringList(argumentString)))` expecting `Variant<RpcPromise<Json>, LuaValue>`. RpcPromise → `.wrap`: result String → as-is; non-null non-string → `repr(1, true)`; null → `""`. LuaValue → `toString(value)`.
  3. no result → `strf("No such command {}", command)` (cpp:1078).
- `adminCheck(connectionId, description)` cpp:1081-1094: `ServerConnectionId` → ok (`{}`); `!configuration()->get("allowAdminCommands").toBool()` → `"Admin commands disabled on this server."`; if `!allowAdminCommandsFromAnyone` and `!m_universe->isAdmin(connectionId)` → `strf("Insufficient privileges to {}.", commandDescription)`. Otherwise ok.
- `localCheck(connectionId, description)` cpp:1096-1104: server → ok; `!m_universe->isLocal(connectionId)` → `strf("The {} command can only be used locally.", commandDescription)`.
- `playerCidFromCommand(player, universe)` cpp:980-1002: prefix `@` → `findNick(rest)`; prefix `$$` → `clientForUuid(Uuid(rest))` (UuidException swallowed, falls through); prefix `$` → `maybeLexicalCast<ConnectionId>(rest).value(ServerConnectionId)`; if `isConnectedClient(cid)` → cid; fallback `universe->findNick(player)`. Prefixes are checked `@` first, then `$$` before `$` (cpp:988-996).

### 1.2 Dispatch table `s_commandMap` (cpp:1004-1057) — case-insensitive registration
| Command | Member | cpp line | Admin? (adminCheck description) |
|---|---|---|---|
| admin | admin | 106 | conditional (see 1.3) |
| serverdebug | serverDebug | 141 | "debug server" |
| timewarp | timewarp | 239 | "do the time warp again" |
| timescale | timescale | 261 | "mess with time" |
| tickrate | tickrate | 275 | "change the tick rate" |
| settileprotection | setTileProtection | 289 | "modify world properties" |
| setdungeonid | setDungeonId | 330 | "set dungeon id" |
| setspawnpoint | setPlayerStart | 352 | "modify world properties" |
| spawnitem | spawnItem | 363 | "spawn items" |
| spawntreasure | spawnTreasure | 412 | "spawn items" |
| spawnmonster | spawnMonster | 450 | "spawn monsters" |
| spawnnpc | spawnNpc | 482 | "spawn NPCs" |
| spawnstagehand | spawnStagehand | 547 | "spawn stagehands" |
| clearstagehand | clearStagehand | 573 | "remove stagehands" |
| spawnvehicle | spawnVehicle | 517 | "spawn vehicles" |
| spawnliquid | spawnLiquid | 589 | "spawn liquid" |
| pvp | pvp | 154 | no check |
| serverwhoami | whoami | 171 | no check |
| kick | kick | 623 | "kick a user" |
| ban | ban | 648 | "ban a user" |
| unbanip | unbanIp | 696 | "unban a user" |
| unbanuuid | unbanUuid | 713 | "unban a user" |
| list | list | 730 | "list clients" |
| help | help | 59 | no check (calls adminCheck only to decide whether to append admin/debug lists) |
| warp | warp | 177 | "do the space warp again" |
| warprandom | warpRandom | 190 | "warp to random world" |
| whereami, whereis | clientCoordinate | 743 | "find other players" (see code) |
| serverreload | serverReload | 765 | "trigger root reload" |
| eval | eval | 775 | localCheck + adminCheck "execute server script" |
| entityeval | entityEval | 785 | localCheck + adminCheck "execute server entity script" |
| enablespawning | enableSpawning | 819 | "enable world spawning" |
| disablespawning | disableSpawning | 828 | "disable world spawning" |
| placedungeon | placeDungeon | 837 | "place dungeons" |
| setuniverseflag | setUniverseFlag | 858 | "set universe flags" |
| resetuniverseflags | resetUniverseFlags | 869 | "reset universe flags" |
| addbiomeregion | addBiomeRegion | 877 | "add biome regions" |
| expandbiomeregion | expandBiomeRegion | 898 | "expand biome regions" |
| updateplanettype | updatePlanetType | 914 | "update planet type" |
| setweather | setWeather | 929 | "set weather" |
| setenvironmentbiome | setEnvironmentBiome | 968 | "update layer environment biome" |

41 registered names (40 handlers; `whereami`/`whereis` share one).

### 1.3 Per-command behaviour and verbatim texts
All argument lists are tokenized with `m_parser.tokenizeToStringList` (ShellParser, already modelled in Blood as `shp_tokenize`, E149 — note trailing-space empty-token quirk).

- **help** (59-104): args[0] looked up in `basicCommands`, `openSbCommands`, `adminCommands`, `debugCommands`, `openSbDebugCommands` (first hit returns its text). Otherwise builds list: `basicHelpText` formatted with sorted keys `"/" + join(", /")`, `+"\n"+` `openSbHelpText`, and only if `adminCheck(connectionId, "")` is empty (admin/server) appends `adminHelpText`, `debugHelpText`, `openSbDebugHelpText`; finally `+"\n"+` `basicCommands.getString("help")`. Formatting uses `strf(fmt.utf8Ptr(), ...)`. Values from `/help.config`; only the opensb patch is in tree: `basicCommands.admin` usage text, `openSbCommands` = swap, respawninworld, `openSbDebugCommands` = run (help.config.patch).
- **admin** (106-139): with args: `adminCheck(connectionId, "make user admin")` → error text; target = `playerCidFromCommand(args[0])` else `strf("No user with specifier {} found.", args[0])`. Without args: if `!canBecomeAdmin(connectionId) && !isAdmin(connectionId)` → `"Insufficient privileges to make self admin."`. `targetClientId == ServerConnectionId` → `"Invalid client state"`. `!configuration()->get("allowAdminCommands").toBool()` → `"Admin commands disabled on this server."`. Toggles `setAdmin(target, !wasAdmin)`; text: `strf("Admin privileges now given to {}", clientNick)` / `strf("Admin privileges taken away from {}", clientNick)`.
- **serverDebug** (141-152): adminCheck; `isLocal` → `"Server is local, server debug already active"`; `clientConnectionVersion(connectionId) < 17` → `"Client is not new enough to debug server"`; toggles → `strf("Server debug {}", enabled ? "enabled" : "disabled")`.
- **pvp** (154-169): toggles; when becoming PVP: `adminBroadcast(strf("Player {} is now PVP", nick))`; when leaving: `"Player {} is a big wimp and is no longer PVP"`; returns `"PVP active"` / `"PVP inactive"`.
- **whoami** (171-175): `strf("Server: You are {}. You are {}an Admin", nick, isAdmin ? "" : "not ")`.
- **warp** (177-188): adminCheck; `parseWarpAction(argumentString)` → `clientWarpPlayer`; success `"Lets do the space warp again"`; StarException → `strf("Could not parse the argument {} as a warp target", argumentString)`.
- **warpRandom** (190-237): adminCheck; scans random regions (starts size {2,2}, doubles on failure, `size.magnitude() > 1024` → `"could not find a matching world"`); typeName matches `visitableParameters()->typeName`; success `strf("warping to {}", *target)`.
- **timewarp** (239-259): adminCheck; empty args → `"Not enough arguments to /timewarp"`; `time == 0.0` → `"You suck at time travel."`; `time < 0.0` without second token `"please"` → `"Great Scott! We can't go back in time!"`; adjusts clock; `time > 0.0` → `"It's just a jump to the left..."` else `"And then a step to the right..."`; BadLexicalCast → `strf("Could not parse the argument {} as a time adjustment", arguments[0])`.
- **timescale** (261-273): adminCheck; empty → `strf("Current timescale is {:6.6f}x", GlobalTimescale)`; else clamp 0.001..32.0, `setTimescale`; `strf("Set timescale to {:6.6f}x", timescale)` (uncaught BadLexicalCast → Deferred/throws upstream).
- **tickrate** (275-287): adminCheck; empty → `strf("Current tick rate is {:4.2f}Hz", 1.0f / ServerGlobalTimestep)`; clamp 5..500 → `strf("Set tick rate to {:4.2f}Hz", tickRate)`.
- **setTileProtection** (289-328): adminCheck; `arguments.size() < 2` → `"Not enough arguments to /settileprotection. Use /settileprotection <dungeonId> <protected>"`; last arg parsed via `Json::parse(...).toBool()`; earlier args are `a..b` ranges of DungeonId; executes on client world; not executed → `"Invalid client state"`; output `strf("{} {} dungeon IDs", "Protected"/"Unprotected", changed)` plus if `changed < dungeonIds.size()` `strf("{} ({} unchanged)", output, dungeonIds.size() - changed)`; BadLexicalCast → `strf("Could not parse /settileprotection parameters. Use /settileprotection <dungeonId...> <protected>", argumentString)` (note: passes argumentString into a format with no placeholder).
- **setDungeonId** (330-349): adminCheck; `size() < 1` → `"Not enough arguments to /setdungeonid. Use /setdungeonid <dungeonId>"`; `executeForClient` on `RectI::withSize(Vec2I(player->aimPosition()), Vec2I(1,1))`; returns `""` or `"Failed to set dungeon id."`; BadLexicalCast → `strf("Could not parse /setdungeonid parameters. Use /setdungeonid <dungeonId>!", argumentString)`.
- **setPlayerStart** (352-361): adminCheck; `setPlayerStart(player->position() + player->feetOffset())`; returns `""`.
- **spawnItem** (363-410): adminCheck; empty → `"Not enough arguments to /spawnitem"`; args: kind, amount(uint64, default 1), parameters(Json, default {}), level(float), seed(uint64); creates randomized ItemDrop at aimPosition. Errors: JsonParsingException → `"Could not parse item parameters"`; ItemException/BadLexicalCast/StarException → `strf("Could not load item '{}'", arguments.at(0))`; !done → `"Invalid client state"`.
- **spawnTreasure** (412-448): same shape; empty → `"Not enough arguments to /spawntreasure"`; pool, level default 1; messages same as spawnItem.
- **spawnMonster** (450-480): adminCheck; args type, level=1, parameters object; `randomMonster`; any StarException → `strf("Could not spawn Monster of type '{}'", argumentString)`; `"Invalid client state"`.
- **spawnNpc** (482-515): adminCheck; `size() < 2` → `"You must specify a species and NPC type to spawn."`; species, type, level=1, seed=randu64, overrides; StarException → `strf("Could not spawn NPC of species '{}'", argumentString)`.
- **spawnVehicle** (517-545): adminCheck; name, parameters; StarException → `strf("Could not spawn vehicle")` (no placeholder, no argument; literal).
- **spawnStagehand** (547-571): adminCheck; type, parameters; error → `strf("Could not spawn Stagehand of type '{}'", argumentString)`.
- **clearStagehand** (573-587): adminCheck; query rect `RectF::withCenter(aim, {2,2})`; removes Stagehands; `strf("Removed {} stagehands", removed)` or `"Invalid client state"`.
- **spawnLiquid** (589-621): adminCheck; unknown name → `strf("No such liquid {}", arguments.at(0))`; quantity default 1.0, unparsable → `strf("Could not parse quantity value '{}'", arguments.at(1))`; StarException (incl. missing arg) → `"Could not spawn liquid."`.
- **kick** (623-646): adminCheck; empty → `"No player specified"`; unknown → `strf("No user with specifier {} found.", arguments[0])`; 1 arg → reason = target's current nick (637-638); `disconnectClient(*toKick, arguments[1])`; `strf("Successfully kicked user with specifier {}. ConnectionId: {}. Reason given: {}", arguments[0], toKick, arguments[1])`.
- **ban** (648-694): adminCheck; empty → `"No player specified"`; unknown → same "No user..." text; reason: default `clientNick` when `size()<2` else `arguments[1]` (initial `arguments[0]` assignment is overwritten in both branches); type default `{true,true}`; args[2] `ip`→{true,false}, `uuid`→{false,true}, `both`→{true,true}, else `strf("Invalid argument {} passed as ban type to /ban.  Options are ip, uuid, or both.", arguments[2])` (two spaces after period, verbatim); args[3] (only if `size()==4`) ban time int, BadLexicalCast → `strf("Invalid argument {} passed as ban time to /ban.", arguments[3])`; `banUser(*toKick, reason, type, banTime)`; success text identical to kick's "Successfully kicked user..." with `reason`.
- **unbanIp** / **unbanUuid** (696-728): adminCheck; empty → `"No IP specified"` / `"No UUID specified"`; success → `strf("Successfully removed IP {} from ban list", arguments[0])` / `strf("Successfully removed UUID {} from ban list", arguments[0])`; failure → `strf("'{}' is not a valid IP or was not found in the bans list", arguments[0])` / `strf("'{}' is not a valid UUID or was not found in the bans list", arguments[0])`.
- **list** (730-741): adminCheck; one line per `clientIds()`: `strf("${} : {} : $${}", cid, clientNick(cid), uuidForClient(cid)->hex())`, joined by `"\n"`.
- **clientCoordinate** (743-763, whereami/whereis): target=self, label `"Your"`; if `!adminCheck(connectionId, "find other players")` (i.e. NOT admin) and has arg: resolve `playerCidFromCommand`, unknown → `strf("No user with specifier {} found.", arguments[0])`, else label `strf("Client {}'s", arguments[0])`; if target nonzero → `strf("{} current location is {}", targetLabel, worldId)` else `""`. (Quirk: for an admin the argument is ignored; for connection id 0 the branch is skipped because `if (targetClientId)` is false.)
- **serverReload** (765-773): adminCheck; `root.reload(); root.fullyLoad();` → `""`.
- **eval** (775-783): localCheck then adminCheck ("execute server script"); returns `toString(m_scriptComponent.context()->eval(lua))` — Lua errors propagate as exceptions (Deferred exact handling).
- **entityEval** (785-817): localCheck + adminCheck; nearest `ScriptedEntity` within `RectF::withCenter(aim, {2,2})`; none → `"Could not find scripted entity at cursor"`; evalScript null → `"Error evaluating script in entity context, check log"`; !done → `"failed to do entity eval"`.
- **enableSpawning / disableSpawning** (819-835): adminCheck; success `"enabled monster spawning"` / `"disabled monster spawning"`; fail `"enabling monster spawning failed"` / `"disabling monster spawning failed"`.
- **placeDungeon** (837-856): adminCheck; `arguments.at(0)` name (missing → out_of_range exception, Deferred throw); optional `x,y` (split ",", 1); !done → `"Unable to place dungeon " + dungeonName`.
- **setUniverseFlag** (858-867): adminCheck; `setFlag(flag)`; `"set universe flag " + flag`.
- **resetUniverseFlags** (869-875): adminCheck; `"universe flags reset!"`.
- **addBiomeRegion** (877-896): adminCheck; biomeName, width(int), subBlockSelector default `"largeClumps"`; done → `strf("added region of biome {} with width {}", biomeName, width)` else `"failed to add biome region"`.
- **expandBiomeRegion** (898-912): adminCheck; newWidth int; `strf("expanded region to width {}", newWidth)` / `"failed to expand biome region"`.
- **updatePlanetType** (914-927): adminCheck; `CelestialCoordinate(arguments.at(0))`, newType, weatherBiome; `strf("set planet at {} to type {} weatherBiome {}", coordinate, newType, weatherBiome)` / `"failed to update planet type"`.
- **setWeather** (929-966): adminCheck; empty args → query current world weather list: `strf("weathers: {}", list.join(", "))` or `"failed to query weather"`; else weatherName, optional `force` and optional coordinate; coordinate null → world `setWeather`; non-null → universe `setWeather`; success: `strf("set weather to {}{}", weatherName, force ? " (forced)" : "")` (local) or `strf("set weather for {} to {}{}", coordinate, weatherName, force ? " (forced)" : "")`; failure `"failed to set weather"`.
- **setEnvironmentBiome** (968-978): adminCheck; done → `"set environment biome for world layer"` / `"failed to set environment biome"`.

### 1.4 Lua-registered (script) commands — CommandProcessor Lua context
- `universe_server.config:commandProcessorScripts` (cpp:41); OpenSB patch appends `/scripts/opensb/servercommands/servercommands.lua` (universe_server.config.patch).
- Script defines `command(commandName, connectionId, args)` returning string/nil (servercommands.lua:106-119), `commands[commandName:lower()]`; errors caught with `pcall` → `"command error: " .. ret` and `sb.logError("Error in OpenStarbound server command /%s: %s", commandName, ret)`. Permission `"admin"` wraps with `CommandProcessor.adminCheck(connectionId, description-first-letter-lowered)` (servercommands.lua:17-35); `"tell"` passes `universe.isAdmin(connectionId), connectionId, ...`; `"user"` plain. Hidden commands omitted from help text. Commands visible in the first 120 lines read: `openhelp` (permission "tell"), `packetTest` (hidden, admin). Tail of the file was not read → Deferred (re-read if the full command list is needed).
- Base-game server commands (anything registered in base `commandProcessorScripts`) are not in this tree → Deferred.

### 1.5 Callers
- Chat: `UniverseServer` ctor sets `m_chatProcessor->setCommandHandler(bind(&CommandProcessor::userCommand, m_commandProcessor.get(), _1, _2, _3))` (StarUniverseServer.cpp:98-100).
- RCON: `ServerRconClient::handleCommand` (server/StarServerRconClient.cpp:32-46): `echo` → returns remainder; `broadcast`/`say` → `adminBroadcast(commandLine)`, `"OK: said {}"`; `stop` → `"OK: shutting down"`; else `m_universe->adminCommand(strf("{} {}", command, commandLine))`. Note `commandLine` after `extract()` is the remainder; it is passed both as command's argument string and as part of the text.
- `UniverseServer::adminCommand(text)` (StarUniverseServer.cpp:287-290): `command = text.extract(); return m_commandProcessor->adminCommand(command, text);`.
- Other hooks on UniverseServer: `clientNick` → `m_chatProcessor->connectionNick` (250); `findNick` → `m_chatProcessor->findNick` (254); `adminBroadcast` (280), `adminWhisper` (284).

---

## 2. ChatProcessor: integration seams

### 2.1 Already covered by E200 / E95 (do NOT duplicate)
- `ChatProcessor` core (connect/disconnect clients, nicks, channels, broadcast/message/whisper/admin*, pending pull, command handler, promises, `updatePromises`) — model `ChatProc` + `chatcp_*` functions in `main.blood` (block `// ----- E200/M04b3: ChatProcessor model ...` at 53345, tests 53885+), wiki `wiki/m04b3-chatprocessor.md`. Verified here against `StarChatProcessor.cpp` (all 292 lines read): every method matches the wiki table.
- Chat wire types and packets: `MsgCtx {mode, channel}`, `ChatRecvMsg {ctx, from_conn, from_nick, portrait, text, data}`, `chatrecv_empty_data`, `msgctx_mode_name/from_name`, `chatrecv_write/read`, `pkt_chat_receive_write/read` — E95 in `main.blood` 28186-28320; mode map Local0 Party1 Broadcast2 Whisper3 CommandResult4 RadioMessage5 World6 (28187, StarChatTypes.cpp:17-24).
- `ServerCommandResult` variant's String/RpcPromise shape exists via E200 rule/promise injection; E149 `shp_tokenize` covers ShellParser.

### 2.2 Server-side wiring (what E224 must add around E200)
- **Construction** (StarUniverseServer.cpp:98-100): `m_commandProcessor = make_shared<CommandProcessor>(this); m_chatProcessor = make_shared<ChatProcessor>(); m_chatProcessor->setCommandHandler(bind(&CommandProcessor::userCommand, ...));`. In a Blood model this is the seam: chat command handler = `chatcp_handler_add`-like bridge to a command processor with a `command` rule table, promise completion deferred (no real RpcPromise).
- **Client connect** (StarUniverseServer.cpp:2297): `m_chatProcessor->connectClient(clientId, clientConnect->playerName)` — called after \`m_clients.add\`; returned nick ignored here.
- **Client disconnect** (StarUniverseServer.cpp:2524-2525): \`if (m_chatProcessor->hasClient(clientId)) m_chatProcessor->disconnectClient(clientId);\` (returned pending messages discarded on this path).
- **Channel membership on world change**: leave old world channel \`printWorldId(currentWorld->worldId())\` (1024, 2502); join new world channel \`printWorldId(warpToWorld.world)\` (1040); team channel: leave all channels that are neither current world nor \`team.value().hex()\`, join team channel if missing (793-800). Commented-out join at 1092 (subworld). Channel names = worldId strings (\`printWorldId\`) or team UUID hex.
- **Pending → packets** (768 and following): \`auto messages = m_chatProcessor->pullPendingMessages(p.first);\` for each client, non-empty → chat packets sent in the update loop.
- **Incoming chat** (1933-1935): \`ChatSendPacket\` → \`m_pendingChat[clientId].append(make_tuple(text, sendMode, data))\`.
- **processChat** (1288-1348), called each UniverseServer::update (647): for each pending \`(clientId, [(text, sendMode, data)])\`:
  - if client context missing → skipped (\`m_clients.get(p.first)\` optional checked).
  - Lua hook: for each script context \`sc.second->invoke<Json>("chatMessage", clientId, message, ChatSendModeNames.getRight(sendMode), data)\`. Truthy return is an override object: \`{discard: bool}\` → drop message entirely (break); else optional keys \`message\` (replace text), \`sendMode\` (replace mode via \`ChatSendModeNames.getLeft\`), \`data\` (replace data object).
  - log: \`if (clientContext->remoteAddress()) Logger::info("Chat: <{}> {}", playerName, message);\`
  - routing: \`Broadcast\` → \`m_chatProcessor->broadcast(clientId, message, data)\`; \`Party\` with valid team → \`m_chatProcessor->message(clientId, Mode::Party, team.value().hex(), message, data)\`; everything else (incl. Party without team) → \`message(clientId, Mode::Local, printWorldId(clientContext->playerWorldId()), message, data)\`.
  - after the loop: \`m_chatProcessor->updatePromises()\` (1347), once per processChat call regardless of pending chats.

### 2.3 Client-side wiring (what E224 must add)
- \`UniverseClient::sendChat(text, sendMode, speak, data)\` (StarUniverseClient.cpp:634-641): if \`speak.value(!text.beginsWith("/"))\` → \`m_mainPlayer->addChatMessage(text)\` (local echo of the spoken line; default true for normal text, false for \`/\` commands); packet \`ChatSendPacket(text, sendMode)\` (+ \`data\` if provided) pushed to connection.
- \`UniverseClient::pullChatMessages()\` (643-645): returns and clears \`m_pendingMessages\`.
- Packet receive (1001-1002): \`ChatReceivePacket\` → \`m_pendingMessages.append(receivedMessage)\`.
- Local CommandResult echo: UniverseClient.cpp:408 \`m_pendingMessages.emplaceAppend(MessageContext::CommandResult, 0, "", printout)\` (context around 395-408 not fully read → Deferred exact trigger; text is a printout string computed in UniverseClient::update).
- Server → client UniverseMessage flow uses \`receiveMessage(message, local=true, args)\` in update (378-388) and packet \`UniverseMessage\` (1105-1113); unhandled → \`"Message not handled by universe"\` (1113, 386). \`UniverseClient::receiveMessage\` (1198-1205): first script context returning a response wins.
- **Client chat slash-commands**: OpenSB player script \`assets/opensb/scripts/opensb/player/commands.lua\` registers command handlers as entity messages named \`"/" .. name\` with \`{name = "/" .. name, localOnly = true}\` (commands.lua:9-13), loaded from \`player.lua:2\` (\`modules("/scripts/opensb/player/", {"commands", ...})\`): \`run\` (loadstring src; compile error → \`"^#f00;compile error: " .. result\`; runtime error → \`"^#f00;error: " .. result\`; nil → nil (no response); string → as-is; other → \`sb.printJson\` then \`sb.print\` fallback → \`"^#f00;could not print return value: " .. printed\`), \`headrotation\` (toggles status property \`disableHeadRotation\`, texts \`"Head rotation is now enabled for this character"\` / \`"Head rotation is now disabled for this character"\`). The Lua-side \`message.setHandler\` with \`localOnly\` is implemented outside the scraped C++ → **Deferred** (its routing of names starting with \`/\` into entity message dispatch was not located in source read).
- Chat UI / formatting (frontend chat window, color tags like \`^#f00;\`, \`^reset;\`, \`^cyan;\`) — not read → Deferred.
- Filtering: only filtering found in source is the server-side Lua \`chatMessage\` override (\`discard\`) and the \`//\` escape in ChatProcessor::handleCommand (E200). No word filter/profanity logic in files read.

### 2.4 Seam summary (E200 → E224)
| E200 piece | E224 addition |
|---|---|
| \`ChatProc\` state + \`chatcp_* (p, acc, err)\` | orchestration layer: \`ServerChat\`/tick: pending queue → Lua chatMessage filter hook → route by sendMode → pull → packets |
| \`chatcp_handler_add\` rule table | CommandProcessor rule table: command names (case-insensitive for built-ins!), adminCheck gate, outputs as strings |
| \`chatcp_promise_complete\` injected | CommandProcessor RpcPromise Lua path → deferred (mapped to "no response" or scripted completion) |
| \`chatcp_handle_command\` (\`/nick\`, \`/w\`, handler, \`No such command\`) | unchanged; note built-in commands are matched case-insensitively in CommandProcessor while \`/nick\`, \`/w\` are case-sensitive in ChatProcessor |

---

## 3. Quests

### 3.1 QuestState (StarQuests.hpp:24-35)
\`New\` (set up, not offered / offer declined), \`Offer\` (waiting accept/decline), \`Active\` (accepted, in progress), \`Complete\` (finished successfully), \`Failed\` (unsuccessful or abandoned). Serialized names via \`QuestStateNames\`: \`"New"\`, \`"Offer"\`, \`"Active"\`, \`"Complete"\`, \`"Failed"\` (StarQuests.cpp:29-35; unknown name in diskLoad → EnumMap lookup throw, Deferred exact text).

### 3.2 QuestDescriptor types (StarQuestDescriptor.cpp)
- **Param detail types** (\`questParamDetailFromJson\`, 39-78), selected by JSON \`"type"\`:
  - \`"item"\`: \`item\` → \`ItemDescriptor(json.get("item"))\` → \`QuestItem{name, parameters}\` (count dropped).
  - \`"itemTag"\`: \`tag\` → \`QuestItemTag\`.
  - \`"itemList"\`: \`items\` array of ItemDescriptor → \`QuestItemList\`.
  - \`"entity"\`: opt \`uniqueId\`, opt \`species\`, opt \`gender\` (via \`GenderNames.getLeft\`) → \`QuestEntity\`.
  - \`"location"\`: opt \`uniqueId\`, \`region\` rect → \`QuestLocation\`.
  - \`"monsterType"\`: \`typeName\`, opt \`parameters\` object → \`QuestMonsterType\`.
  - \`"npcType"\`: \`species\`, \`typeName\`, opt \`parameters\`, opt \`seed\` (uint) → \`QuestNpcType\`.
  - \`"coordinate"\`: \`coordinate\` → \`QuestCoordinate{CelestialCoordinate}\`.
  - \`"json"\`: the raw Json itself.
  - \`"noDetail"\`: empty variant.
  - else throws \`StarException::format("Invalid QuestParam type {}", type)\` (78).
- **QuestParam** (80-99): common optional fields \`name\` (optString), \`portrait\` (opt Json), \`indicator\` (optString). \`toJson\` = detail json set(\`name\`, \`portrait\`, \`indicator\`) with \`jsonFromMaybe\` (null when absent) (147-152); \`diskStore\` same but item/itemList use \`diskStore()\` forms (157-172). Disk load (81-99): \`item\` → \`ItemDescriptor::loadStore\`, \`itemList\` → \`loadStore\` items, others same as fromJson. \`QuestItem::descriptor()\` = \`ItemDescriptor(itemName, 1, parameters)\` (17-19). Equality = all fields.
- **QuestDescriptor** (196-205 fromJson): String input → \`{questId = s, templateId = s, parameters = {}, seed = Random::randu64()}\`; object → \`questId\`, \`templateId\`, \`parameters\` (object → map of QuestParam), \`seed\` (\`getUInt("seed", random)\`). \`toJson\` {questId, templateId, parameters, seed} (227-230). \`diskLoad\`/diskStore go through versioning database with "QuestDescriptor" (207-225); disk params: item/itemList use diskStore (81-99).
- **QuestArcDescriptor** (256-265 fromJson): object containing \`"quests"\` → \`{quests: [QuestDescriptor...], stagehandUniqueId: optString}\`; otherwise the whole json is a single \`QuestDescriptor\` wrapped in a one-element arc with empty stagehandUniqueId. toJson/diskStore as object; \`diskLoad\` via versioning "QuestArcDescriptor" (267-284).
- **questParamText(param)** (289-314): if \`name\` set → that; \`QuestItem\` → \`itemDatabase->itemShared(descriptor)->friendlyName()\`; \`QuestItemList\` → each \`strf("{} {}", count, friendlyName)\` joined \`", "\`; else \`""\`. \`questParamTags(params)\` = mapValues(questParamText).
- DataStream operator<< / >> for all types (332-364, field order as declared).
- **Deferred**: \`GenderNames\`, \`ItemDescriptor::toJson/diskStore\`, \`versioningDatabase\` (loadVersionedJson / makeCurrentVersionedJson) — existing Blood models or Deferred per their own tasks; I did not re-read them here.

### 3.3 QuestTemplate + QuestTemplateDatabase (StarQuestTemplateDatabase.cpp)
- Template fields and defaults (ctor 10-56): \`templateId\` = config.getString("id") (required); \`title\`/ \`text\`/\`completionText\`/\`failureText\` default \`""\`; \`parameters\` object (default {}) → \`parameterTypes[name] = entry.type\` (required per entry), \`parameterExamples[name] = entry.example\` if present; \`moneyRange\` = jsonToVec2U(get("moneyRange", [0,0])); \`rewards\` = array of arrays of ItemDescriptor (default []); \`rewardParameters\` = array of strings (default []); \`completionCinema\` = optString; \`canBeAbandoned\` default **true**; \`ephemeral\` default **false**; \`showInLog\` default **true**; \`showAcceptDialog\` default **true**; \`showCompleteDialog\` default **true**; \`showFailDialog\` default **true**; \`mainQuest\` default **false**; \`hideCrossServer\` default **false**; \`questGiverIndicator\` default \`"questgiver"\`; \`questReceiverIndicator\` default \`"questreceiver"\`; \`prerequisiteQuests\` = get("prerequisites", []) as string list; \`requiredShipLevel\` = optUInt; \`requiredItems\` = array of ItemDescriptor (default []); \`updateDelta\` = getUInt("updateDelta", 10); \`script\` = optString; \`scriptConfig\` = getObject("scriptConfig", {}); optional \`guiConfigs\` → \`newQuest\`, \`questComplete\`, \`questFailed\` optStrings.
- Database ctor (58-68): \`assets->scanExtension("questtemplate")\` → \`queueJsons\` → \`QuestTemplate(assets->json(path))\`; duplicate id → throws \`StarException(strf("Duplicate quest template '{}'", templateId))\`.
- \`allQuestTemplateIds()\` = map keys; \`questTemplate(id)\` missing → \`Logger::error("No quest template found for id '{}'", id)\` and returns null ptr (70-77). Callers treat null as "not found" (\`canStart\` false, \`readQuests\` drops, \`createPreviewQuest\` null).
- Quest JSON template files themselves are not in this tree → Deferred for example values.

### 3.4 Quest construction (StarQuests.cpp)
- **Quest(arc, arcPos, player)** (37-94):
  - \`m_trackedIndicator\`/\`m_untrackedIndicator\` from \`/quests/quests.config:trackedCustomIndicator\`:\`untrackedCustomIndicator\` (toString);
  - \`m_money = 0\`, \`m_unread = true\`, \`m_canTurnIn = false\`, \`m_lastUpdatedOn = Time::monotonicMilliseconds()\`;
  - \`m_arc\`, \`m_arcPos\`; template = DB lookup by \`templateId()\`; \`m_parameters = questDescriptor().parameters\`;
  - \`m_displayParameters\` copied from template (ephemeral, showInLog, showAcceptDialog, showCompleteDialog, showFailDialog, mainQuest, hideCrossServer);
  - \`setEntityParameter("player", player)\` (creates QuestEntity{uniqueId, species, gender} + name/portrait for PortraitEntity/Npc/Player; 712-732);
  - \`m_money = Random::randUInt(moneyRange[0], moneyRange[1])\`; \`m_rewards = Random::randValueFrom(rewards, {}).transformed(itemDatabase->item)\`;
  - for each \`rewardParameters\` name: missing in params → skip; \`QuestItem\` → addReward(descriptor); \`QuestItemList\` → addReward each; other → throws \`StarException::format("Quest parameter {} cannot be used as a reward parameter", rewardParamName)\`;
  - title/text/completionText/failureText from template; \`m_state = New\`; \`m_showDialog = false\`; \`m_player = m_world = nullptr\`; \`m_inited = false\`.
- **Quest(Json spec)** (96-151): \`loadVersionedJson(spec, "Quest")\`; state from \`"state"\`; arc diskLoad; \`arcPos\`; parameters diskLoad; opt \`worldId\` (parseWorldId), opt \`location\` {system, location}, opt \`serverUuid\` (Uuid), \`money\`; rewards from itemDatabase->diskLoad; \`lastUpdatedOn\`; \`unread\` default true; \`canTurnIn\` default false; \`indicators\` set default []; \`scriptStorage\` default {}; display flags from template; title/text/completion/failure: disk value default template; \`portraits\` (array→Drawable), \`portraitTitles\`; \`showDialog\` default false; ptrs null, inited false.
- **diskStore()** (153-191): versioned "Quest" object with keys: state, arc (diskStore), arcPos, parameters (diskStore), money, worldId (maybe string), location (maybe {system, location}), serverUuid (maybe hex), rewards (itemDatabase->diskStore), lastUpdatedOn, unread, canTurnIn, indicators (sorted set json), scriptStorage, title, text, completionText, failureText, portraits, portraitTitles, showDialog.
- **Runtime-only fields not persisted**: m_objectiveList, m_progress, m_compassDirection, m_canTurnIn is persisted, m_trackedIndicator etc. not persisted.

### 3.5 Quest operations / state machine (StarQuests.cpp)
- \`init(player, world, client)\` (197-204): store ptrs; \`initScript()\` only if state Offer or Active.
- \`uninit()\` (206-212): if inited → uninitScript(); clears player, world (client kept).
- \`receiveMessage(msg, localMessage, args)\` (214-219): not inited → none; else script handleMessage. \`callScript(func, args)\` (221-225): not inited → none. \`update(dt)\` (227-231): not inited → return; \`m_scriptComponent.update(m_scriptComponent.updateDt(dt))\`.
- \`offer()\` (233-243): \`starAssert(m_player && m_world)\`; if \`!showAcceptDialog()\` → \`start()\` immediately (stays Active, no Offer state); else \`setState(Offer)\`, \`initScript()\`, invoke \`questOffer\`.
- \`declineOffer()\` (245-249): \`setState(New)\`, invoke \`questDecline\`, uninitScript. \`cancelOffer()\` (251-255): \`setState(New)\`, invoke \`questCancel\`, uninitScript. (No guards on current state.)
- \`start()\` (257-266): \`setState(Active)\`, initScript; if \`mainQuest()\` or no tracked quest → \`setAsTracked(questId())\`; invoke \`questStart\`.
- \`complete(followupIndex = {})\` (268-297): \`setState(Complete)\`; \`m_showDialog = showCompleteDialog()\`; invoke \`questComplete\`; uninitScript; give each reward \`item->clone()\` via \`player->giveItem\`; \`inventory()->addCurrency("money", money())\`; follow-ups: \`trackNewQuest = questManager()->isTracked(questId())\`; \`nextArcPos = followupIndex.value(arcPos + 1)\`; if \`nextArcPos < arc.quests.size()\` → new Quest(arc, nextArcPos, player), copies worldId/location/serverUuid from this quest, \`offer(followUp)\`, and if trackNewQuest → \`setAsTracked(followUp->questId())\`; else if trackNewQuest → track first main quest (\`getFirstMainQuest()\`) or clear tracking (\`setAsTracked({})\`).
- \`fail()\` (299-304): \`setState(Failed)\`; \`m_showDialog = showFailDialog()\`; invoke \`("questFail", false)\`; uninitScript.
- \`abandon()\` (306-311): \`setState(Failed)\`; \`m_showDialog = false\`; invoke \`("questFail", true)\`; uninitScript. (No \`canBeAbandoned()\` check here; caller/UI responsibility.)
- \`interactWithEntity(entityId)\` (313-316): invoke \`questInteract\` with entity; returns \`result && *result\`.
- \`setState(state)\` (565-568): sets state and \`m_lastUpdatedOn = Time::monotonicMilliseconds()\` (every transition, incl. New).
- Getters/setters 318-563: \`questId() = questDescriptor().questId\`, \`templateId() = questDescriptor().templateId\`; \`parameters()\`, \`state()\`, \`showDialog()\`, \`setDialogShown()\` (sets false), \`setParameter\` (unsafe \`m_parameters[paramName] = ...\`), \`portrait\`/\`portraitTitle\` (maybe), \`questDescriptor() = m_arc.quests[m_arcPos]\`, \`questArcDescriptor()\`, \`questArcPosition()\`, worldId/location/serverUuid get/set, title/text/completionText/failureText, money, rewards, lastUpdatedOn, unread, markAsRead (unread=false), canTurnIn, questGiverIndicator/questReceiverIndicator (from template), customIndicator (461-503), objectiveList/progress/compassDirection get/set, completionCinema (template), canBeAbandoned (template), ephemeral/showInLog/showAcceptDialog/showCompleteDialog/showFailDialog/mainQuest/hideCrossServer (from displayParameters).
- \`customIndicator(entity)\` (461-503): not inited → none; iterates \`m_indicators\` (sorted StringSet); param = parameters().get(indicator): QuestEntity with uniqueId == entity->uniqueId(); QuestItem/QuestItemList via hasItemIndicator (ItemDrop matches with \`matches(desc, true)\`, Object by name when \`hasObjectItem\`); QuestItemTag on ItemDrop \`itemTags().contains\`; QuestMonsterType on Monster \`typeName()\` with team Enemy or Passive; returns \`param.indicator.value(defaultCustomIndicator())\`. Others ignored.
- \`defaultCustomIndicator()\` (743-745): tracked indicator if \`questManager()->isCurrent(questId())\` else untracked indicator.
- Script callbacks (\`makeQuestCallbacks\`, 605-710): \`context\`, \`state\` (name), \`complete\`(Maybe<size_t> followup), \`fail\`, \`abandon\`, \`decline\`, \`cancel\`, \`setCanTurnIn\`(bool), \`questId\`, \`templateId\`, \`seed\`, \`questDescriptor\`(json), \`questArcDescriptor\`(json), \`questArcPosition\`, \`worldId\`(maybe), \`setWorldId\`(Maybe<String>), \`serverUuid\`(maybe hex), \`setServerUuid\`(String), \`isCurrent\`(bool), \`location\`(json/null), \`setLocation\`(Json), \`parameters\`(json), \`setParameter\`(name, json→QuestParam::fromJson), \`setIndicators\`(StringList), \`setObjectiveList\`(Maybe<JsonArray>), \`setProgress\`(Maybe<float>), \`setCompassDirection\`(Maybe<float>), \`setTitle\`, \`setText\`, \`setCompletionText\`, \`setFailureText\`, \`setPortrait\`(name, Maybe<JsonArray>), \`setPortraitTitle\`(name, Maybe<String>), \`addReward\`(Json→ItemDescriptor). \`initScript\` (570-592) also adds callbacks \`celestial\` (client), \`player\`, \`config\` (scriptConfig query), \`status\`, actor movement; script from template \`script\` or empty; updateDelta from template. \`uninitScript\` (594-603) removes all.
- \`addReward(descriptor)\` (734-741): name "money" → \`m_money += count\`; else \`itemDatabase->item(reward)\` appended.
- \`createPreviewQuest(templateId, position, questGiverSpecies, player)\` (747-781): unknown template → null; builds params from \`parameterExamples\` with \`type\` and player's full portrait; \`QuestDescriptor{"preview", templateId, params, random seed}\`; \`position\` case-insensitively "next"/"last"/"first" → 3 copies with arcPos 1/2/0, otherwise 1 copy pos 0; sets \`questGiver\` param {QuestEntity{{}, species, {}}, {"Quest Giver"}, portrait, {}}.

### 3.6 QuestManager (StarQuestManager.cpp)
- ctor (11-15): \`m_player\`, \`m_world = nullptr\`, \`m_trackOnWorldQuests = false\`. Note \`m_client\` and \`m_onWorldQuestId\` are uninitialized at ctor (set later / Maybe default) — \`setUniverseClient\` (70-72).
- \`readQuests(json)\` (25-46): for each key in json: \`loadVersionedJson(VersionedJson::fromJson(value), "Quest")\` → \`QuestArcDescriptor::diskLoad(diskStore.get("arc"))\`; only if EVERY template in arc exists (\`validateArc\`) → \`result[key] = make_shared<Quest>(value)\` (original spec passed, re-loads again inside ctor). Invalid versioned json propagates exception (Deferred).
- \`diskLoad(quests)\` (54-57): \`m_quests = readQuests(quests.get("quests", JsonObject{}))\`; \`m_trackedQuestId = quests.optString("currentQuest")\`.
- \`diskStore()\` (59-68): \`{"quests": map of quest->diskStore(), "currentQuest": maybe}\`.
- \`init(world)\` (74-91): for each quest passing \`questValidOnServer\` → \`quest->init(player, world, client)\`; \`m_trackOnWorldQuests = true\`; untrack tracked quest if \`hideCrossServer() && serverUuid set && != player->clientContext()->serverUuid()\`.
- \`uninit()\` (93-96): uninit all quests; \`m_world = nullptr\`.
- \`canStart(arc)\` (98-123): false if arc empty; for each descriptor: template missing → false; if \`m_quests\` has \`questId\` and its state != Failed → false; each prerequisite must be \`hasCompleted\`; each requiredItem must be in \`player->inventory()->hasItem\`; \`requiredShipLevel\` must be <= \`player->shipUpgrades().shipLevel\`; else true.
- \`offer(quest)\` (125-129): \`m_quests[quest->questId()] = quest\`; \`quest->init(player, world, client)\`; \`quest->offer()\`.
- \`quests()\` (map copy); \`serverQuests()\` (135-144) filtered by \`questValidOnServer\`; \`getQuest(id)\` = \`m_quests.get(id)\` (throws if missing, Deferred exact Map text); \`hasQuest\`; \`hasAcceptedQuest\` (154-156) = contains && state != New && state != Offer; \`isActive\` (158-160); \`isCurrent(id)\` (162-164) = \`m_onWorldQuestId.orMaybe(m_trackedQuestId) == id\`; \`isTracked\` (166-168).
- \`setAsTracked(maybe id)\` (170-182): if id && isActive(id): \`m_trackedQuestId = id\`; if \`m_onWorldQuestId\` set → clear it and \`m_trackOnWorldQuests = false\`; else (\`{} or not active\`): \`m_trackedQuestId = {}\`, \`m_trackOnWorldQuests = true\`.
- \`markAsRead(id)\` (184-189): missing → no-op; else quest->markAsRead().
- \`hasCompleted(id)\` (191-196): maybe + state Complete. \`canTurnIn(id)\` (198-203): maybe + state Active && quest->canTurnIn().
- \`getFirstNewQuest\` (205-211): map order, valid-on-server && state Offer. \`getFirstCompletableQuest\` (213-219): valid && Complete && showDialog(). \`getFirstFailableQuest\` (221-227): valid && Failed && showDialog(). \`getFirstMainQuest\` (229-235): valid && Active && mainQuest().
- \`sortQuests\` (237-247): ascending by tuple \`(lastUpdatedOn, templateId)\`.
- \`listActiveQuests/listCompletedQuests/listFailedQuests\` (249-274): \`serverQuests().values()\` filtered by state + showInLog, sorted by sortQuests.
- \`currentQuestId()\` = m_trackedQuestId (276-278). \`currentQuest()\` (280-288): id = onWorld.orMaybe(tracked); if id && isActive → quest if \`showInLog()\` else none. \`trackedQuestId()\` (290-292); \`trackedQuest()\` (294-301): tracked id, isActive, showInLog.
- \`getQuestIndicator(entity)\` (303-353): indicatorType; pos = entity->position() + (0, 2.75); questGiver = as<InteractiveEntity>(entity); if giver: over \`turnInQuests()\`: active quest with \`canTurnIn()\` → \`quest->questReceiverIndicator()\`; else over \`offeredQuests()\`: \`canStart(arc) && arc.quests.size() > 0\` → template(\`quests[0].templateId\`)→\`questGiverIndicator\`; if indicatorType: \`/quests/quests.config:indicators.<type>.image\`, pos = \`questGiver->questIndicatorPosition()\` if giver; else over all m_quests: Active quest with \`customIndicator(entity)\` → that image (pos adjusted if giver); else none. (Template null deref possible in theory if offerable arc got invalid template — canStart already guards.)
- \`interestingObjects()\` (355-363): for every quest \`receiveMessage("interestingObjects", true, {})\`; Json response → \`jsonToStringSet\`.
- \`receiveMessage(message, localMessage, args)\` (365-371): \`starAssert(m_world)\`; iterates all quests, first non-null response wins (\`result.orMaybe(...)\`), keeps iterating.
- \`update(dt)\` (373-420):
  1. \`startInitialQuests()\` — every tick reads \`/quests/quests.config:initialquests.<player->species()>\` array, each \`QuestArcDescriptor::fromJson\`, if \`canStart\` → \`offer(make_shared<Quest>(arc, 0, player))\` (422-430).
  2. if tracked id and not active → clear tracked.
  3. on-world tracking: if \`m_onWorldQuestId\`: active = isActive; if active: quest worldId missing or != player's \`clientContext()->playerWorldId()\` → active=false; if !active clear on-world id. else if \`m_trackOnWorldQuests\`: playerWorldId = \`m_client->clientContext()->playerWorldId()\`; trackedWorld = currentQuest()->worldId() (if any); if no trackedWorld or playerWorldId != trackedWorld → iterate \`listActiveQuests()\`, last quest with worldId == playerWorldId sets \`m_onWorldQuestId\` (note: loop does not break, so the LAST matching in list order wins; list is sorted ascending by lastUpdatedOn/templateId).
  4. expiry: for each entry: state New, or finished (Complete/Failed) && \`ephemeral()\` && \`!showDialog()\` → \`quest->uninit()\` and collect id; then remove collected ids from map.
  5. update: every quest passing \`questValidOnServer\` → \`quest->update(dt)\`.
- \`setMostRecentQuestCurrent()\` (432-436): if any active quests → \`setAsTracked(last->questId())\` (no callers found in files read; Deferred).
- \`questValidOnServer(q)\` (438-440): NOT (\`q->hideCrossServer() && q->serverUuid().isValid() && *serverUuid != player->clientContext()->serverUuid()\`).

### 3.7 Player/UniverseClient integration and Lua/PlayerLog/CollectionDatabase
- Owned by Player: \`m_questManager = make_shared<QuestManager>(this)\` (StarPlayer.cpp:82); disk load \`m_questManager->diskLoad(diskStore.get("quests", JsonObject{}))\` (268); \`setUniverseClient(client)\` (332); \`init(world)\` (363); \`uninit()\` (408); \`diskStore\` emits \`{"quests", m_questManager->diskStore()}\` (2638); accessor \`Player::questManager()\` (2608-2610); \`UniverseClient::questManager()\` = \`m_mainPlayer->questManager()\` (StarUniverseClient.cpp:817-819). UniverseClient has unused-looking member \`m_questManager\` in hpp:181 (declared, not assigned in read ranges → Deferred/note).
- \`Player::receiveMessage\` (819-887): special messages handled directly: \`queueRadioMessage\`, \`warp\`, \`interruptRadioMessage\`, \`playCinematic\`, \`playAltMusic\`, \`stopAltMusic\`, \`recordEvent\` (statistics), \`addCollectable\` (checks \`collectionDatabase()->hasCollectable(collection, collectable)\` then \`addCollectable\`); otherwise chain: tools → statusController → companions → deployment → techController → **questManager** → generic script contexts; first non-null response wins. \`localMessage = fromConnection == world()->connection()\`.
- \`Player::update\` calls \`m_questManager->update(dt)\` (StarPlayer.cpp:927); \`objectScanned\` forwarded to quest manager: \`m_questManager->receiveMessage("objectScanned", true, {*ir.objectName, *ir.entityId})\` (1047); \`m_interestingObjects = m_questManager->interestingObjects()\` (1062).
- Item pickup quests: \`for (auto const& quest : item->pickupQuestTemplates()) if (m_questManager->canStart(quest)) m_questManager->offer(make_shared<Quest>(quest, 0, this));\` (1341-1342); Lua binding \`item.pickupQuestTemplates()\` returns \`QuestArcDescriptor::toJson\` list (StarItemLuaBindings.cpp:37, 242-243).
- \`Player::interactWithEntity(entity)\` (1526-1563): first every \`listActiveQuests()\` → \`quest->interactWithEntity(entityId)\`; if any intercepted → return. Then \`entity->turnInQuests()\`: \`canTurnIn(questId)\` → \`quest->setEntityParameter("questReceiver", entity)\`; \`quest->complete()\` (no followup → next arc pos). If any turned in → return. Then \`entity->offeredQuests()\`: \`canStart(arc)\` → new Quest(arc, 0, this), setWorldId(playerWorldId), setServerUuid(clientContext()->serverUuid()), setEntityParameter("questGiver", entity), offer, return. Else normal world interact request.
- Lua: quest scripts get \`quest\`, \`celestial\`, \`player\`, \`config\`, \`status\` callbacks + actor movement (570-592); quest state is driven from Lua (\`quest.complete/fail/abandon/decline/cancel/setCanTurnIn/...\`). StarQuests.cpp includes PlayerLuaBindings, ConfigLuaBindings, StatusControllerLuaBindings, CelestialLuaBindings — all external → Deferred (existing/other tasks).
- PlayerLog and CollectionDatabase: grep for \`quest\` in \`StarPlayerLog.cpp/.hpp\`, \`StarCollectionDatabase.cpp/.hpp\` → **no matches**; no direct quest coupling. Only indirect: quest scripts can call player callbacks (e.g. collectables via \`addCollectable\` message path above); PlayerLog/CollectionDatabase models (m04b7) are not needed for quests beyond what already exists.

---

## 4. External dependencies (inject vs Defer)

| Dependency | Used by | Handling proposal |
|---|---|---|
| UniverseServer (isAdmin, canBecomeAdmin, setAdmin, clientNick, findNick, clientIds, uuidForClient, clientForUuid, isConnectedClient, isLocal, disconnectClient, banUser, unbanIp, unbanUuid, executeForClient, celestialDatabase, universeClock, universeSettings, updatePlanetType, setWeather, clientWarpPlayer, clientConnectionVersion, serverDebug/setServerDebug, isPvp/setPvp, adminBroadcast) | CommandProcessor | **Inject** as a capability record / command-context callbacks returning \`bool\` executed + optional output; no real world work. |
| Configuration flags \`allowAdminCommands\`, \`allowAdminCommandsFromAnyone\` | adminCheck, admin | **Inject** as two bools in the command context. |
| \`/universe_server.config\`/\`/help.config\`/\`/quests/quests.config\` values | ctor, help, Quest, QuestManager | **Inject** config JSON/texts; defaults Deferred (files absent). |
| LuaRoot / LuaBaseComponent (CommandProcessor "command" hook, Quest script component) | CommandProcessor::handleCommand, Quest::initScript/makeQuestCallbacks | **Inject**: command hook = rule table (command→response text) + deferred promise completion; quest script calls = explicit operations (offer/start/complete/fail/abandon/decline/cancel/interact/message) rather than Lua. Real Lua bridge **Deferred**. |
| RpcPromise<String>/<Json> | ServerCommandResult, ChatProcessor promises, CommandProcessor Lua path | E200 injection pattern (\`chatcp_promise_complete\`); command-level promises **Deferred** (treated as empty response unless completed externally). |
| ShellParser | CommandProcessor tokenization | Reuse Blood E149 \`shp_tokenize\`. |
| ChatProcessor | Server wiring | Reuse E200 \`chatcp_*\`; add orchestration layer. |
| Player (inventory hasItem, shipUpgrades, species(), clientContext()->playerWorldId()/serverUuid(), giveItem, addCurrency, questManager, statusController, movementController) | QuestManager::canStart, Quest::complete, Quest::defaultCustomIndicator, tracking | **Inject** as a player-context record (inventory predicate, ship level, species, worldId, serverUuid, give/money sinks, active/tracked quest callbacks). |
| ItemDatabase / ItemDescriptor | Quest rewards, friendly names, diskStore | Reuse existing ItemDescriptor model if present in main.blood; otherwise inject \`itemFriendlyName(desc)\`, \`itemIsMoney\`, reward-item factory. Check existing \`ItemDescriptor\` model before implementing. |
| Random (\`randu64\`, \`randUInt(range)\`, \`randValueFrom\`) | seeds, money, rewards | **Inject** values; deterministic PRNG choice is the test's job (original uses global Random; exact sequence not reproduced). |
| Time::monotonicMilliseconds | lastUpdatedOn, setState | **Inject** clock value (i64) so sorting is testable. |
| VersioningDatabase (\`loadVersionedJson\`/\`makeCurrentVersionedJson\`) | Quest(Json), diskStore, descriptors diskLoad/diskStore, QuestManager::readQuests | **Deferred** or thin pass-through if main.blood already models VersionedJson (check E-blocks); model can accept/emit already-versioned Json and keep the envelope opaque. |
| Assets (scanExtension("questtemplate"), json paths) | QuestTemplateDatabase, QuestManager::startInitialQuests, getQuestIndicator, Quest ctor indicators | **Inject** template map, initial quest arcs, indicator table, tracked/untracked indicator strings. Files absent → values Deferred. |
| World / WorldClient / WorldServer / UniverseClient / UniverseServer networking | Chat routing, quest entity interaction | Out of scope: **Deferred** (packets \`ChatSendPacket\`/\`ChatReceivePacket\` already E95). Inject "send chat" sink and "pull chat" queue. |
| LuaBindings (player, celestial, config, status, actor movement) | Quest scripts | **Deferred**. |
| CollectionDatabase / PlayerLog | none directly | Not needed. |

---

## 5. Test vectors / scenarios for a future Blood test

All strings verbatim from the source; the model returns \`(state, output, err)\`-style tuples as with E200. Use fake context (admin flag, server conn 0, server-local flag, allowAdminCommands, allowAdminCommandsFromAnyone, connected clients).

**CommandProcessor**
1. Command dispatch: \`handleCommand(1, "HELP", "")\` and \`"help"\` → same handler (case-insensitive lookup). Unknown \`"foo"\` with no Lua script rule → \`"No such command foo"\`. Empty command \`""\` → \`"No such command "\`.
2. adminCheck server bypass: cid 0 + allowAdminCommands=false → command like \`timescale\` proceeds (not blocked).
3. adminCheck non-admin: cid 1 non-admin, allowAdminCommands=true, allowAdminCommandsFromAnyone=false, \`warp x\` → \`"Insufficient privileges to do the space warp again."\`; allowAdminCommands=false → \`"Admin commands disabled on this server."\`.
4. adminCheckFromAnyone=true + non-admin allowed. localCheck: \`eval\` from remote non-local cid → \`"The execute server script command can only be used locally."\`.
5. \`timewarp\`: "" → \`"Not enough arguments to /timewarp"\`; "0" → \`"You suck at time travel."\`; "-1" → \`"Great Scott! We can't go back in time!"\`; "-1 please" → \`"And then a step to the right..."\`; "abc" → \`"Could not parse the argument abc as a time adjustment"\`; "5" → \`"It's just a jump to the left..."\`.
6. \`timescale\` no args with GlobalTimescale=1.0 → \`"Current timescale is 1.000000x"\`; \`"100"\` → clamp 32 → \`"Set timescale to 32.000000x"\`; \`"0"\` → 0.001 → \`"Set timescale to 0.001000x"\`. (Exact float formatting of strf {:6.6f} — verify against build; mark if the Blood formatter differs.)
7. \`tickrate\`: no args at 60Hz → \`"Current tick rate is 60.00Hz"\`; \`"1000"\` → clamp 500 → \`"Set tick rate to 500.00Hz"\`; \`"1"\` → 5 → \`"Set tick rate to 5.00Hz"\`.
8. \`spawnitem\`: "" → \`"Not enough arguments to /spawnitem"\`; item factory throws ItemException → \`"Could not load item 'x'"\`; Json parse failure in params → \`"Could not parse item parameters"\`; client state missing (executeForClient false) → \`"Invalid client state"\`; success → \`""\`.
9. \`spawnnpc\` "a" → \`"You must specify a species and NPC type to spawn."\`; spawn failure → \`"Could not spawn NPC of species a b"\`.
10. \`spawnmonster\` "x" failing → \`"Could not spawn Monster of type x"\`; \`spawnstagehand\` → \`"Could not spawn Stagehand of type x"\`; \`spawnvehicle\` failing → \`"Could not spawn vehicle"\`; \`spawnliquid\`: unknown → \`"No such liquid water"\`; \`"water abc"\` → \`"Could not parse quantity value 'abc'"\`; missing arg → \`"Could not spawn liquid."\`.
11. \`setTileProtection\` "5" → not-enough text; "5 true" with 1 changed/1 total → \`"Protected 1 dungeon IDs (1 unchanged)"\`; bad bool/num → \`"Could not parse /settileprotection parameters. Use /settileprotection <dungeonId...> <protected>"\`.
12. \`setDungeonId\` no args → \`"Not enough arguments to /setdungeonid. Use /setdungeonid <dungeonId>"\`; \`"abc"\` → \`"Could not parse /setdungeonid parameters. Use /setdungeonid <dungeonId>!"\`; execute fail → \`"Failed to set dungeon id."\`.
13. \`kick\`: "" → \`"No player specified"\`; unknown "@Zed" → \`"No user with specifier @Zed found."\`; one arg \`"@Alice"\` → reason = Alice's nick, output \`"Successfully kicked user with specifier @Alice. ConnectionId: 1. Reason given: Alice"\` (check formatting of ConnectionId via strf).
14. \`ban\`: bad type → \`"Invalid argument x passed as ban type to /ban.  Options are ip, uuid, or both."\`; bad time (4 args) → \`"Invalid argument abc passed as ban time to /ban."\`; default type both; ip/uuid/both mapping; success text with reason (args[1] or nick).
15. \`unbanIp\` "" → \`"No IP specified"\`; fail → \`"'1.2.3.4' is not a valid IP or was not found in the bans list"\`; success → \`"Successfully removed IP 1.2.3.4 from ban list"\`. \`unbanUuid\` analogous with \`"No UUID specified"\` / \`"Successfully removed UUID <u> from ban list"\` / \`"'<u>' is not a valid UUID or was not found in the bans list"\`.
16. \`list\` with cids [1,2] → lines \`"$1 : Alice : $$<uuidhex>"\` joined by newline (exact \`strf("${} : {} : $${}")\`).
17. \`whereami\` non-admin no arg → \`"Your current location is <worldId>"\`; non-admin "@Bob" unknown → \`"No user with specifier @Bob found."\`; non-admin "@Bob" → \`"Client @Bob's current location is <worldId>"\`; admin with arg → arg ignored, \`"Your current location is ..."\`; target cid 0 → \`""\`.
18. \`pvp\`: toggle on → returns \`"PVP active"\`, broadcast appended \`"Player Alice is now PVP"\`; toggle off → \`"PVP inactive"\`, \`"Player Alice is a big wimp and is no longer PVP"\`.
19. \`whoami\`: non-admin → \`"Server: You are Alice. You are not an Admin"\`; admin → \`"Server: You are Alice. You are an Admin"\`.
20. \`serverDebug\` local → \`"Server is local, server debug already active"\`; version 16 → \`"Client is not new enough to debug server"\`; toggle → \`"Server debug enabled"\`/\`"Server debug disabled"\`.
21. \`admin\` toggling self without rights → \`"Insufficient privileges to make self admin."\`; with target: grant → \`"Admin privileges now given to Bob"\`, revoke → \`"Admin privileges taken away from Bob"\`; target resolves to 0 → \`"Invalid client state"\`.
22. \`setUniverseFlag x\` → \`"set universe flag x"\`; \`resetUniverseFlags\` → \`"universe flags reset!"\`; \`enableSpawning\`/\`disableSpawning\` ok/fail texts; \`addBiomeRegion sea 5\` → \`"added region of biome sea with width 5"\`, selector default \`"largeClumps"\`, fail text; \`expandBiomeRegion 9\` → \`"expanded region to width 9"\`; \`setEnvironmentBiome\` texts; \`clearStagehand\` → \`"Removed 0 stagehands"\`.
23. \`setWeather\`: "" → \`"weathers: clear, rain"\` or \`"failed to query weather"\`; \`"rain"\` → \`"set weather to rain"\`; \`"rain force"\` → \`"set weather to rain (forced)"\`; \`"rain 1,2"\` (coordinate) → \`"set weather for 1,2 to rain"\` (coordinate printing exact format Deferred); fail → \`"failed to set weather"\`.
24. \`entityEval\`: no entity at cursor → \`"Could not find scripted entity at cursor"\`; script error → \`"Error evaluating script in entity context, check log"\`; executeForClient false → \`"failed to do entity eval"\`.
25. \`playerCidFromCommand\`: "@Alice" → nick lookup; "$1" connected → 1; "$9" not connected → fallback findNick("$9"); "$$<uuid>" valid → clientForUuid; "$$bad" → fallback findNick.
26. \`help\`: with args "admin" → basic admin usage text; unknown arg → full listing; as admin includes admin/debug lines, as non-admin doesn't; ends with \`"\n" + basicCommands.help\`.

**Chat/server orchestration**
27. processChat with Lua override \`{discard: true}\` → message dropped, no pending; override \`{message: "new", sendMode: "Local"}\` → routed Local to player's world channel with text "new"; override \`{sendMode: "Party"}\` without team → falls to Local path; \`{data: {...}}\` replaces data; multiple script contexts applied in order (later overrides earlier), discard breaks.
28. Normal text "hi" (Broadcast) → broadcast appended to all clients; "/help" → handled by command handler, response CommandResult appended only to sender, pending cleared by updatePromises after; "//help" → literal "/help" delivered to all.
29. \`sendChat("/run 1", Broadcast, speak none)\` → no local echo (speak defaults false for '/'), packet pushed with data absent; \`sendChat("hello", Broadcast)\` → local echo "hello", packet; \`sendChat("/x", ..., speak=true)\` → echo emitted.
30. Party with team U → \`message(Party, U.hex())\`; Party without team → \`message(Local, printWorldId(playerWorldId))\`; Local → local channel.
31. Client \`pullChatMessages\` returns pending incl. locally appended CommandResult (0, "", printout) and clears.

**Quests**
32. Descriptor fromJson: string \`"foo"\` → questId/templateId \`"foo"\`, empty params, random seed (inject seed); object without seed → random; with seed → exact. Arc fromJson single descriptor → one-element quests + empty stagehandUniqueId; object with "quests" → mapped.
33. QuestParam round-trip: each type json→toJson: \`{"type":"item","item":{"name":"bandage","count":2}}\` → QuestItem{bandage, params} → toJson item descriptor count 1 (count lost); \`"itemList"\`, \`"entity"\` with gender string ↔ GenderNames, \`"location"\` region rect, \`"monsterType"\`, \`"npcType"\` seed, \`"coordinate"\`, \`"json"\` (raw + type json), \`"noDetail"\`; unknown type \`"bogus"\` → throw/err \`"Invalid QuestParam type bogus"\`. name/portrait/indicator preserved; absent → null in toJson.
34. questParamText: name present → name; item → friendlyName; itemList \`[bandage x1, apple x3]\` → \`"1 Bandage, 3 Apple"\` (friendly names injected); other types without name → \`""\`.
35. QuestTemplate defaults: minimal \`{id:"t"}\` → all defaults from 3.3; moneyRange [0,0] → money 0; canBeAbandoned true, ephemeral false, showInLog true, dialogs true, mainQuest false, hideCrossServer false, updateDelta 10, indicators "questgiver"/"questreceiver". Duplicate template id → error \`Duplicate quest template 't'\`. Unknown template lookup → null + log.
36. Quest(arc,0,player) with showAcceptDialog=false → state New then offer() → Active; money in [lo,hi]; rewards from random choice; rewardParameters: QuestItem adds reward, QuestItemList adds all, other type → \`"Quest parameter p cannot be used as a reward parameter"\`; "money" reward descriptor adds to money instead of list.
37. offer() with showAcceptDialog=true → state Offer, script inited, questOffer invoked; declineOffer → New + questDecline + uninited; cancelOffer → New + questCancel; start → Active + tracking if no tracked or mainQuest + questStart; complete() → Complete, showDialog=showCompleteDialog, questComplete, rewards/money granted, followup arcPos+1 offered with copied worldId/location/serverUuid, re-tracked if was tracked; complete(lastPos) → no followup, tracks first main quest or clears tracking; complete(5) with arc size 3 → no followup; fail() → Failed + showDialog=showFailDialog + questFail(false); abandon() → Failed + showDialog=false + questFail(true); setState updates lastUpdatedOn (injected clock).
38. init: state Offer/Active → script inited; New/Complete/Failed → not inited; receiveMessage/update/interactWithEntity (interact returns false?) when not inited → no-op/false; quest without script → invoke returns none, interact false.
39. QuestManager canStart: empty arc false; unknown template false; same questId in map with state New/Offer/Active/Complete → false, with Failed → allowed; prerequisite not Complete → false; required item missing → false; ship level below required → false; all pass → true.
40. offer adds quest and calls init + offer; hasAcceptedQuest (New/Offer false, Active/Complete/Failed true); isActive; hasCompleted; canTurnIn = Active + flag; getQuest missing → error (Deferred exact Map text).
41. Tracking: setAsTracked(active id) sets tracked and clears on-world + disables on-world tracking; setAsTracked(nonexistent or inactive) clears tracked and enables on-world tracking; isCurrent uses onWorld.orMaybe(tracked); trackedQuest requires active+showInLog; currentQuest similarly.
42. Lists: listActive/Completed/Failed only valid-on-server, state matches, showInLog, sorted by (lastUpdatedOn, templateId) ascending; serverQuests filters hideCrossServer mismatches (serverUuid set and != player's).
43. update: initial quests from config initialquests.<species> offered when canStart (only once per questId effectively since map contains it afterwards); tracked cleared when not active; on-world quest auto-tracking picks last matching active quest on player's world; ephemeral finished quest without dialog removed + uninited; non-ephemeral stays; New quests removed each tick?! (note: state New → uninit + removed from map every update — see Risks); update calls only on valid-on-server quests with dt.
44. getQuestIndicator: turn-in quest → receiver indicator image; offerable arc → giver indicator; customIndicator for active quest param with indicator set; none → none; position = entity+ (0,2.75) unless InteractiveEntity → questIndicatorPosition().
45. customIndicator: entity param uniqueId match; item param via ItemDrop matches/object name; itemTag on itemTags; monsterType with team Enemy/Passive only; param.indicator overrides default; default = tracked if isCurrent else untracked.
46. diskLoad/diskStore round trip: qm diskStore → {"quests":{...}, "currentQuest": id or null}; diskLoad restores map, drops arcs with missing template, tracked id from "currentQuest"; Quest diskStore keys as 3.4 (versioning envelope Deferred — compare inner object).
47. Player::interactWithEntity flow: active quest intercept (questInteract true) stops further; turnIn quests completed (setEntityParameter questReceiver, complete); offered arc starts (worldId, serverUuid, questGiver param); otherwise falls through to world interact.
48. Player::receiveMessage chain: "addCollectable" with valid collectable → handled before quests; unknown message asks questManager first (if inited), then generic contexts; message handled by quest script returns its response.
49. createPreviewQuest: unknown template → null; normal position → 1 quest; "next"/"last"/"first" → 3 quests with arcPos 1/2/0; param types from template parameterTypes, examples from parameterExamples, portrait = player's full portrait; questGiver set with name "Quest Giver", species param.

---

## 6. Risks, open questions, proposed waves

### Risks / quirks to preserve or consciously diverge
- **New quests are expired in QuestManager::update** (state New → uninit + removed from map, cpp:396-406). Since \`offer()\` sets Offer (or Active when no accept dialog), a quest only stays New after decline/cancel, and is then removed on the next update tick; \`canStart\`'s "existing non-Failed quest blocks restart" therefore mostly matters for Offer/Active/Complete/Failed. Transcribe literally, add a test documenting it.
- **QuestManager::offer** inserts into \`m_quests\` before \`quest->offer()\`; \`Quest::offer\` asserts \`m_player && m_world\` (throw/panic equivalent). A quest offered outside init (world null) hits the assert.
- **Random values** (seed, money, reward choice) come from global \`Random\`; Blood model must inject them to be deterministic. Defaults in tests must be explicit.
- **Strf float formatting** ({:6.6f}, {:4.2f}) and \`strf\` placeholders count (\`setTileProtection\` passes argumentString to a format without placeholder) — verify Blood \`strf\` handles extra args or ignore extra explicitly.
- **Case sensitivity mismatch**: CommandProcessor lookup is case-insensitive (\`CaseInsensitiveStringMap\`), ChatProcessor \`/nick\`, \`/w\` are exact-case, Lua script \`commandName:lower()\` used by servercommands. Tests should cover \`/HELP\`, \`/Nick\`.
- **whereami/whereis quirk**: adminCheck result inverted in \`if (!adminCheck(...))\`; admin with argument gets own location. Transcribe literally.
- **Rcon \`adminCommand\` argument text**: \`UniverseServer::adminCommand(text)\` passes \`originally full text\` as argumentString even though command already extracted (cpp:287-289). RCON non-builtin passes \`"{command} {remainder}"\` as text. Argument-string semantics for script commands include the command token? (In \`handleCommand\` Lua args come from tokenizing argumentString → for RCON-bypass/tests check separately.) Open question.
- **Quest script's callback surface is large**; porting \`makeQuestCallbacks\` as data/ops table is the main size driver. Suggested: model only state ops and getters/setters actually used by tests; Lua invocation injected as outcomes.
- **EnumMap lookup errors** for unknown QuestState name in disk load (Deferred exact text: EnumMap::getLeft → StarException, not read).
- **PlayerContext / clientContext** absent in model → inject worldId/serverUuid strings.
- **Unused \`UniverseClient::m_questManager\` member** (hpp:181) — probably legacy; do not model.
- **Assets missing** (quests.config, help.config base, templates) → all concrete texts for help listing headers/footers and template examples are Deferred; tests supply injected config.

### Open questions
1. Should CommandProcessor be modeled with the full 40-command table (large but mechanical) or only a representative subset + generic dispatch? Acceptance says "Chat/commands/quests интеграция"; propose full dispatch table with injected universe capabilities (each handler is a small pure function over args + context), which is verifiable.
2. VersioningDatabase envelope: is there an existing Blood model for VersionedJson that Quests should reuse? (Check main.blood before implementing; if not, treat as opaque and Defer.)
3. Is \`lua\` eval path (CommandProcessor script hook) required beyond rule-table injection? Propose Deferred with explicit seam.
4. Should servercommands.lua built-in commands (openhelp etc.) be modelled? Propose Deferred (data-driven from asset file, not in tree tail).
5. Client chat UI formatting is out of scope → Defer.

### Proposed waves
- **W1 (descriptor + template foundation)**: \`QuestParam\` detail variant (10 types), \`QuestParam/QuestDescriptor/QuestArcDescriptor\` fromJson/toJson/diskLoad/diskStore (injected versioning + item descriptor shims), \`questParamText\`; \`QuestTemplate\` field struct with defaults; \`QuestTemplateDatabase\` lookup/duplicate/unknown; tests 32-35.
- **W2 (Quest state machine)**: \`Quest\` struct, ctor (arc/pos/player + Json), diskStore/load, operations offer/start/decline/cancel/complete/fail/abandon/init/uninit/update/receiveMessage/callScript/interact/setState, customIndicator + indicator helpers, reward handling; tests 36-39, 45, 46(quest part).
- **W3 (QuestManager)**: readQuests/diskLoad/diskStore/init/uninit/canStart/offer/query/predicates/tracking/lists/getQuestIndicator/interestingObjects/receiveMessage/update/startInitialQuests/questValidOnServer; tests 39-46.
- **W4 (CommandProcessor)**: command context + capability injection, adminCheck/localCheck/playerCidFromCommand, 40-handler dispatch table with all texts, help composition, Lua rule-table fallback \`"No such command"\`; tests 1-26.
- **W5 (server/client chat integration layer)**: chat orchestration (pending queue → Lua override hook → sendMode routing → broadcast/message(Party/Local) → pull → updatePromises), chatcp handler bridge to CommandProcessor rule table, client sendChat/pullChatMessages/local echo/CommandResult queue-seam, Player::interactWithEntity + receiveMessage chain ordering; tests 27-31, 47-49.
- **W6 (wiki + verification)**: pages per wave, \`m04b*-...\` wiki, full \`blood test\`, gate check.

Each wave: one commit + one wiki page, per AGENTS.md.

<!--END-->