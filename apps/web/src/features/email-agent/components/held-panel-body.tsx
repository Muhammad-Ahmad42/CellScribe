"use client";

import { PartError } from "@/components/feedback/part-error";

import { HeldDetail } from "./held-detail";
import { HeldNote } from "./held-note";
import { HeldNotHeld } from "./held-not-held";
import { HeldPanelSkeleton } from "./held-panel-skeleton";
import type { HeldPanelProps } from "./held-panel-props";

export type { HeldPanelProps };

export function HeldPanelBody(props: HeldPanelProps) {
  const { words, access, clock, selected, read, allowedAt } = props;
  const { resource } = read;
  if (selected === null) {
    if (props.loading) return <HeldPanelSkeleton />;
    return (
      <HeldNote title={words.panel.emptyTitle} line={words.panel.emptyLine} />
    );
  }
  if (resource.error?.kind === "not_found") {
    const { notFoundTitle, notFoundLine } = words.panel;
    return <HeldNote title={notFoundTitle} line={notFoundLine} />;
  }
  if (resource.status === "error") {
    return (
      <PartError
        nested
        title={words.panel.error}
        error={resource.error}
        access={access}
        onRetry={read.retry}
      />
    );
  }
  const email = resource.data;
  if (!email || email.id !== selected) return <HeldPanelSkeleton />;
  if (email.status === "released") {
    const { workspaceId } = props;
    return <HeldNotHeld {...{ workspaceId, words, clock, email }} />;
  }
  return (
    <HeldDetail
      {...{ email, words }}
      zone={clock.zone}
      now={clock.now}
      allowedAt={allowedAt[email.id]}
      pending={props.pending}
      onAct={props.onAct}
    />
  );
}
// What the panel holds (F7 §8): nothing chosen, loading, its error, not found, an email no longer held, or the email's detail.
