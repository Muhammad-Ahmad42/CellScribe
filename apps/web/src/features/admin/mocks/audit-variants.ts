export const AUDIT_CHAIN_VARIANTS = [
  "auditChainNotChecked",
  "auditChainChecking",
  "auditChainBroken",
  "auditChainArchived",
  "auditCheckFailed",
] as const;

export const AUDIT_VARIANTS: readonly string[] = [
  "auditLong",
  ...AUDIT_CHAIN_VARIANTS,
  "auditCheckEndsBroken",
  "auditCheckEndsFailed",
  "auditCheckTimeout",
  "auditCheckRunning",
  "auditCheckRateLimited",
  "auditCheckForbidden",
  "auditListFails",
  "auditListRateLimited",
  "auditMoreFails",
  "auditChainFails",
  "auditEventFails",
  "auditTextRemoved",
  "auditExportTimeout",
  "auditExportTooLarge",
  "auditExportRateLimited",
];
// J14's switcher variants (J14 §8): long, each chain card state, each check's end and refusal, one part failing, and each export failure.
