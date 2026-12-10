import { type AppError, appError, signalFailure } from "@/lib/errors";
import { variantFor } from "@/lib/mock/controls";

import type { VisitsVariant } from "./visits-variants";

export const VISITS_SOURCE = "field";

export const visitsVariant = () =>
  variantFor(VISITS_SOURCE) as VisitsVariant | null;

export function failVisits(problem: AppError): never {
  const thrown = structuredClone(problem);
  signalFailure(thrown, { url: null, method: null, source: VISITS_SOURCE });
  throw thrown;
}

export const visitsProblems = {
  notFound: appError("not_found", {
    status: 404,
    title: "Not found",
    traceId: "6b8d0f2a4c6e8a0c2e4b6d8f0a2c4e6c",
  }),
  forbidden: appError("permission", {
    status: 403,
    title: "Not allowed",
    detail: "Planning visits needs the Engineer role.",
    traceId: "3e5a7c9e1b3d5f7a9c1e3b5d7f9a1c3f",
    requiredRoles: ["Engineer"],
  }),
  hasSessions: appError("conflict", {
    status: 409,
    type: "/problems/visit-has-sessions",
    title: "This visit has sessions now",
    traceId: "5a7c9e1b3d5f7a9c1e3b5d7f9a1c3e5a",
  }),
  changed: appError("conflict", {
    status: 412,
    type: "/problems/content-changed",
    title: "This visit changed",
    traceId: "7c9e1b3d5f7a9c1e3b5d7f9a1c3e5a7c",
  }),
  refused: appError("validation", {
    status: 422,
    type: "/problems/validation",
    title: "Invalid input",
    traceId: "9e1b3d5f7a9c1e3b5d7f9a1c3e5a7c9e",
    fields: {
      "/cell_ids/0": ["No cell called NR_0412_9 in this workspace."],
      "/assignee_id": ["Not a field engineer here any more."],
    },
    codes: {
      "/cell_ids/0": ["unknown_cells"],
      "/assignee_id": ["not_field_engineer"],
    },
  }),
};
// Mock only: the field source the toolbar sets (shared with J16), K13's variant, a failure signalled as a live one, and its problems.
