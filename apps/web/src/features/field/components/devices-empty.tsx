import type { DevicesWords } from "../lib/devices-words";
import { DevicesIssueButton } from "./devices-issue-button";

type DevicesEmptyProps = {
  words: DevicesWords;
  allowed: boolean;
  reason: string | undefined;
  onIssue: () => void;
};

export function DevicesEmpty({
  words,
  allowed,
  reason,
  onIssue,
}: DevicesEmptyProps) {
  return (
    <div className="flex flex-col items-start gap-2 px-card-inline pb-card-block">
      <span className="font-semibold">{words.empty.title}</span>
      <span className="text-meta text-text-muted">{words.empty.line}</span>
      <DevicesIssueButton
        size="sm"
        label={words.issue}
        allowed={allowed}
        reason={reason}
        onIssue={onIssue}
      />
    </div>
  );
}
// J16's empty state (J16 §8): "No devices yet" with the way to enrol a phone and "Issue a code", asleep with its reason without the right.
