import { readFileSync } from "node:fs";
import { join } from "node:path";

import { beforeEach, describe, expect, it } from "vitest";

import { DEFAULT_CONTROLS, setMockControls } from "@/lib/mock/controls";
import { emitMockLiveEvent } from "@/lib/realtime/mocks";
import { NORTH } from "@/lib/session/mocks/mock-directory";

import { fileSize } from "./file-size";
import {
  outgoingFixtures,
  PACK_APPROVAL_ID,
  REGULATOR_APPROVAL_ID,
  REGULATOR_HASH,
} from "./mocks/outgoing.fixtures";
import { rejectWordsSchema } from "./reject-words";
import { outgoingSchema } from "./schemas/outgoing-schema";
import { outgoingService as mock } from "./services/outgoing-service.mock";

const sizes = rejectWordsSchema.parse(
  JSON.parse(
    readFileSync(join(process.cwd(), "messages/en/reject.json"), "utf8"),
  ),
).send.size;

const STRANGER = "019a0000-0000-7000-8000-000000000001";
const UNKNOWN = "019a0000-0000-7000-8000-000000000000";

beforeEach(() =>
  setMockControls({ ...DEFAULT_CONTROLS, workspaceId: NORTH.id }),
);

describe("O6's outgoing read", () => {
  it("answers fixtures that match the contract's shape", () => {
    for (const fixture of Object.values(outgoingFixtures)) {
      expect(outgoingSchema.safeParse(fixture).success).toBe(true);
    }
  });

  it("serves the regulator desk message, whose hash is the approval's", async () => {
    const message = await mock.getOutgoing(NORTH.id, REGULATOR_APPROVAL_ID);
    expect(message).toEqual(outgoingFixtures.regulatorDesk);
    expect(message.content_hash).toBe(REGULATOR_HASH);
  });

  it.each([
    ["outgoingChanged", "changed"],
    ["outgoingFigureHeld", "figureHeld"],
    ["outgoingLongBody", "longBody"],
    ["outgoingNoAttachments", "noAttachments"],
  ] as const)("shapes the message by the variant %s", async (variant, name) => {
    setMockControls({ variants: { approvalReasons: variant } });
    const message = await mock.getOutgoing(NORTH.id, REGULATOR_APPROVAL_ID);
    expect(message).toEqual(outgoingFixtures[name]);
  });

  it("serves the pack under its variant, for the approval asked", async () => {
    setMockControls({ variants: { approvalReasons: "outgoingPack" } });
    const message = await mock.getOutgoing(NORTH.id, PACK_APPROVAL_ID);
    expect(message.subject_type).toBe("compliance_pack");
  });

  it("follows the hash an edit raises", async () => {
    emitMockLiveEvent({
      type: "approval.requested",
      resource_type: "approval",
      resource_id: REGULATOR_APPROVAL_ID,
      version: "sha256:eeee",
    });
    const message = await mock.getOutgoing(NORTH.id, REGULATOR_APPROVAL_ID);
    expect(message.content_hash).toBe("sha256:eeee");
  });

  it("O6 stays off at release MVP: the read answers 404", async () => {
    setMockControls({ release: "mvp" });
    await expect(
      mock.getOutgoing(NORTH.id, REGULATOR_APPROVAL_ID),
    ).rejects.toMatchObject({ kind: "not_found", status: 404 });
  });

  it("answers 404 for an approval it does not know, and for a stranger to the workspace", async () => {
    await expect(mock.getOutgoing(NORTH.id, UNKNOWN)).rejects.toMatchObject({
      kind: "not_found",
    });
    await expect(
      mock.getOutgoing(STRANGER, REGULATOR_APPROVAL_ID),
    ).rejects.toMatchObject({ kind: "not_found" });
  });

  it("fails as the error scenario says", async () => {
    setMockControls({ scenario: "error" });
    await expect(
      mock.getOutgoing(NORTH.id, REGULATOR_APPROVAL_ID),
    ).rejects.toMatchObject({ kind: "unavailable" });
  });
});

describe("O6's file sizes", () => {
  it.each([
    [188416, "184 KB", "184 kilobytes"],
    [100, "1 KB", "1 kilobytes"],
    [1153434, "1.1 MB", "1.1 megabytes"],
  ])("shows %i bytes as %s", (bytes, text, spoken) => {
    expect(fileSize(bytes, sizes)).toEqual({ text, spoken });
  });
});
// Unit tests of O6's read (O6 AC1, AC3): its fixtures, the mock's variants and 404s, and file sizes; the http twin has its own file.
