import type { CauseFeedbackWords } from "../lib/cause-feedback-words";
import { verdictLine } from "../lib/cause-verdict";
import type { IssueCause } from "../lib/worklist-types";
import { CauseFeedbackCause } from "./cause-feedback-cause";

type CauseCheckFormProps = {
  cause: IssueCause;
  own: CauseFeedbackWords;
  zone: string;
};

export function CauseCheckForm({ cause, own, zone }: CauseCheckFormProps) {
  const line = verdictLine(cause.label, own, zone);
  return (
    <>
      <CauseFeedbackCause label={own.causeLabel} cause={cause} own={own} />
      {line ? (
        <p className="m-0 text-secondary text-text-muted">{line}</p>
      ) : null}
      <p className="m-0 text-meta text-text-muted">{own.help}</p>
    </>
  );
}
// O8's check form (O8 §4.1), E6's: the likely cause, who has given a verdict on it, and what the answer is used for.
