import { describe, expect, it } from "vitest";

import { email, from } from "./emails-build";
import { emailOf } from "./emails-detail";
import { emailsFixtures } from "./emails.fixtures";
import { maskedSubject } from "./held-subject";

const SECRET = "Call 0123456789 or bob@example.com";

describe("F2 and F3 held subjects", () => {
  it("F2 and F3 show a held email's subject only in its masked form", () => {
    const row = email({
      id: "019a8d26-7a8b-7c9d-8e0f-1a2b3c4d5e99",
      thread: "019a8d26-0a1b-7c2d-9e3f-4a5b6c7d8e99",
      received_at: "2026-11-18T03:12:00Z",
      sender: from(null, "x@unknown-sender.example"),
      subject: SECRET,
      email_type: "unknown",
      confidence: null,
      unclassified_reason: "held_at_gate",
      attachment_count: 0,
      state: "quarantined",
      detail: { hold_reason: "sender_not_allowed" },
    });
    expect(row.subject).toBe("Call [phone number] or [address]");
    expect(emailOf(row).subject).toBe(row.subject);
    expect(emailOf({ ...row, subject: SECRET }).subject).not.toContain("0123");
  });

  it("F2 lists every held row with a masked subject", () => {
    const held = emailsFixtures.list.filter(
      ({ state }) => state === "quarantined",
    );
    expect(held.length).toBeGreaterThan(0);
    for (const row of held)
      expect(row.subject).toBe(maskedSubject(row.subject));
  });
});
// Unit tests of the held-subject rule (P66 review F1): F2's rows and F3's email carry only the masked subject.
