"use client";

import { AccessDenied } from "@/components/feedback/access-denied";
import type { AccessWords } from "@/components/feedback/access-words";
import { PartError } from "@/components/feedback/part-error";
import type { AppError } from "@/lib/errors";

type LoadFailureProps = {
  error: AppError | null;
  title: string;
  page: string;
  organisationId: string;
  access: AccessWords;
  onRetry: () => void;
};

export function LoadFailure({
  error,
  title,
  page,
  organisationId,
  access,
  onRetry,
}: LoadFailureProps) {
  if (error?.kind === "permission") {
    return (
      <AccessDenied
        words={access}
        page={page}
        scope={{ organisationId }}
        roles={error.requiredRoles}
      />
    );
  }
  return (
    <PartError
      heading
      className="w-full max-w-sign-in-card"
      title={title}
      error={error}
      access={access}
      onRetry={onRetry}
    />
  );
}
// A setup form's failed read (B2 §8, B3 §8): Access denied in place for a 403, else the error in the card with its cause and Retry.
