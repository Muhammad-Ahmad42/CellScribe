"use client";

import type { PartErrorWords } from "@/components/feedback/access-words";
import { PartError } from "@/components/feedback/part-error";
import { PageHeader } from "@/components/layout/page-header";
import type { AppError } from "@/lib/errors";

type SetupChunkFailedProps = {
  title: string;
  errorTitle: string;
  error: AppError;
  access: PartErrorWords;
  onRetry: () => void;
};

export function SetupChunkFailed(props: SetupChunkFailedProps) {
  const { title, errorTitle, error, access, onRetry } = props;
  return (
    <>
      <PageHeader title={title} />
      <PartError title={errorTitle} {...{ error, access, onRetry }} />
    </>
  );
}
// B5 or B7 when its code does not come (P147): the page's title over its own error with Retry.
