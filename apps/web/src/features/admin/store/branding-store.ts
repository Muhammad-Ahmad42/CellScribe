import type { ReadSource } from "@/lib/reads";
import { createResourceStore, type ResourceStore } from "@/lib/store";

import type { Branding, BrandingUpdate } from "../schemas/branding-schema";
import {
  type BrandingRead,
  type BrandingService,
  brandingService,
  type ChosenLogo,
} from "../services";

export type BrandingStore = ResourceStore<Branding>;

export const brandingStoreKey = (workspaceId: string) =>
  `admin.branding:${workspaceId}`;

const fetched = ({ branding, version }: BrandingRead) => ({
  data: branding,
  version,
});

export function createBrandingStore(
  workspaceId: string,
  service: BrandingService = brandingService,
): BrandingStore {
  return createResourceStore<Branding>(
    async ({ signal }) => fetched(await service.get(workspaceId, { signal })),
    { isEmpty: () => false, invalidatedBy: service.subscribe },
  );
}

export const brandingSource = (workspaceId: string): ReadSource<Branding> => ({
  key: brandingStoreKey(workspaceId),
  events: ["reset"],
  create: () => createBrandingStore(workspaceId),
});

export function uploadBrandingLogo(
  store: BrandingStore,
  workspaceId: string,
  logo: ChosenLogo,
  service: BrandingService = brandingService,
) {
  const body = { name: logo.file.name, size: logo.file.size };
  return store
    .getState()
    .write(
      "logo",
      async (options) =>
        fetched(await service.uploadLogo(workspaceId, logo, options)),
      { body },
    );
}

export function saveBrandingName(
  store: BrandingStore,
  workspaceId: string,
  body: BrandingUpdate,
  service: BrandingService = brandingService,
) {
  return store
    .getState()
    .write(
      "name",
      async (options) =>
        fetched(await service.saveName(workspaceId, body, options)),
      { body },
    );
}

export function removeBrandingLogo(
  store: BrandingStore,
  workspaceId: string,
  service: BrandingService = brandingService,
) {
  return store
    .getState()
    .write("remove", async (options) =>
      fetched(await service.removeLogo(workspaceId, options)),
    );
}
// J20's store in the workspace registry (J20 §5, §7): the branding with its ETag, the logo first, then the name, each keyed with If-Match.
