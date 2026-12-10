import { appError } from "@/lib/errors";
import { getMockControls, variantFor } from "@/lib/mock/controls";
import { mockMember } from "@/lib/session/mocks/mock-member";

import type {
  CompliancePack,
  CompliancePackPage,
} from "../schemas/compliance-pack-schema";
import { compliancePacksFixtures as fixtures } from "./compliance-pack-states.fixtures";
import { PACK_IDS, rowOf } from "./compliance-packs.fixtures";

export const PACKS_SOURCE = "reports";

const FORCED: Readonly<Record<string, CompliancePack>> = {
  packDraft: fixtures.draft,
  packSent: fixtures.sent,
  packRejected: fixtures.rejected,
  packExpired: fixtures.expired,
  packGenerating: fixtures.generating,
  packFailed: fixtures.failed,
  packFigureHeld: fixtures.figureHeld,
  packSaveChanged: fixtures.draft,
  packSubmitTimeout: fixtures.draft,
  packSubmitTaken: fixtures.draft,
};

type MockPacks = { seed: string; packs: Map<string, CompliancePack> };

let held: MockPacks | null = null;

export const packVariant = () => variantFor(PACKS_SOURCE) ?? "";

function seedOf(): string {
  const { release, rolePreset } = getMockControls();
  return `${packVariant()}|${release}|${rolePreset}`;
}

export function mockPacks(): MockPacks {
  const seed = seedOf();
  if (held?.seed === seed) return held;
  const forced = FORCED[packVariant()];
  const all = fixtures.packs.map((pack) =>
    structuredClone(pack.id === PACK_IDS.week46 && forced ? forced : pack),
  );
  held = { seed, packs: new Map(all.map((pack) => [pack.id, pack])) };
  return held;
}

export const resetMockPacks = () => {
  held = null;
};

export const packProblem = (status: number, type: string, title: string) =>
  appError(status === 404 ? "not_found" : "conflict", {
    status,
    type,
    title,
  });

export function packGone(): never {
  throw packProblem(404, "/problems/not-found", "That pack no longer exists");
}

export function memberIn(workspaceId: string) {
  const member = mockMember(workspaceId);
  if (!member?.flagOn("compliance_packs")) packGone();
  return member;
}

export function readPackPage(workspaceId: string): CompliancePackPage {
  memberIn(workspaceId);
  const packs = [...mockPacks().packs.values()];
  const waiting = packs.find((pack) => pack.state === "waiting");
  return {
    ...fixtures.list,
    data: packs.map(rowOf),
    default_pack_id: (waiting ?? packs[0])?.id ?? null,
  };
}

export function storedPack(packId: string): CompliancePack {
  return mockPacks().packs.get(packId) ?? packGone();
}
// Mock only: G3's in-memory packs, seeded again when the variant, release or role changes, behind the compliance_packs flag.
