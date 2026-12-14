import { describe, expect, it } from "vitest";

import { readMessages } from "@/lib/reads/mocks/page-test-kit";

import { filesFixtures } from "../mocks/files.fixtures";
import type { FileStatus } from "../schemas/upload-schema";
import { receivedPart } from "./upload-file-view";
import { uploadProgressWords } from "./upload-words";

const { rows } = uploadProgressWords(readMessages("analyses"));

function refused(code: "type_not_allowed" | "archive_limits", text: string) {
  const file: FileStatus = {
    ...filesFixtures.formatNotRecognised,
    reason: { code, text, rows_rejected: null, trace_id: null },
  };
  return receivedPart(file, rows);
}

describe("how a received file reads when it failed (E3 §8)", () => {
  it("shows the API's own text for a type or archive refusal, with the Failed pill and no link", () => {
    for (const code of ["type_not_allowed", "archive_limits"] as const) {
      const part = refused(code, `Text of ${code}.`);
      expect(part.line).toBe(`Text of ${code}.`);
      expect(part.pill?.label).toBe(rows.pills.failed);
      expect(part.action).toBeNull();
    }
  });

  it("keeps the mapping link for columns that match nothing", () => {
    const part = receivedPart(filesFixtures.formatNotRecognised, rows);
    expect(part.line).toBe(rows.lines.formatNotRecognised);
    expect(part.action).toEqual({ kind: "mapping" });
  });
});
// Tests how a failed file reads on E3's row: the new refusal codes use the API's text, and the mapping link stays.
