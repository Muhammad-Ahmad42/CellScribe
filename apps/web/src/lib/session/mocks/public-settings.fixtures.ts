import type { Release } from "@/lib/mock/controls";

import type { PublicSettings } from "../public-settings";

export const NO_SUPPORT_VARIANT = "noSupport";

const SAAS_ADDRESSES = {
  supportUrl: "mailto:support@cellscribe.example",
  statusUrl: "https://status.cellscribe.example/",
  privacyUrl: "https://cellscribe.example/privacy",
} as const;

export const publicSettingsMvp: PublicSettings = {
  ...SAAS_ADDRESSES,
  singleSignOn: false,
};

export const publicSettingsV1: PublicSettings = {
  ...SAAS_ADDRESSES,
  singleSignOn: true,
};

export const publicSettingsNoSupport: PublicSettings = {
  supportUrl: null,
  statusUrl: null,
  privacyUrl: SAAS_ADDRESSES.privacyUrl,
  singleSignOn: false,
};

export function publicSettingsFor(
  release: Release,
  variant: string | null,
): PublicSettings {
  const singleSignOn = release !== "mvp";
  if (variant === NO_SUPPORT_VARIANT) {
    return { ...publicSettingsNoSupport, singleSignOn };
  }
  return singleSignOn ? publicSettingsV1 : publicSettingsMvp;
}
// The public deployment settings' fixtures (A1 §6, O4 §6, P97): MVP and V1 with every address, and a deployment with no support set.
