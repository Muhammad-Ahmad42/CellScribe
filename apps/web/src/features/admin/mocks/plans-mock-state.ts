import { createMockIdempotency } from "@/lib/mock/mock-idempotency";

import type {
  PaymentSession,
  PendingPlanChange,
  PlanChangeRequest,
  PlanChangeResult,
  SubscriptionAction,
  SubscriptionRead,
} from "../schemas/plans-schema";
import {
  canBill,
  plansProblems,
  plansVariant,
  waitingFor,
  withheldFor,
} from "./plans-mock-access";
import { PLANS_SHAPES, PLANS_WRITE_FAILURES } from "./plans-variants";
import {
  paymentSessionSample,
  planChangeNeedsPayment,
  subscriptionFixtures,
} from "./plans.fixtures";

const ACTIONS: SubscriptionAction[] = [
  "change_plan",
  "update_card",
  "download_invoices",
];

const changes = createMockIdempotency<PlanChangeResult>();
const state: { pending: PendingPlanChange | null; cardSwapped: boolean } = {
  pending: null,
  cardSwapped: false,
};

export function swapMockCard(): void {
  state.cardSwapped = true;
}

const failure = () =>
  PLANS_WRITE_FAILURES[plansVariant() as keyof typeof PLANS_WRITE_FAILURES];

function actionsOf(waiting: boolean, billed: boolean): SubscriptionRead {
  if (!canBill()) {
    return {
      subscription: null,
      allowed_actions: [],
      withheld_actions: ACTIONS.map(withheldFor),
    };
  }
  const allowed = ACTIONS.filter(
    (action) => !(waiting && action === "change_plan"),
  );
  return {
    subscription: null,
    allowed_actions: billed
      ? allowed.filter((action) => action !== "update_card")
      : allowed,
    withheld_actions: waiting ? [waitingFor()] : [],
  };
}

export function mockSubscription(): SubscriptionRead {
  if (plansVariant() === "plansNoPlan") {
    return { subscription: null, allowed_actions: [], withheld_actions: [] };
  }
  const shape = PLANS_SHAPES[plansVariant()] ?? "subscriptionCloud";
  const base = structuredClone(subscriptionFixtures[shape]);
  const pending = state.pending ?? base.pending_change;
  const card = base.payment_method;
  const payment_method =
    card && state.cardSwapped ? { ...card, last4: "1881" } : card;
  const subscription = { ...base, pending_change: pending, payment_method };
  return {
    ...actionsOf(pending !== null, base.plan.kind === "invoice"),
    subscription,
  };
}

export function changeMock(
  body: PlanChangeRequest,
  key: string,
): PlanChangeResult {
  return changes.run(key, body, () => {
    const current = mockSubscription();
    const held = current.subscription;
    if (failure()) throw structuredClone(plansProblems[failure()!]);
    if (!current.allowed_actions.includes("change_plan")) {
      throw structuredClone(
        held?.pending_change ? plansProblems.waiting : plansProblems.forbidden,
      );
    }
    const offer = held?.available_plans.find(
      (each) => each.id === body.plan_id,
    );
    if (!held || !offer || held.plan.id === offer.id) {
      throw structuredClone(plansProblems.samePlan);
    }
    if (offer.id === "needs_payment")
      return structuredClone(planChangeNeedsPayment);
    const pending = {
      plan_name: offer.name,
      takes_effect_at: offer.takes_effect_at,
    };
    state.pending = pending;
    return { status: "accepted", pending_change: pending, redirect_url: null };
  });
}

export function sessionMock(): PaymentSession {
  if (plansVariant() === "plansCardError") {
    throw structuredClone(plansProblems.unavailable);
  }
  if (!canBill()) throw structuredClone(plansProblems.forbidden);
  swapMockCard();
  return structuredClone(paymentSessionSample);
}

export function resetMockPlans(): void {
  changes.reset();
  state.pending = null;
  state.cardSwapped = false;
}
// Mock only: J18's subscription with the actions the role holds, a plan change kept in memory, and the hosted card page's address.
