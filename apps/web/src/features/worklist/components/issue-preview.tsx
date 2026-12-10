"use client";

import { type ComponentProps, createElement, useEffect, useRef } from "react";

import { useOpenedPart } from "@/components/overlays/use-opened-part";
import { createChunk } from "@/lib/chunks";

import { useIssueParam } from "../hooks/use-issue-preview";
import { useMinWidth } from "../hooks/use-min-width";
import type { IssuePreviewWords } from "../lib/issue-preview-words";
import type { IssuePreviewView } from "./issue-preview-view";

const view = createChunk<ComponentProps<typeof IssuePreviewView>>(
  async () => (await import("./issue-preview-view")).IssuePreviewView,
);

export type IssuePreviewProps = {
  workspaceId: string;
  words: IssuePreviewWords;
  beside?: boolean;
  returnTo?: (issueId: string) => Element | null;
};

function useOpener(
  issue: string | null,
  returnTo?: IssuePreviewProps["returnTo"],
) {
  const opener = useRef<Element | null>(null);
  useEffect(() => {
    if (issue && !opener.current) opener.current = document.activeElement;
  }, [issue]);
  return () => {
    const target = (issue && returnTo?.(issue)) || opener.current;
    opener.current = null;
    requestAnimationFrame(() => {
      const lost = document.activeElement === document.body;
      if (lost && target instanceof HTMLElement && target.isConnected) {
        target.focus();
      }
    });
  };
}

export function IssuePreview(props: IssuePreviewProps) {
  const { workspaceId, words, beside } = props;
  const param = useIssueParam();
  const wide = useMinWidth("desktop");
  const phone = !useMinWidth("tablet");
  const returnFocus = useOpener(param.issue, props.returnTo);
  const close = () => {
    param.close();
    returnFocus();
  };
  const loaded = useOpenedPart(view, {
    open: param.issue !== null,
    failed: words.own.openFailed,
    onFailed: param.close,
  });
  if (!loaded || !param.issue) return null;
  const form = phone ? "sheet" : beside && wide ? "beside" : "drawer";
  return createElement(loaded, {
    workspaceId,
    issueId: param.issue,
    form,
    words,
    onClose: close,
  });
}
// O16's host (O16 §1, §7): reads ?issue=, loads the preview's chunk, picks its form by width, and returns focus to its opener on close.
