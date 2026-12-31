import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import { execFileSync } from "node:child_process";
import path from "node:path";
import { scanText } from "./check-comments.mjs";

const args = process.argv.slice(2);
let root = process.cwd();
let jsonOut = false;
for (let i = 0; i < args.length; i++) {
  if (args[i] === "--root" && args[i + 1]) root = path.resolve(args[++i]);
  else if (args[i] === "--json") jsonOut = true;
}

const errors = [];
const warnings = [];
const err = (rule, msg) => errors.push({ rule, msg });
const warn = (rule, msg) => warnings.push({ rule, msg });
const P = (...p) => path.join(root, ...p);
const exists = (...p) => existsSync(P(...p));
const readText = (...p) => readFileSync(P(...p), "utf8");
const readJson = (...p) => JSON.parse(readText(...p));

const TASK_STATUS = new Set(["todo", "claimed", "in_progress", "review", "done", "blocked"]);
const AGENT_STATUS = new Set(["idle", "offline", "blocked", "failed", "active", "completed"]);
const LOG_STATUS = new Set(["todo", "claimed", "in_progress", "review", "done", "blocked", "closed"]);
const LOG_ACTION = new Set(["claim", "start", "recon", "implement", "integrate", "gate", "fix", "verify", "accept", "reject", "commit", "docs", "process", "retry", "resume", "blocked", "report", "review", "done"]);
const CUTOVER = "2026-12-29T00:00:00Z";
const ISO = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d+)?Z$/;

let gitOk = false;
let gitHead = null;
const git = (...a) => {
  try {
    return execFileSync("git", ["-C", root, ...a], { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }).trim();
  } catch {
    return null;
  }
};
{
  const h = git("rev-parse", "--short", "HEAD");
  if (h) {
    gitOk = true;
    gitHead = h;
  } else warn("git-unavailable", "git repository not available at root; git-dependent checks skipped");
}
const isAncestor = (sha) => {
  if (!gitOk || !sha) return null;
  try {
    execFileSync("git", ["-C", root, "merge-base", "--is-ancestor", sha, "HEAD"], { stdio: "ignore" });
    return true;
  } catch {
    return false;
  }
};

// 1. main.blood and wiki plan
if (!exists("main.blood")) err("main-blood", "main.blood is missing");
if (!exists("wiki", "00-plan-modules.md")) err("wiki-plan", "wiki/00-plan-modules.md is missing");

// 2. coord/tasks.json
let tasks = [];
let doneCount = 0;
if (!exists("coord", "tasks.json")) {
  err("tasks-json", "coord/tasks.json is missing");
} else {
  let doc = null;
  try {
    doc = readJson("coord", "tasks.json");
  } catch (e) {
    err("tasks-json", `coord/tasks.json is not valid JSON: ${e.message}`);
  }
  if (doc) {
    if (!Array.isArray(doc.tasks)) err("tasks-json", "coord/tasks.json has no tasks array");
    else {
      tasks = doc.tasks;
      const doneNoCommit = [];
      const doneNoVerifier = [];
      const ids = new Set();
      const external = new Set(Array.isArray(doc.external_done) ? doc.external_done : []);
      for (const t of tasks) if (t && typeof t.id === "string") ids.add(t.id);
      const dup = tasks.map((t) => t && t.id).filter((id, i, a) => id && a.indexOf(id) !== i);
      for (const id of new Set(dup)) err("tasks-json", `duplicate task id ${id}`);
      tasks.forEach((t, i) => {
        const label = t && t.id ? t.id : `tasks[${i}]`;
        if (!t || typeof t !== "object") return err("tasks-json", `${label} is not an object`);
        if (!t.id || typeof t.id !== "string") err("tasks-json", `tasks[${i}] has no id`);
        if (!t.title || typeof t.title !== "string") err("tasks-json", `${label} has no title`);
        if (!TASK_STATUS.has(t.status)) err("tasks-json", `${label} has unknown status ${JSON.stringify(t.status)}`);
        if (t.status === "done") doneCount++;
        if (!Array.isArray(t.artifacts)) err("tasks-json", `${label} artifacts is not an array`);
        else {
          for (const a of t.artifacts) {
            if (typeof a !== "string") {
              err("tasks-json", `${label} has a non-string artifact`);
              continue;
            }
            if (/^(coord|wiki|docs|\.agents|scripts)\//.test(a) && !/\s/.test(a)) {
              if (!exists(a)) err("artifact-missing", `${label} artifact does not exist: ${a}`);
              else if (a.endsWith(".md") && statSync(P(a)).size === 0) err("artifact-empty", `${label} artifact is empty: ${a}`);
            }
          }
        }
        for (const dep of Array.isArray(t.deps) ? t.deps : []) {
          if (!ids.has(dep) && !external.has(dep)) err("tasks-json", `${label} depends on unknown task ${dep}`);
        }
        if (t.status === "done") {
          if (!t.commit) doneNoCommit.push(label);
          const arts = Array.isArray(t.artifacts) ? t.artifacts : [];
          if (!arts.some((a) => typeof a === "string" && /coord\/reports\/.*(ver|accept)/i.test(a))) doneNoVerifier.push(label);
        }
      });
      if (doneNoCommit.length) warn("tasks-done-commit", `${doneNoCommit.length} done tasks without a commit: ${doneNoCommit.join(", ")}`);
      if (doneNoVerifier.length) warn("tasks-done-verifier", `${doneNoVerifier.length} done tasks without a verifier report in artifacts: ${doneNoVerifier.join(", ")}`);
    }
    if (!doc.head || typeof doc.head !== "string") err("tasks-head", "coord/tasks.json has no head");
    else if (gitOk) {
      const anc = isAncestor(doc.head);
      if (anc === false) err("tasks-head", `tasks.json head ${doc.head} is not an ancestor of git HEAD ${gitHead}`);
    }
  }
}

