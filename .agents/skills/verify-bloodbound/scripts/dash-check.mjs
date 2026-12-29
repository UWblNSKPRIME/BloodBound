import { readFileSync } from "node:fs";
const h = readFileSync(process.argv[2], "utf8");
const scripts = [...h.matchAll(/<script([^>]*)>([\s\S]*?)<\/script>/g)];
let ok = 0;
for (const m of scripts) {
  if (/application\/json/.test(m[1])) {
    const d = JSON.parse(m[2]);
    console.log("snapshot:", "tasks", d.counters.total, "done", d.counters.done, "reports", d.reports.length, "nextSteps", (d.nextSteps || []).length, "leaseTtlMin", d.leaseTtlMin, "ready", d.counters.ready, "waiting", d.counters.waiting);
    continue;
  }
  new Function(m[2]);
  ok++;
}
console.log("inline client scripts parsed ok:", ok, "of", scripts.length);
