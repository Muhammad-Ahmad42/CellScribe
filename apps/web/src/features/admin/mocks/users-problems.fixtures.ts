import { type AppError, appError, MFA_REQUIRED } from "@/lib/errors";

const TRACE = "9a1c3e5f7b2d4f6a8c0e1b3d5f7a9c2e";

const conflict = (type: string, title: string) =>
  appError("conflict", { status: 409, type, title, traceId: TRACE });

export const usersProblemFixtures = {
  mfaRequired: appError("permission", {
    status: 403,
    type: MFA_REQUIRED,
    title: "A fresh two-step check is needed",
    traceId: TRACE,
    requiredRoles: [],
  }),
  invitationNotOpen: conflict(
    "/problems/invitation-not-open",
    "The invitation is no longer open",
  ),
  alreadyDeactivated: conflict(
    "/problems/already-deactivated",
    "The account is already deactivated",
  ),
  alreadyActive: conflict(
    "/problems/already-active",
    "The account is already active",
  ),
} satisfies Record<string, AppError>;
// J3's 409 problem fixtures (J3 §6.3): an invitation no longer open, an account already deactivated, and one already active.
