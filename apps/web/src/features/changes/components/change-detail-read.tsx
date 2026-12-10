"use client";

import { useState } from "react";

import type { AccessWords } from "@/components/feedback/access-words";
import {
  FailedInPlace,
  showsInPlace,
} from "@/components/feedback/failed-in-place";
import { PartError } from "@/components/feedback/part-error";
import { displayName } from "@/lib/format";
import { useDocumentTitle } from "@/lib/frame";
import { useWorkspace } from "@/lib/session";

import { useChange } from "../hooks/use-change";
import { useVerdictAnnounce } from "../hooks/use-verdict-announce";
import { fill } from "../lib/verification-figures";
import type { VerificationWords } from "../lib/verification-words";
import { ChangeDetailBody } from "./change-detail-body";
import { ChangeDetailSkeleton } from "./change-detail-skeleton";

type ChangeDetailReadProps = {
  workspaceId: string;
  changeId: string;
  page: string;
  words: VerificationWords;
  access: AccessWords;
};

export function ChangeDetailRead(props: ChangeDetailReadProps) {
  const { workspaceId, changeId, page, words, access } = props;
  const read = useChange(workspaceId, changeId);
  const zone = useWorkspace(workspaceId)?.time_zone ?? "UTC";
  const [line, announce] = useState("");
  const { resource } = read;
  const change = resource.data;
  useVerdictAnnounce(change, words, announce);
  useDocumentTitle(
    change &&
      fill(words.documentTitle, { summary: displayName(change.summary) }),
  );
  if (showsInPlace(resource.error)) {
    const { error } = resource;
    return <FailedInPlace {...{ workspaceId, error, access }} />;
  }
  if (resource.status === "error") {
    return (
      <>
        <h1 className="sr-only">{page}</h1>
        <PartError
          title={words.error}
          error={resource.error}
          access={access}
          onRetry={read.retry}
        />
      </>
    );
  }
  if (!change) return <ChangeDetailSkeleton label={words.loading} />;
  return (
    <>
      <ChangeDetailBody
        {...{ workspaceId, change, zone, words, access, announce }}
        changeStore={read.store}
      />
      <p role="status" className="sr-only">
        {line}
      </p>
    </>
  );
}
// D10's change read (D10 §8): A9 or A8 in place for 404 and 403, the page's error with Retry, the skeleton, then the body and live region.