// 3. coord/action-log.jsonl
let logRows = 0;
let legacyRows = 0;
if (!exists("coord", "action-log.jsonl")) {
  err("action-log", "coord/action-log.jsonl is missing");
} else {
  const lines = readText("coord", "action-log.jsonl").split(/\r?\n/).filter((l) => l.trim());
  logRows = lines.length;
  lines.forEach((line, i) => {
    const n = i + 1;
    let row = null;
    try {
      row = JSON.parse(line);
    } catch (e) {
      err("action-log", `line ${n} is not valid JSON: ${e.message}`);
      return;
    }
    if (!row || typeof row !== "object" || Array.isArray(row)) return err("action-log", `line ${n} is not an object`);
    if (!row.ts || typeof row.ts !== "string" || !ISO.test(row.ts)) err("action-log", `line ${n} has no ISO ts`);
    if (!row.action || typeof row.action !== "string") err("action-log", `line ${n} has no action`);
    if (row.ts && row.ts < CUTOVER) {
      legacyRows++;
      return;
    }
    for (const k of ["agent_id", "task_id", "status", "result"]) {
      if (row[k] === undefined || row[k] === null || row[k] === "") err("action-log", `line ${n} (${row.ts}) is missing ${k}`);
    }
    if (row.action && !LOG_ACTION.has(row.action)) err("action-log", `line ${n} (${row.ts}) has non-canonical action ${JSON.stringify(row.action)}`);
    if (row.status && !LOG_STATUS.has(row.status)) err("action-log", `line ${n} (${row.ts}) has unknown status ${JSON.stringify(row.status)}`);
    if (row.result !== undefined && row.result !== null && typeof row.result !== "string") err("action-log", `line ${n} (${row.ts}) result is not a string`);
  });
  if (legacyRows > 0) warn("action-log-legacy", `${legacyRows} legacy rows before ${CUTOVER} (canonical fields not enforced)`);
}

// 4. coord/reports
let reportCount = 0;
if (!exists("coord", "reports")) err("reports", "coord/reports is missing");
else {
  const files = readdirSync(P("coord", "reports"), { withFileTypes: true }).filter((f) => f.isFile() && f.name.endsWith(".md"));
  reportCount = files.length;
  for (const f of files) {
    const full = P("coord", "reports", f.name);
    if (statSync(full).size === 0) err("reports", `report is empty: coord/reports/${f.name}`);
    if (f.name.endsWith(".md") && !/^[A-Za-z0-9._-]+--[A-Za-z0-9._-]+--r\d+\.md$/.test(f.name)) warn("reports-name", `report name does not match <task>--<agent>--r<N>.md: ${f.name}`);
  }
}

// 5. coord/agents.json
if (!exists("coord", "agents.json")) err("agents-json", "coord/agents.json is missing");
else {
  try {
    const a = readJson("coord", "agents.json");
    if (!Array.isArray(a.agents)) err("agents-json", "coord/agents.json has no agents array");
    else a.agents.forEach((x, i) => {
      const label = x && x.agent_id ? x.agent_id : `agents[${i}]`;
      if (!x || !x.agent_id) err("agents-json", `${label} has no agent_id`);
      if (!x || !x.role) err("agents-json", `${label} has no role`);
      if (!x || !AGENT_STATUS.has(x.status)) err("agents-json", `${label} has unknown status ${JSON.stringify(x && x.status)}`);
    });
  } catch (e) {
    err("agents-json", `coord/agents.json is not valid JSON: ${e.message}`);
  }
}

