"use client";

import { useCan } from "@/lib/session";

import type { NewReportWords } from "../lib/new-report-words";
import type { ReportCreated } from "../schemas/report-created-schema";
import { useNewReportChoices } from "./use-new-report-choices";
import { useNewReportForm } from "./use-new-report-form";
import { useNewReportSend } from "./use-new-report-send";

export type NewReportProps = {
  open: boolean;
  workspaceId: string;
  words: NewReportWords;
  onClose: () => void;
  onCreated: (created: ReportCreated) => void;
  onOpenReport: (reportId: string) => void;
  onOpenLists: () => void;
};

export function useNewReport(props: NewReportProps) {
  const { workspaceId, words, onCreated, onOpenReport } = props;
  const canLists = useCan("recipient_lists.read");
  const canSchedule = useCan("schedules.manage");
  const choices = useNewReportChoices(workspaceId, canLists);
  const api = useNewReportForm(workspaceId, words);
  const send = useNewReportSend({
    workspaceId,
    form: api.form,
    words,
    zone: api.zone,
    dropDraft: api.draft.drop,
    onCreated,
    onOpenReport,
  });
  const noList = choices.lists.resource.status === "empty";
  return { choices, api, send, canLists, canSchedule, noList };
}
// O10's controls (O10 §5): the three choice reads, the form with its draft, the create, and what the person's role may do.
