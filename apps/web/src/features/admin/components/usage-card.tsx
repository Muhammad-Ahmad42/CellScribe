"use client";

import { FilterBar } from "@/components/ui/filter-bar";
import type { AccessWords } from "@/components/feedback/access-words";
import { PartError } from "@/components/feedback/part-error";
import { Card } from "@/components/ui/card";
import { CardHead } from "@/components/ui/card-head";
import { FilterSelect } from "@/components/ui/filter-select";
import type { AppError } from "@/lib/errors";

import { monthName } from "../lib/plans-view";
import type { PlansWords } from "../lib/plans-words";
import type { UsageReport } from "../schemas/usage-schema";
import { PlansCardSkeleton } from "./plans-card-skeleton";
import { UsageCards } from "./usage-cards";
import { UsageTable } from "./usage-table";

type UsageCardProps = {
  usage: UsageReport | null;
  loading: boolean;
  error: AppError | null;
  words: PlansWords;
  access: AccessWords;
  onPeriod: (period: string) => void;
  onRetry: () => void;
};

export function UsageCard(props: UsageCardProps) {
  const { usage, loading, error, words, access, onPeriod, onRetry } = props;
  const text = words.usage;
  if (!usage && loading) {
    return <PlansCardSkeleton title={text.title} rows={3} />;
  }
  const options = (usage?.periods ?? []).map((value) => ({
    value,
    label: monthName(value),
  }));
  const rows = usage?.data.length ?? 0;
  return (
    <Card asChild padding="screen" className="flex flex-col gap-card-tight">
      <section aria-label={text.title}>
        <CardHead title={text.title}>
          {usage && options.length > 0 ? (
            <FilterBar>
              <FilterSelect
                label={text.period}
                options={options}
                value={usage.period}
                onValueChange={onPeriod}
              />
            </FilterBar>
          ) : null}
        </CardHead>
        {usage && rows > 0 ? (
          <>
            <UsageTable usage={usage} words={text} />
            <UsageCards usage={usage} words={text} />
          </>
        ) : null}
        {usage && rows === 0 ? (
          <>
            <p className="text-secondary">{text.empty}</p>
            <p className="text-secondary text-text-muted">{text.emptyLine}</p>
          </>
        ) : null}
        {usage ? null : (
          <PartError
            nested
            title={text.errorTitle}
            {...{ error, access, onRetry }}
          />
        )}
      </section>
    </Card>
  );
}
// J18's Usage card (J18 §4, §8): the Period select, the table or cards, its empty line, or its own error with Retry.
