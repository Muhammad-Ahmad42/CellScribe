"use client";

import type { AccessWords } from "@/components/feedback/access-words";
import {
  FailedInPlace,
  showsInPlace,
} from "@/components/feedback/failed-in-place";
import { PartError } from "@/components/feedback/part-error";
import { HideWithheld } from "@/components/ui/hide-withheld";
import { useZoneClock } from "@/lib/reads";

import { useTeamWorkload } from "../hooks/use-team-workload";
import { useWorkloadSort } from "../hooks/use-workload-address";
import type { TeamWorkloadWords } from "../lib/team-workload-words";
import { TeamWorkloadBanners } from "./team-workload-banners";
import { TeamWorkloadHeader } from "./team-workload-header";
import { TeamWorkloadPeopleCard } from "./team-workload-people-card";
import { TeamWorkloadSkeleton } from "./team-workload-skeleton";
import { TeamWorkloadSummary } from "./team-workload-summary";

export type TeamWorkloadPageProps = {
  workspaceId: string;
  words: TeamWorkloadWords;
  access: AccessWords;
};

export function TeamWorkloadPage(props: TeamWorkloadPageProps) {
  const { workspaceId, words, access } = props;
  const [sort] = useWorkloadSort();
  const read = useTeamWorkload(workspaceId, sort);
  const { zone, now } = useZoneClock(workspaceId);
  const { data, error, status } = read.resource;
  if (showsInPlace(error)) {
    return (
      <FailedInPlace {...{ workspaceId, access, error }} page={words.title} />
    );
  }
  const header = <TeamWorkloadHeader {...{ workspaceId, words }} />;
  if (!data) {
    return (
      <>
        {header}
        {error ? (
          <PartError
            title={words.loadFailed}
            error={error}
            access={access}
            onRetry={read.retry}
          />
        ) : (
          <TeamWorkloadSkeleton />
        )}
      </>
    );
  }
  return (
    <>
      {header}
      <TeamWorkloadBanners {...{ workspaceId, zone, words }} workload={data} />
      <TeamWorkloadSummary {...{ workspaceId, words }} workload={data} />
      <HideWithheld when={!data.allowed_actions.includes("reassign")}>
        <TeamWorkloadPeopleCard
          {...{ workspaceId, zone, now, words, access }}
          workload={data}
          quiet={status === "empty"}
          onChanged={read.retry}
        />
      </HideWithheld>
    </>
  );
}
// H2 Team workload (H2 §4): the header, the banners, the three summary cards and the People card; each failure in place.
