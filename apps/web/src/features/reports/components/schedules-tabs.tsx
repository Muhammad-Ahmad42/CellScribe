"use client";

import type { ReactNode } from "react";

import { Skeleton } from "@/components/ui/skeleton";
import { Tabs } from "@/components/ui/tabs";

import type { ScheduleTab } from "../hooks/use-schedules-page";

type TabPart = { label: string; total: number | null; panel: ReactNode };

type SchedulesTabsProps = {
  label: string;
  tab: ScheduleTab;
  onTab: (tab: ScheduleTab) => void;
  parts: Readonly<Record<ScheduleTab, TabPart>>;
};

const ORDER = ["schedules", "alert-rules"] as const;
const DOT = "·";
const COMMA = ", ";

export function SchedulesTabs({
  label,
  tab,
  onTab,
  parts,
}: SchedulesTabsProps) {
  const items = ORDER.map((value) => {
    const part = parts[value];
    return {
      value,
      label: (
        <span className="inline-flex items-center gap-1 tabular-nums">
          {part.label}
          <span aria-hidden="true">{DOT}</span>
          {part.total === null ? (
            <Skeleton className="h-3 w-4" />
          ) : (
            <span>
              <span className="sr-only">{COMMA}</span>
              {part.total}
            </span>
          )}
        </span>
      ),
      content: part.panel,
    };
  });
  return (
    <Tabs
      label={label}
      items={items}
      value={tab}
      onValueChange={(next) =>
        onTab(next === "alert-rules" ? next : "schedules")
      }
      activationMode="automatic"
      className="flex min-w-0 flex-col gap-3"
      listClassName="max-tablet:overflow-x-auto"
    />
  );
}
// J12's two tabs (J12 §4, §12): "Schedules · 4" and "Alert rules · 3", each count in skeleton while it loads, and the open tab's panel.
