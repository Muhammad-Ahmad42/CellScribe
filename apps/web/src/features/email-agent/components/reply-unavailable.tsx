"use client";

import type { AccessWords } from "@/components/feedback/access-words";
import { FailedInPlace } from "@/components/feedback/failed-in-place";
import type { AppError } from "@/lib/errors";

type ReplyUnavailableProps = {
  access: AccessWords;
  page: string;
  workspaceId: string | null;
  error: AppError;
};

export function ReplyUnavailable(props: ReplyUnavailableProps) {
  return <FailedInPlace {...props} />;
}
// A8 or A9 in F5's place (F5 §8, B70): a 403 names the roles the API gives; a 404, or a V1 kind with its flag off, shows not found.
