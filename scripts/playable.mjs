#!/usr/bin/env bun
// Playable-release harness. One command runs every sub-check of a phase and writes one run
// directory: manifest, per-check logs, results and a short report. See docs/playable-release-plan.md.
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import path from "node:path";
import { tmpdir } from "node:os";
import { scanText } from "./check-comments.mjs";

const ROOT = path.resolve(import.meta.dir, "..");
const BLOOD = process.env.BLOOD_EXE || "D:/Projects/BloodStarBound/.blood-0.0.28/bin/blood.exe";
const BLOOD_CACHE = process.env.BLOOD_CACHE_DIR || "D:\\Projects\\BloodStarBound\\.blood-0.0.28\\cache";
const BLOOD_RUN = process.env.BLOOD_RUN || "C:/Users/freska/.capy/artifacts/captain-midori/scripts/blood-run.sh";
const STEAM = process.env.BLOODBOUND_STEAM || "D:/Steam/steamapps/common/Starbound";
const WORKSHOP = process.env.BLOODBOUND_WORKSHOP || "D:/Steam/steamapps/workshop/content/211820";
const RUNS_DIR = process.env.PLAYABLE_RUNS || "D:/Projects/BloodStarBound/.playable-runs";
const EXE = path.join(ROOT, "bloodbound.exe");

const SCENARIOS = {
  baseline: {
    command: "baseline",
    revision: 1,
    checks: [
      { id: "gate.check", kind: "blood", args: ["check", "main.blood"], expect: /ok: check/ },
      { id: "gate.tests", kind: "blood", args: ["test", "--engine", "native", "main.blood"], expect: /failed=0/ },
      { id: "gate.lint", kind: "blood", args: ["lint", "main.blood"], expect: null, errorLines: ": error lint", maxErrors: 0 },
      { id: "gate.build", kind: "blood", args: ["build", "--release", "--opt", "2", "-o", "bloodbound.exe"], expect: /built/ },
      { id: "profile.clean", kind: "exe", args: ["--check", "--clean", "--steam", STEAM], expect: /OK \d+ sources/ },
      { id: "profile.workshop", kind: "exe", args: ["--workshop", WORKSHOP], expect: /OK \d+ sources[\s\S]*Loaded \/interface\/title\/starbound\.png/ },
      {
        id: "reference.title-config",
        kind: "reference",
        asset: "/interface/windowconfig/title.config",
        args: ["--json", "/interface/windowconfig/title.config", "--workshop", WORKSHOP],
        expect: /OK \d+ sources/,
      },
      {
        id: "profile.missing-pak",
        kind: "exe",
        args: ["--check", "--clean", "--pak", path.join(RUNS_DIR, "no-such-base.pak"), "--steam", STEAM],
        expect: /BloodBound error - Missing/,
        expectNonZero: true,
      },
    ],
  },
  title: {
    command: "title",
    revision: 1,
    checks: [
      { id: "entry.noargs", kind: "exe", args: [], expect: /SDL_CreateWindow failed/, expectNonZero: true },
      { id: "entry.help", kind: "exe", args: ["--help"], expect: /--workshop DIR/ },
      { id: "entry.preview", kind: "exe", args: ["--check", "--workshop", WORKSHOP], expect: /OK \d+ sources/ },
    ],
  },
  session: { command: "session", revision: 0, checks: [] },
  enter: { command: "enter", revision: 0, checks: [] },
  release: { command: "release", revision: 0, checks: [] },
};

function sha256(file) {
  if (!existsSync(file)) return null;
  return createHash("sha256").update(readFileSync(file)).digest("hex");
}

function blood(args, logFile, timeout) {
  const inner = [BLOOD, ...args];
  const useWrapper = existsSync(BLOOD_RUN);
  const cmd = useWrapper ? "bash" : BLOOD;
  const argv = useWrapper ? [BLOOD_RUN, ...inner] : args;
  return spawnSync(cmd, argv, {
    cwd: ROOT,
    env: { ...process.env, ...HEADLESS_ENV, BLOOD_CACHE_DIR: BLOOD_CACHE },
    encoding: "utf8",
    timeout,
    maxBuffer: 128 * 1024 * 1024,
  });
}

const HEADLESS_ENV = { SDL_VIDEODRIVER: "dummy", SDL_AUDIODRIVER: "dummy" };

function exe(args, timeout, env) {
  return spawnSync(EXE, args, { cwd: ROOT, encoding: "utf8", timeout, maxBuffer: 32 * 1024 * 1024, env: { ...process.env, ...HEADLESS_ENV, ...(env ?? {}) } });
}

function parseSources(text) {
  const out = [];
  for (const line of text.split(/\r?\n/)) {
    const m = /^\[(\d+)\] (.+?) \((.+?)\) (.+)$/.exec(line);
    if (m) out.push({ index: Number(m[1]), name: m[2], detail: m[3], path: m[4] });
  }
  return out;
}

