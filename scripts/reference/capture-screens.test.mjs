import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

import { checkStates, listCaptures, parseArgs } from "./lib/screens-args.mjs";

const states = JSON.parse(readFileSync(new URL("./screen-states.json", import.meta.url), "utf8")).captures;
const index = JSON.parse(readFileSync(new URL("../../reference/screenshots-corrected/index.json", import.meta.url), "utf8"));

test("arguments take their defaults", () => {
  const args = parseArgs([]);
  assert.equal(args.port, 3720);
  assert.equal(args.against, "corrected");
  assert.equal(args.only, null);
});

test("arguments read values and refuse a wrong reference set", () => {
  assert.equal(parseArgs(["--only=d1-home", "--against=original"]).only, "d1-home");
  assert.throws(() => parseArgs(["--against=other"]));
});

test("the states file is well formed", () => {
  assert.deepEqual(checkStates(states), []);
});

test("the states file lists the 26 reference captures", () => {
  const files = listCaptures(states).map((shot) => shot.file).sort();
  assert.equal(files.length, 26);
  assert.deepEqual(files, index.map((entry) => entry.file).sort());
});

test("only narrows the run to one screen", () => {
  assert.equal(listCaptures(states, "e7-approvals").length, 8);
});
// Tests the argument parsing and the shape of the states file with the built-in runner.
