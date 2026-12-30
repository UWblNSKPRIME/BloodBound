// Emit the Blood probe: main.blood verbatim plus the generated FVMT helpers and
// one test per generated case, comparing move_tick_master_snapshot output with
// the C++ oracle expectations.
// Usage: node make_probe.mjs <workdir> <main.blood> <probe.blood>

import fs from "node:fs";

const [workdir, mainBlood, probeBlood] = process.argv.slice(2);
if (!workdir || !mainBlood || !probeBlood) {
  console.error("usage: make_probe.mjs <workdir> <main.blood> <probe.blood>");
  process.exit(2);
}

const cases = JSON.parse(fs.readFileSync(`${workdir}/cases.json`, "utf8"));
const expected = fs.readFileSync(`${workdir}/expected.txt`, "utf8").trim().split(/\r?\n/);
if (expected.length !== cases.length) {
  console.error(`expected ${cases.length} oracle lines, got ${expected.length}`);
  process.exit(2);
}

const buf = new ArrayBuffer(4);
const dv = new DataView(buf);
const hx = (x, tag = "u32") => {
  dv.setFloat32(0, x, false);
  return "0x" + dv.getUint32(0, false).toString(16).padStart(8, "0") + tag;
};
const clean = (s) => s.replace(/["\\]/g, "'").slice(0, 48);

const helpers = `
// ----- formal-verify-movement-tick (generated; do not edit) -----
priv fn fvmt_f32(u: u32) -> f32 { std.f32.from_bits(u) }
priv fn fvmt_v2(x: u32, y: u32) -> V2 { V2 { x: fvmt_f32(x).to_f64(), y: fvmt_f32(y).to_f64() } }
priv fn fvmt_scene(w: i64, h: f64, local: bool, has_slot: bool, sx: u32, sy: u32) -> MvTickScene {
    let poly = PolyD { verts: Vec.new<V2>() }
    if local {
        let vs = Vec.new<V2>()
        vs.push(V2 { x: 0.0, y: 0.0 }); vs.push(V2 { x: 1.0, y: 0.0 })
        vs.push(V2 { x: 1.0, y: 1.0 }); vs.push(V2 { x: 0.0, y: 1.0 })
        poly = PolyD { verts: vs }
    }
    let moving = Vec.new<MvMovingSnapshot>()
    if has_slot {
        let lv = Vec.new<V2>()
        lv.push(V2 { x: -2.0, y: 0.0 }); lv.push(V2 { x: 2.0, y: 0.0 })
        lv.push(V2 { x: 2.0, y: 1.0 }); lv.push(V2 { x: -2.0, y: 1.0 })
        moving.push(MvMovingSnapshot {
            id: MvColId { ent: 17i64, index: 3u64 }, position: fvmt_v2(sx, sy),
            local: PolyD { verts: lv }, kind: 2i64, filter: PfrPcf { kind: 1u32, categories: strset_new() }
        })
    }
    MvTickScene { local: poly, rotation: 0.0, width: w, height: h, max_correction: 0.5,
        platform_base: 0.125, platform_factor: 0.0, ignore_platform: false, slope_enable: true,
        ignored: Vec.new<i64>(), categories: strset_new(), blocks: Vec.new<CollisionBlockM>(), moving: moving }
}
priv fn fvmt_prev(has_slot: bool) -> Option<MvColId> {
    if has_slot { return .Some(MvColId { ent: 17i64, index: 3u64 }) }
    let none: Option<MvColId> = .None
    none
}
`;

const tests = cases.map((c, i) => {
  const [ex, ey, eticks, erest] = expected[i].split(/\s+/);
  return `
test "bloodbound.FVMT ${String(i).padStart(4, "0")} ${clean(c.label)}" {
    let p = MoveParamsX { mass: 1.0, speed_limit: Option<f64>.None, gravity_mult: fvmt_f32(${hx(c.gravMult)}).to_f64(), liquid_buoy: 0.0, air_buoy: 0.0,
        liquid_fric: 0.0, air_fric: 0.0, ground_fric: 0.0, friction_enabled: false, gravity_enabled: ${c.gravEnabled}, collision_enabled: ${c.collEnabled},
        sticky_collision: false, sticky_force: 0.0, bounce_factor: 0.0, stop_on_first_bounce: false, slope_sliding_factor: 0.0,
        rest_duration: ${c.restDuration}i64, max_movement_per_step: fvmt_f32(${hx(c.maxStep)}).to_f64(), slope_sliding_enabled: false }
    let st = MoveState { pos: fvmt_v2(${hx(c.pos[0])}, ${hx(c.pos[1])}), vel: fvmt_v2(${hx(c.vel[0])}, ${hx(c.vel[1])}),
        surf_vel: fvmt_v2(${hx(c.surfVel[0])}, ${hx(c.surfVel[1])}), surf_pos: fvmt_v2(${hx(c.surfPos[0])}, ${hx(c.surfPos[1])}),
        resting: ${c.resting}, rest_ticks: ${c.restTicks}i64, colliding: false, stuck: false, null_colliding: false, on_ground: false, sticking: false,
        correction: V2 { x: 0.0, y: 0.0 }, surface_slope: V2 { x: 1.0, y: 0.0 } }
    let sc = fvmt_scene(${c.W}i64, fvmt_f32(${hx(c.H)}).to_f64(), ${c.localPoly}, ${c.surface}, ${hx(c.slot[0])}, ${hx(c.slot[1])})
    let fr = MvTickFrame { dt: fvmt_f32(${hx(c.dt)}).to_f64(), world_g: fvmt_f32(${hx(c.world_g)}).to_f64(), liquid_pct: fvmt_f32(${hx(c.liq)}).to_f64() }
    let out = move_tick_master_snapshot(p, st, fr, sc, fvmt_prev(${c.surface}))
    assert out.state.pos.x.to_f32().to_bits() == 0x${ex}u32
    assert out.state.pos.y.to_f32().to_bits() == 0x${ey}u32
    assert out.state.rest_ticks == ${eticks}i64
    assert out.state.resting == ${erest === "1" ? "true" : "false"}
}`;
});

const body = fs.readFileSync(mainBlood, "utf8");
fs.writeFileSync(probeBlood, body + "\n" + helpers + tests.join("\n") + "\n");
console.log(`make_probe: ${cases.length} tests -> ${probeBlood}`);
