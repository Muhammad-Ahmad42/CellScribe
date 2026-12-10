"use client";

import type { ReactNode } from "react";

import type { AccessWords } from "@/components/feedback/access-words";
import { PartError } from "@/components/feedback/part-error";
import { Banner } from "@/components/ui/banner";
import { triangleAlertGlyph } from "@/components/ui/icons";
import type { Resource } from "@/lib/store";

import type { ApprovalWords } from "../lib/approval-words";
import type { ApprovalSubjectType } from "../schemas/approval-schema";
import type { ApprovalList } from "../store/approvals-store";
import { WaitingCardsSkeleton } from "./waiting-cards-skeleton";
import { WaitingEmpty } from "./waiting-empty";

type WaitingBodyProps = {
  words: ApprovalWords;
  access: AccessWords;
  resource: Resource<ApprovalList>;
  type: ApprovalSubjectType | null;
  changed: boolean;
  onType: (type: ApprovalSubjectType | null) => void;
  onShowOthers: () => void;
  onRetry: () => void;
  children: ReactNode;
};

export function WaitingBody(props: WaitingBodyProps) {
  const { words, access, resource, changed, onRetry, children } = props;
  if (resource.status === "idle" || resource.status === "loading") {
    return <WaitingCardsSkeleton />;
  }
  if (resource.status === "error") {
    return (
      <PartError
        title={words.states.errorTitle}
        error={resource.error}
        access={access}
        onRetry={onRetry}
      />
    );
  }
  return (
    <>
      {changed ? (
        <Banner tone="warning" icon={triangleAlertGlyph}>
          <strong className="font-semibold">{words.states.changedLead}</strong>{" "}
          {words.states.changed}
        </Banner>
      ) : null}
      {resource.status === "empty" ? <WaitingEmpty {...props} /> : children}
    </>
  );
}
// Waiting for you's body by its state (E7 §8): skeleton cards, the error, the changed banner, the plain or filtered empty state, the cards.
