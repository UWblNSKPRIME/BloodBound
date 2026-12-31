import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, statSync, unlinkSync, writeFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import os from "node:os";
import path from "node:path";

const repo = path.resolve(process.argv[2] || path.join(import.meta.dirname, ".."));
const tmp = mkdtempSync(path.join(os.tmpdir(), "check-workflow-"));
const base = path.join(tmp, "base");
const work = path.join(tmp, "work");
const copyList = [".git", "coord", "docs", "wiki", ".agents", "scripts", "main.blood", "package.blood", "workspace.blood", "PIPELINE.md", "AGENTS.md", "README.md"];
mkdirSync(base);
for (const item of copyList) {
  const src = path.join(repo, item);
  if (existsSync(src)) cpSync(src, path.join(base, item), { recursive: true });
}
cpSync(base, work, { recursive: true });

const checker = path.join(work, "scripts", "check-workflow.mjs");
const run = () => {
  try {
    const out = execFileSync(process.execPath, [checker, "--root", work], { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] });
    return { code: 0, out };
  } catch (e) {
    return { code: e.status ?? 1, out: (e.stdout || "") + (e.stderr || "") };
  }
};

const changed = new Set();
const P = (...p) => path.join(work, ...p);
const touch = (rel) => changed.add(rel);
const read = (rel) => readFileSync(P(rel), "utf8");
const write = (rel, text) => {
  touch(rel);
  mkdirSync(path.dirname(P(rel)), { recursive: true });
  writeFileSync(P(rel), text);
};
const readJson = (rel) => JSON.parse(read(rel));
const writeJson = (rel, v) => write(rel, JSON.stringify(v, null, 2) + "\n");
const remove = (rel) => {
  touch(rel);
  if (existsSync(P(rel))) unlinkSync(P(rel));
};
const restore = () => {
  for (const rel of changed) {
    const src = path.join(base, rel);
    const dst = P(rel);
    if (existsSync(src)) {
      mkdirSync(path.dirname(dst), { recursive: true });
      cpSync(src, dst, { recursive: true });
    } else if (existsSync(dst)) rmSync(dst, { recursive: true, force: true });
  }
  changed.clear();
  try {
    execFileSync("git", ["-C", work, "reset", "-q"], { stdio: "ignore" });
  } catch {}
};

const now = new Date().toISOString().replace(/\.\d+Z$/, "Z");
const logLine = (obj) => {
  const rel = "coord/action-log.jsonl";
  write(rel, read(rel).replace(/\s*$/, "\n") + JSON.stringify(obj) + "\n");
};
const validRow = { ts: now, agent_id: "capy-selftest", task_id: "E220-T1", action: "implement", status: "in_progress", result: "ok" };

const wikiFiles = readdirSync(P("wiki")).filter((f) => f.endsWith(".md")).sort();
const artifactsText = read("coord/tasks.json");
const freeWiki = wikiFiles.find((f) => !artifactsText.includes(`wiki/${f}`)) || wikiFiles[0];