// 6. status board
if (!exists("coord", "status-board.md")) err("status-board", "coord/status-board.md is missing");
else if (readText("coord", "status-board.md").trim().length === 0) err("status-board", "coord/status-board.md is empty");

// 7. dashboard snapshot matches coord files
let wikiCount = 0;
if (exists("wiki")) wikiCount = readdirSync(P("wiki"), { withFileTypes: true }).filter((f) => f.isFile() && f.name.endsWith(".md")).length;
if (!exists("coord", "dashboard", "index.html")) err("dashboard", "coord/dashboard/index.html is missing");
else {
  const html = readText("coord", "dashboard", "index.html");
  const scripts = [...html.matchAll(/<script([^>]*)>([\s\S]*?)<\/script>/g)];
  const jsonScript = scripts.find((m) => /application\/json/.test(m[1]));
  if (!jsonScript) err("dashboard", "coord/dashboard/index.html has no embedded JSON snapshot");
  else {
    let snap = null;
    try {
      snap = JSON.parse(jsonScript[2]);
    } catch (e) {
      err("dashboard", `embedded JSON snapshot is invalid: ${e.message}`);
    }
    if (snap) {
      const c = snap.counters || {};
      const expect = { total: tasks.length, done: doneCount, reports: reportCount, wiki: wikiCount, log: logRows };
      for (const [k, v] of Object.entries(expect)) {
        if (c[k] !== v) err("dashboard", `snapshot counters.${k}=${c[k]} != actual ${v}; rebuild with bun coord/dashboard/build.mjs`);
      }
      const head = snap.git && snap.git.head && snap.git.head.short;
      if (!head) err("dashboard", "snapshot has no git.head.short");
      else if (gitOk && isAncestor(head) === false) err("dashboard", `snapshot head ${head} is not an ancestor of git HEAD ${gitHead}; rebuild the dashboard`);
    }
  }
}

// 8. docs
for (const f of ["docs/WORKFLOW.md", "docs/GOALS.md", "docs/PRINCIPLES.md"]) {
  if (!exists(f)) err("docs", `${f} is missing`);
  else if (readText(f).trim().length === 0) err("docs", `${f} is empty`);
}
if (!exists("docs", "decisions.tsv")) err("decisions-tsv", "docs/decisions.tsv is missing");
else {
  const lines = readText("docs", "decisions.tsv").split(/\r?\n/).filter((l) => l.trim());
  if (lines.length === 0 || lines[0] !== "ts\tphase\tdecision\twhy\tevidence\tresult") err("decisions-tsv", "header must be ts<TAB>phase<TAB>decision<TAB>why<TAB>evidence<TAB>result");
  lines.slice(1).forEach((l, i) => {
    const cells = l.split("\t");
    if (cells.length !== 6) err("decisions-tsv", `row ${i + 2} has ${cells.length} cells, expected 6`);
    else if (!ISO.test(cells[0])) err("decisions-tsv", `row ${i + 2} has non-ISO ts ${JSON.stringify(cells[0])}`);
    else if (cells.slice(1).some((x) => x.trim() === "")) err("decisions-tsv", `row ${i + 2} has an empty cell`);
  });
}

// 9. skills
if (!exists(".agents", "skills")) err("skills", ".agents/skills is missing");
else {
  for (const d of readdirSync(P(".agents", "skills"), { withFileTypes: true }).filter((f) => f.isDirectory())) {
    const skill = path.join(".agents", "skills", d.name, "SKILL.md");
    if (!exists(skill)) {
      err("skills", `${skill} is missing`);
      continue;
    }
    const text = readText(skill);
    const fm = text.match(/^---\r?\n([\s\S]*?)\r?\n---/);
    if (!fm) {
      err("skills", `${skill} has no frontmatter`);
      continue;
    }
    if (!/^name:\s*\S+/m.test(fm[1])) err("skills", `${skill} frontmatter has no name`);
    if (!/^description:\s*\S+/m.test(fm[1])) err("skills", `${skill} frontmatter has no description`);
  }
  const vb = P(".agents", "skills", "verify-bloodbound");
  if (!exists(".agents", "skills", "verify-bloodbound", "features", "README.md")) err("skills", ".agents/skills/verify-bloodbound/features/README.md is missing");
  else {
    const readme = readFileSync(path.join(vb, "features", "README.md"), "utf8");
    for (const m of readme.matchAll(/\]\(\.\/([^)]+)\)/g)) {
      const target = path.join(".agents", "skills", "verify-bloodbound", "features", m[1]);
      if (!exists(target)) err("skills", `verify-bloodbound feature link does not resolve: features/${m[1]}`);
    }
  }
}

