import { problemFixtures } from "@/lib/mock";
import { createMockIdempotency } from "@/lib/mock/mock-idempotency";

import type {
  IssueTriage,
  IssueTriageBatch,
  IssueTriageResults,
  IssueTriageUpdate,
} from "../lib/worklist-page-types";
import { failWith, variant } from "./mock-reads";
import {
  applyEpisode,
  applyIssue,
  heldTriage,
  mayTriage,
} from "./triage-memory";
import { worklistRowById } from "./worklist-page-mock";
import { triageOf } from "./worklist-page-rows";

const kept = createMockIdempotency<IssueTriageResults>();
const keptOne = createMockIdempotency<IssueTriage>();

const CHANGED = {
  type: "/problems/content-changed",
  title: "Someone else changed this issue.",
  status: 412,
};

export function baseTriage(issueId: string): IssueTriage {
  const row = worklistRowById(issueId);
  return row?.kind === "issue" ? row.triage : triageOf(issueId);
}

function bulk(batch: IssueTriageBatch): IssueTriageResults {
  if (variant() === "triageFails") failWith(problemFixtures.unavailable);
  if (!mayTriage()) failWith(problemFixtures.forbidden);
  const partly = variant() === "triagePartlyFails";
  const results = batch.items.map(({ issue_id }, index) => {
    if (partly && index === 0) {
      return {
        issue_id,
        episode_id: null,
        outcome: "failed" as const,
        triage: null,
        problem: CHANGED,
      };
    }
    const base = heldTriage(issue_id, baseTriage(issue_id));
    const triage = applyIssue(base, batch.change);
    return {
      issue_id,
      episode_id: null,
      outcome: "done" as const,
      triage,
      problem: null,
    };
  });
  const reached = batch.episode_ids.map((id) => {
    const row = worklistRowById(id);
    if (row?.kind === "episode") applyEpisode(id, row.triage, batch.change);
    return {
      issue_id: id,
      episode_id: id,
      outcome: "done" as const,
      triage: null,
      problem: null,
    };
  });
  const all = [...results, ...reached];
  const failed = all.filter((item) => item.outcome === "failed").length;
  return { done: all.length - failed, failed, results: all };
}

export const mockTriage = (batch: IssueTriageBatch, key: string) =>
  kept.run(key, batch, () => bulk(batch));

export function mockUpdateTriage(
  issueId: string,
  change: IssueTriageUpdate,
  key: string,
): IssueTriage {
  return keptOne.run(key, { issueId, change }, () => {
    if (variant() === "previewAssignFails")
      failWith(problemFixtures.unavailable);
    if (!mayTriage()) failWith(problemFixtures.forbidden);
    return applyIssue(heldTriage(issueId, baseTriage(issueId)), change);
  });
}

export function resetMockTriageWrites() {
  kept.reset();
  keptOne.reset();
}
// Mock only: the bulk and single triage writes, each issue's result kept, one failing on demand, replayed by Idempotency-Key.
