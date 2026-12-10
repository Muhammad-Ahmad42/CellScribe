import { readFileSync } from "node:fs";
import { join } from "node:path";

import { testAccessWords } from "@/components/feedback/access-test-kit";

import { type FiltersWords, filtersSchema } from "../lib/filters-words";
import {
  type IssuePreviewWords,
  issuePreviewSchema,
} from "../lib/issue-preview-words";
import {
  type WorklistPageWords,
  worklistPageSchema,
} from "../lib/worklist-page-words";
import { sharedSchema, statesSchema } from "../lib/worklist-words";
import { resetMockTriage } from "./triage-memory";
import { resetMockTriageWrites } from "./triage-writes";

const json = (name: string): Record<string, unknown> =>
  JSON.parse(
    readFileSync(join(process.cwd(), `messages/en/${name}.json`), "utf8"),
  );

const shared = sharedSchema.parse(json("worklist").shared);
const states = statesSchema.parse(json("states"));

export const testWorklistPageWords: WorklistPageWords = {
  own: worklistPageSchema.parse(json("worklist/worklist-page")),
  shared,
  states,
};

export const testFiltersWords: FiltersWords = {
  own: filtersSchema.parse(json("worklist/filters")),
  shared,
  states,
};

export const testIssuePreviewWords: IssuePreviewWords = {
  own: issuePreviewSchema.parse(json("worklist/issue-preview")),
  shared,
  states,
};

export const testWorklistAccess = testAccessWords();

export function resetWorklistTriage() {
  resetMockTriage();
  resetMockTriageWrites();
}
// Test kit for D2, O15 and O16: their real words from the message files, A8's words, and the triage the mocks keep, reset.
