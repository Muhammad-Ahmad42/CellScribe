export const CHANGE_PROPOSAL_VARIANT_NAMES = [
  "proposalApproved",
  "proposalRejected",
  "proposalExpired",
  "proposalOwnAuthor",
  "proposalNotForYou",
  "proposalNoGuardrails",
  "proposalNotFound",
  "proposalDecideFails",
  "proposalDecideConflict",
  "proposalDecideRateLimited",
] as const;

export type ChangeProposalVariant =
  (typeof CHANGE_PROPOSAL_VARIANT_NAMES)[number];

export const CHANGE_PROPOSAL_VARIANTS: readonly string[] =
  CHANGE_PROPOSAL_VARIANT_NAMES;
// D14's switcher variants (D14 §6, §8): each status, who may decide, no guardrails, not found, and a decision that fails.
