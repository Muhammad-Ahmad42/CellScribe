"use client";

import Link from "next/link";

import { Breadcrumbs } from "@/components/layout/breadcrumbs";
import { PageHeader } from "@/components/layout/page-header";
import { ActionButton } from "@/components/ui/action-button";
import { hrefFor } from "@/lib/navigation";

import type { SessionWords } from "../lib/session-words";
import { crumbText, metaText, titleText } from "../lib/session-text";
import type { FieldSession } from "../schemas/field-session-schema";
import { SessionGatedLink } from "./session-gated-link";
import { SessionUploadPill } from "./session-upload-pill";

type SessionHeaderProps = {
  workspaceId: string;
  session: FieldSession;
  zone: string;
  words: SessionWords;
  busy: boolean;
  onDownload: () => void;
};

export function SessionHeader(props: SessionHeaderProps) {
  const { workspaceId, session, zone, words, busy, onDownload } = props;
  const { validation } = session;
  const crumbs = [
    {
      label: words.fieldVisits,
      href: hrefFor(
        "field.visits",
        { workspaceId },
        { day: session.visit.day },
      ),
    },
    { label: crumbText(session, words) },
  ];
  const allowed = session.allowed_actions.includes("export");
  const reason = session.withheld_actions[0]?.reason;
  return (
    <PageHeader
      crumbs={<Breadcrumbs label={words.crumbs} items={crumbs} link={Link} />}
      title={titleText(session, words)}
      marksGap="wide"
      marks={
        <SessionUploadPill
          state={session.upload.state}
          words={words.upload}
          ground
        />
      }
      description={metaText(session, zone, words)}
      actions={
        <div className="flex flex-wrap items-center gap-2 max-tablet:w-full max-tablet:flex-col-reverse max-tablet:items-stretch">
          {validation ? (
            <SessionGatedLink
              workspaceId={workspaceId}
              capability="changes.read"
              flag="changes"
              href={hrefFor("changes.verification", {
                workspaceId,
                changeId: validation.change.id,
              })}
              denied={words.actions.noChange}
            >
              {words.actions.openChange}
            </SessionGatedLink>
          ) : null}
          <ActionButton
            kind="primary"
            allowed={allowed}
            reason={reason}
            loading={busy}
            onClick={onDownload}
            data-session-download
          >
            {words.actions.download}
          </ActionButton>
        </div>
      }
    />
  );
}
// K14's header (K14 §4): crumbs to the visits, the title with its upload pill, the meta line, "Open the change" and the download.
