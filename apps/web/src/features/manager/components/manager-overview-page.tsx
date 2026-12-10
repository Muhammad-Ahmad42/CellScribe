"use client";

import type { ReactNode } from "react";

import type { AccessWords } from "@/components/feedback/access-words";
import {
  FailedInPlace,
  showsInPlace,
} from "@/components/feedback/failed-in-place";
import { useWorkspace } from "@/lib/session";

import { useManagerOverview } from "../hooks/use-manager-overview";
import { useOverviewView } from "../hooks/use-overview-view";
import type { ManagerOverviewWords } from "../lib/manager-overview-words";
import { ManagerOverviewBanners } from "./manager-overview-banners";
import { ManagerOverviewEmpty } from "./manager-overview-empty";
import { ManagerOverviewHeader } from "./manager-overview-header";
import { ManagerOverviewHealthSection } from "./manager-overview-health-section";
import { ManagerOverviewSide } from "./manager-overview-side";

export type ManagerOverviewPageProps = {
  workspaceId: string;
  words: ManagerOverviewWords;
  access: AccessWords;
  topIssues: ReactNode;
  waiting: ReactNode;
};

export function ManagerOverviewPage(props: ManagerOverviewPageProps) {
  const { workspaceId, words, access, topIssues, waiting } = props;
  const read = useManagerOverview(workspaceId);
  const [view, setView] = useOverviewView();
  const zone = useWorkspace(workspaceId)?.time_zone ?? "UTC";
  const { error, data, status } = read.resource;
  if (showsInPlace(error)) {
    return (
      <FailedInPlace {...{ workspaceId, access, error }} page={words.title} />
    );
  }
  const pending = status === "idle" || status === "loading";
  const header = (
    <ManagerOverviewHeader
      {...{ workspaceId, words, pending }}
      overview={data}
    />
  );
  if (status === "empty") {
    return (
      <>
        {header}
        <ManagerOverviewEmpty {...{ workspaceId, words }} />
      </>
    );
  }
  return (
    <>
      {header}
      {data ? (
        <ManagerOverviewBanners
          {...{ workspaceId, zone, words }}
          overview={data}
        />
      ) : null}
      <ManagerOverviewHealthSection
        {...{ words, access, view }}
        overview={data}
        error={error}
        onView={setView}
        onRetry={read.retry}
      />
      <div className="flex flex-wrap items-stretch gap-4">
        {topIssues}
        <ManagerOverviewSide words={words}>{waiting}</ManagerOverviewSide>
      </div>
    </>
  );
}
// H1 Manager overview (H1 §4): the header, the banners, the health section, then Top issues beside what waits for the manager.
