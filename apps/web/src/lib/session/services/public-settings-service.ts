import type { PublicSettings } from "../public-settings";

export type { PublicSettings };

export interface PublicSettingsService {
  getPublicSettings(): Promise<PublicSettings>;
  subscribe?(listener: () => void): () => void;
}
// The public deployment settings service (06 Q24): what anyone may read before signing in, such as the support and status addresses.
