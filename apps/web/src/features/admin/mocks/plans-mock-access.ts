import { appError } from "@/lib/errors";
import { problemFixtures } from "@/lib/mock";
import { getMockControls, variantFor } from "@/lib/mock/controls";
import { capabilitiesOf, rolePreset } from "@/lib/session/mocks/role-presets";

import type { WithheldAction } from "../schemas/integrations-schema";
import type { SubscriptionAction } from "../schemas/plans-schema";

export const PLANS_SOURCE = "admin";

const TRACE = "6a1c3e5b7d9f4a2c8e0b2d4f6a8c1e3b";
const ASK = "Ask an organisation admin.";

export const plansVariant = () => variantFor(PLANS_SOURCE) ?? "";

export function canBill(): boolean {
  if (plansVariant() === "plansNoBilling") return false;
  const { rolePreset: name, release } = getMockControls();
  if (!rolePreset(name).organisationAdmin) return false;
  return capabilitiesOf("OA", release, "organisation").includes(
    "billing.manage",
  );
}

export function withheldFor(action: SubscriptionAction): WithheldAction {
  return {
    action,
    code: "missing_capability",
    reason: ASK,
    required_roles: ["Organisation admin"],
  };
}

export const waitingFor = (): WithheldAction => ({
  action: "change_plan",
  code: "change_waiting",
  reason: "A change is already waiting.",
  required_roles: [],
});

export const plansProblems = {
  waiting: appError("conflict", {
    status: 409,
    type: "/problems/plan-change-waiting",
    title: "A change is already waiting.",
    traceId: TRACE,
  }),
  samePlan: appError("validation", {
    status: 422,
    type: "/problems/validation",
    title: "The plan has problems",
    traceId: TRACE,
    fields: { "/plan_id": ["You're already on this plan."] },
  }),
  unavailable: problemFixtures.unavailable,
  rateLimited: problemFixtures.rateLimited,
  forbidden: problemFixtures.forbidden,
};
// Mock only: whether the role holds billing.manage, the withheld reasons, and the refused writes' problems for J18.
