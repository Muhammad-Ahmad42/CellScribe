"use client";

import { EmptyState } from "@/components/feedback/empty-state";
import { ErrorState } from "@/components/feedback/error-state";
import { LoadingState } from "@/components/feedback/loading-state";
import { NotEnoughData } from "@/components/feedback/not-enough-data";

const HEIGHT = "h-(--doc-cards-state-height)";

type Words = { label: string; heading: string; note: string; action: string };

type StateCardsViewProps = {
  loading: { label: string; status: string };
  empty: Words;
  error: Words;
  short: Words;
};

const none = () => undefined;

export function StateCardsView({
  loading,
  empty,
  error,
  short,
}: StateCardsViewProps) {
  return (
    <div className="grid grid-cols-4 gap-6">
      <LoadingState
        className={HEIGHT}
        label={loading.status}
        heading={loading.label}
      />
      <EmptyState
        className={HEIGHT}
        label={empty.label}
        title={empty.heading}
        description={empty.note}
        actionLabel={empty.action}
        onAction={none}
      />
      <ErrorState
        className={HEIGHT}
        label={error.label}
        title={error.heading}
        description={error.note}
        retryLabel={error.action}
        onRetry={none}
      />
      <NotEnoughData
        className={HEIGHT}
        label={short.label}
        title={short.heading}
        description={short.note}
        actionLabel={short.action}
        onAction={none}
      />
    </div>
  );
}
// The Cards board's four states in a client component, because the feedback kit's actions take handlers.
