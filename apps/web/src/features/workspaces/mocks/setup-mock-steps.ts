import { now } from "@/lib/clock";
import { variantFor } from "@/lib/mock/controls";
import { type MockMember, mockMember } from "@/lib/session/mocks/mock-member";

import { etagOf } from "../schemas/organisation-schema";
import type { Setup, SetupStep, SetupStepKey } from "../schemas/setup-schema";
import { done, toDo } from "./setup-fixture-parts";
import { setupFor } from "./setup-mock-access";
import { keepSetup, resetSetupState, storedSetup } from "./setup-mock-state";
import { failSetup, SETUP_SOURCE, SKIP_VARIANTS } from "./setup-problems";

const CHANGED_VARIANT = "stepChanged";
const changedOnce = new Set<string>();

function memberOf(workspaceId: string): MockMember {
  const member = mockMember(workspaceId) ?? failSetup("notFound");
  return member.can("settings.manage") ? member : failSetup("forbidden");
}

export function mockSetup(workspaceId: string): Setup {
  const member = memberOf(workspaceId);
  return setupFor(storedSetup(workspaceId), workspaceId, member);
}

const withStep = (setup: Setup, next: SetupStep): Setup => ({
  ...setup,
  steps: setup.steps.map((step) => (step.key === next.key ? next : step)),
  version: setup.version + 1,
});

function changeElsewhere(workspaceId: string) {
  if (variantFor(SETUP_SOURCE) !== CHANGED_VARIANT) return;
  if (changedOnce.has(workspaceId)) return;
  changedOnce.add(workspaceId);
  const scheduled = done("schedule", "2026-11-18T07:10:00Z");
  keepSetup(workspaceId, withStep(storedSetup(workspaceId), scheduled));
}

const skippedBy = (step: SetupStep, member: MockMember): SetupStep => ({
  ...step,
  state: "skipped",
  skipped_by: member.userName,
  skipped_at: new Date(now()).toISOString(),
  allowed_actions: ["unskip"],
});

export interface MockSkip {
  stepKey: SetupStepKey;
  skipped: boolean;
  ifMatch: string | null;
}

export function skipMockStep(
  workspaceId: string,
  { stepKey, skipped, ifMatch }: MockSkip,
): Setup {
  const forced = SKIP_VARIANTS[variantFor(SETUP_SOURCE) ?? ""];
  if (forced) failSetup(forced);
  const member = memberOf(workspaceId);
  changeElsewhere(workspaceId);
  const shown = mockSetup(workspaceId);
  if (ifMatch !== etagOf(shown.version)) failSetup("changed");
  const step = shown.steps.find(({ key }) => key === stepKey);
  if (!step) failSetup("notFound");
  if (!step.allowed_actions.includes(skipped ? "skip" : "unskip")) {
    failSetup("notSkippable");
  }
  const next = skipped ? skippedBy(step, member) : toDo(stepKey);
  keepSetup(workspaceId, withStep(storedSetup(workspaceId), next));
  return mockSetup(workspaceId);
}

export function resetMockSetup(): void {
  resetSetupState();
  changedOnce.clear();
}
// Mock only: the setup read behind settings.manage, and a step skipped or put back under If-Match, refused as the contract says.