const mutations = [
  {
    name: "tasks.json invalid JSON",
    rule: "tasks-json",
    apply: () => write("coord/tasks.json", "{ not json"),
  },
  {
    name: "task without title",
    rule: "tasks-json",
    apply: () => {
      const t = readJson("coord/tasks.json");
      delete t.tasks[0].title;
      writeJson("coord/tasks.json", t);
    },
  },
  {
    name: "task with unknown status",
    rule: "tasks-json",
    apply: () => {
      const t = readJson("coord/tasks.json");
      t.tasks[0].status = "finished";
      writeJson("coord/tasks.json", t);
    },
  },
  {
    name: "task with missing artifact",
    rule: "artifact-missing",
    apply: () => {
      const t = readJson("coord/tasks.json");
      const done = t.tasks.find((x) => x.status === "done") || t.tasks[0];
      done.artifacts = [...(done.artifacts || []), "coord/reports/NOPE-T1--ghost--r1.md"];
      writeJson("coord/tasks.json", t);
    },
  },
  {
    name: "task depending on unknown task",
    rule: "tasks-json",
    apply: () => {
      const t = readJson("coord/tasks.json");
      t.tasks[0].deps = [...(t.tasks[0].deps || []), "E999-Z9"];
      writeJson("coord/tasks.json", t);
    },
  },
  {
    name: "tasks.json head not an ancestor of HEAD",
    rule: "tasks-head",
    apply: () => {
      const t = readJson("coord/tasks.json");
      t.head = "0".repeat(40);
      writeJson("coord/tasks.json", t);
    },
  },
  {
    name: "action-log invalid JSON line",
    rule: "action-log",
    apply: () => {
      const rel = "coord/action-log.jsonl";
      write(rel, read(rel).replace(/\s*$/, "\n") + "{broken\n");
    },
  },
  {
    name: "post-cutover action-log row without result",
    rule: "action-log",
    apply: () => {
      const row = { ...validRow };
      delete row.result;
      logLine(row);
    },
  },
  {
    name: "post-cutover action-log row with non-canonical action",
    rule: "action-log",
    apply: () => logLine({ ...validRow, action: "frobnicate" }),
  },
  {
    name: "post-cutover action-log row with unknown status",
    rule: "action-log",
    apply: () => logLine({ ...validRow, status: "weird" }),
  },
  {
    name: "empty report file",
    rule: "reports",
    apply: () => write("coord/reports/ZZZ-T1--selftest--r1.md", ""),
  },
  {
    name: "agent with unknown status",
    rule: "agents-json",
    apply: () => {
      const a = readJson("coord/agents.json");
      a.agents[0].status = "sleeping";
      writeJson("coord/agents.json", a);
    },
  },
  {
    name: "empty status board",
    rule: "status-board",
    apply: () => write("coord/status-board.md", "  \n"),
  },
  {
    name: "dashboard counter mismatch (snapshot wiki count)",
    rule: "dashboard",
    apply: () => {
      const rel = "coord/dashboard/index.html";
      const html = read(rel);
      const m = html.match(/<script([^>]*)>([\s\S]*?)<\/script>/g).find((s) => /application\/json/.test(s));
      const snap = JSON.parse(m.replace(/^<script[^>]*>/, "").replace(/<\/script>$/, ""));
      snap.counters.wiki = snap.counters.wiki + 1;
      write(rel, html.replace(m, `<script type="application/json" id="snapshot-data">\n${JSON.stringify(snap)}\n</script>`));
    },
  },
  {
    name: "dashboard drift after deleting a wiki file",
    rule: "dashboard",
    apply: () => remove(`wiki/${freeWiki}`),
  },
  {
    name: "dashboard head not an ancestor of HEAD",
    rule: "dashboard",
    apply: () => {
      const rel = "coord/dashboard/index.html";
      const html = read(rel);
      const m = html.match(/<script([^>]*)>([\s\S]*?)<\/script>/g).find((s) => /application\/json/.test(s));
      const snap = JSON.parse(m.replace(/^<script[^>]*>/, "").replace(/<\/script>$/, ""));
      snap.git.head.short = "0".repeat(7);
      write(rel, html.replace(m, `<script type="application/json" id="snapshot-data">\n${JSON.stringify(snap)}\n</script>`));
    },
  },
  {
    name: "decisions.tsv row with 5 cells",
    rule: "decisions-tsv",
    apply: () => {
      const rel = "docs/decisions.tsv";
      write(rel, read(rel).replace(/\s*$/, "\n") + [now, "test", "decision", "why", "evidence"].join("\t") + "\n");
    },
  },
  {
    name: "missing docs/GOALS.md",
    rule: "docs",
    apply: () => remove("docs/GOALS.md"),
  },
  {
    name: "skill without description",
    rule: "skills",
    apply: () => {
      const rel = ".agents/skills/sharpen/SKILL.md";
      write(rel, read(rel).replace(/^description:.*$/m, ""));
    },
  },
  {
    name: "broken verify-bloodbound feature link",
    rule: "skills",
    apply: () => remove(".agents/skills/verify-bloodbound/features/dashboard.md"),
  },
  {
    name: "PIPELINE.md without pointer to docs/WORKFLOW.md",
    rule: "pipeline-pointer",
    apply: () => write("PIPELINE.md", "# Pipeline\n\nSee the old pipeline.\n"),
  },
  {
    name: "stray tracked .blood file",
    rule: "hygiene",
    apply: () => {
      write("probe-extra.blood", "// stray\n");
      try {
        execFileSync("git", ["-C", work, "add", "-f", "probe-extra.blood"], { stdio: "ignore" });
      } catch {}
    },
  },
  {
    name: "AGENTS.md over the always-on budget",
    rule: "agents-budget",
    apply: () => write("AGENTS.md", read("AGENTS.md") + "\n" + "x".repeat(2400) + "\n"),
  },
  {
    name: "stale compiler path in agent docs",
    rule: "toolchain",
    apply: () => write("README.md", read("README.md") + '\n`/d/Projects/RobloxExternal App/blood-runtime/bin/blood.exe`\n'),
  },
  {
    name: "verify script defaults to the previous compiler",
    rule: "toolchain",
    apply: () => write(".agents/skills/verify-bloodbound/scripts/lib.sh", read(".agents/skills/verify-bloodbound/scripts/lib.sh").replaceAll(".blood-0.0.28/bin/blood.exe", "RobloxExternal App/blood-runtime/bin/blood.exe")),
  },
  {
    name: "verify skill lists a missing script",
    rule: "skill-scripts",
    apply: () => write(".agents/skills/verify-bloodbound/SKILL.md", read(".agents/skills/verify-bloodbound/SKILL.md") + "\n| `scripts/ghost.sh` | missing | `bash scripts/ghost.sh` |\n"),
  },
];

let failures = 0;
const baseline = run();
if (baseline.code !== 0) {
  failures++;
  console.log(`FAIL baseline: expected exit 0, got ${baseline.code}`);
  console.log(baseline.out);
} else {
  console.log(`ok baseline: exit 0 (${baseline.out.trim().split(/\r?\n/).pop()})`);
}

for (const m of mutations) {
  m.apply();
  const r = run();
  restore();
  const needle = `error ${m.rule}:`;
  const caught = r.code === 1 && r.out.includes(needle);
  if (caught) console.log(`ok ${m.name}: exit 1, ${needle}`);
  else {
    failures++;
    console.log(`FAIL ${m.name}: expected exit 1 with ${needle}, got exit ${r.code}`);
    console.log(r.out.split(/\r?\n/).slice(0, 12).join("\n"));
  }
}

if (failures === 0) {
  rmSync(tmp, { recursive: true, force: true });
  console.log(`ok: ${mutations.length} mutations caught, baseline clean`);
  process.exit(0);
} else {
  console.log(`failed: ${failures} of ${mutations.length + 1} checks failed; work copy kept at ${work}`);
  process.exit(1);
}
