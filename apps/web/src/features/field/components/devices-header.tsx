"use client";

import { PageHeader } from "@/components/layout/page-header";
import { fillTemplate } from "@/lib/format";

import type { DevicesWords } from "../lib/devices-words";
import { DevicesIssueButton } from "./devices-issue-button";

type DevicesHeaderProps = {
  words: DevicesWords;
  workspace: string;
  zone: string;
  allowed: boolean;
  reason: string | undefined;
  onIssue: () => void;
};

export function DevicesHeader(props: DevicesHeaderProps) {
  const { words, workspace, zone, allowed, reason, onIssue } = props;
  return (
    <PageHeader
      title={words.title}
      description={fillTemplate(words.line, { workspace, zone })}
      actions={
        <DevicesIssueButton
          kind="primary"
          className="max-tablet:w-full"
          label={words.issue}
          {...{ allowed, reason, onIssue }}
        />
      }
      className="max-tablet:[&>div:last-child]:w-full"
    />
  );
}
// J16's page header (J16 §4): the title, the line naming the workspace and its time zone, and "Issue a code" at the end.
