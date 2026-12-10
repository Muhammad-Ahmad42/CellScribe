import type { WriteOptions } from "@/lib/store";

import type {
  PaymentSession,
  PlanChangeRequest,
  PlanChangeResult,
  SubscriptionRead,
} from "../schemas/plans-schema";

export interface PlansService {
  get(
    organisationId: string,
    options?: { signal?: AbortSignal },
  ): Promise<SubscriptionRead>;
  change(
    organisationId: string,
    body: PlanChangeRequest,
    options: WriteOptions,
  ): Promise<PlanChangeResult>;
  startPayment(
    organisationId: string,
    options: WriteOptions,
  ): Promise<PaymentSession>;
  subscribe?(listener: () => void): () => void;
}
// J18's plans service (J18 §6): the subscription, a plan change, and a session on the provider's hosted card page.
