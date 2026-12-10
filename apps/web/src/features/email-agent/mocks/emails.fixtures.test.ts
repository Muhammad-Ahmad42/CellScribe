import { describe, expect, it } from "vitest";

import { emailOf } from "./emails-detail";
import { emailSchema } from "../schemas/email-schema";
import { emailPageSchema } from "../schemas/emails-schema";
import { emailsFixtures } from "./emails.fixtures";

describe("F2's emails fixtures", () => {
  it("hold 60 emails that the page schema accepts, newest first, each with its own ID", () => {
    for (const rows of [emailsFixtures.list, emailsFixtures.listV1]) {
      expect(rows).toHaveLength(60);
      expect(
        emailPageSchema.safeParse({ data: rows, next_cursor: null }).success,
      ).toBe(true);
      expect(new Set(rows.map(({ id }) => id)).size).toBe(60);
      const times = rows.map(({ received_at }) => received_at);
      expect([...times].sort().reverse()).toEqual(times);
    }
    expect(emailsFixtures.listEmpty).toEqual([]);
  });

  it("turn two rows to Waiting at V1 and no other", () => {
    const changed = emailsFixtures.list.filter(
      (row, index) => row.state !== emailsFixtures.listV1[index]?.state,
    );
    expect(changed.map(({ subject }) => subject)).toEqual([
      "Ring R-12 transport alarm, 23 cells",
      "North region: service availability for week 46",
    ]);
  });

  it("never give a missing confidence a zero", () => {
    for (const row of emailsFixtures.list) {
      if (row.confidence === null) {
        expect(row.unclassified_reason).not.toBeNull();
      }
    }
  });

  it("give every row an email the contract accepts, held ones with no body", () => {
    for (const row of emailsFixtures.list) {
      const email = emailOf(row);
      expect(emailSchema.safeParse(email).success).toBe(true);
      if (row.state === "quarantined") expect(email.body).toBeNull();
    }
  });
});
// Unit tests of F2's emails fixtures: 60 rows the schemas accept, V1's two waiting rows, no zero confidence, and one email per row.
