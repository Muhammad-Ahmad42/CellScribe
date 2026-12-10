"use client";

import type { AccessWords } from "@/components/feedback/access-words";
import {
  FailedInPlace,
  showsInPlace,
} from "@/components/feedback/failed-in-place";
import { PageHeader } from "@/components/layout/page-header";
import { Skeleton } from "@/components/ui/skeleton";
import { VisuallyHidden } from "@/components/ui/visually-hidden";
import { formatDayWithYear } from "@/lib/format";
import { useWorkspace } from "@/lib/session";

import { useWorklistScreen } from "../hooks/use-worklist-screen";
import { countText, fillWords } from "../lib/format-figures";
import type { FiltersWords } from "../lib/filters-words";
import type { IssuePreviewWords } from "../lib/issue-preview-words";
import type { WorklistPageWords } from "../lib/worklist-page-words";
import { pluralOf } from "../lib/worklist-row-text";
import { WorklistBanners } from "./worklist-banners";
import { WorklistBody } from "./worklist-body";
import { WorklistDayControl } from "./worklist-day-control";
import { WorklistToolbar } from "./worklist-toolbar";

export type WorklistScreenProps = {
  workspaceId: string;
  words: WorklistPageWords;
  filterWords: FiltersWords;
  previewWords: IssuePreviewWords;
  accessWords: AccessWords;
};

export function WorklistScreen(props: WorklistScreenProps) {
  const { workspaceId, words, accessWords } = props;
  const zone = useWorkspace(workspaceId)?.time_zone ?? "UTC";
  const state = useWorklistScreen(workspaceId, words);
  const { view, query } = state;
  const { error } = view.read.resource;
  if (showsInPlace(error)) {
    return (
      <FailedInPlace
        workspaceId={workspaceId}
        error={error}
        access={accessWords}
      />
    );
  }
  const page = view.page;
  const { own } = words;
  const said = page
    ? query.query.q
      ? pluralOf(own.matches, page.total)
      : fillWords(own.showingDay, { day: formatDayWithYear(page.day) })
    : "";
  return (
    <>
      <PageHeader
        title={own.title}
        description={
          page ? (
            fillWords(own.line, { total: countText(page.total), zone })
          ) : (
            <Skeleton className="h-4 w-1/3" />
          )
        }
        actions={
          page ? (
            <WorklistDayControl
              day={page.day}
              days={page.analysed_days}
              words={words}
              onDay={query.setDay}
            />
          ) : null
        }
      />
      <WorklistBanners
        workspaceId={workspaceId}
        page={page}
        zone={zone}
        changed={view.changed}
        words={words}
        onShowLatest={view.showLatest}
      />
      <WorklistToolbar
        workspaceId={workspaceId}
        page={page}
        q={query.query.q}
        density={view.density}
        words={words}
        filterWords={props.filterWords}
        onSearch={query.setSearch}
        onDensity={view.setDensity}
        onClearSignature={query.clearSignature}
      />
      <WorklistBody
        workspaceId={workspaceId}
        state={state}
        words={words}
        previewWords={props.previewWords}
      />
      <VisuallyHidden role="status">{said}</VisuallyHidden>
    </>
  );
}
// D2 Worklist (D2 §1 to §13): A8 in place without issues.read, the header and day, banners, toolbar, the list and O16 beside it.
