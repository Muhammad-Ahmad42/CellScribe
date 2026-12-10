import { getMessages } from "next-intl/server";

import * as z from "@/lib/zod";

import {
  episodesSchema,
  type EpisodesWords,
  type PartWords,
  runIssuesSchema,
  type RunIssuesWords,
  runNotesSchema,
  type RunNotesWords,
  sharedSchema,
  statesSchema,
  topIssuesSchema,
  type TopIssuesWords,
} from "./worklist-words";
import {
  causeFeedbackSchema,
  type CauseFeedbackWords,
} from "./cause-feedback-words";
import {
  figureSourceSchema,
  type FigureSourceWords,
} from "./figure-source-words";
import { issueWordsSchema, type IssueWords } from "./issue-words";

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

export const readIssueWords = (): Promise<IssueWords> =>
  readPart("issue", issueWordsSchema);

export const readFigureSourceWords = (): Promise<
  PartWords<FigureSourceWords>
> => readPart("figureSource", figureSourceSchema);

export const readCauseFeedbackWords = (): Promise<
  PartWords<CauseFeedbackWords>
> => readPart("causeFeedback", causeFeedbackSchema);

export const readTopIssuesWords = (): Promise<TopIssuesWords> =>
  readPart("topIssues", topIssuesSchema);

export const readEpisodesWords = (): Promise<EpisodesWords> =>
  readPart("episodes", episodesSchema);

export const readRunIssuesWords = (): Promise<RunIssuesWords> =>
  readPart("runIssues", runIssuesSchema);

export const readRunNotesWords = (): Promise<RunNotesWords> =>
  readPart("runNotes", runNotesSchema);
// Reads one worklist card's words on the server, checked by Zod, with the shared words and the states' cause lines.
