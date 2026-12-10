export const INTEGRATIONS_SHAPES = {
  integrationsNeedsAttention: "needsAttention",
  integrationTestFailed: "testFailed",
  integrationsListError: "listError",
  apiKeysLong: "keysLong",
  apiKeysExpired: "keysExpired",
  apiKeysListError: "keysError",
  apiKeysCreateReplayed: "keysReplayed",
} as const;

export const INTEGRATION_WRITE_FAILURES = {
  integrationsWriteInvalid: "validation",
  integrationsWriteRateLimited: "rateLimited",
  integrationsMfaRequired: "mfaRequired",
} as const;

export const API_KEY_WRITE_FAILURES = {
  apiKeysWriteInvalid: "keyValidation",
  apiKeysWriteError: "unavailable",
  apiKeysWriteRateLimited: "rateLimited",
  apiKeysRevokeGone: "gone",
  apiKeysMfaRequired: "mfaRequired",
} as const;

export const INTEGRATIONS_VARIANTS: readonly string[] = [
  ...Object.keys(INTEGRATIONS_SHAPES),
  ...Object.keys(INTEGRATION_WRITE_FAILURES),
  ...Object.keys(API_KEY_WRITE_FAILURES),
];
// J15's switcher variants (J15 §6, §8): attention, a failed test, one failing section, 60 keys, an expired key, refused writes.
