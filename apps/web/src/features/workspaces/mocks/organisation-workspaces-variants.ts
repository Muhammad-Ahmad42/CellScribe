export const ORGANISATION_WORKSPACES_VARIANTS = [
  "workspacesAnalysing",
  "workspacesAnalysisFailed",
  "workspacesLoadFailed",
  "workspacesPartialFiles",
  "workspacesNotArrived",
  "workspacesStale",
  "workspacesNoAdmin",
  "workspacesLoadFailedOne",
  "workspacesLong",
  "assignAdminTimeout",
  "assignAdminForbidden",
  "assignAdminConflict",
  "assignAdminRateLimited",
  "assignAdminMfaRequired",
] as const;

export type OrganisationWorkspacesVariant =
  (typeof ORGANISATION_WORKSPACES_VARIANTS)[number];
// I1's fixture variants for the scenario switcher: each load state, no admin, one failed load, 60 rows, and the failed assignments.
