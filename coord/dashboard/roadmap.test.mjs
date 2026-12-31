import { test, expect } from "bun:test";
import { PLAN_SEED, buildRoadmap, validatePlan } from "./plan.mjs";

function fixture() {
  return {
    schemaVersion: 1, planId: "test", revision: 1, scopeApproved: false,
    developmentBuild: { id: "b1", sourceCommit: "abc1234", exeSha256: "deadbeef" }, candidate: null,
    phases: [
      { id: "P0", title: "t0", requires: [], checks: [
        { id: "A", revision: 1, owner: "ORC", expect: "a", profiles: ["clean"], proof: ["log"] },
        { id: "B", revision: 1, owner: "RCN", expect: "b", profiles: ["clean"], proof: ["log"] },
      ] },
      { id: "P1", title: "t1", requires: ["P0"], checks: [
        { id: "C", revision: 1, owner: "ORC", expect: "c", profiles: ["clean"], proof: ["log"] },
      ] },
    ],
    definition: [{ id: "D1", label: "l", checkIds: ["A", "B", "C"] }],
    capabilities: [], blockers: [], decisions: [], gates: {},
  };
}
const run = (id, seq, checkId, extra = {}) => ({ type: "run", id, planId: "test", sequence: seq, buildId: "b1", checkId, checkRevision: 1, profile: "clean", result: "pass", authorIds: ["orc"], artifacts: [{ kind: "log", ref: "x" }], ...extra });
const verdict = (id, seq, runIds, extra = {}) => ({ type: "verdict", id, planId: "test", sequence: seq, runIds, verifierId: "ver", verdict: "ACCEPT", ...extra });
const evidence = (rows) => rows.map((r) => JSON.stringify(r)).join("\n");

test("seed renders as a draft: 9 phases, 20 checks, 7 definitions, next P0a", () => {
  const r = buildRoadmap({ plan: PLAN_SEED, planSource: "seed" });
  expect(r.valid).toBe(true);
  expect(r.phases.length).toBe(9);
  expect(r.phases.reduce((n, p) => n + p.checks.length, 0)).toBe(20);
  expect(r.definitions.length).toBe(7);
  expect(r.nextAction.checkId).toBe("P0a");
  expect(r.nextAction.owner).toBe("ORC");
  expect(r.release.state).toBe("no-candidate");
  expect(r.phases.find((p) => p.id === "P0").state).toBe("ready");
  expect(r.phases.find((p) => p.id === "P1").state).toBe("waiting");
});

test("missing plan yields roadmap unavailable", () => {
  const r = buildRoadmap({ plan: null, planError: "План ещё не подключён" });
  expect(r.available).toBe(false);
});

test("independent ACCEPT passes a check; next moves to the following check", () => {
  const r = buildRoadmap({ plan: fixture(), evidenceText: evidence([run("r1", 1, "A"), verdict("v1", 2, ["r1"])]) });
  const a = r.phases[0].checks.find((c) => c.id === "A");
  expect(a.state).toBe("pass");
  expect(r.nextAction.checkId).toBe("B");
});

test("author's own ACCEPT does not pass the check", () => {
  const r = buildRoadmap({ plan: fixture(), evidenceText: evidence([run("r1", 1, "A"), verdict("v1", 2, ["r1"], { verifierId: "orc" })]) });
  expect(r.phases[0].checks.find((c) => c.id === "A").state).toBe("review");
});

test("a newer failing run supersedes a prior pass", () => {
  const rows = [run("r1", 1, "A"), verdict("v1", 2, ["r1"]), run("r2", 3, "A", { result: "fail" })];
  const r = buildRoadmap({ plan: fixture(), evidenceText: evidence(rows) });
  expect(r.phases[0].checks.find((c) => c.id === "A").state).toBe("failed");
  expect(r.nextAction.checkId).toBe("A");
});

test("missing required profile keeps the check open", () => {
  const plan = fixture();
  plan.phases[0].checks[0].profiles = ["clean", "workshop"];
  const r = buildRoadmap({ plan, evidenceText: evidence([run("r1", 1, "A"), verdict("v1", 2, ["r1"])]) });
  const a = r.phases[0].checks.find((c) => c.id === "A");
  expect(a.state).toBe("open");
  expect(a.reasons.join(" ")).toContain("workshop");
});

test("cyclic and malformed plans are rejected with diagnostics", () => {
  const plan = fixture();
  plan.phases[1].requires = ["P0"];
  plan.phases[0].requires = ["P1"];
  expect(validatePlan(plan).join(" ")).toContain("цикл");
  const r = buildRoadmap({ plan });
  expect(r.valid).toBe(false);
});

test("release is ready only with all checks passed, scope approved and no open blockers", () => {
  const plan = fixture();
  plan.candidate = { id: "c1" };
  plan.scopeApproved = true;
  const rows = [run("r1", 1, "A", { buildId: "c1" }), verdict("v1", 2, ["r1"]), run("r2", 3, "B", { buildId: "c1" }), verdict("v2", 4, ["r2"]), run("r3", 5, "C", { buildId: "c1" }), verdict("v3", 6, ["r3"])];
  let r = buildRoadmap({ plan, evidenceText: evidence(rows) });
  expect(r.release.state).toBe("ready");
  r = buildRoadmap({ plan, evidenceText: evidence([...rows, { type: "releaseDecision", id: "d1", planId: "test", sequence: 7, buildId: "c1" }]) });
  expect(r.release.state).toBe("published");
  plan.scopeApproved = false;
  r = buildRoadmap({ plan, evidenceText: evidence(rows) });
  expect(r.release.state).toBe("in-progress");
});
