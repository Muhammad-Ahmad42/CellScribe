"use client";

import { useZoneClock } from "@/lib/reads";
import { useWorkspace } from "@/lib/session";

import type { AskWords } from "../lib/ask-words";
import { ANSWER_HEADING } from "../lib/ask-ids";
import { useAddToNote } from "./use-add-to-note";
import { useAnswerAnnouncement } from "./use-answer-announcement";
import { useAsk } from "./use-ask";
import { useCurrentAnswer } from "./use-current-answer";
import { useFigureParam } from "./use-figure-param";
import { useIssueContext } from "./use-issue-context";

const focusHeading = () =>
  requestAnimationFrame(() => document.getElementById(ANSWER_HEADING)?.focus());

export function useAskScreen(workspaceId: string, words: AskWords) {
  const ask = useAsk(workspaceId);
  const { zone } = useZoneClock(workspaceId);
  const workspaceName = useWorkspace(workspaceId)?.name ?? null;
  const issue = useIssueContext(workspaceId);
  const current = useCurrentAnswer(ask.current);
  const heard = useAnswerAnnouncement(ask.current, words.announce);
  const openFigure = useFigureParam(ask.entries);
  const add = useAddToNote(workspaceId, words.note, ask.addToNote);
  return {
    ...{ ask, zone, workspaceName, issue, current, heard, openFigure },
    askQuestion: (text: string) => ask.ask(text, issue.issueId),
    addToNote: add,
    showEarlier: (key: string) => {
      ask.show(key);
      focusHeading();
    },
  };
}

export type AskScreen = ReturnType<typeof useAskScreen>;
// D11's screen state (D11 §6, §7): this visit's questions, the zone and workspace, the issue in context, the figure and the notes.
