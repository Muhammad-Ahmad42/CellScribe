"use client";

import { PartError } from "@/components/feedback/part-error";
import { Section } from "@/components/layout/section";
import { useCan, useFlag, useWorkspace } from "@/lib/session";

import { useEpisodes, useRunDay } from "../hooks/use-list-reads";
import type { EpisodesWords } from "../lib/worklist-words";
import { EpisodeCard } from "./episode-card";
import { EpisodesSkeleton } from "./episodes-skeleton";

export type EpisodesSectionProps = {
  workspaceId: string;
  runId: string;
  words: EpisodesWords;
  className?: string;
};

export function EpisodesSection({
  workspaceId,
  runId,
  words,
  className,
}: EpisodesSectionProps) {
  const allowed = useCan("issues.read");
  const linked = useFlag("web_workspace");
  const zone = useWorkspace(workspaceId)?.time_zone ?? "UTC";
  const { resource, retry } = useEpisodes(workspaceId, runId, allowed);
  const runDay = useRunDay(workspaceId, runId, allowed);
  const page = resource.data;
  if (!allowed || resource.status === "empty") return null;
  if (resource.error?.kind === "permission") return null;
  return (
    <Section
      title={words.own.heading}
      className={className}
      aria-busy={page ? undefined : true}
    >
      {resource.status === "error" ? (
        <PartError
          title={words.own.error}
          error={resource.error}
          access={words.states}
          onRetry={retry}
        />
      ) : page ? (
        <div className="grid grid-fit-episode-grid gap-4">
          {page.data.map((episode) => (
            <EpisodeCard
              key={episode.id}
              workspaceId={workspaceId}
              episode={episode}
              runDay={runDay}
              zone={zone}
              linked={linked}
              words={words}
            />
          ))}
        </div>
      ) : (
        <EpisodesSkeleton />
      )}
    </Section>
  );
}
// E6's Episodes (E6 §4 to §8; P155): its own read of the run's network-wide episodes, hidden when there are none, with its own states.
