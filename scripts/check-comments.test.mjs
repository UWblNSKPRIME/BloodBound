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
