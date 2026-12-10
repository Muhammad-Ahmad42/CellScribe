"use client";

import type { ReactNode } from "react";

import type { PartErrorWords } from "@/components/feedback/access-words";
import { useZoneClock } from "@/lib/reads";
import { useCan } from "@/lib/session";

import { useLatestLoad } from "../hooks/use-latest-load";
import type { AnalysesWords } from "../lib/analyses-words";
import { DataBanners } from "./data-banners";
import { EmptyWorkspace } from "./empty-workspace-chunk";

type HomeBodyProps = {
  workspaceId: string;
  words: Pick<AnalysesWords, "banners" | "empty">;
  access: PartErrorWords;
  children: ReactNode;
};

export function HomeBody({
  workspaceId,
  words,
  access,
  children,
}: HomeBodyProps) {
  const allowed = useCan("loads.read");
  const { resource } = useLatestLoad(workspaceId, allowed);
  const { zone } = useZoneClock(workspaceId);
  if (allowed && resource.status === "empty") {
    const empty = { workspaceId, words: words.empty, access };
    return <EmptyWorkspace {...empty} />;
  }
  const load = resource.data?.data[0];
  return (
    <>
      {load ? (
        <DataBanners
          workspaceId={workspaceId}
          zone={zone}
          marks={load}
          words={words.banners}
        />
      ) : null}
      {children}
    </>
  );
}
// D1's body under its header: the empty workspace in place of every card when no load exists, else the data banners and the cards.
