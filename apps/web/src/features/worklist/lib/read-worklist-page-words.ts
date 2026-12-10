import { getMessages } from "next-intl/server";

import * as z from "@/lib/zod";

import { type FiltersWords, filtersSchema } from "./filters-words";
import {
  type IssuePreviewWords,
  issuePreviewSchema,
} from "./issue-preview-words";
import {
  type WorklistPageWords,
  worklistPageSchema,
} from "./worklist-page-words";
import { type PartWords, sharedSchema, statesSchema } from "./worklist-words";

const treeSchema = z.object({
  worklist: z.record(z.string(), z.unknown()),
  states: statesSchema,
});

async function readPart<T>(
  name: string,
  own: z.ZodMiniType<T>,
): Promise<PartWords<T>> {
  const tree = treeSchema.parse(await getMessages());
  return {
    own: own.parse(tree.worklist[name]),
    shared: sharedSchema.parse(tree.worklist.shared),
    states: tree.states,
  };
}

export const readWorklistPageWords = (): Promise<WorklistPageWords> =>
  readPart("worklist-page", worklistPageSchema);

export const readFiltersWords = (): Promise<FiltersWords> =>
  readPart("filters", filtersSchema);

export const readIssuePreviewWords = (): Promise<IssuePreviewWords> =>
  readPart("issue-preview", issuePreviewSchema);
// Reads D2's, O15's and O16's words on the server, checked by Zod, with the worklist's shared words and the states' cause lines.
