const find = (xs, id) => (Array.isArray(xs) ? xs : []).find((e) => e && e.id === id) || null;
const msgs = (seq, id) => Object.values(seq || {}).filter((m) => m && m.id === id);

export const title = "E220h server-owned entity: master replicated to a client";

export const state = (v) => {
  const s = find(v.srv, 1);
  const c = find(v.cli, 1);
  const kinds = msgs(v.wire, 1).map((m) => m.kind);
  if (kinds.includes("destroy")) return "Remove on the way";
  if (kinds.includes("update")) return "Update on the way";
  if (kinds.includes("create")) return "Create on the way";
  if (s && !c) return "Master on server";
  if (s && c) {
    if (c.ver < s.ver) return "Master ahead";
    if (c.ver > s.ver) return "Replica ahead";
    return "Replica in sync";
  }
  if (!s && c) return "Removed on server";
  return "No entity";
};

export const step = (action, from, to) => {
  switch (action) {
    case "ServerLocalAdd":
      return "server adds a master entity";
    case "ServerQueueCreate":
      return "server queues a create";
    case "DeliverCreate":
      return to === "Master ahead" ? "client receives the create [master already changed]" : "client receives the create";
    case "ServerMasterUpdate":
      return "the master changes state";
    case "ServerQueueUpdate":
      return "server queues the update delta";
    case "DeliverUpdate":
      return "client applies the delta";
    case "ServerRemove":
      return from === "Master on server" ? "server removes the entity [never sent]" : "server removes the entity";
    case "ServerOutOfRange":
      return "entity leaves the client's view";
    case "DeliverDestroy":
      return to === "Master on server" ? "client drops its copy [entity stays on server]" : "client drops its copy";
    case "Reconnect":
      return "client reconnects";
    default:
      return action;
  }
};

const phase = {
  "No entity": "gone",
  "Master on server": "server",
  "Create on the way": "wire",
  "Update on the way": "wire",
  "Remove on the way": "wire",
  "Replica in sync": "replica",
  "Master ahead": "replica",
  "Replica ahead": "replica",
  "Removed on server": "replica",
};

export const group = (v) => phase[state(v)];
export const colors = { gone: "tan", server: "blue", wire: "orange", replica: "teal" };
