import type { Source, SourceAction } from "../schemas/data-sources-schema";
import type { DataSourcesWords } from "./data-sources-words";

export interface SourceHandlers {
  test(source: Source): Promise<void>;
  setPaused(source: Source, paused: boolean): Promise<void>;
  saveArrival(source: Source, time: string): Promise<boolean>;
}

export interface ActionLook {
  allowed: boolean;
  reason: string | undefined;
}

export function actionLook(
  source: Source,
  action: SourceAction,
  words: DataSourcesWords,
): ActionLook {
  if (source.allowed_actions.includes(action)) {
    return { allowed: true, reason: undefined };
  }
  const withheld = source.withheld_actions.find(
    (each) => each.action === action,
  );
  if (withheld) return { allowed: false, reason: withheld.reason };
  if (action === "test" && !source.last_file) {
    const reason =
      source.kind === "mailbox"
        ? words.mailbox.noTestFile
        : words.uploads.noTestFile;
    return { allowed: false, reason };
  }
  return { allowed: false, reason: undefined };
}

export function testRunning(source: Source): boolean {
  return source.last_test?.state === "running";
}
// Whether a source's action may be taken, as the API reports it (06 §8): its withheld reason, or the no-file reason for Test.
