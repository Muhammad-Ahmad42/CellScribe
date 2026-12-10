"use client";

import { useState } from "react";

import { useMe } from "@/lib/session";
import { useToast } from "@/lib/toasts";

import { fillWords } from "../lib/format-figures";
import type { IssuePreviewWords } from "../lib/issue-preview-words";
import { assignTo, changeBack, triageReason } from "../lib/triage-reason";
import type { IssueTriage, PersonRef } from "../lib/worklist-page-types";
import type { Issue } from "../lib/worklist-types";
import { useAssignees, useHeldTriage, useTriageWrites } from "./use-triage";

const withheld = (issueId: string): IssueTriage => ({
  issue_id: issueId,
  state: "new",
  assignee: null,
  dismiss_reason: null,
  version: 0,
  allowed_actions: [],
  withheld_actions: [],
});

function useAssignPick(
  workspaceId: string,
  triage: IssueTriage,
  words: IssuePreviewWords,
  me: string | null,
) {
  const writes = useTriageWrites(workspaceId);
  const { show } = useToast();
  const { own } = words;
  const undo = async (answer: IssueTriage) => {
    const { outcome } = await writes.one(answer, changeBack(triage));
    show(
      outcome.ok
        ? { tone: "status", message: own.menu.undone }
        : { tone: "alert", message: own.menu.undoFailed },
    );
  };
  return async (person: PersonRef | null) => {
    const change = assignTo(person?.id ?? null);
    const { outcome, answer } = await writes.one(triage, change);
    if (!outcome.ok || !answer) {
      return show({ tone: "alert", message: own.assignFailed });
    }
    const name = person?.id === me ? own.menu.you : (person?.name ?? "");
    show({
      tone: "status",
      message: person ? fillWords(own.assigned, { name }) : own.unassigned,
      action: { label: own.menu.undo, onAct: () => void undo(answer) },
    });
  };
}

export function usePreviewAssign(
  workspaceId: string,
  issue: Issue,
  words: IssuePreviewWords,
) {
  const me = useMe()?.user.id ?? null;
  const triage = useHeldTriage(issue.id, issue.triage ?? withheld(issue.id));
  const [menuOpen, setMenuOpen] = useState(false);
  const people = useAssignees(workspaceId, menuOpen).resource.data?.data ?? [];
  const pick = useAssignPick(workspaceId, triage, words, me);
  const superseded = issue.run.state === "superseded";
  const { own } = words;
  return {
    me,
    people,
    menuOpen,
    setMenuOpen,
    current: triage.assignee?.id ?? null,
    allowed: triage.allowed_actions.includes("assign") && !superseded,
    reason: superseded
      ? own.superseded
      : triageReason(triage, "assign", own.menu),
    pick: (person: PersonRef | null) => void pick(person),
  };
}
// O16's Assign (O16 §7): the team's menu, the write with its toast and Undo, and the reason when the role or a newer run withholds it.
