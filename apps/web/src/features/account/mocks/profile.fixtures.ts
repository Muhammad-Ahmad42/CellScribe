import { appError } from "@/lib/errors";
import { MEMBER } from "@/lib/session/mocks/mock-directory";

import type { ProfileUser } from "../schemas/profile-schema";

const TRACE = "5ce2a8b1d4f64a7c9e0b2d4f6a8c1e3b";

const muhammadAziz: ProfileUser = { ...MEMBER };

export const profileFixtures = {
  muhammadAziz,
  invalidName: appError("validation", {
    status: 422,
    title: "The request is not valid",
    traceId: TRACE,
    fields: { display_name: ["Use 2 to 80 characters"] },
    codes: { display_name: ["length"] },
  }),
  changed: appError("conflict", {
    status: 412,
    title: "The profile changed since you opened it",
    traceId: TRACE,
    safeToRetry: false,
  }),
};

export const keycloakReturn = {
  success: "success",
  cancelled: "cancelled",
} as const;
// J1's fixtures (J1 §6): Muhammad Aziz as /v1/me names him, the 422 on the name and the 412, and Keycloak's two return results.
