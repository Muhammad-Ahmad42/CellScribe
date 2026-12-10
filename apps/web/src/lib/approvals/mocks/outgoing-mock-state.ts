import { appError } from "@/lib/errors";
import { variantFor } from "@/lib/mock/controls";
import { playedMockEvents } from "@/lib/realtime/mocks";
import { mockMember } from "@/lib/session/mocks/mock-member";

import type { OutgoingMessage } from "../schemas/outgoing-schema";
import {
  outgoingFixtures,
  PACK_APPROVAL_ID,
  REGULATOR_APPROVAL_ID,
} from "./outgoing.fixtures";

export const OUTGOING_SOURCE = "approvalReasons";

export const OUTGOING_VARIANTS = [
  "outgoingChanged",
  "outgoingFigureHeld",
  "outgoingLongBody",
  "outgoingNoAttachments",
  "outgoingPack",
] as const;

const FORMS: Readonly<Record<string, OutgoingMessage>> = {
  outgoingChanged: outgoingFixtures.changed,
  outgoingFigureHeld: outgoingFixtures.figureHeld,
  outgoingLongBody: outgoingFixtures.longBody,
  outgoingNoAttachments: outgoingFixtures.noAttachments,
  outgoingPack: outgoingFixtures.withPack,
};

const BY_APPROVAL: Readonly<Record<string, OutgoingMessage>> = {
  [REGULATOR_APPROVAL_ID]: outgoingFixtures.regulatorDesk,
  [PACK_APPROVAL_ID]: outgoingFixtures.withPack,
};

function hashFollowed(approvalId: string): string | null {
  const hashes = playedMockEvents("approval.requested")
    .filter(({ resource_id }) => resource_id === approvalId)
    .map(({ version }) => version)
    .filter((version) => version?.startsWith("sha256:"));
  return hashes.at(-1) ?? null;
}

function gone(): never {
  throw appError("not_found", { status: 404, title: "Not found" });
}

export function mockOutgoing(
  workspaceId: string,
  approvalId: string,
): OutgoingMessage {
  const member = mockMember(workspaceId);
  if (!member?.flagOn("external_sends")) gone();
  const forced = FORMS[variantFor(OUTGOING_SOURCE) ?? ""];
  const known = BY_APPROVAL[approvalId];
  if (!known) gone();
  const base = forced ? { ...forced, approval_id: approvalId } : known;
  const followed = forced ? null : hashFollowed(approvalId);
  return structuredClone({
    ...base,
    content_hash: followed ?? base.content_hash,
  });
}
// Mock only: a known approval's message as the variant shapes it, for a member with external sends on; an edit's new hash follows.
