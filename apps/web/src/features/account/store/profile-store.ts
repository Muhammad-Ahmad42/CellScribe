import type { ReadSource } from "@/lib/reads";
import { createResourceStore, type ResourceStore } from "@/lib/store";

import type { ProfileUpdate, ProfileUser } from "../schemas/profile-schema";
import { type ProfileService, profileService } from "../services";

export type ProfileStore = ResourceStore<ProfileUser>;

export const PROFILE_STORE_KEY = "account.profile";

export function createProfileStore(
  service: ProfileService = profileService,
): ProfileStore {
  return createResourceStore<ProfileUser>(
    async ({ signal }) => {
      const { user, version } = await service.getProfile({ signal });
      return { data: user, version };
    },
    { isEmpty: () => false, invalidatedBy: service.subscribe },
  );
}

export const profileSource: ReadSource<ProfileUser> = {
  key: PROFILE_STORE_KEY,
  events: ["reset"],
  create: () => createProfileStore(),
};

export function saveProfile(
  store: ProfileStore,
  body: ProfileUpdate,
  service: ProfileService = profileService,
) {
  return store.getState().write(
    "save",
    async (options) => {
      const { user, version } = await service.updateProfile(body, options);
      return { data: user, version };
    },
    { body },
  );
}

export function startPasswordChange(
  returnTo: string,
  service: ProfileService = profileService,
): Promise<string> {
  return service.startPasswordChange(returnTo);
}
// J1's store (J1 §6): the person read once per visit with the profile's ETag, and the name saved keyed by its body with If-Match.
