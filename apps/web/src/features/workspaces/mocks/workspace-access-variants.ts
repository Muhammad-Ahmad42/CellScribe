import type { AccessProblem } from "./workspace-access-problems";

export const ACCESS_LIST_VARIANTS = {
  accessLong: "long",
  accessUnknownRole: "unknownRole",
  accessPhones: "phones",
} as const;

export const ACCESS_FORM_VARIANTS = {
  accessFieldOn: "fieldOn",
  accessNoCandidates: "noCandidates",
  accessOptionsError: "optionsError",
} as const;

export const ACCESS_ADD_FAILURES: Readonly<Record<string, AccessProblem>> = {
  accessAddExists: "membershipExists",
  accessAddRoleNotOffered: "roleNotOffered",
  accessAddError: "timeout",
  accessMfaRequired: "mfaRequired",
};

export const ACCESS_ROW_FAILURES: Readonly<Record<string, AccessProblem>> = {
  accessRoleChanged: "contentChanged",
  accessLastAdmin: "lastWorkspaceAdmin",
  accessAlreadyEnded: "notFound",
  accessWriteError: "timeout",
  accessWriteRateLimited: "rateLimited",
  accessWriteForbidden: "forbidden",
  accessMfaRequired: "mfaRequired",
};

export const WORKSPACE_ACCESS_VARIANTS: readonly string[] = [
  ...new Set([
    ...Object.keys(ACCESS_LIST_VARIANTS),
    ...Object.keys(ACCESS_FORM_VARIANTS),
    ...Object.keys(ACCESS_ADD_FAILURES),
    ...Object.keys(ACCESS_ROW_FAILURES),
  ]),
];
// I2's fixture variants for the scenario switcher (I2 §8): longer lists, other choices, each refusal a write can meet, the fresh check.
