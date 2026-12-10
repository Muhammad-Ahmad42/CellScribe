"use client";

import { EmptyState } from "@/components/feedback/empty-state";
import { ErrorState } from "@/components/feedback/error-state";
import { LoadingState } from "@/components/feedback/loading-state";
import { NotEnoughData } from "@/components/feedback/not-enough-data";
import { StaleBanner } from "@/components/feedback/stale-banner";
import { ViewOnlyBanner } from "@/components/feedback/view-only-banner";

type FeedbackDemoProps = {
  words: Record<
    | "loading"
    | "loadingHeading"
    | "emptyLabel"
    | "emptyTitle"
    | "emptyText"
    | "emptyAction"
    | "errorLabel"
    | "errorTitle"
    | "errorText"
    | "errorRetry"
    | "trace"
    | "thinLabel"
    | "thinTitle"
    | "thinText"
    | "thinAction"
    | "staleLead"
    | "staleText"
    | "viewLead"
    | "viewText",
    string
  >;
};

export function FeedbackDemo({ words }: FeedbackDemoProps) {
  return (
    <div className="flex flex-col gap-4">
      <StaleBanner lead={words.staleLead}>{words.staleText}</StaleBanner>
      <ViewOnlyBanner lead={words.viewLead}>{words.viewText}</ViewOnlyBanner>
      <div className="grid grid-cols-4 gap-4">
        <LoadingState label={words.loading} heading={words.loadingHeading} />
        <EmptyState
          label={words.emptyLabel}
          title={words.emptyTitle}
          description={words.emptyText}
          actionLabel={words.emptyAction}
          onAction={() => undefined}
        />
        <ErrorState
          label={words.errorLabel}
          title={words.errorTitle}
          description={words.errorText}
          retryLabel={words.errorRetry}
          traceId={words.trace}
          onRetry={() => undefined}
        />
        <NotEnoughData
          label={words.thinLabel}
          title={words.thinTitle}
          description={words.thinText}
          actionLabel={words.thinAction}
          onAction={() => undefined}
        />
      </div>
    </div>
  );
}
// The additions page's feedback states, in a client file because their actions are functions.
