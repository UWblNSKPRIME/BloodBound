// Deterministic case generator for the movement-tick world-geometry property.
// Emits:
//   <outdir>/cases.json  full case records for the Blood test emitter
//   <outdir>/cases.txt   23-field oracle input lines (floats as 8-digit hex f32 bits)
// Usage: node gen_cases.mjs <outdir>

import fs from "node:fs";
import path from "node:path";

const outdir = process.argv[2];
if (!outdir) { console.error("usage: gen_cases.mjs <outdir>"); process.exit(2); }

const buf = new ArrayBuffer(4);
const dv = new DataView(buf);
const f32bits = (x) => { dv.setFloat32(0, x, false); return dv.getUint32(0, false); };
const hex8 = (u) => (u >>> 0).toString(16).padStart(8, "0");
const fr = (x) => Math.fround(x);
const addUlp = (x, n) => {
  // small n-step perturbation through the bit pattern (positive finite values)
  let u = f32bits(x);
  u = (u + n) >>> 0;
  dv.setUint32(0, u, false);
  return dv.getFloat32(0, false);
};

let seed = 0xE219D5A7 >>> 0;
const rand = () => {
  seed |= 0; seed = (seed + 0x6D2B79F5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
const pick = (arr) => arr[Math.floor(rand() * arr.length) % arr.length];

const cases = [];
function addCase(label, c) {
  const id = cases.length;
  const rec = {
    id, label,
    W: c.W, H: c.H,
    dt: fr(c.dt), world_g: fr(c.world_g), liq: fr(c.liq ?? 0),
    pos: [fr(c.pos[0]), fr(c.pos[1])],
    vel: [fr(c.vel[0]), fr(c.vel[1])],
    surfVel: [fr(c.surfVel ? c.surfVel[0] : 0), fr(c.surfVel ? c.surfVel[1] : 0)],
    surfPos: [fr(c.surfPos ? c.surfPos[0] : 0), fr(c.surfPos ? c.surfPos[1] : 0)],
    resting: c.resting === true,
    restTicks: c.restTicks ?? 0,
    surface: c.surface === true,
    slot: [fr(c.slot ? c.slot[0] : 0), fr(c.slot ? c.slot[1] : 0)],
    collEnabled: c.collEnabled !== false,
    gravEnabled: c.gravEnabled !== false,
    gravMult: fr(c.gravMult ?? 1),
    restDuration: c.restDuration ?? 3,
    maxStep: fr(c.maxStep ?? 0),
    localPoly: c.localPoly === true,
  };
  cases.push(rec);
}

const HEIGHTS = [1, 2, 16, 32, 100, 257, 4096, 65535, 100000];
const WIDTHS = [0, 1, 32, 100, 257, 4096];
const DTS = [0.125, 1 / 60, 0.5, 0.016];
const GRAVS = [0, 16, 80];

// A. top boundary: positions at/over H, motion toward the top
for (const H of HEIGHTS) {
  for (const dy of [0, 1, -1, H + 0.25, H * 2 + 3]) {
    addCase(`top H=${H} posy=${H + dy}`, {
      W: 32, H, dt: 0.125, world_g: 16,
      pos: [4.125, H + dy], vel: [0.5, 1],
      collEnabled: true, localPoly: true, maxStep: dy === 0 ? 0.25 : 0,
    });
  }
  for (const ny of [0, 1, 2]) {
    addCase(`top-ulp H=${H} posy=H-ulp*${ny}`, {
      W: 32, H, dt: 0.125, world_g: 16,
      pos: [4.125, addUlp(H, -ny)], vel: [0, 0.25],
      collEnabled: false, localPoly: false,
    });
  }
}

// B. rest at the top: zero surface delta, resting entity, zero velocity
for (const H of HEIGHTS) {
  for (const ticks of [0, 1, 2, 5]) {
    addCase(`rest-at-top H=${H} ticks=${ticks}`, {
      W: 32, H, dt: 0.125, world_g: 16,
      pos: [4.125, H], vel: [0, 0], surfVel: [0, 0], surfPos: [5, 3],
      resting: true, restTicks: ticks, surface: true, slot: [5, 3],
      collEnabled: true, localPoly: true,
    });
  }
}
// surface carry near the top with moving slots
for (const H of [32, 100]) {
  addCase(`carry top H=${H} delta=0`, {
    W: 32, H, dt: 0.125, world_g: 0,
    pos: [4.125, H], vel: [1, 1], surfVel: [4, 0], surfPos: [5, 3],
    surface: true, slot: [5, 3], collEnabled: true, localPoly: true,
  });
  addCase(`carry top H=${H} slot moves`, {
    W: 32, H, dt: 0.125, world_g: 0,
    pos: [4.125, H - 0.5], vel: [1, 1], surfVel: [4, 0], surfPos: [5, 3],
    surface: true, slot: [5.5, 3], collEnabled: false, localPoly: false,
  });
}

// C. x wrap
for (const W of WIDTHS) {
  for (const px of [-1000000, -W - 0.5, -W / 2, -1, 0, W / 2, W - 0.5, W, 1.5 * W + 0.25, 1000000]) {
    for (const vx of [-1000, -1, 0.333, 1, 1000]) {
      addCase(`wrap W=${W} px=${px} vx=${vx}`, {
        W, H: 100, dt: 0.125, world_g: 0,
        pos: [px, 40], vel: [vx, 0],
        collEnabled: true, localPoly: false,
      });
    }
  }
}

// D. deterministic random sweep
for (let k = 0; k < 120; k++) {
  const W = pick(WIDTHS);
  const H = pick(HEIGHTS);
  const dt = pick(DTS);
  const world_g = pick(GRAVS);
  const px = (rand() * 2 - 0.5) * Math.max(1, W * 3) + (rand() < 0.5 ? 0 : W * 0.5);
  const nearTop = rand() < 0.45;
  const py = nearTop
    ? H - Math.floor(rand() * 6) * Math.max(1, Math.abs(H) * 2e-7) + (rand() < 0.3 ? 0.5 : 0)
    : (rand() * 1.6 - 0.25) * H;
  const vx = (rand() * 2 - 1) * pick([0.25, 2, 8, 64]);
  const vy = (rand() * 2 - 1) * pick([0.25, 2, 8, 64]);
  const surface = rand() < 0.35;
  const resting = rand() < 0.22;
  const slotx = px + (rand() * 2 - 1) * 4;
  const sloty = py + (rand() * 2 - 1) * 4;
  addCase(`random #${k}`, {
    W, H, dt, world_g, liq: rand() < 0.3 ? 1 : 0,
    pos: [px, py], vel: [vx, vy],
    surfVel: surface ? [(rand() * 2 - 1) * 4, (rand() * 2 - 1) * 4] : [0, 0],
    surfPos: surface ? [slotx - (rand() * 2 - 1) * 0.5, sloty - 0.125] : [0, 0],
    resting, restTicks: Math.floor(rand() * 6),
    surface, slot: [slotx, sloty],
    collEnabled: rand() < 0.7,
    localPoly: rand() < 0.5,
    gravEnabled: rand() < 0.85,
    gravMult: pick([0, 0.5, 1, 2]),
    maxStep: pick([0, 0.25, 1]),
  });
}

const oracleLines = cases.map((c) => [
  c.W, c.H,
  hex8(f32bits(c.dt)), hex8(f32bits(c.world_g)), hex8(f32bits(c.liq)),
  hex8(f32bits(c.pos[0])), hex8(f32bits(c.pos[1])),
  hex8(f32bits(c.vel[0])), hex8(f32bits(c.vel[1])),
  hex8(f32bits(c.surfVel[0])), hex8(f32bits(c.surfVel[1])),
  hex8(f32bits(c.surfPos[0])), hex8(f32bits(c.surfPos[1])),
  c.resting ? 1 : 0, c.restTicks,
  c.surface ? 1 : 0, hex8(f32bits(c.slot[0])), hex8(f32bits(c.slot[1])),
  c.collEnabled ? 1 : 0, c.gravEnabled ? 1 : 0, hex8(f32bits(c.gravMult)),
  c.restDuration, hex8(f32bits(c.maxStep)),
].join(" ")).join("\n") + "\n";

fs.writeFileSync(path.join(outdir, "cases.json"), JSON.stringify(cases, null, 1));
fs.writeFileSync(path.join(outdir, "cases.txt"), oracleLines);
console.log(`gen_cases: ${cases.length} cases -> ${outdir}`);
