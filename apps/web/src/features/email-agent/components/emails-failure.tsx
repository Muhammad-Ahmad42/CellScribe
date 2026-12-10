"use client";

import type { AccessWords } from "@/components/feedback/access-words";
import {
  FailedInPlace,
  showsInPlace,
} from "@/components/feedback/failed-in-place";
import { PartError } from "@/components/feedback/part-error";
import type { AppError } from "@/lib/errors";

type EmailsFailureProps = {
  workspaceId: string;
  page: string;
  title: string;
  error: AppError | null;
  access: AccessWords;
  onRetry: () => void;
};

export function EmailsFailure(props: EmailsFailureProps) {
  const { workspaceId, page, title, error, access, onRetry } = props;
  if (showsInPlace(error)) {
    return <FailedInPlace {...{ workspaceId, page, error, access }} />;
  }
  return (
    <>
      <h1 className="sr-only">{page}</h1>
      <PartError
        title={title}
        error={error}
        access={access}
        onRetry={onRetry}
      />
    </>
  );
}
// F2 when its list fails to load (F2 §8): A8 for a 403, A9 for a 404 (B70), else the page error under a hidden heading that names the page.
