import type { ReadSource } from "@/lib/reads";
import { createResourceStore } from "@/lib/store";

import type { UsageReport } from "../schemas/usage-schema";
import { type UsageService, usageService } from "../services";

export const usageStoreKey = (organisationId: string, period: string | null) =>
  `admin.usage:${organisationId}:${period ?? "latest"}`;

export function usageSource(
  organisationId: string,
  period: string | null,
  service: UsageService = usageService,
): ReadSource<UsageReport> {
  return {
    key: usageStoreKey(organisationId, period),
    events: [],
    create: () =>
      createResourceStore<UsageReport>(
        async ({ signal }) => ({
          data: await service.get(organisationId, { period, signal }),
        }),
        { isEmpty: () => false, invalidatedBy: service.subscribe },
      ),
  };
}
// J18's usage in the organisation's registry (J18 §6): one store per month, read once per visit and again when the month changes.
