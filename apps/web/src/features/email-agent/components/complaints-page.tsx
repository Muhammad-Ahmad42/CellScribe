"use client";

import { useQueryState } from "nuqs";

import type { AccessWords } from "@/components/feedback/access-words";
import { showsInPlace } from "@/components/feedback/failed-in-place";

import { useComplaints } from "../hooks/use-complaints";
import { useListFocus } from "../hooks/use-list-focus";
import { COMPLAINTS_QUERY } from "../lib/complaints-query";
import type { ComplaintWords } from "../lib/complaints-words";
import { complaintTitleId } from "./complaint-card";
import { ComplaintScreen } from "./complaint-screen";
import { ComplaintsList } from "./complaints-list";
import { EmailsFailure } from "./emails-failure";

export type ComplaintsPageProps = {
  workspaceId: string;
  words: ComplaintWords;
  access: AccessWords;
};

export function ComplaintsPage(props: ComplaintsPageProps) {
  const { workspaceId, words, access } = props;
  const [complaintId] = useQueryState("complaint", COMPLAINTS_QUERY.complaint);
  const list = useComplaints(workspaceId);
  const { resource } = list;
  useListFocus(complaintId, resource.status === "ready", complaintTitleId);
  const data = resource.data;
  if (complaintId) {
    const rule = data
      ? { rule: data.ruleLabel, approver: data.approverLabel }
      : null;
    return (
      <ComplaintScreen
        key={complaintId}
        {...{ workspaceId, complaintId, words, access, rule }}
      />
    );
  }
  if (showsInPlace(resource.error)) {
    const failure = { workspaceId, page: words.title, title: words.error };
    return (
      <EmailsFailure
        {...failure}
        error={resource.error}
        access={access}
        onRetry={list.retry}
      />
    );
  }
  return <ComplaintsList {...{ workspaceId, words, access, list }} />;
}
// F8 Complaints (F8 §1): the list, or with ?complaint= the complaint's view; A8 or A9 in place when the list answers 403 or 404.
