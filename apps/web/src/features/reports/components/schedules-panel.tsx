"use client";

import type { ReactNode } from "react";

import type { AccessWords } from "@/components/feedback/access-words";
import { PartError } from "@/components/feedback/part-error";
import { ActionButton } from "@/components/ui/action-button";
import { Card } from "@/components/ui/card";
import { HideWithheld } from "@/components/ui/hide-withheld";
import type { ReadView } from "@/lib/reads";

import { SchedulesSkeleton } from "./schedules-skeleton";

type Create = {
  label: string;
  allowed: boolean;
  reason: string | undefined;
  viewOnly: boolean;
  onCreate: () => void;
};

type SchedulesPanelProps<T> = {
  view: ReadView<{ data: T[] }>;
  listLabel: string;
  loading: string;
  errorTitle: string;
  emptyTitle: string;
  emptyLine: string;
  hint: string;
  create: Create;
  access: AccessWords;
  render: (item: T) => ReactNode;
};

export function SchedulesPanel<T>(props: SchedulesPanelProps<T>) {
  const { view, create, access } = props;
  const { resource } = view;
  const items = resource.data?.data ?? [];
  const body =
    resource.status === "error" && !resource.data ? (
      <PartError
        title={props.errorTitle}
        error={resource.error}
        access={access}
        onRetry={view.retry}
      />
    ) : !resource.data ? (
      <SchedulesSkeleton label={props.loading} />
    ) : items.length === 0 ? (
      <Card padding="screen" className="flex flex-col items-start gap-2">
        <span className="font-semibold">{props.emptyTitle}</span>
        <span className="text-meta text-text-muted">{props.emptyLine}</span>
        <ActionButton
          size="sm"
          allowed={create.allowed}
          reason={create.reason}
          onClick={create.onCreate}
        >
          {create.label}
        </ActionButton>
      </Card>
    ) : (
      <HideWithheld when={create.viewOnly}>
        <ul aria-label={props.listLabel} className="flex flex-col gap-3">
          {items.map(props.render)}
        </ul>
      </HideWithheld>
    );
  return (
    <div className="flex flex-col gap-3">
      <p className="self-end text-meta text-text-muted">{props.hint}</p>
      {body}
    </div>
  );
}
// One tab's panel (J12 §4, §8): the zone hint, then the cards; or the skeleton, the empty card with its create, or the error with Retry.
