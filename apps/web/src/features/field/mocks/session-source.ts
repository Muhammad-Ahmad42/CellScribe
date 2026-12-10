import { type AppError, appError, signalFailure } from "@/lib/errors";
import { variantFor } from "@/lib/mock/controls";

import type { SessionVariant } from "./session-variants";

export const SESSION_SOURCE = "field";

export const sessionVariant = () =>
  variantFor(SESSION_SOURCE) as SessionVariant | null;

export function failSession(problem: AppError): never {
  const thrown = structuredClone(problem);
  signalFailure(thrown, { url: null, method: null, source: SESSION_SOURCE });
  throw thrown;
}

export const sessionProblems = {
  notFound: appError("not_found", {
    status: 404,
    title: "Not found",
    traceId: "6b8d0f2a4c6e8a0c2e4b6d8f0a2c4e6d",
  }),
  forbidden: appError("permission", {
    status: 403,
    title: "Not allowed",
    detail: "A field engineer opens the sessions of their own visits.",
    traceId: "3e5a7c9e1b3d5f7a9c1e3b5d7f9a1c40",
    requiredRoles: ["Field engineer"],
  }),
};
// Mock only: the field source the toolbar sets, K14's variant, a failure signalled as a live one, and its problems.
