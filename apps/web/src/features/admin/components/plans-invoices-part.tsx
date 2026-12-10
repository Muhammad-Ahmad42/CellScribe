"use client";

import type { AccessWords } from "@/components/feedback/access-words";

import type { usePlansPage } from "../hooks/use-plans-page";
import type { InvoiceActions } from "../lib/invoice-actions";
import type { PlansWords } from "../lib/plans-words";
import { InvoicesCard } from "./invoices-card";
import { PlansSection } from "./plans-section";

type PlansInvoicesPartProps = {
  page: ReturnType<typeof usePlansPage>;
  words: PlansWords;
  access: AccessWords;
};

export function PlansInvoicesPart({
  page,
  words,
  access,
}: PlansInvoicesPartProps) {
  const { invoices, plans, download } = page;
  const { resource, more } = invoices;
  const read = plans.resource.data;
  const withheld = read?.withheld_actions.find(
    (each) => each.action === "download_invoices",
  );
  const actions: InvoiceActions = {
    allowed: read?.allowed_actions.includes("download_invoices") ?? false,
    reason: withheld?.reason,
    busy: download.busy,
    onDownload: download.download,
  };
  return (
    <PlansSection title={words.sectionError} access={access}>
      <InvoicesCard
        list={resource.data}
        loading={resource.status !== "error"}
        error={resource.error}
        more={{
          status: more.status,
          error: more.status === "error" ? more.error : null,
        }}
        zone={plans.zone}
        {...{ words, access, actions }}
        onMore={() => void invoices.showMore()}
        onRetry={invoices.retry}
      />
    </PlansSection>
  );
}
// J18's Invoices card behind its boundary, fed by the page's invoice read, its Show more and the download rule from the subscription.
