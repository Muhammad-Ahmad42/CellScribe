"use client";

import type { AppError } from "@/lib/errors";

import type { AccessWords } from "./access-words";
import { InPlace } from "./in-place";

const IN_PLACE = ["permission", "not_found"];

export const showsInPlace = (error: AppError | null): error is AppError =>
  error !== null && IN_PLACE.includes(error.kind);

type FailedInPlaceProps = {
  workspaceId: string | null;
  page?: string;
  error: AppError;
  access: AccessWords;
};

export function FailedInPlace(props: FailedInPlaceProps) {
  const { workspaceId, page, error, access } = props;
  return (
    <InPlace
      missing={error.kind === "not_found"}
      words={access}
      page={page}
      scope={workspaceId ? { workspaceId } : null}
      roles={error.requiredRoles}
    />
  );
}
// A8 or A9 in place of a page whose main read answers 403 or 404 (06 §3.3, B70), naming the roles the API gives.
