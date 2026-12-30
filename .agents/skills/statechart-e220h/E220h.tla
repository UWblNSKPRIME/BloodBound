------------------------------ MODULE E220h ------------------------------
EXTENDS Naturals, Sequences, FiniteSets, TLC

CONSTANTS MaxV, Reorder, StaleReconnect, MaxMsgs, ServerMasterPath, ClientMasterPath
ASSUME MaxV >= 1 /\ MaxMsgs >= 1

ServerOwnedId == 1
ClientOwnedId == 0 - 1
Ids == {ServerOwnedId, ClientOwnedId}
MaxMsgsBound == MaxMsgs

Messages ==
  [kind : {"create", "update", "destroy"}, id : Ids, ver : 0..MaxV, death : BOOLEAN]

VARIABLES
  srv,    \* server entity map entries: [id, role, ver]
  cli,    \* client 1 entity map entries: [id, role, ver]
  track,  \* server tracking entries for client 1: [id, ver]
  born,   \* ids the client has received a create for in this session
  earlyUpdate, \* a delta reached the client before any create for that entity
  wire,   \* server -> client packet queue (client 1)
  upwire  \* client 1 -> server packet queue

SrvOf(id) == {e \in srv : e.id = id}
CliOf(id) == {e \in cli : e.id = id}
TrkOf(id) == {t \in track : t.id = id}
HasSrv(id) == SrvOf(id) /= {}
HasCli(id) == CliOf(id) /= {}
HasTrk(id) == TrkOf(id) /= {}

RemoveAt(s, k) ==
  [i \in 1..(Len(s) - 1) |-> IF i < k THEN s[i] ELSE s[i + 1]]

Init ==
  /\ srv = {}
  /\ cli = {}
  /\ track = {}
  /\ born = {}
  /\ earlyUpdate = FALSE
  /\ wire = <<>>
  /\ upwire = <<>>

\* ---- server-owned entity: local add, Master, replica to client 1 ----

ServerLocalAdd ==
  /\ ServerMasterPath
  /\ ~HasSrv(ServerOwnedId)
  /\ srv' = srv \cup {[id |-> ServerOwnedId, role |-> "M", ver |-> 0]}
  /\ UNCHANGED <<cli, track, born, earlyUpdate, wire, upwire>>

ServerMasterUpdate ==
  /\ ServerMasterPath
  /\ \E e \in SrvOf(ServerOwnedId) :
       /\ e.role = "M"
       /\ e.ver < MaxV
       /\ srv' = (srv \ {e}) \cup {[e EXCEPT !.ver = e.ver + 1]}
  /\ UNCHANGED <<cli, track, born, earlyUpdate, wire, upwire>>

ServerQueueCreate ==
  /\ ServerMasterPath
  /\ HasSrv(ServerOwnedId)
  /\ ~HasTrk(ServerOwnedId)
  /\ Len(wire) < MaxMsgs
  /\ \E e \in SrvOf(ServerOwnedId) :
       /\ wire' = Append(wire, [kind |-> "create", id |-> ServerOwnedId, ver |-> e.ver, death |-> FALSE])
       /\ track' = {[id |-> ServerOwnedId, ver |-> e.ver]}
  /\ UNCHANGED <<srv, cli, born, earlyUpdate, upwire>>

ServerQueueUpdate ==
  /\ ServerMasterPath
  /\ HasSrv(ServerOwnedId)
  /\ Len(wire) < MaxMsgs
  /\ \E e \in SrvOf(ServerOwnedId), t \in TrkOf(ServerOwnedId) :
       /\ e.ver > t.ver
       /\ wire' = Append(wire, [kind |-> "update", id |-> ServerOwnedId, ver |-> e.ver, death |-> FALSE])
       /\ track' = (track \ {t}) \cup {[t EXCEPT !.ver = e.ver]}
  /\ UNCHANGED <<srv, cli, born, earlyUpdate, upwire>>

ServerRemove ==
  /\ ServerMasterPath
  /\ HasSrv(ServerOwnedId)
  /\ HasTrk(ServerOwnedId) => Len(wire) < MaxMsgs
  /\ \E die \in BOOLEAN, e \in SrvOf(ServerOwnedId) :
       /\ srv' = srv \ SrvOf(ServerOwnedId)
       /\ track' = track \ TrkOf(ServerOwnedId)
       /\ wire' = IF HasTrk(ServerOwnedId)
                  THEN Append(wire, [kind |-> "destroy", id |-> ServerOwnedId, ver |-> e.ver, death |-> die])
                  ELSE wire
  /\ UNCHANGED <<cli, born, earlyUpdate, upwire>>