// 10. hygiene
if (exists("PIPELINE.md")) {
  const p = readText("PIPELINE.md");
  if (!p.includes("docs/WORKFLOW.md")) err("pipeline-pointer", "root PIPELINE.md must point to docs/WORKFLOW.md");
}
if (gitOk) {
  const tracked = (git("ls-files", "*.blood") || "").split(/\r?\n/).filter(Boolean);
  for (const f of tracked) {
    if (!(f === "main.blood" || f === "package.blood" || f === "workspace.blood" || f.startsWith("pkg/"))) err("hygiene", `unexpected tracked .blood file: ${f}`);
  }
}

// 10b. comment hygiene (see scripts/check-comments.mjs)
if (exists("main.blood")) {
  const findings = scanText(readText("main.blood"));
  for (const f of findings) err("comments", `main.blood:${f.line}: ${f.rule}: ${f.text.trim()}`);
}

// 11. agent contract budget and toolchain paths
const AGENTS_BUDGET = 2400;
if (exists("AGENTS.md")) {
  const size = statSync(P("AGENTS.md")).size;
  if (size > AGENTS_BUDGET) err("agents-budget", `AGENTS.md is ${size} bytes (budget ${AGENTS_BUDGET}); move detail into docs/WORKFLOW.md or a .agents/skills/ SKILL.md`);
}
const ACTIVE_BLOOD = "/d/Projects/BloodStarBound/.blood-0.0.28/bin/blood.exe";
const STALE_TOOLCHAIN = /RobloxExternal App|blood-runtime[\\/]bin[\\/]blood\.exe/;
const TOOLCHAIN_FILES = [
  "AGENTS.md",
  "README.md",
  "docs/WORKFLOW.md",
  ".agents/skills/verify-bloodbound/SKILL.md",
  ".agents/skills/verify-bloodbound/features/README.md",
  ".agents/skills/verify-bloodbound/features/gates-and-tests.md",
  ".agents/skills/verify-bloodbound/features/verification-scripts.md",
  ".agents/skills/verify-bloodbound/scripts/lib.sh",
  ".agents/skills/verify-bloodbound/scripts/doctor.sh",
];
for (const f of TOOLCHAIN_FILES) {
  if (!exists(f)) continue;
  readText(f).split(/\r?\n/).forEach((line, i) => {
    if (STALE_TOOLCHAIN.test(line) && !/previous|reference|stays/i.test(line)) err("toolchain", `${f}:${i + 1} names the previous compiler; use ${ACTIVE_BLOOD} (docs/WORKFLOW.md §4)`);
  });
}
for (const f of [".agents/skills/verify-bloodbound/scripts/lib.sh", ".agents/skills/verify-bloodbound/scripts/doctor.sh"]) {
  if (!exists(f)) continue;
  if (!readText(f).includes(ACTIVE_BLOOD)) err("toolchain", `${f} does not default to the active compiler ${ACTIVE_BLOOD} (docs/WORKFLOW.md §4)`);
}

// 12. verify-bloodbound SKILL.md script table
if (exists(".agents/skills/verify-bloodbound/SKILL.md")) {
  readText(".agents/skills/verify-bloodbound/SKILL.md").split(/\r?\n/).forEach((line, i) => {
    const m = line.match(/^\|\s*`scripts\/([^`]+)`\s*\|/);
    if (!m) return;
    if (!exists(".agents/skills/verify-bloodbound/scripts/" + m[1]) && !exists("scripts", m[1])) err("skill-scripts", `.agents/skills/verify-bloodbound/SKILL.md:${i + 1} lists scripts/${m[1]}, which does not exist`);
  });
}

const out = {
  root,
  head: gitHead,
  errors,
  warnings,
  summary: { errors: errors.length, warnings: warnings.length, tasks: tasks.length, done: doneCount, reports: reportCount, wiki: wikiCount, log: logRows },
};
if (jsonOut) {
  console.log(JSON.stringify(out, null, 1));
} else {
  for (const e of errors) console.log(`error ${e.rule}: ${e.msg}`);
  for (const w of warnings) console.log(`warning ${w.rule}: ${w.msg}`);
  console.log(`${errors.length === 0 ? "ok" : "failed"}: workflow check (${errors.length} errors, ${warnings.length} warnings)`);
}
process.exit(errors.length === 0 ? 0 : 1);
