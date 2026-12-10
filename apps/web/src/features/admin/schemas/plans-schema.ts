import {
  type components,
  planChangeResultStatusValues,
  planKindValues,
  planLimitUnitValues,
  pricePerValues,
  subscriptionReadAllowed_actionsValues,
  subscriptionStatusValues,
} from "@cellscribe/contracts";

import * as z from "@/lib/zod";

import { withheldSchema } from "./integrations-schema";

export type SubscriptionRead = components["schemas"]["SubscriptionRead"];
export type Subscription = components["schemas"]["Subscription"];
export type Plan = components["schemas"]["Plan"];
export type Price = components["schemas"]["Price"];
export type PlanLimit = components["schemas"]["PlanLimit"];
export type PlanOffer = components["schemas"]["PlanOffer"];
export type PendingPlanChange = components["schemas"]["PendingPlanChange"];
export type PaymentMethod = components["schemas"]["PaymentMethod"];
export type PlanChangeResult = components["schemas"]["PlanChangeResult"];
export type PaymentSession = components["schemas"]["PaymentSession"];
export type PlanChangeRequest = components["schemas"]["PlanChangeRequest"];
export type SubscriptionAction = SubscriptionRead["allowed_actions"][number];

const text = () => z.string().check(z.minLength(1));
const count = z.nullable(z.number());

const priceSchema = z.object({
  amount: z.number(),
  currency: text(),
  per: z.enum(pricePerValues),
});

const pendingSchema = z.object({
  plan_name: text(),
  takes_effect_at: text(),
});

const subscriptionSchema = z.object({
  plan: z.object({
    id: text(),
    name: text(),
    kind: z.enum(planKindValues),
    price: z.nullable(priceSchema),
  }),
  status: z.enum(subscriptionStatusValues),
  period: z.object({ start: text(), end: text() }),
  renews_at: z.nullable(text()),
  pilot_ends_at: z.nullable(text()),
  limits: z.array(
    z.object({
      id: text(),
      label: text(),
      used: count,
      limit: count,
      unit: z.enum(planLimitUnitValues),
    }),
  ),
  pending_change: z.nullable(pendingSchema),
  available_plans: z.array(
    z.object({
      id: text(),
      name: text(),
      price: priceSchema,
      cell_limit: count,
      takes_effect_at: text(),
    }),
  ),
  payment_method: z.nullable(
    z.object({
      brand: text(),
      last4: text(),
      exp_month: z.number(),
      exp_year: z.number(),
    }),
  ),
});

export const subscriptionReadSchema = z.object({
  subscription: z.nullable(subscriptionSchema),
  allowed_actions: z.array(z.enum(subscriptionReadAllowed_actionsValues)),
  withheld_actions: z.array(withheldSchema),
});

export const planChangeResultSchema = z.object({
  status: z.enum(planChangeResultStatusValues),
  pending_change: z.nullable(pendingSchema),
  redirect_url: z.nullable(text()),
});

export const paymentSessionSchema = z.object({
  url: text(),
  expires_at: text(),
});
// J18's subscription read from the contract (J18 §6): plan, status, limits, offers and the card the provider returns.
