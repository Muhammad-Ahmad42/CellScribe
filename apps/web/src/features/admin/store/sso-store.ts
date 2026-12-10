import { appError, type AppError } from "@/lib/errors";
import type { ReadSource } from "@/lib/reads";
import {
  createResourceStore,
  type ResourceStore,
  withoutSecrets,
  type WriteOutcome,
} from "@/lib/store";

import type {
  SsoSettings,
  SsoSettingsUpdate,
  SsoTest,
  SsoTestRequest,
} from "../schemas/sso-schema";
import { type SsoService, ssoService } from "../services";

export type SsoStore = ResourceStore<SsoSettings>;

export const ssoStoreKey = (organisationId: string) =>
  `admin.sso:${organisationId}`;

export function ssoSource(
  organisationId: string,
  service: SsoService = ssoService,
): ReadSource<SsoSettings> {
  return {
    key: ssoStoreKey(organisationId),
    events: ["reset"],
    create: () =>
      createResourceStore<SsoSettings>(
        async ({ signal }) => {
          const read = await service.get(organisationId, { signal });
          return { data: read.settings, version: read.version };
        },
        { isEmpty: () => false, invalidatedBy: service.subscribe },
      ),
  };
}

export async function saveSso(
  store: SsoStore,
  organisationId: string,
  body: SsoSettingsUpdate,
  service: SsoService = ssoService,
): Promise<WriteOutcome<SsoSettings>> {
  const fingerprint = await withoutSecrets(body);
  return store.getState().write(
    "save",
    async (options) => {
      const read = await service.save(organisationId, body, options);
      return { data: read.settings, version: read.version };
    },
    { body: fingerprint },
  );
}

export type TestOutcome =
  { ok: true; test: SsoTest } | { ok: false; error: AppError };

export async function testSso(
  store: SsoStore,
  organisationId: string,
  body: SsoTestRequest,
  service: SsoService = ssoService,
): Promise<TestOutcome> {
  const held: { test: SsoTest | null } = { test: null };
  const fingerprint = await withoutSecrets(body);
  const outcome = await store.getState().write(
    "test",
    async (options) => {
      held.test = await service.test(organisationId, body, options);
      return null;
    },
    { version: null, body: fingerprint },
  );
  if (!outcome.ok) return outcome;
  if (!held.test) return { ok: false, error: appError("defect") };
  return { ok: true, test: held.test };
}
// J5's store in the organisation's registry (J5 §5): the settings with their ETag, the save with If-Match, and the test.
