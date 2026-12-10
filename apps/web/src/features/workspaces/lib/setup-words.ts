import * as z from "@/lib/zod";

export const word = z.string().check(z.minLength(1));

const commonSchema = z.object({
  signOut: word,
  signOutFailed: word,
  back: word,
  cancel: word,
  step: word,
  rateLimited: word,
});

const welcomeSchema = z.object({
  title: word,
  line: word,
  stepsLabel: word,
  organisationStep: word,
  organisationLine: word,
  workspaceStep: word,
  workspaceLine: word,
  checklistStep: word,
  checklistLine: word,
  start: word,
  errorTitle: word,
  alreadyOne: word,
  alreadyOther: word,
  manage: word,
  loading: word,
});

const chooseSchema = z.object({
  title: word,
  line: word,
  list: word,
  lastVisited: word,
  loading: word,
  errorTitle: word,
  emptyTitle: word,
  emptyMember: word,
  emptyAdmin: word,
  manage: word,
});

export type SetupCommonWords = z.infer<typeof commonSchema>;
export type WelcomeWords = z.infer<typeof welcomeSchema>;
export type ChooseWords = z.infer<typeof chooseSchema>;
export type ReadSetup = (key: string) => unknown;

export const commonWords = (read: ReadSetup): SetupCommonWords =>
  commonSchema.parse(read("common"));

export const welcomeWords = (read: ReadSetup): WelcomeWords =>
  welcomeSchema.parse(read("welcome"));

export const chooseWords = (read: ReadSetup): ChooseWords =>
  chooseSchema.parse(read("choose"));
// The words of B1 and B4 and the shared setup lines (B1 §8, B4 §8), read from the setup namespace on the server and passed to the cards.
