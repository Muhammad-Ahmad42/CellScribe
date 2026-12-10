"use client";

import { type ReactNode, useState } from "react";

import type { AccessWords } from "@/components/feedback/access-words";
import {
  FailedInPlace,
  showsInPlace,
} from "@/components/feedback/failed-in-place";
import { PartError } from "@/components/feedback/part-error";
import { useDocumentTitle } from "@/lib/frame";
import { useWorkspace } from "@/lib/session";

import { useEpisode } from "../hooks/use-episode";
import type { EpisodeWords } from "../lib/episode-words";
import { fillWords } from "../lib/format-figures";
import { EpisodeBody } from "./episode-body";
import { EpisodeSkeleton } from "./episode-skeleton";

export type EpisodePageProps = {
  workspaceId: string;
  episodeId: string;
  page: string;
  words: EpisodeWords;
  accessWords: AccessWords;
  action?: ReactNode;
};

export function EpisodePage(props: EpisodePageProps) {
  const { workspaceId, episodeId, page, words, accessWords } = props;
  const read = useEpisode(workspaceId, episodeId);
  const zone = useWorkspace(workspaceId)?.time_zone ?? "UTC";
  const [announcement, announce] = useState("");
  const episode = read.resource.data;
  const { error } = read.resource;
  useDocumentTitle(
    episode && fillWords(words.own.documentTitle, { title: episode.name }),
  );
  if (showsInPlace(error)) {
    return <FailedInPlace {...{ workspaceId, error }} access={accessWords} />;
  }
  if (read.resource.status === "error") {
    return (
      <>
        <h1 className="sr-only">{page}</h1>
        <PartError
          title={words.own.error}
          error={error}
          access={words.states}
          onRetry={read.retry}
        />
      </>
    );
  }
  if (!episode) return <EpisodeSkeleton />;
  return (
    <>
      <EpisodeBody
        workspaceId={workspaceId}
        episode={episode}
        zone={zone}
        words={words}
        action={props.action}
        announce={announce}
      />
      <p role="status" className="sr-only">
        {announcement}
      </p>
    </>
  );
}
// D3, Episode (D3 §1 to §13): the episode's own read, A9 or A8 in place, the page's error, its skeleton, and the one live region.
