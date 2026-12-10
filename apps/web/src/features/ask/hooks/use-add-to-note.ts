"use client";

import { useRouter } from "next/navigation";

import { fillTemplate } from "@/lib/format";
import { hrefFor } from "@/lib/navigation";
import { useToast } from "@/lib/toasts";

import type { AskWords } from "../lib/ask-words";
import type { IssueCitation } from "../schemas/question";
import type { AddOutcome } from "../store/ask-actions";

type AddToNote = (key: string, citation: IssueCitation) => Promise<AddOutcome>;

export function useAddToNote(
  workspaceId: string,
  words: AskWords["note"],
  addToNote: AddToNote,
) {
  const router = useRouter();
  const { show } = useToast();
  const add = async (key: string, citation: IssueCitation) => {
    const outcome = await addToNote(key, citation);
    if (outcome.kind === "added") {
      const issueId = citation.id;
      show({
        tone: "status",
        message: fillTemplate(words.added, { cellName: citation.cell_name }),
        action: {
          label: words.openIssue,
          onAct: () =>
            router.push(hrefFor("worklist.issue", { workspaceId, issueId })),
        },
      });
    } else if (outcome.kind === "failed") {
      show({
        tone: "alert",
        message: words.failed,
        action: { label: words.retry, onAct: () => void add(key, citation) },
      });
    }
  };
  return add;
}
// "Add to note" with its feedback (D11 §7): the toast with "Open the issue" (D4), or the alert with Retry; a 412 shows in the card.
