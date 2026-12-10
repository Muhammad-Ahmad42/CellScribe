import type { ReadSource } from "@/lib/reads";
import { createResourceStore, type ResourceStore } from "@/lib/store";

import type { LicenceRead } from "../schemas/licence-schema";
import { type LicenceService, licenceService } from "../services";

export type LicenceStore = ResourceStore<LicenceRead>;

export const licenceStoreKey = (organisationId: string) =>
  `admin.licence:${organisationId}`;

export function createLicenceStore(
  organisationId: string,
  service: LicenceService = licenceService,
): LicenceStore {
  return createResourceStore<LicenceRead>(
    async ({ signal }) => ({
      data: await service.get(organisationId, { signal }),
    }),
    { isEmpty: () => false },
  );
}

export const licenceSource = (
  organisationId: string,
): ReadSource<LicenceRead> => ({
  key: licenceStoreKey(organisationId),
  events: [],
  create: () => createLicenceStore(organisationId),
});

export function installLicence(
  store: LicenceStore,
  organisationId: string,
  file: File,
  service: LicenceService = licenceService,
) {
  const body = { name: file.name, size: file.size };
  return store.getState().write(
    "install",
    async (options) => ({
      data: await service.install(organisationId, file, options),
    }),
    { body, version: null },
  );
}
// J19's store in the organisation's registry (J19 §6, §7): the licence read once per visit, and the install that replaces it.
