import { useEffect, useRef } from "react";

import type { Resource } from "@/lib/store";

import { fillWords } from "../lib/format-figures";
import type { SignatureIssuePage } from "../lib/fault-signature-types";
import type { FaultSignatureWords } from "../lib/fault-signature-words";
import { SignatureIssuesBody } from "./signature-issues-body";

type SignatureIssuesListProps = {
  workspaceId: string;
  resource: Resource<SignatureIssuePage>;
  words: FaultSignatureWords;
  focusNow: boolean;
  onFocused: () => void;
  onRetry: () => void;
};

export function SignatureIssuesList(props: SignatureIssuesListProps) {
  const { workspaceId, resource, words, focusNow, onFocused, onRetry } = props;
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    if (!focusNow) return;
    heading.current?.focus();
    onFocused();
  }, [focusNow, onFocused]);
  const more = resource.data?.next_cursor
    ? fillWords(words.own.latestOnly, { count: resource.data.data.length })
    : null;
  return (
    <section className="flex flex-col gap-2 px-card-compact-inline pb-4">
      <h3
        ref={heading}
        tabIndex={-1}
        className="font-semibold outline-none focus-visible:focus-ring"
      >
        {words.own.issuesHeading}
      </h3>
      <SignatureIssuesBody {...{ workspaceId, resource, words, onRetry }} />
      {more ? <p className="text-secondary text-text-muted">{more}</p> : null}
    </section>
  );
}
// A rule's latest issues in its panel (D7 §6, §8): the heading that takes focus from "Open issues", and the body below it.
