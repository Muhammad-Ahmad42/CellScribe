import { appError } from "@/lib/errors";
import { http, pathSegment, writeHeaders } from "@/lib/http";

import {
  paymentSessionSchema,
  planChangeResultSchema,
  type PaymentSession,
  type PlanChangeResult,
  type SubscriptionRead,
  subscriptionReadSchema,
} from "../schemas/plans-schema";
import type { PlansService } from "./plans-service";

const base = (organisationId: string) =>
  `/v1/organisations/${pathSegment(organisationId)}`;

function broken(what: string): never {
  throw appError("defect", { title: `The ${what} answer broke the contract.` });
}

export const plansService: PlansService = {
  async get(organisationId, options) {
    const response = await http.get<unknown>(
      `${base(organisationId)}/subscription`,
      { signal: options?.signal },
    );
    const ok = subscriptionReadSchema.safeParse(response.data).success;
    return ok ? (response.data as SubscriptionRead) : broken("subscription");
  },
  async change(organisationId, body, options) {
    const response = await http.post<unknown>(
      `${base(organisationId)}/subscription/change`,
      body,
      { headers: writeHeaders(options) },
    );
    const ok = planChangeResultSchema.safeParse(response.data).success;
    return ok ? (response.data as PlanChangeResult) : broken("plan change");
  },
  async startPayment(organisationId, options) {
    const response = await http.post<unknown>(
      `${base(organisationId)}/payment-method/session`,
      undefined,
      { headers: writeHeaders({ ...options, ifMatch: null }) },
    );
    const ok = paymentSessionSchema.safeParse(response.data).success;
    return ok ? (response.data as PaymentSession) : broken("payment session");
  },
};
// The live plans service: the subscription, the plan change and the payment session through lib/http, answers checked by Zod.
