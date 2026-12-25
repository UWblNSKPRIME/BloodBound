# E99 M22u: tile modification + wire packets

## Sources read (original)
- `OpenStarbound/source/game/StarTileModification.hpp` (47 lines): PlaceMaterial/PlaceMod/PlaceMaterialColor/PlaceLiquid, TileModification = MVariant<...> typedef, TileModificationList = List<pair<Vec2I, TileModification>>.
- `OpenStarbound/source/game/StarTileModification.cpp` (83 lines): layer-byte collision-override quirk (cpp:9-16 read: byte>1 => layer Foreground, override=byte-1; cpp:25-31 write: override+1 only when override!=None && layer==Foreground), material u16 + Maybe<MaterialHue>, mod u16 + Maybe<hue>, color u8 variant, liquid u8 + f32be level.
- `OpenStarbound/source/game/StarNetPackets.cpp` — TileModificationFailurePacket 734-740 (container only), ModifyTileListPacket 784-792 (container + bool), ReplaceTileListPacket 799-813 (container + TileDamage + applyDamage gated streamCompatibilityVersion>=7, else false), DamageTileGroupPacket 821-839 (container of Vec2I + TileLayer u8 + Vec2F + TileDamage + Maybe<EntityId>), ConnectWirePacket 936-943 (two WireConnections), DisconnectAllWiresPacket 951-959 (VlqI pair + WireNode).
- `OpenStarbound/source/game/StarWiring.hpp/.cpp` — WireConnection (VlqI x, VlqI y, VlqU nodeIndex; cpp:18-30), WireNode (direction u8 + VlqU nodeIndex; cpp:32-42); WireDirection Input 0 / Output 1.
- Headers StarNetPackets.hpp: TileModificationFailurePacket 532-540, ModifyTileListPacket 643-652, ReplaceTileListPacket 654-664, DamageTileGroupPacket 666-678, ConnectWirePacket 713-722, DisconnectAllWiresPacket 724-733.
- Existing port helpers reused: TileDmg td_write/td_read (E81), ds_w_vec2i (E97), dsr_maybe_i64 (pre-existing at main.blood:17772).

## Ported
- Tagged TileMod (kind i64 0..3 + fields) with tm_write/tm_read (MVariant u8 tag + payload per StarDataStreamExtra.hpp).
- tm_list_write/tm_list_read (VlqU count + Vec2I pair + TileMod per entry).
- pkt_tile_mod_failure_*, pkt_modify_tile_list_* (container + bool), pkt_replace_tile_list_* (container + TileDmg + applyDamage gated ver_ge7 flag, else false).
- pkt_damage_tile_group_* (positions container + layer u8 + 2 x f32be + TileDmg + Maybe<entityId> as VlqI).
- WireConn/WireNodeT + pkt_connect_wire_* and pkt_disconnect_all_wires_* (VlqI entity position + WireNode).

## Notes
- PlaceMaterial layer/override quirk preserved exactly; write path emits override+1 only for Foreground with non-None override.
- MaterialHue/Mod hue carried as Option<u8> (Maybe<u8> underlying; MaterialHue is u8 typedef in original).
- TileDamage (not TileDamageStatus) wire reused from E81/e80.

## Test
`test "E99 tile modification packets"` - round-trips for failure/modify/replace (both version gates)/damage-group (Maybe present)/connect-wire/disconnect-all-wires.

Gate: 162/162 tests, `blood check`, release build, priv-fn audit 0 unreferenced.
