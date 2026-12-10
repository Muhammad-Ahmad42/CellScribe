"use client";

import { createElement } from "react";

import { PartError } from "@/components/feedback/part-error";
import { createChunk, useChunk } from "@/lib/chunks";

import type { SchedulesPageProps } from "./schedules-page";
import { SchedulesSkeleton } from "./schedules-skeleton";

const page = createChunk<SchedulesPageProps>(
  async () => (await import("./schedules-page")).SchedulesPage,
);

export function SchedulesPage(props: SchedulesPageProps) {
  const { words, access } = props;
  const { view, error, retry } = useChunk(page);
  if (error) {
    const title = words.chunkError;
    return <PartError {...{ title, error, access }} onRetry={retry} />;
  }
  if (view) return createElement(view, props);
  return <SchedulesSkeleton label={words.loading} />;
}
// J12 in its own chunk (P147): its skeleton meanwhile, and its own error with Retry if the code fails to come.
