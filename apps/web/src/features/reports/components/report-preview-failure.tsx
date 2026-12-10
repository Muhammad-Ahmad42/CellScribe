"use client";

import type { AccessWords } from "@/components/feedback/access-words";
import {
  FailedInPlace,
  showsInPlace,
} from "@/components/feedback/failed-in-place";
import { PartError } from "@/components/feedback/part-error";
import type { AppError } from "@/lib/errors";

type ReportPreviewFailureProps = {
  workspaceId: string;
  page: string;
  title: string;
  error: AppError | null;
  access: AccessWords;
  onRetry: () => void;
};

export function ReportPreviewFailure(props: ReportPreviewFailureProps) {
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
// G2 when its report read fails (G2 §8): A9 for a 404, A8 for a 403 (B70), else the page error under a hidden heading naming the page.
