import type { Setup } from "../schemas/setup-schema";
import type { CompleteWords } from "./setup-checklist-words";

export type RunningCardsProps = {
  setup: Setup;
  workspaceId: string;
  zone: string;
  words: CompleteWords;
  retryLabel: string;
  busy: boolean;
  onRetry: () => void;
};
// What each of B7's three cards takes: the setup, the workspace and its zone, the words, and the retry of a part that was not read.
