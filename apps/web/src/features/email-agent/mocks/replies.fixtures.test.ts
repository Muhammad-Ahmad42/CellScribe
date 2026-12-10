import { describe, expect, it } from "vitest";

import { replySchema } from "../schemas/reply-schema";
import { repliesFixtures } from "./replies.fixtures";

describe("repliesFixtures", () => {
  it.each(Object.entries(repliesFixtures))(
    "%s parses with the contract's schema",
    (_name, reply) => {
      const parsed = replySchema.safeParse(reply);
      expect(parsed.success ? null : parsed.error.issues).toBeNull();
    },
  );
});
// Tests that every reply fixture parses with the reply schema, so the mock never answers a shape the contract does not allow.
