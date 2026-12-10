import { type AppError, appError, signalFailure } from "@/lib/errors";
import { variantFor } from "@/lib/mock/controls";

import type { DevicesVariant } from "./devices-variants";

export const DEVICES_SOURCE = "field";

export const devicesVariant = () =>
  variantFor(DEVICES_SOURCE) as DevicesVariant | null;

export function failDevices(problem: AppError): never {
  const thrown = structuredClone(problem);
  signalFailure(thrown, { url: null, method: null, source: DEVICES_SOURCE });
  throw thrown;
}

export const devicesProblems = {
  notFound: appError("not_found", {
    status: 404,
    title: "Not found",
    traceId: "6b8d0f2a4c6e8a0c2e4b6d8f0a2c4e6b",
  }),
  forbidden: appError("permission", {
    status: 403,
    title: "Not allowed",
    detail: "Managing devices needs the Workspace admin role.",
    traceId: "3e5a7c9e1b3d5f7a9c1e3b5d7f9a1c3e",
    requiredRoles: ["Workspace admin"],
  }),
};
// Mock only: the field source the toolbar sets, its chosen variant, a failure signalled as a live one would be, and its problems.
