"use client";

import { Card } from "@/components/ui/card";

import type { WorklistScreenState } from "../hooks/use-worklist-screen";
import type { WorklistPage } from "../lib/worklist-page-types";
import type { WorklistPageWords } from "../lib/worklist-page-words";
import { WorklistBulkBar } from "./worklist-bulk-bar";
import { WorklistFooter } from "./worklist-footer";
import { WorklistKeysHint } from "./worklist-keys-hint";
import { WorklistTable } from "./worklist-table";

type WorklistFrameProps = {
  workspaceId: string;
  page: WorklistPage;
  state: WorklistScreenState;
  words: WorklistPageWords;
};

export function WorklistFrame({
  workspaceId,
  page,
  state,
  words,
}: WorklistFrameProps) {
  const { query, view, selection } = state;
  const cursor = query.query.cursor;
  const offset = Number(cursor ?? 0) || 0;
  const failed = view.read.resource.status === "error" && cursor !== null;
  return (
    <div className="flex min-w-0 flex-1 flex-col gap-2">
      <Card padding="none" className="relative overflow-hidden">
        <WorklistTable
          workspaceId={workspaceId}
          page={page}
          rows={state.rows}
          query={query}
          selection={selection}
          density={view.density}
          me={state.me}
          words={words}
          keys={state.keys}
          onPreview={state.go.preview}
          onEpisode={state.go.episode}
        />
        <WorklistFooter
          page={page}
          offset={failed ? offset : Math.max(0, offset)}
          failed={failed}
          words={words}
          onPage={query.goTo}
          onRetry={view.read.retry}
        />
      </Card>
      <WorklistKeysHint words={words} />
      <WorklistBulkBar
        rows={selection.rows}
        people={state.people}
        me={state.me}
        words={words}
        onAct={state.bulk}
        onClear={selection.clear}
        onMenu={state.setMenuOpen}
      />
    </div>
  );
}
// D2's frame (D2 §4): the table or cards with the footer in one card, the keys hint under it, and the bulk bar at its foot.
