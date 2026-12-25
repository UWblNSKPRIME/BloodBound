# E100 M22v: interact/damage packets

## Sources read (original)
- `OpenStarbound/source/game/StarInteractionTypes.hpp/.cpp` — InteractRequest (cpp:6-20: sourceId, sourcePosition Vec2F, targetId, interactPosition Vec2F), InteractAction (cpp:50-62: type u8, entityId, Json data), type names cpp:22-33, operator bool cpp:46-48 (type != None).
- `OpenStarbound/source/game/StarDamage.hpp` — DamageRequest fields 68-90, DamageNotification fields 95-115.
- `OpenStarbound/source/game/StarDamage.cpp` — DamageRequest wire 220-240 (hitType/damageType u8, damage f32be, knockback Vec2F, sourceEntityId, damageSourceKind string, statusEffects container), DamageNotification wire 283-309 (ids VlqI, position vfwrite base 0.01f, dealt/lost f32be, hitType u8, kind/material strings).
- `OpenStarbound/source/game/StarDamageManager.hpp/.cpp` — RemoteHitRequest/RemoteDamageRequest (causing/target + DamageRequest; cpp:15-45), RemoteDamageNotification (source + DamageNotification; cpp:47-57).
- `OpenStarbound/source/game/StarNetPackets.cpp` — GiveItemPacket 746-762, EntityInteractPacket 888-896, EntityInteractResultPacket 903-911, HitRequestPacket 1083-1089, DamageRequestPacket 1096-1102, DamageNotificationPacket 1109-1115, EntityMessagePacket 1122-1158, EntityMessageResponsePacket 1165-1173, UpdateWorldPropertiesPacket 1180-1197.
- `OpenStarbound/source/game/StarItemDescriptor.cpp:133-149` — ItemDescriptor wire (name string, VlqU count, parameters Json).
- `OpenStarbound/source/game/StarStatusTypes.hpp:59,74-82` + `.cpp:103-113` — UniqueStatusEffect is String typedef; EphemeralStatusEffect = uniqueEffect string + Maybe<float> duration.
- `OpenStarbound/source/core/StarDataStream.hpp:282-290` — vfread/vfwrite fixed-point (VlqI round(v/base)).
- `OpenStarbound/source/core/StarDataStreamExtra.hpp:245-274,313-338` — Variant/MVariant (u8 type index + payload), Either (1 left / 2 right / 0 none).
- `OpenStarbound/source/core/StarUuid.cpp:67-69` — Uuid wire = raw bytes.
- `OpenStarbound/source/game/StarDamageTypes.hpp:10-14` — DamageType (NoDamage 0..Status 5), HitType (Hit 0..Kill 4).

## Ported
- Uuid wire helpers ds_w_uuid/dsr_uuid (16 raw bytes) + dsr_take.
- InteractReq/InteractAct + pkt_entity_interact_* / pkt_entity_interact_result_* (InteractAction data as present Json; absent variant modelled with None writes nothing — documented).
- EphEffect (string + Maybe<f32> duration as f32be) + DmgReq + DmgNotif (vf base 0.01 for position) + Remote wrappers.
- pkt_hit_request_*, pkt_damage_request_*, pkt_damage_notification_*.
- ItemDescWire + pkt_give_item_*; EntMsg (+pkt_entity_message_*) with Variant id/name; EntMsgResp (+pkt_entity_message_response_*) with Either side 0/1/2.
- Reuses pre-existing ds_w_vf/dsr_vf (fixed-point).

## Notes
- `UpdateWorldPropertiesPacket` (map container of JsonObject) deferred — needs a JsonObject-map container helper; noted for a later part.
- InteractAction data Json is always present in original wire; port allows None (writes nothing) for convenience — documented divergence, present-path tested.
- EntityIds written as VariableInt (VlqI signed) per operator<< on EntityId (int64 typedef) — verified through call sites.

## Test
`test "E100 interact/damage packets"` - round-trips for interact req/result, hit/damage request, damage notification, give item, entity message (id and name variants), message response (left and none).

Gate: 163/163 tests, `blood check`, release build, priv-fn audit 0 unreferenced.
