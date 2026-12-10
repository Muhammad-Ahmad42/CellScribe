import { appError, type AppError } from "@/lib/errors";
import type { ReadSource } from "@/lib/reads";
import { createResourceStore, type ResourceStore } from "@/lib/store";

import type {
  PlanChangeRequest,
  PlanChangeResult,
  SubscriptionRead,
} from "../schemas/plans-schema";
import { type PlansService, plansService } from "../services";

export type PlansStore = ResourceStore<SubscriptionRead>;

export const plansStoreKey = (organisationId: string) =>
  `admin.plans:${organisationId}`;

export function plansSource(
  organisationId: string,
  service: PlansService = plansService,
): ReadSource<SubscriptionRead> {
  return {
    key: plansStoreKey(organisationId),
    events: ["reset"],
    create: () =>
      createResourceStore<SubscriptionRead>(
        async ({ signal }) => ({
          data: await service.get(organisationId, { signal }),
        }),
        { isEmpty: () => false, invalidatedBy: service.subscribe },
      ),
  };
}

export type ChangeOutcome =
  { ok: true; result: PlanChangeResult } | { ok: false; error: AppError };

export async function changePlan(
  store: PlansStore,
  organisationId: string,
  body: PlanChangeRequest,
  service: PlansService = plansService,
): Promise<ChangeOutcome> {
  const held: { result: PlanChangeResult | null } = { result: null };
  const outcome = await store.getState().write(
    "change",
    async (options) => {
      held.result = await service.change(organisationId, body, options);
      const data = await service.get(organisationId);
      return { data };
    },
    { version: null, body },
  );
  if (!outcome.ok) return outcome;
  if (!held.result) return { ok: false, error: appError("defect") };
  return { ok: true, result: held.result };
}

export type PaymentOutcome =
  { ok: true; url: string } | { ok: false; error: AppError };

export async function startPayment(
  store: PlansStore,
  organisationId: string,
  service: PlansService = plansService,
): Promise<PaymentOutcome> {
  const held: { url: string | null } = { url: null };
  const outcome = await store.getState().write(
    "card",
    async (options) => {
      held.url = (await service.startPayment(organisationId, options)).url;
      return null;
    },
    { version: null },
  );
  if (!outcome.ok) return outcome;
  if (!held.url) return { ok: false, error: appError("defect") };
  return { ok: true, url: held.url };
}
// J18's subscription in the organisation's registry (J18 §5): the read, a plan change that reloads it, and the hosted card page's address.
