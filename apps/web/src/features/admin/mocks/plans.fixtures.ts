import type {
  PaymentSession,
  PlanChangeResult,
  PlanLimit,
  PlanOffer,
  Subscription,
} from "../schemas/plans-schema";

const RENEWAL = "2026-12-01T00:00:00Z";
const per = "cell_month" as const;

const limits: PlanLimit[] = [
  {
    id: "cells",
    label: "Active cells",
    used: 1596,
    limit: 5000,
    unit: "cells",
  },
  {
    id: "workspaces",
    label: "Workspaces",
    used: 2,
    limit: 10,
    unit: "workspaces",
  },
  {
    id: "packs",
    label: "Compliance packs",
    used: null,
    limit: null,
    unit: "feature",
  },
];

export const plansOffered: PlanOffer[] = [
  {
    id: "cloud_monthly",
    name: "Cloud monthly",
    price: { amount: 0.5, currency: "USD", per },
    cell_limit: 5000,
    takes_effect_at: RENEWAL,
  },
  {
    id: "cloud_annual",
    name: "Cloud annual",
    price: { amount: 0.4, currency: "USD", per },
    cell_limit: 5000,
    takes_effect_at: RENEWAL,
  },
  {
    id: "needs_payment",
    name: "Cloud plus",
    price: { amount: 0.65, currency: "USD", per },
    cell_limit: 10000,
    takes_effect_at: RENEWAL,
  },
];

const cloud: Subscription = {
  plan: {
    id: "cloud_monthly",
    name: "Cloud monthly",
    kind: "subscription",
    price: { amount: 0.5, currency: "USD", per },
  },
  status: "active",
  period: { start: "2026-11-01T00:00:00Z", end: RENEWAL },
  renews_at: RENEWAL,
  pilot_ends_at: null,
  limits,
  pending_change: null,
  available_plans: plansOffered,
  payment_method: {
    brand: "Visa",
    last4: "4242",
    exp_month: 8,
    exp_year: 2028,
  },
};

export const subscriptionFixtures = {
  subscriptionCloud: cloud,
  subscriptionPilot: {
    ...cloud,
    plan: { id: "pilot", name: "Pilot", kind: "pilot", price: null },
    status: "pilot",
    period: { start: "2026-11-17T00:00:00Z", end: "2026-12-17T00:00:00Z" },
    renews_at: null,
    pilot_ends_at: "2026-12-17T00:00:00Z",
    limits: [{ ...limits[0]!, used: 640, limit: 1000 }, ...limits.slice(1)],
    payment_method: null,
  },
  subscriptionInvoiceBilled: {
    ...cloud,
    plan: {
      id: "enterprise",
      name: "Enterprise",
      kind: "invoice",
      price: null,
    },
    payment_method: null,
  },
  subscriptionPastDue: { ...cloud, status: "past_due" },
  subscriptionChangePending: {
    ...cloud,
    pending_change: { plan_name: "Cloud annual", takes_effect_at: RENEWAL },
  },
} satisfies Record<string, Subscription>;

export type SubscriptionFixture = keyof typeof subscriptionFixtures;

export const planChangeAccepted: PlanChangeResult = {
  status: "accepted",
  pending_change: { plan_name: "Cloud annual", takes_effect_at: RENEWAL },
  redirect_url: null,
};

export const planChangeNeedsPayment: PlanChangeResult = {
  status: "needs_payment",
  pending_change: null,
  redirect_url: "https://pay.example/session/cs_test_plan",
};

export const paymentSessionSample: PaymentSession = {
  url: "https://pay.example/session/cs_test_card",
  expires_at: "2026-11-18T06:10:00Z",
};
// The subscription fixtures of J18 (J18 §6): cloud, pilot, invoice-billed, payment due, a waiting change, and the answers.
