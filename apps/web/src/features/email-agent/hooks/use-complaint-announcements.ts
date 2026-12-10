"use client";

import { useEffect, useRef, useState } from "react";

import type { ComplaintWords } from "../lib/complaints-words";
import type { Complaint } from "../schemas/complaint-schema";

function messageFor(
  before: Pick<Complaint, "state" | "step">,
  now: Pick<Complaint, "state" | "step">,
  words: ComplaintWords["view"]["announce"],
): string | null {
  if (before.state === now.state && before.step === now.step) return null;
  if (now.state === "checking" && now.step) return words.steps[now.step];
  if (now.state === "needs_reply" && before.state === "checking") {
    return words.ready;
  }
  return now.state === "failed" ? words.failed : null;
}

export function useComplaintAnnouncements(
  complaint: Pick<Complaint, "state" | "step">,
  words: ComplaintWords,
) {
  const [message, setMessage] = useState("");
  const last = useRef(complaint);
  const { state, step } = complaint;
  useEffect(() => {
    const spoken = messageFor(
      last.current,
      { state, step },
      words.view.announce,
    );
    last.current = { state, step };
    if (spoken) setMessage(spoken);
  }, [state, step, words.view.announce]);
  return { message, announce: setMessage };
}
// F8's live line (F8 §12): a step change while checking said once, then "Draft ready" or the failure, and a save or send when it happens.
