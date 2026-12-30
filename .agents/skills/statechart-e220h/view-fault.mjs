const find = (xs, id) => (Array.isArray(xs) ? xs : []).find((e) => e && e.id === id) || null;
const kinds = (seq, id) => Object.values(seq || {}).filter((m) => m && m.id === id).map((m) => m.kind);

export const title = "E220h shortest fault paths: out-of-order delivery and stale reconnect";

export const state = (v) => {
  const s1 = find(v.srv, 1);
  const c1 = find(v.cli, 1);
  const sm = find(v.srv, -1);
  const cm = find(v.cli, -1);
  const w1 = kinds(v.wire, 1);
  const u1 = kinds(v.upwire, -1);
  const born1 = (v.born || []).includes(1);
  if (v.earlyUpdate === true) return "Delta arrived before any create";
  if (c1 && !born1) return "Delta applied before create";
  if (sm && cm && sm.ver !== cm.ver) return "Server slave out of step with client master";
  if (sm && !cm) return "Server slave left without its master";
  if (c1 && !s1) return "Client copy left without its master";
  const parts = [];
  if (s1) parts.push(`server master v${s1.ver}`);
  if (c1) parts.push(`client replica v${c1.ver}`);
  if (cm) parts.push(`client master v${cm.ver}`);
  if (sm) parts.push(`server slave v${sm.ver}`);
  if (w1.length) parts.push(`to client: ${w1.join(" + ")}`);
  if (u1.length) parts.push(`to server: ${u1.join(" + ")}`);
  return parts.length ? parts.join("; ") : "No entity";
};

export const step = (action) => {
  switch (action) {
    case "ServerLocalAdd": return "server adds a master entity";
    case "ServerQueueCreate": return "server queues a create";
    case "DeliverCreate": return "client receives the create";
    case "ServerMasterUpdate": return "the master changes state";
    case "ServerQueueUpdate": return "server queues the update delta";
    case "DeliverUpdate": return "client applies the update delta";
    case "ServerRemove": return "server removes the entity";
    case "ServerOutOfRange": return "entity leaves the client's view";
    case "DeliverDestroy": return "client drops its copy";
    case "ClientAddMaster": return "client adds a local master";
    case "ClientMasterUpdate": return "the client master changes state";
    case "ClientRemoveMaster": return "client removes its master";
    case "ServerRecvCreate": return "server accepts it as a slave";
    case "ServerRecvUpdate": return "server applies the update delta";
    case "ServerRecvDestroy": return "server removes the slave";
    case "Reconnect": return "client reconnects";
    default: return action;
  }
};