function stamp(date) {
  return date.toISOString().replace(/[-:]/g, "").replace(/\..*/, "Z");
}

function referenceDocument(output) {
  const line = output
    .split(/\r?\n/)
    .find((l) => l.startsWith("{") && l.trim().endsWith("}"));
  if (!line) return null;
  try {
    return JSON.parse(line);
  } catch {
    return null;
  }
}

function runCheck(check, runDir, timeoutMs) {
  const logFile = path.join(runDir, "logs", `${check.id}.log`);
  const started = Date.now();
  const r = check.kind === "exe" || check.kind === "reference" ? exe(check.args, timeoutMs, check.env) : blood(check.args, logFile, timeoutMs);
  const output = `${r.stdout ?? ""}${r.stderr ?? ""}`;
  writeFileSync(logFile, output);
  const exitCode = r.status ?? (r.error ? 1 : 0);
  const errorLines = check.errorLines ? output.split(/\r?\n/).filter((l) => l.includes(check.errorLines)).length : 0;
  let ok;
  if (check.errorLines) ok = errorLines <= (check.maxErrors ?? 0);
  else if (check.expectNonZero) ok = exitCode !== 0 && (!check.expect || check.expect.test(output));
  else ok = exitCode === 0 && (!check.expect || check.expect.test(output));
  const result = {
    id: check.id,
    ok,
    exitCode,
    timedOut: r.error?.code === "ETIMEDOUT" || Boolean(r.signal),
    durationMs: Date.now() - started,
    log: path.relative(runDir, logFile),
    expected: check.expectNonZero ? "non-zero exit and diagnostic" : check.expect ? String(check.expect) : `<=${check.maxErrors ?? 0} ${check.errorLines ?? ""}`.trim(),
    actual: check.errorLines ? `${errorLines} ${check.errorLines}` : output.trim().split(/\r?\n/).slice(-2).join(" | ").slice(0, 300),
  };
  if (check.kind === "reference") {
    const doc = referenceDocument(output);
    const line = output.split(/\r?\n/).find((l) => l.startsWith("{") && l.trim().endsWith("}")) ?? "";
    writeFileSync(path.join(runDir, "references", `${check.asset.replace(/[^a-z0-9.]/gi, "_")}.json`), line);
    result.reference = {
      asset: check.asset,
      parsed: Boolean(doc),
      bytes: Buffer.byteLength(line),
      sha256: createHash("sha256").update(line).digest("hex"),
      command: `${path.basename(EXE)} ${check.args.join(" ")}`,
    };
    if (!doc) ok = false;
    result.ok = ok;
    result.actual = doc ? `json ${result.reference.bytes} B sha256 ${result.reference.sha256.slice(0, 16)}…` : "no JSON document in output";
  }
  if (check.kind === "blood" && check.id === "gate.tests") {
    const m = /executed=(\d+) passed=(\d+) failed=(\d+)/.exec(output);
    if (m) result.counts = { executed: Number(m[1]), passed: Number(m[2]), failed: Number(m[3]) };
  }
  return result;
}

