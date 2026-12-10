"use client";

import type { AccessWords } from "@/components/feedback/access-words";
import { FailedInPlace } from "@/components/feedback/failed-in-place";
import type { AppError } from "@/lib/errors";

import { useApprovalsWorkspace } from "../hooks/use-approvals-workspace";

type ApprovalsDeniedProps = {
  words: AccessWords;
  page: string;
  error: AppError;
};

export function ApprovalsDenied({ words, page, error }: ApprovalsDeniedProps) {
  const workspaceId = useApprovalsWorkspace();
  return <FailedInPlace {...{ workspaceId, page, error }} access={words} />;
}
// A8 in E7's place when a read answers 403 (E7 §8, 06 §3.3), through the shared in-place part (B70).
