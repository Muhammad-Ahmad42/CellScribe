import { describe, expect, it } from "vitest";

import { runsFixtures } from "../mocks/runs.fixtures";
import { failureMark } from "./run-actions";

describe("E5's retry key (security N5)", () => {
  it("follows the failure it retries, so a later failure gets a new key", () => {
    const first = failureMark(runsFixtures.failedRetryable);
    const later = failureMark(runsFixtures.failed);
    expect(first).toMatch(/^find_causes /);
    expect(later).toMatch(/^read_files /);
    expect(first).not.toBe(later);
  });

  it("names no failure for a run with none", () => {
    expect(failureMark(runsFixtures.running)).toBeNull();
    expect(failureMark(null)).toBeNull();
  });
});
// Tests that E5's retry key is tied to the failed step and its time, so a retry never replays an older failure's answer.
