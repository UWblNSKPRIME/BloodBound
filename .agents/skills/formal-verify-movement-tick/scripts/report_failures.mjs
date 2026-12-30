// Print the generated cases that failed, with their inputs and oracle expectation.
// Usage: node report_failures.mjs <workdir>

import fs from "node:fs";

const workdir = process.argv[2];
const cases = JSON.parse(fs.readFileSync(`${workdir}/cases.json`, "utf8"));
const expected = fs.readFileSync(`${workdir}/expected.txt`, "utf8").trim().split(/\r?\n/);
const log = fs.readFileSync(`${workdir}/check.log`, "utf8");

const ids = new Set();
for (const line of log.split(/\r?\n/)) {
  const m = line.match(/bloodbound\.FVMT (\d{4})/);
  if (m && /fail|panic|assert|error/i.test(line)) ids.add(Number(m[1]));
}
const failed = [...ids].sort((a, b) => a - b);
if (!failed.length) {
  console.log("report_failures: no failing test line matched; inspect " + workdir + "/check.log");
  process.exit(0);
}
console.log(`report_failures: ${failed.length} failing case(s)`);
for (const id of failed.slice(0, 40)) {
  const c = cases[id];
  const [ex, ey, eticks, erest] = expected[id].split(/\s+/);
  console.log(
    `- case ${String(id).padStart(4, "0")} (${c.label}): world ${c.W}x${c.H} dt=${c.dt} world_g=${c.world_g} ` +
    `pos=(${c.pos[0]},${c.pos[1]}) vel=(${c.vel[0]},${c.vel[1]}) resting=${c.resting} restTicks=${c.restTicks} ` +
    `surface=${c.surface} coll=${c.collEnabled} local=${c.localPoly} maxStep=${c.maxStep} -> expected ` +
    `pos=(${ex},${ey}) restTicks=${eticks} resting=${erest}`
  );
}
if (failed.length > 40) console.log(`... and ${failed.length - 40} more`);
