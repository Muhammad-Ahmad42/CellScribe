import { holdReasonValues } from "@cellscribe/contracts";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

import { triangleAlertGlyph } from "@/components/ui/icons";

import { reasonLook } from "./hold-reasons";
import { quarantineWords } from "./quarantine-words";

const raw: unknown = JSON.parse(
  readFileSync(join(process.cwd(), "messages/en/email-agent.json"), "utf8"),
);
const common = JSON.parse(
  readFileSync(join(process.cwd(), "messages/en/common.json"), "utf8"),
) as { holdReasons: Record<string, string> };

const NOT_SCANNED = "Not scanned";
const NOT_SCANNED_LINE =
  "The virus scan couldn't run on an attachment for a day.";

describe("F7 · hold reasons", () => {
  it("F7 shows an email that could not be scanned as a warning with the triangle, like one of no known type", () => {
    for (const reason of ["unknown_type", "scan_unavailable"] as const) {
      expect(reasonLook(reason)).toEqual({
        tone: "warning",
        icon: triangleAlertGlyph,
      });
    }
  });

  it("F7 shows every other reason as critical", () => {
    const rest = holdReasonValues.filter(
      (reason) => reason !== "unknown_type" && reason !== "scan_unavailable",
    );
    expect(rest).toHaveLength(8);
    for (const reason of rest) expect(reasonLook(reason).tone).toBe("critical");
  });

  it("F7 words every reason, and says Not scanned with the virus scan sentence for scan_unavailable", () => {
    const words = quarantineWords({ "email-agent": raw });
    for (const reason of holdReasonValues) {
      expect(words.reasons[reason]).toBeTruthy();
      expect(words.sentences[reason]).toBeTruthy();
      expect(common.holdReasons[reason]).toBeTruthy();
    }
    expect(words.reasons.scan_unavailable).toBe(NOT_SCANNED);
    expect(words.sentences.scan_unavailable).toBe(NOT_SCANNED_LINE);
    expect(common.holdReasons.scan_unavailable).toBe(NOT_SCANNED);
  });
});
// Tests the look and the words of each hold reason (F7 §8.1), including scan_unavailable.
