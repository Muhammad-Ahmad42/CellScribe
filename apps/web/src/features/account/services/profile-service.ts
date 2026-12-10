import type { WriteOptions } from "@/lib/store";

import type { ProfileUpdate, ProfileUser } from "../schemas/profile-schema";

export interface ProfileRead {
  user: ProfileUser;
  version: string | null;
}

export interface ProfileService {
  getProfile(options?: { signal?: AbortSignal }): Promise<ProfileRead>;
  updateProfile(
    body: ProfileUpdate,
    options: WriteOptions,
  ): Promise<ProfileRead>;
  startPasswordChange(returnTo: string): Promise<string>;
  subscribe?(listener: () => void): () => void;
}
// The profile service (J1 §6): /v1/me's person with its ETag, the name saved with If-Match, and the address that opens the password page.