ServerOutOfRange ==
  /\ ServerMasterPath
  /\ HasSrv(ServerOwnedId)
  /\ HasTrk(ServerOwnedId)
  /\ Len(wire) < MaxMsgs
  /\ \E t \in TrkOf(ServerOwnedId) :
       /\ wire' = Append(wire, [kind |-> "destroy", id |-> ServerOwnedId, ver |-> t.ver, death |-> FALSE])
       /\ track' = track \ TrkOf(ServerOwnedId)
  /\ UNCHANGED <<srv, cli, born, earlyUpdate, upwire>>

DeliverCreate ==
  /\ \E k \in 1..Len(wire) :
       /\ wire[k].kind = "create"
       /\ (Reorder \/ k = 1)
       /\ LET m == wire[k]
          IN /\ wire' = RemoveAt(wire, k)
             /\ cli' = (cli \ CliOf(m.id)) \cup {[id |-> m.id, role |-> "S", ver |-> m.ver]}
             /\ born' = born \cup {m.id}
             /\ earlyUpdate' = earlyUpdate
  /\ UNCHANGED <<srv, track, upwire>>

DeliverUpdate ==
  /\ \E k \in 1..Len(wire) :
       /\ wire[k].kind = "update"
       /\ (Reorder \/ k = 1)
       /\ LET m == wire[k]
          IN /\ wire' = RemoveAt(wire, k)
             /\ (IF HasCli(m.id)
                 THEN \E c \in CliOf(m.id) :
                        /\ cli' = (cli \ {c}) \cup {[c EXCEPT !.ver = m.ver]}
                        /\ earlyUpdate' = earlyUpdate
                 ELSE /\ cli' = cli
                      /\ earlyUpdate' = TRUE)
  /\ UNCHANGED <<srv, track, born, upwire>>

DeliverDestroy ==
  /\ \E k \in 1..Len(wire) :
       /\ wire[k].kind = "destroy"
       /\ (Reorder \/ k = 1)
       /\ LET m == wire[k]
          IN /\ wire' = RemoveAt(wire, k)
             /\ cli' = cli \ CliOf(m.id)
             /\ born' = born \ {m.id}
             /\ earlyUpdate' = earlyUpdate
  /\ UNCHANGED <<srv, track, upwire>>

\* ---- client-owned entity: client Master, server Slave ----

ClientAddMaster ==
  /\ ClientMasterPath
  /\ ~HasCli(ClientOwnedId)
  /\ Len(upwire) < MaxMsgs
  /\ cli' = cli \cup {[id |-> ClientOwnedId, role |-> "M", ver |-> 0]}
  /\ upwire' = Append(upwire, [kind |-> "create", id |-> ClientOwnedId, ver |-> 0, death |-> FALSE])
  /\ UNCHANGED <<srv, track, born, earlyUpdate, wire>>

ClientMasterUpdate ==
  /\ ClientMasterPath
  /\ Len(upwire) < MaxMsgs
  /\ \E e \in CliOf(ClientOwnedId) :
       /\ e.role = "M"
       /\ e.ver < MaxV
       /\ cli' = (cli \ {e}) \cup {[e EXCEPT !.ver = e.ver + 1]}
       /\ upwire' = Append(upwire, [kind |-> "update", id |-> ClientOwnedId, ver |-> e.ver + 1, death |-> FALSE])
  /\ UNCHANGED <<srv, track, born, earlyUpdate, wire>>

ClientRemoveMaster ==
  /\ ClientMasterPath
  /\ Len(upwire) < MaxMsgs
  /\ \E e \in CliOf(ClientOwnedId) :
       /\ e.role = "M"
       /\ cli' = cli \ CliOf(ClientOwnedId)
       /\ upwire' = Append(upwire, [kind |-> "destroy", id |-> ClientOwnedId, ver |-> e.ver, death |-> TRUE])
  /\ UNCHANGED <<srv, track, born, earlyUpdate, wire>>

ServerRecvCreate ==
  /\ \E k \in 1..Len(upwire) :
       /\ upwire[k].kind = "create"
       /\ (Reorder \/ k = 1)
       /\ LET m == upwire[k]
          IN /\ upwire' = RemoveAt(upwire, k)
             /\ srv' = (srv \ SrvOf(m.id)) \cup {[id |-> m.id, role |-> "S", ver |-> m.ver]}
  /\ UNCHANGED <<cli, track, born, earlyUpdate, wire>>

ServerRecvUpdate ==
  /\ \E k \in 1..Len(upwire) :
       /\ upwire[k].kind = "update"
       /\ (Reorder \/ k = 1)
       /\ LET m == upwire[k]
          IN /\ upwire' = RemoveAt(upwire, k)
             /\ (IF HasSrv(m.id)
                 THEN \E e \in SrvOf(m.id) : srv' = (srv \ {e}) \cup {[e EXCEPT !.ver = m.ver]}
                 ELSE srv' = srv)
  /\ UNCHANGED <<cli, track, born, earlyUpdate, wire>>

ServerRecvDestroy ==
  /\ \E k \in 1..Len(upwire) :
       /\ upwire[k].kind = "destroy"
       /\ (Reorder \/ k = 1)
       /\ LET m == upwire[k]
          IN /\ upwire' = RemoveAt(upwire, k)
             /\ srv' = srv \ SrvOf(m.id)
  /\ UNCHANGED <<cli, track, born, earlyUpdate, wire>>

Reconnect ==
  /\ cli' = {}
  /\ born' = {}
  /\ earlyUpdate' = FALSE
  /\ track' = {}
  /\ srv' = srv \ SrvOf(ClientOwnedId)
  /\ wire' = IF StaleReconnect THEN wire ELSE <<>>
  /\ upwire' = IF StaleReconnect THEN upwire ELSE <<>>

Next ==
  \/ ServerLocalAdd
  \/ ServerMasterUpdate
  \/ ServerQueueCreate
  \/ ServerQueueUpdate
  \/ ServerRemove
  \/ ServerOutOfRange
  \/ DeliverCreate
  \/ DeliverUpdate
  \/ DeliverDestroy
  \/ ClientAddMaster
  \/ ClientMasterUpdate
  \/ ClientRemoveMaster
  \/ ServerRecvCreate
  \/ ServerRecvUpdate
  \/ ServerRecvDestroy
  \/ Reconnect

\* ---- operator rules ----

NoUpdateWithoutCreate ==
  /\ ~earlyUpdate
  /\ \A e \in cli : e.id = ServerOwnedId => e.id \in born

IdsUnique ==
  /\ \A a, b \in srv : a.id = b.id => a = b
  /\ \A a, b \in cli : a.id = b.id => a = b
  /\ \A a, b \in track : a.id = b.id => a = b

IdSpaceDisjoint ==
  /\ \A e \in srv : e.id = ClientOwnedId => e.role = "S"
  /\ \A e \in cli : e.id = ServerOwnedId => e.role = "S"
  /\ \A t \in track : t.id = ServerOwnedId

RemovedNoTracking ==
  \A t \in track : HasSrv(t.id)

AtMostOneMaster ==
  \A id \in Ids :
    Cardinality({e \in srv \cup cli : e.id = id /\ e.role = "M"}) <= 1

AllDelivered == Len(wire) = 0 /\ Len(upwire) = 0
NeedsDelta ==
  HasSrv(ServerOwnedId) /\    ( ~HasTrk(ServerOwnedId)
      \/ \E e \in SrvOf(ServerOwnedId), t \in TrkOf(ServerOwnedId) : e.ver > t.ver )

Convergence ==
  (AllDelivered /\ ~NeedsDelta) =>
    /\ (\A e \in SrvOf(ServerOwnedId) :
          \E c \in CliOf(ServerOwnedId) : c.role = "S" /\ c.ver = e.ver)
    /\ (\A c \in CliOf(ServerOwnedId) :
          \E e \in SrvOf(ServerOwnedId) : e.role = "M" /\ e.ver = c.ver)
    /\ (\A c \in CliOf(ClientOwnedId) :
          \E e \in SrvOf(ClientOwnedId) : e.role = "S" /\ e.ver = c.ver)
    /\ (\A e \in SrvOf(ClientOwnedId) :
          \E c \in CliOf(ClientOwnedId) : c.role = "M" /\ c.ver = e.ver)

Spec == Init /\ [][Next]_<<srv, cli, track, born, earlyUpdate, wire, upwire>>

=======================================================================
