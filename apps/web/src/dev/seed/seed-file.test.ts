import { describe, expect, it } from "vitest";

import { buildSeed } from "./build-seed";

const SEED_PATH = "../../../../../infra/seed/cellscribe-seed.json";

describe("shared seed", () => {
  it("shared seed has no drift from the fixtures", async () => {
    await expect(
      `${JSON.stringify(buildSeed(), null, 2)}\n`,
    ).toMatchFileSnapshot(SEED_PATH);
  });

  it("shared seed holds the fixtures' people, memberships and jobs", () => {
    const seed = buildSeed();
    expect(seed.clock).toBe("2026-11-18T05:40:00Z");
    expect(seed.memberships).toHaveLength(5);
    expect(seed.jobs.map((job) => job.id)).toContain(1838);
    expect(seed.invitations.every((each) => each.expires_at > seed.clock)).toBe(
      true,
    );
  });
});
// Writes infra/seed/cellscribe-seed.json with --update and fails when the fixtures give a different file.
