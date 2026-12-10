import { Skeleton } from "@/components/ui/skeleton";

import { SettingsCard } from "./settings-card";

type SettingsSkeletonProps = {
  titles: readonly string[];
  rows?: number;
  rowClass?: string;
};

export function SettingsSkeleton({
  titles,
  rows = 2,
  rowClass = "h-control",
}: SettingsSkeletonProps) {
  return (
    <div className="flex flex-col gap-4">
      {titles.map((title) => (
        <SettingsCard key={title} title={title} busy>
          {Array.from({ length: rows }, (_, index) => (
            <div key={index} className="flex flex-col gap-field">
              <Skeleton className="h-3 w-1/3" />
              <Skeleton className={rowClass} />
            </div>
          ))}
        </SettingsCard>
      ))}
    </div>
  );
}
// J10's loading form (J10 §8): each card's title, then blocks in the controls' shape, aria-busy on each card.
