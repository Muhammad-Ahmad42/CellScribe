import type { AccessWords } from "@/components/feedback/access-words";
import { PartError } from "@/components/feedback/part-error";
import type { AppError } from "@/lib/errors";

import type { ReplyWords } from "../lib/reply-words";

type ReplyFailureProps = {
  words: ReplyWords;
  access: AccessWords;
  error: AppError | null;
  onRetry: () => void;
};

export function ReplyFailure(props: ReplyFailureProps) {
  const { words, access, error, onRetry } = props;
  return (
    <>
      <h1 className="sr-only">{words.crumbs.page}</h1>
      <PartError
        title={words.states.errorTitle}
        error={error}
        access={access}
        onRetry={onRetry}
      />
    </>
  );
}
// F5 when its reply or its code can't load (F5 §8): the page error under a hidden heading that names the page.
