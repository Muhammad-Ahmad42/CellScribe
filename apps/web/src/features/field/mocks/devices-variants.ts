export const DEVICES_VARIANT_NAMES = [
  "devicesLong",
  "devicesNoPeople",
  "devicesPeopleFail",
  "devicesMoreFails",
  "devicesIssueFails",
  "devicesIssueRateLimited",
  "devicesRevokeFails",
  "devicesRevokeGone",
] as const;

export type DevicesVariant = (typeof DEVICES_VARIANT_NAMES)[number];

export const DEVICES_VARIANTS: readonly string[] = DEVICES_VARIANT_NAMES;
// J16's switcher variants (J16 §8): 60 devices, no field engineers or their list failing, Show more, issuing and revoking failing.
