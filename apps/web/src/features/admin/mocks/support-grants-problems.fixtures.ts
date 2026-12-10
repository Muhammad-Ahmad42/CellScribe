import { type AppError, appError } from "@/lib/errors";

import { MFA_REQUIRED } from "../lib/support-grants-write-flow";

const TRACE = "3c5e7a9b1d2f4a6c8e0b1d3f5a7c9e2b";

export const supportGrantsProblemFixtures = {
  mfaRequired: appError("permission", {
    status: 403,
    type: MFA_REQUIRED,
    title: "A fresh two-step check is needed",
    traceId: TRACE,
    requiredRoles: [],
  }),
  grantExists: appError("conflict", {
    status: 409,
    type: "/problems/support-grant-exists",
    title: "This person already has access",
    traceId: TRACE,
  }),
  grantEnded: appError("conflict", {
    status: 409,
    type: "/problems/support-grant-ended",
    title: "This access has already ended",
    traceId: TRACE,
  }),
  contentChanged: appError("conflict", {
    status: 412,
    type: "/problems/content-changed",
    title: "The grant changed since it was read",
    traceId: TRACE,
  }),
  extendShorter: appError("validation", {
    status: 422,
    type: "/problems/validation",
    title: "The new end is before the current end",
    traceId: TRACE,
  }),
} satisfies Record<string, AppError>;
// J21's problem fixtures (J21 §8): a fresh two-step check (403), a second grant, an ended grant, a changed one, a shorter end.
