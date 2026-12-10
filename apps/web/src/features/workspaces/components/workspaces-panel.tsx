"use client";

import { useState } from "react";

import { Card } from "@/components/ui/card";
import { pluralTemplate } from "@/lib/format";

import { type WorkspacesBodyProps, WorkspacesBody } from "./workspaces-body";

type WorkspacesPanelProps = Omit<WorkspacesBodyProps, "onMore"> & {
  onMore: () => Promise<number>;
};

export function WorkspacesPanel({ onMore, ...props }: WorkspacesPanelProps) {
  const [heard, setHeard] = useState("");
  const { resource, words } = props;
  const more = async () => {
    const count = await onMore();
    if (count > 0) setHeard(pluralTemplate(words.moreLoaded, count));
  };
  return (
    <Card
      padding="none"
      className="flex flex-col overflow-hidden"
      aria-busy={resource.status === "loading" || undefined}
    >
      <WorkspacesBody {...props} onMore={() => void more()} />
      <p role="status" className="sr-only">
        {heard}
      </p>
    </Card>
  );
}
// I1's table card (I1 §4, §12): the body in its frame, busy while it first loads, and the one polite line after "Show more".
