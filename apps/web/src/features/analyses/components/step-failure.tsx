import type { ProgressWords } from "../lib/progress-words";
import type { StepView } from "../lib/step-view";
import type { Run } from "../schemas/run-schema";
import { FileActions } from "./file-actions";
import { RetryStep } from "./retry-step";

type StepFailureProps = {
  workspaceId: string;
  run: Run;
  failure: NonNullable<StepView["failure"]>;
  words: ProgressWords;
  onRetry: () => void;
};

export function StepFailure(props: StepFailureProps) {
  const { workspaceId, run, failure, words, onRetry } = props;
  const unreadable = failure.code === "file_unreadable";
  return (
    <>
      <p className="text-meta text-text-muted">{failure.text}</p>
      <div className="mt-2 flex flex-wrap gap-2 max-tablet:flex-col">
        {unreadable ? (
          <FileActions
            workspaceId={workspaceId}
            loadId={failure.loadId}
            words={words}
          />
        ) : (
          <RetryStep run={run} words={words} onRetry={onRetry} />
        )}
      </div>
    </>
  );
}
// A failed step's reason and actions (E5 §8): an unreadable file points to its data health and mapping, any other failure offers Retry.
