import { appError } from "@/lib/errors";
import { clockFixtures } from "@/lib/mock/clock.fixtures";
import { problemFixtures } from "@/lib/mock";

import type {
  CauseLabel,
  CauseLabelRequest,
  Issue,
} from "../lib/worklist-types";
import { issueForRole } from "./mock-access";
import { type GivenLabel, labelMemory } from "./mock-note-memory";
import { failIf, failWith, variant } from "./mock-reads";
import { ME } from "./notes.fixtures";
import { worklistProblems } from "./worklist-problems";

const NOTE_LIMIT = 500;

const OTHER_LABEL: CauseLabel = {
  cause_code: "x2_link_fault",
  verdict: "rejected",
  right_cause_code: "missing_neighbour",
  by_name: "Sara Nasser",
  by_you: false,
  at: "2026-11-18T04:58:00Z",
};

function labelOf(code: string, held: GivenLabel | undefined) {
  if (!held) return null;
  const label: CauseLabel = {
    cause_code: code,
    verdict: held.verdict,
    right_cause_code: held.right_cause_code,
    by_name: ME.name,
    by_you: true,
    at: clockFixtures.referenceMorning,
  };
  return label;
}

export function withLabels(issue: Issue): Issue {
  const given = labelMemory.read(issue.id);
  const other = variant() === "causeLabelledByOther";
  const causes =
    variant() === "issueOneCause" ? issue.causes.slice(0, 1) : issue.causes;
  return issueForRole({
    ...issue,
    causes: causes.map((cause) => ({
      ...cause,
      label:
        labelOf(cause.code, given.get(cause.code)) ??
        (other && cause.code === OTHER_LABEL.cause_code
          ? OTHER_LABEL
          : cause.label),
    })),
  });
}

function refuse(field: string, message: string): never {
  return failWith(
    appError("validation", {
      status: 422,
      title: "Invalid input",
      fields: { [field]: [message] },
      traceId: worklistProblems.textRequired.traceId,
    }),
  );
}

function checkBody(issue: Issue, body: CauseLabelRequest) {
  const cause = issue.causes.find((each) => each.code === body.cause_code);
  if (!cause) refuse("cause_code", "Choose one of this issue's causes.");
  const action = body.verdict === "accepted" ? "accept" : "reject";
  if (!cause.allowed_actions.includes(action)) {
    failWith(problemFixtures.forbidden);
  }
  const right = body.right_cause_code ?? null;
  if (body.verdict === "rejected" && !right) {
    refuse("right_cause_code", "Choose the right cause, or Not sure yet.");
  }
  if (body.verdict !== "rejected" && right) {
    refuse("right_cause_code", "Only a rejected cause names another one.");
  }
  if ((body.note ?? "").length > NOTE_LIMIT) {
    refuse("note", "Keep the note under 500 characters.");
  }
}

export function keepLabel(issue: Issue, body: CauseLabelRequest): CauseLabel {
  failIf("labelFails");
  if (variant() === "labelForbidden") failWith(problemFixtures.forbidden);
  if (variant() === "labelRateLimited") failWith(problemFixtures.rateLimited);
  const replaced = issue.run.state === "superseded";
  if (replaced || variant() === "labelConflict") {
    failWith(worklistProblems.issueSuperseded);
  }
  checkBody(issue, body);
  const given: GivenLabel = {
    verdict: body.verdict,
    right_cause_code: body.right_cause_code ?? null,
    note: body.note ?? null,
  };
  labelMemory.keep(issue.id, body.cause_code, given);
  return labelOf(body.cause_code, given) ?? failWith(worklistProblems.notFound);
}
// Mock only: the labels given in this tab laid over an issue, the label of someone else, and the checks the API makes on a label's body.
