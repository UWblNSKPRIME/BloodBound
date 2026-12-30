# E220h

TLC reached 32,065 states, more than the chart budget of 500, so the chart draws only the bug paths: 10 states and 9 arrows.

## Convergence breaks
The shortest path has 4 steps:
0. srv={} wire=<<>> cli={} upwire=<<>> track={} earlyUpdate=FALSE born={}
1. ClientAddMaster: srv={} wire=<<>> cli={[id |-> -1, ver |-> 0, role |-> "M"]} upwire=<<[kind |-> "create", id |-> -1, ver |-> 0, death |-> FALSE]>> track={} earlyUpdate=FALSE born={}
2. ClientMasterUpdate: srv={} wire=<<>> cli={[id |-> -1, ver |-> 1, role |-> "M"]} upwire=<<[kind |-> "create", id |-> -1, ver |-> 0, death |-> FALSE], [kind |-> "update", id |-> -1, ver |-> 1, death |-> FALSE]>> track={} earlyUpdate=FALSE born={}
3. ServerRecvUpdate: srv={} wire=<<>> cli={[id |-> -1, ver |-> 1, role |-> "M"]} upwire=<<[kind |-> "create", id |-> -1, ver |-> 0, death |-> FALSE]>> track={} earlyUpdate=FALSE born={}
4. ServerRecvCreate: srv={[id |-> -1, ver |-> 0, role |-> "S"]} wire=<<>> cli={[id |-> -1, ver |-> 1, role |-> "M"]} upwire=<<>> track={} earlyUpdate=FALSE born={}

## NoUpdateWithoutCreate breaks
The shortest path has 5 steps:
0. srv={} wire=<<>> cli={} upwire=<<>> track={} earlyUpdate=FALSE born={}
1. ServerLocalAdd: srv={[id |-> 1, ver |-> 0, role |-> "M"]} wire=<<>> cli={} upwire=<<>> track={} earlyUpdate=FALSE born={}
2. ServerQueueCreate: srv={[id |-> 1, ver |-> 0, role |-> "M"]} wire=<<[kind |-> "create", id |-> 1, ver |-> 0, death |-> FALSE]>> cli={} upwire=<<>> track={[id |-> 1, ver |-> 0]} earlyUpdate=FALSE born={}
3. ServerMasterUpdate: srv={[id |-> 1, ver |-> 1, role |-> "M"]} wire=<<[kind |-> "create", id |-> 1, ver |-> 0, death |-> FALSE]>> cli={} upwire=<<>> track={[id |-> 1, ver |-> 0]} earlyUpdate=FALSE born={}
4. ServerQueueUpdate: srv={[id |-> 1, ver |-> 1, role |-> "M"]} wire=<<[kind |-> "create", id |-> 1, ver |-> 0, death |-> FALSE], [kind |-> "update", id |-> 1, ver |-> 1, death |-> FALSE]>> cli={} upwire=<<>> track={[id |-> 1, ver |-> 1]} earlyUpdate=FALSE born={}
5. DeliverUpdate: srv={[id |-> 1, ver |-> 1, role |-> "M"]} wire=<<[kind |-> "create", id |-> 1, ver |-> 0, death |-> FALSE]>> cli={} upwire=<<>> track={[id |-> 1, ver |-> 1]} earlyUpdate=TRUE born={}

## Rules that hold
IdsUnique, IdSpaceDisjoint, RemovedNoTracking, AtMostOneMaster, NoDeadlock
