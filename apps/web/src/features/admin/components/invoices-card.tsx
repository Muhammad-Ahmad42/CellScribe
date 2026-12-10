"use client";

import type { AccessWords } from "@/components/feedback/access-words";
import { PartError } from "@/components/feedback/part-error";
import { Card } from "@/components/ui/card";
import { CardHead } from "@/components/ui/card-head";
import type { AppError } from "@/lib/errors";

import type { InvoiceActions } from "../lib/invoice-actions";
import type { PlansWords } from "../lib/plans-words";
import type { InvoiceList } from "../store/invoices-store";
import { InvoicesCards } from "./invoices-cards";
import { InvoicesMore } from "./invoices-more";
import { InvoicesTable } from "./invoices-table";
import { PlansCardSkeleton } from "./plans-card-skeleton";

type InvoicesCardProps = {
  list: InvoiceList | null;
  loading: boolean;
  error: AppError | null;
  more: { status: "idle" | "loading" | "error"; error: AppError | null };
  zone: string;
  words: PlansWords;
  access: AccessWords;
  actions: InvoiceActions;
  onMore: () => void;
  onRetry: () => void;
};

export function InvoicesCard(props: InvoicesCardProps) {
  const { list, loading, error, more, zone, words, access, actions } = props;
  const text = words.invoices;
  if (!list && loading) {
    return <PlansCardSkeleton title={text.title} rows={3} />;
  }
  const items = list?.items ?? [];
  return (
    <Card asChild padding="screen" className="flex flex-col gap-card-tight">
      <section aria-label={text.title}>
        <CardHead title={text.title} />
        {list && items.length > 0 ? (
          <>
            <InvoicesTable
              {...{ zone, actions }}
              invoices={items}
              words={text}
            />
            <InvoicesCards
              {...{ zone, actions }}
              invoices={items}
              words={text}
            />
            {list.nextCursor ? (
              <InvoicesMore
                {...{ access, ...more }}
                words={text}
                onMore={props.onMore}
              />
            ) : null}
          </>
        ) : null}
        {list && items.length === 0 ? (
          <>
            <p className="text-secondary">{text.empty}</p>
            <p className="text-secondary text-text-muted">{text.emptyLine}</p>
          </>
        ) : null}
        {list ? null : (
          <PartError
            nested
            title={text.errorTitle}
            {...{ error, access }}
            onRetry={props.onRetry}
          />
        )}
      </section>
    </Card>
  );
}
// J18's Invoices card (J18 §4, §8): the table or cards with Show more, "No invoices yet", or its own error with Retry.
