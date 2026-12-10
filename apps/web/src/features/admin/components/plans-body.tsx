"use client";

import type { AccessWords } from "@/components/feedback/access-words";
import { PartError } from "@/components/feedback/part-error";

import type { usePlansPage } from "../hooks/use-plans-page";
import type { PlansWords } from "../lib/plans-words";
import { LimitsCard } from "./limits-card";
import { PaymentCard } from "./payment-card";
import { PlanCard } from "./plan-card";
import { PlansBanners } from "./plans-banners";
import { PlansInvoicesPart } from "./plans-invoices-part";
import { PlansNoPlan } from "./plans-no-plan";
import { PlansSection } from "./plans-section";
import { PlansUsagePart } from "./plans-usage-part";

type PlansBodyProps = {
  page: ReturnType<typeof usePlansPage>;
  words: PlansWords;
  access: AccessWords;
};

export function PlansBody({ page, words, access }: PlansBodyProps) {
  const { plans, usage, writes, card } = page;
  const read = plans.resource.data;
  const title = words.sectionError;
  const rest = { page, words, access };
  if (!read) {
    const retry = plans.retry;
    const error = plans.resource.error;
    return (
      <>
        <PartError
          title={words.plan.errorTitle}
          {...{ error, access }}
          onRetry={retry}
        />
        <PlansUsagePart {...rest} />
        <PlansInvoicesPart {...rest} />
      </>
    );
  }
  const { subscription } = read;
  if (!subscription) {
    return (
      <PlansNoPlan organisationId={plans.organisationId} words={words.plan} />
    );
  }
  const counted = usage.resource.data;
  return (
    <>
      <PlansBanners
        subscription={subscription}
        countedTo={counted?.counted_to ?? null}
        complete={counted?.complete ?? true}
        zone={plans.zone}
        words={words.banners}
      />
      <PlansSection {...{ title, access }}>
        <PlanCard
          read={read}
          zone={plans.zone}
          words={words}
          onChange={writes.change}
        />
      </PlansSection>
      <PlansSection {...{ title, access }}>
        <LimitsCard limits={subscription.limits} words={words.limits} />
      </PlansSection>
      <PlansUsagePart {...rest} />
      <PlansSection {...{ title, access }}>
        <PaymentCard
          read={read}
          notChanged={page.notChanged}
          opening={card.opening}
          words={words}
          onUpdate={card.open}
        />
      </PlansSection>
      <PlansInvoicesPart {...rest} />
    </>
  );
}
// J18's body (J18 §4, §8): banners, then Plan, Feature limits, Usage, Payment method and Invoices, each failing alone.
