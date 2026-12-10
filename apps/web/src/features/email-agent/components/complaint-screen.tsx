"use client";

import type { AccessWords } from "@/components/feedback/access-words";
import {
  FailedInPlace,
  showsInPlace,
} from "@/components/feedback/failed-in-place";
import { PartError } from "@/components/feedback/part-error";

import { useComplaint } from "../hooks/use-complaint";
import type { ApprovalRule } from "../lib/complaint-banner";
import type { ComplaintWords } from "../lib/complaints-words";
import { ComplaintView } from "./complaint-view";
import { ReplySkeleton } from "./reply-skeleton";

type ComplaintScreenProps = {
  workspaceId: string;
  complaintId: string;
  words: ComplaintWords;
  access: AccessWords;
  rule: ApprovalRule | null;
};

export function ComplaintScreen(props: ComplaintScreenProps) {
  const { workspaceId, complaintId, words, access, rule } = props;
  const { store, resource, retry } = useComplaint(workspaceId, complaintId);
  const { data, error } = resource;
  if (showsInPlace(error)) {
    const page = words.reply.crumbs.emailAgent;
    return <FailedInPlace {...{ workspaceId, page, error, access }} />;
  }
  if (data) {
    const shown = { complaint: data, store, workspaceId, words, rule };
    return <ComplaintView key={complaintId} {...shown} />;
  }
  if (resource.status === "error") {
    return (
      <>
        <h1 className="sr-only">{words.reply.crumbs.complaints}</h1>
        <PartError
          title={words.errorOne}
          error={error}
          access={access}
          onRetry={retry}
        />
      </>
    );
  }
  return <ReplySkeleton label={words.loadingOne} />;
}
// F8's complaint once read (F8 §8): the view, skeletons meanwhile, the error with Retry, or A8 or A9 in its place.
