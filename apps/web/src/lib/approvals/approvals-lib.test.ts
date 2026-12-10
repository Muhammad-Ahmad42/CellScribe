import { readFileSync } from "node:fs";
import { join } from "node:path";

import { describe, expect, it } from "vitest";

import { appError } from "@/lib/errors";
import { setMockControls } from "@/lib/mock/controls";
import { NORTH } from "@/lib/session/mocks/mock-directory";

import { approvalReasonsFixtures } from "./mocks/approval-reasons.fixtures";
import { rejectOutcome } from "./reject-outcome";
import { reasonsFor, shortLabelOf } from "./reject-reasons";
import { rejectText, rejectWordsSchema } from "./reject-words";
import { approvalReasonsSchema } from "./schemas/approval-reasons-schema";
import { approvalReasonsService } from "./services";

const words = rejectWordsSchema.parse(
  JSON.parse(
    readFileSync(join(process.cwd(), "messages/en/reject.json"), "utf8"),
  ),
);

describe("lib/approvals (O7)", () => {
  it("O7 keeps the queue's own line for a note, and its page has no other button name", () => {
    const page = rejectText(words, { type: "note", context: "page" });
    expect(page.submitName).toBeUndefined();
    const queue = rejectText(words, { type: "note", context: "queue" });
    expect(queue.line).toBe(
      "CellScribe keeps the reason with the item, and nothing is sent.",
    );
  });

  it("O7 says where a rejected complaint reply goes", () => {
    const named = rejectText(words, {
      type: "complaint_reply",
      context: "page",
      careAgent: "Sam Example",
    });
    expect(named.line).toBe(
      "Nothing is sent. The reply goes back to Sam Example with your reason, to edit and send again.",
    );
    expect(named.help).toBe("Leave out the customer's name and number.");
    const nobody = rejectText(words, {
      type: "complaint_reply",
      context: "page",
      careAgent: null,
    });
    expect(nobody.line).toBe(
      "Nothing is sent. The reply goes back to Complaints with your reason, for a care agent to edit.",
    );
  });

  it("O7 maps each refusal to closing it or keeping it open", () => {
    expect(rejectOutcome(appError("conflict", { status: 409 }))).toEqual({
      close: "decided",
    });
    expect(rejectOutcome(appError("not_found", { status: 404 }))).toEqual({
      close: "gone",
    });
    expect(rejectOutcome(appError("permission", { status: 403 }))).toEqual({
      close: "forbidden",
    });
    expect(rejectOutcome(appError("conflict", { status: 412 })).status).toEqual(
      {
        kind: "changed",
      },
    );
    expect(
      rejectOutcome(appError("rate_limited", { status: 429, retryAfter: 30 }))
        .status,
    ).toEqual({ kind: "rate_limited", seconds: 30 });
    expect(
      rejectOutcome(appError("unavailable", { cause: "timeout" })).status,
    ).toEqual({ kind: "failed", cause: "timeout" });
    const invalid = appError("validation", {
      status: 422,
      fields: { note: ["Say why you're rejecting it."] },
    });
    expect(rejectOutcome(invalid).status).toEqual({
      kind: "invalid",
      field: "note",
      message: "Say why you're rejecting it.",
    });
  });

  it("O7 reads the catalogue for a subject type in its order", async () => {
    for (const fixture of Object.values(approvalReasonsFixtures)) {
      expect(approvalReasonsSchema.safeParse(fixture).success).toBe(true);
    }
    setMockControls({ release: "mvp", scenario: "default" });
    const mvp = await approvalReasonsService.listReasons(NORTH.id);
    expect(reasonsFor(mvp, "external_reply")).toEqual([]);
    expect(reasonsFor(mvp, "note")?.map((reason) => reason.code)).toEqual([
      "figure_wrong",
      "cause_wrong",
      "not_enough_evidence",
      "not_a_real_issue",
      "other",
    ]);
    expect(shortLabelOf(mvp, "note", "cause_wrong")).toBe("cause is wrong");
    expect(reasonsFor(null, "note")).toBeNull();
    setMockControls({ release: "v1" });
  });

  it("O7 reads no catalogue in a workspace that is not the person's: 404", async () => {
    await expect(
      approvalReasonsService.listReasons(
        "019a8dff-0000-7000-8000-000000000000",
      ),
    ).rejects.toMatchObject({ status: 404 });
  });
});
// Unit tests of lib/approvals: O7's words per subject, the complaint line, failed rejections and the reason catalogue.