function runScenario(name, opts) {
  const startedAt = new Date();
  const runId = `${stamp(startedAt)}-${opts.seed}`;
  const runDir = path.join(opts.out || RUNS_DIR, runId);
  mkdirSync(path.join(runDir, "logs"), { recursive: true });
  mkdirSync(path.join(runDir, "references"), { recursive: true });

  const scenario = SCENARIOS[name];
  const manifest = {
    runId,
    scenario: scenario.command,
    name,
    scenarioRevision: scenario.revision,
    startedAt: startedAt.toISOString(),
    seed: opts.seed,
    environment: {
      platform: process.platform,
      arch: process.arch,
      bun: Bun.version,
      host: process.env.COMPUTERNAME || null,
      steam: STEAM,
      workshop: WORKSHOP,
      blood: BLOOD,
      bloodCache: BLOOD_CACHE,
    },
    inputs: {
      mainBlood: { lines: existsSync(path.join(ROOT, "main.blood")) ? readFileSync(path.join(ROOT, "main.blood"), "utf8").split(/\r?\n/).length - 1 : null, sha256: sha256(path.join(ROOT, "main.blood")) },
      packageBlood: sha256(path.join(ROOT, "package.blood")),
      workspaceBlood: sha256(path.join(ROOT, "workspace.blood")),
      tasks: sha256(path.join(ROOT, "coord", "tasks.json")),
      settings: sha256(path.join(ROOT, "coord", "status-board.md")),
      exeBefore: sha256(EXE),
    },
  };

  const results = [];
  for (const check of scenario.checks) {
    if (opts.skipGates && check.kind === "blood") {
      results.push({ id: check.id, ok: null, skipped: true, reason: "--skip-gates" });
      continue;
    }
    results.push(runCheck(check, runDir, opts.timeoutMs));
    process.stdout.write(`${results.at(-1).ok ? "ok  " : results.at(-1).skipped ? "skip" : "FAIL"} ${check.id}\n`);
  }

  const references = Object.fromEntries(results.filter((r) => r.reference).map((r) => [r.reference.asset, r.reference]));
  const manifestAfter = {
    ...manifest,
    references,
    finishedAt: new Date().toISOString(),
    outputs: { exeAfter: sha256(EXE), exeBytes: existsSync(EXE) ? statSync(EXE).size : null },
  };
  const previewCheck = results.find((r) => r.id === "profile.workshop");
  if (previewCheck && existsSync(path.join(runDir, previewCheck.log))) {
    manifestAfter.sources = parseSources(readFileSync(path.join(runDir, previewCheck.log), "utf8"));
  }

  writeFileSync(path.join(runDir, "manifest.json"), JSON.stringify(manifestAfter, null, 2));
  writeFileSync(path.join(runDir, "results.json"), JSON.stringify({ runId, results }, null, 2));

  const failed = results.filter((r) => r && r.ok === false);
  const skipped = results.filter((r) => r && r.skipped);
  const report = [
    `# Playable ${name} run ${runId}`,
    "",
    `- scenario: baseline r${scenario.revision}; seed ${opts.seed}`,
    `- started: ${manifestAfter.startedAt}; finished: ${manifestAfter.finishedAt}`,
    `- inputs: main.blood ${manifestAfter.inputs.mainBlood.sha256}; exe ${manifestAfter.outputs.exeAfter}`,
    `- sources: ${(manifestAfter.sources ?? []).length}`,
    "",
    "| check | result | exit | what was observed |",
    "|---|---|---|---|",
    ...results.map((r) => `| ${r.id} | ${r.skipped ? "skipped" : r.ok ? "pass" : "FAIL"} | ${r.exitCode ?? ""} | ${(r.actual ?? r.reason ?? "").replace(/\|/g, "/")} |`),
    "",
    failed.length ? `Verdict: FAIL (${failed.length} failing checks)` : skipped.length ? "Verdict: PARTIAL (checks skipped)" : "Verdict: PASS",
    "",
  ].join("\n");
  writeFileSync(path.join(runDir, "report.md"), report);

  console.log(`run dir: ${runDir}`);
  console.log(failed.length ? `${name} FAIL: ${failed.map((r) => r.id).join(", ")}` : `${name} PASS`);
  return failed.length ? 1 : 0;
}

function nativePath(p) {
  if (p.startsWith("/tmp/")) return path.join(tmpdir(), p.slice(5));
  const drive = /^\/([a-zA-Z])\//.exec(p);
  if (drive) return `${drive[1].toUpperCase()}:/${p.slice(3)}`;
  return p;
}

function checkParts(files) {
  if (!files.length) {
    console.error("playable parts: name at least one part file");
    return 64;
  }
  let bad = 0;
  for (const raw of files) {
    const file = nativePath(raw);
    if (!existsSync(file)) {
      console.error(`playable parts: missing ${file}`);
      bad += 1;
      continue;
    }
    const findings = scanText(readFileSync(file, "utf8"));
    for (const f of findings) {
      console.error(`${file}:${f.line}: ${f.rule}: ${f.text.trim()}`);
    }
    bad += findings.length;
    if (!findings.length) console.log(`ok   ${file}`);
  }
  if (bad) console.error(`parts comment hygiene: ${bad} finding(s)`);
  return bad ? 1 : 0;
}

function notYet(name) {
  console.error(`playable ${name}: сценарий ещё не создан (P0 создаёт только baseline)`);
  return 2;
}

function usage() {
  console.log("usage: bun scripts/playable.mjs <baseline|title|session|enter|release> [--seed N] [--out DIR] [--skip-gates] [--timeout-ms N]");
  console.log("       bun scripts/playable.mjs parts <file>...   (comment hygiene on sandbox parts before append)");
}

const argv = process.argv.slice(2);
const command = argv[0] && !argv[0].startsWith("-") ? argv[0] : "baseline";
const flag = (name, fallback) => {
  const i = argv.indexOf(name);
  return i >= 0 && argv[i + 1] ? argv[i + 1] : fallback;
};
const opts = {
  seed: Number(flag("--seed", "42")),
  out: flag("--out", ""),
  timeoutMs: Number(flag("--timeout-ms", String(45 * 60 * 1000))),
  skipGates: argv.includes("--skip-gates"),
};

if (argv.includes("--help") || argv.includes("-h")) {
  usage();
  process.exit(0);
}
if (command !== "parts" && !(command in SCENARIOS)) {
  console.error(`playable: unknown command ${command}`);
  usage();
  process.exit(64);
}
if (command === "parts") process.exit(checkParts(argv.slice(1).filter((a) => !a.startsWith("-"))));
if (SCENARIOS[command].checks.length === 0) process.exit(notYet(command));
process.exit(runScenario(command, opts));
