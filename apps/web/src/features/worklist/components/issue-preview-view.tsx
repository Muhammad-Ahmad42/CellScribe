"use client";

import { Drawer } from "@/components/overlays/drawer";
import { Sheet } from "@/components/overlays/sheet";

import { usePreviewIssue } from "../hooks/use-issue-preview";
import { dayText, fillWords } from "../lib/format-figures";
import type { IssuePreviewWords } from "../lib/issue-preview-words";
import { IssuePreviewBody } from "./issue-preview-body";
import { IssuePreviewPanel } from "./issue-preview-panel";

export type PreviewForm = "beside" | "drawer" | "sheet";

export type IssuePreviewViewProps = {
  workspaceId: string;
  issueId: string;
  form: PreviewForm;
  words: IssuePreviewWords;
  onClose: () => void;
};

const focusTitle = (event: Event) => {
  event.preventDefault();
  requestAnimationFrame(() => {
    const title = document.querySelector<HTMLElement>("[role=dialog] h2");
    if (!title) return;
    title.tabIndex = -1;
    title.focus();
  });
};

export function IssuePreviewView(props: IssuePreviewViewProps) {
  const { workspaceId, issueId, form, words, onClose } = props;
  const { own } = words;
  const issue = usePreviewIssue(workspaceId, issueId).resource.data;
  const held = issue?.id === issueId ? issue : null;
  const title = held?.cell.name ?? own.label;
  const line = held
    ? fillWords(own.line, { kpi: held.kpi.name, day: dayText(held.day) })
    : undefined;
  const body = <IssuePreviewBody {...props} phone={form === "sheet"} />;
  const frame = {
    open: true,
    onOpenChange: (open: boolean) => !open && onClose(),
    onOpenAutoFocus: focusTitle,
  };
  if (form === "beside") {
    const announce = held
      ? fillWords(own.announce, { cell: title, kpi: held.kpi.name })
      : "";
    return (
      <IssuePreviewPanel
        {...{ title, line, announce, onClose }}
        label={own.label}
        closeLabel={own.close}
      >
        {body}
      </IssuePreviewPanel>
    );
  }
  if (form === "sheet") {
    return (
      <Sheet {...frame} title={title} closeLabel={own.close}>
        {body}
      </Sheet>
    );
  }
  return (
    <Drawer
      {...frame}
      title={title}
      description={line}
      closeLabel={own.close}
      className="max-w-menu-wide"
    >
      {body}
    </Drawer>
  );
}
// O16 Issue preview (O16 §4, §10): beside the table from 1280, the 360 drawer below it and on D6, the phone sheet under 768.
