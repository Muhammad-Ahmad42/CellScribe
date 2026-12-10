import { screen } from "@testing-library/react";
import type userEvent from "@testing-library/user-event";
import { useState } from "react";

import { CauseFeedback } from "../components/cause-feedback";
import type { CauseFeedbackRequest } from "../components/cause-feedback-dialog";
import {
  causeFeedbackSchema,
  type CauseFeedbackWords,
} from "../lib/cause-feedback-words";
import type { PartWords } from "../lib/worklist-words";
import { testRunIssuesWords } from "./worklist-test-kit";
import { ISSUE, renderWorklist, WS } from "./worklist-test-kit";
import { readFileSync } from "node:fs";
import { join } from "node:path";

const tree = JSON.parse(
  readFileSync(join(process.cwd(), "messages/en/worklist.json"), "utf8"),
);

export const testCauseWords: PartWords<CauseFeedbackWords> = {
  own: causeFeedbackSchema.parse(tree.causeFeedback),
  shared: testRunIssuesWords.shared,
  states: testRunIssuesWords.states,
};

const OPEN = "Open feedback";
export const WAIT = { timeout: 4000 };

export type User = ReturnType<typeof userEvent.setup>;

function Opener(props: {
  form: CauseFeedbackRequest["form"];
  issueId: string;
}) {
  const [request, setRequest] = useState<CauseFeedbackRequest | null>(null);
  return (
    <>
      <button
        type="button"
        onClick={() =>
          setRequest({
            issueId: props.issueId,
            causeCode: null,
            form: props.form,
          })
        }
      >
        {OPEN}
      </button>
      <CauseFeedback
        workspaceId={WS}
        request={request}
        words={testCauseWords}
        onClose={() => setRequest(null)}
      />
    </>
  );
}

export function renderCause(
  form: CauseFeedbackRequest["form"],
  options: { preset?: "manager" | "viewer"; issueId?: string } = {},
) {
  return renderWorklist(
    <Opener form={form} issueId={options.issueId ?? ISSUE} />,
    { preset: options.preset },
  );
}

export async function openCause(user: User, name: string | RegExp) {
  await user.click(screen.getByRole("button", { name: OPEN }));
  return screen.findByRole("dialog", { name }, WAIT);
}

export const button = (name: string | RegExp) =>
  screen.findByRole("button", { name }, WAIT);

export const choice = (name: string | RegExp) =>
  screen.findByRole("radio", { name }, WAIT);
// Test kit for O8: its real words, an opener that holds the request, and helpers to open the check or reject form.
