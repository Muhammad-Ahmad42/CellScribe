"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { useStore } from "zustand";

import { hrefFor } from "@/lib/navigation";
import { useCan, useMe } from "@/lib/session";

import type { WorklistRow } from "../lib/worklist-page-types";
import type { WorklistPageWords } from "../lib/worklist-page-words";
import { useIssueParam } from "./use-issue-preview";
import { useAssignees, useTriageHeldStore } from "./use-triage";
import { useWorklistBulk } from "./use-worklist-bulk";
import { useWorklistKeys } from "./use-worklist-keys";
import { useWorklistQuery } from "./use-worklist-query";
import { useWorklistSelection } from "./use-worklist-selection";
import { useWorklistView } from "./use-worklist-view";

function useHeldRows(rows: readonly WorklistRow[]): WorklistRow[] {
  const held = useStore(useTriageHeldStore(), (state) => state);
  return rows.map((row) =>
    row.kind === "issue"
      ? { ...row, triage: held.issues[row.id] ?? row.triage }
      : { ...row, triage: held.episodes[row.id] ?? row.triage },
  );
}

function useNavigate(workspaceId: string) {
  const router = useRouter();
  const param = useIssueParam();
  const episode = (episodeId: string) =>
    router.push(hrefFor("worklist.episode", { workspaceId, episodeId }));
  return {
    param,
    episode,
    preview: (row: WorklistRow) =>
      row.kind === "issue" ? param.open(row.id) : episode(row.id),
    open: (row: WorklistRow) =>
      row.kind === "issue"
        ? router.push(
            hrefFor("worklist.issue", { workspaceId, issueId: row.id }),
          )
        : episode(row.id),
  };
}

export function useWorklistScreen(
  workspaceId: string,
  words: WorklistPageWords,
) {
  const allowed = useCan("issues.read");
  const me = useMe()?.user.id ?? null;
  const query = useWorklistQuery();
  const view = useWorklistView(workspaceId, query.query, allowed);
  const rows = useHeldRows(view.page?.data ?? []);
  const selection = useWorklistSelection(rows, JSON.stringify(query.query));
  const bulk = useWorklistBulk(workspaceId, selection, words);
  const [menuOpen, setMenuOpen] = useState(false);
  const people = useAssignees(workspaceId, menuOpen).resource.data?.data ?? [];
  const go = useNavigate(workspaceId);
  const keys = useWorklistKeys(rows, {
    onSelect: (row) => selection.toggle(row.id),
    onPreview: go.preview,
    onOpen: go.open,
    onMove: (row) => {
      if (!go.param.issue) return;
      if (row.kind === "issue") go.param.follow(row.id);
      else go.param.close();
    },
  });
  return {
    allowed,
    me,
    query,
    view,
    rows,
    selection,
    bulk,
    people,
    setMenuOpen,
    go,
    keys,
  };
}

export type WorklistScreenState = ReturnType<typeof useWorklistScreen>;
// D2's page state (D2 §6, §7): the query, read, rows with their last triage, selection, keys, bulk actions and where a row leads.
