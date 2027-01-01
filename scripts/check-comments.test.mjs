import { test, expect } from "bun:test";
import { scanText } from "./check-comments.mjs";

const rules = (src) => scanText(src).map((f) => `${f.line}:${f.rule}`);

test("separators are flagged", () => {
  expect(rules("let a = 1\n// ====================\nlet b = 2\n")).toEqual(["2:separator"]);
});

test("commented-out code is flagged, provenance prose is not", () => {
  const src = [
    "//   return jsonMerge(base.query(key, Null), value);",
    "// destroy (cpp:211-220): withDestruction -> ttl := 0",
    "// let the cell expire (dt 2.5 -> TTL -0.5), then restore readiness",
  ].join("\n");
  expect(rules(src)).toEqual(["1:commented-out-code"]);
});

test("one-word test labels are flagged", () => {
  const src = ["test \"x\" {", "    // uninit", "    let a = prj_uninit()", "    // golden vector from StarProjectile.cpp:170-174", "    assert a == b", "}"].join("\n");
  expect(rules(src)).toEqual(["2:label"]);
});

test("provenance labels are kept", () => {
  const src = ["// StarProjectile.cpp:170-174", "let a = 1", "// Deferred: E222b", "let b = 2", "// V4: full map (begin 1, end 3 -> capacity 2)", "assert a == 1"].join("\n");
  expect(rules(src)).toEqual([]);
});

test("multi-line comment blocks are not treated as labels", () => {
  const src = ["// restore state", "// after init", "let a = reset()"].join("\n");
  expect(rules(src)).toEqual([]);
});

test("narrative-keyword flags policy and exit-code sheets", () => {
  const src = [
    "// ----- P1a-2: dynamic SDL3 loader, window + GL context bring-up -----",
    "// Policy: wiki/m23g-window-gpu-backend.md (SDL3.dll search exe dir -> PATH)",
    "// Exit codes: 0 ok, 2 SDL3.dll unavailable, 3 symbols missing.",
  ].join("\n");
  expect(rules(src)).toContain("2:narrative-keyword");
  expect(rules(src)).toContain("3:narrative-keyword");
});

test("narrative-block flags a citation-free prose paragraph", () => {
  const src = [
    "// Pak sources open through PakhIndex and live_json runs the pord patch planner.",
    "// addSource registers the .patch of the base pak and the .patch.lua of the second pak.",
    "// The registry applies the patches in the order the sources were registered.",
    "// The plan is deterministic for a fixed source list and target set.",
  ].join("\n");
  expect(rules(src)).toContain("1:narrative-block");
});

test("single provenance line beside code is kept", () => {
  const src = [
    "// P1a-3: run/processEvents loop; application/StarMainApplication_sdl.cpp:646-797,1074-1160.",
    "let x = 1",
  ].join("\n");
  expect(rules(src)).toEqual([]);
});
