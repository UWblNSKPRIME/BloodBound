const find = (xs, id) => (Array.isArray(xs) ? xs : []).find((e) => e && e.id === id) || null;
const msgs = (seq, id) => Object.values(seq || {}).filter((m) => m && m.id === id);

export const title = "E220h client-owned entity: local master stored as a server slave";

export const state = (v) => {
  const c = find(v.cli, -1);
  const s = find(v.srv, -1);
  const kinds = msgs(v.upwire, -1).map((m) => m.kind);
  if (kinds.includes("destroy")) return "Remove on the way";
  if (kinds.includes("update")) return "Update on the way";
  if (kinds.includes("create")) return "Create on the way";
  if (c && !s) return "Client master only";
  if (c && s) return c.ver === s.ver ? "Master and slave agree" : "Slave behind";
  if (!c && s) return "Server slave without master";
  return "No entity";
};

export const step = (action, from, to) => {
  switch (action) {
    case "ClientAddMaster":
      return "client adds a local master";
    case "ServerRecvCreate":
      return "server accepts it as a slave";
    case "ClientMasterUpdate":
      return "the master changes state";
    case "ServerRecvUpdate":
      return "server applies the delta";
    case "ClientRemoveMaster":
      return "client removes its master";
    case "ServerRecvDestroy":
      return "server removes the slave";
    case "Reconnect":
      return "client reconnects";
    default:
      return action;
  }
};

const phase = {
  "No entity": "gone",
  "Client master only": "client",
  "Create on the way": "wire",
  "Update on the way": "wire",
  "Remove on the way": "wire",
  "Master and slave agree": "agree",
  "Slave behind": "agree",
  "Server slave without master": "agree",
};

export const group = (v) => phase[state(v)];
export const colors = { gone: "tan", client: "blue", wire: "orange", agree: "teal" };
