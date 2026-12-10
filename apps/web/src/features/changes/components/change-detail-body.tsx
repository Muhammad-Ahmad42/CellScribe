"use client";

import type { AccessWords } from "@/components/feedback/access-words";

import { useVerdictActions } from "../hooks/use-verdict-actions";
import { useVerification } from "../hooks/use-verification";
import { useVerificationQuery } from "../hooks/use-verification-query";
import { chosenKpi } from "../lib/verification-choice";
import type { ChangeDetail } from "../lib/verification-types";
import type { VerificationWords } from "../lib/verification-words";
import type { ChangeStore } from "../store/change-detail-store";
import { ChangeDetailBanners } from "./change-detail-banners";
import { ChangeDetailFactsCard } from "./change-detail-facts-card";
import { ChangeDetailHeader } from "./change-detail-header";
import { VerificationHistory } from "./verification-history";
import { VerificationMethodCard } from "./verification-method-card";
import { VerificationResults } from "./verification-results";
import { VerificationVerdictActions } from "./verification-verdict-actions";
import { VerificationVerdictCard } from "./verification-verdict-card";
import { VerificationVerdictStatus } from "./verification-verdict-status";

type ChangeDetailBodyProps = {
  workspaceId: string;
  change: ChangeDetail;
  changeStore: ChangeStore;
  zone: string;
  words: VerificationWords;
  access: AccessWords;
  announce: (line: string) => void;
};

export function ChangeDetailBody(props: ChangeDetailBodyProps) {
  const { workspaceId, change, zone, words, access } = props;
  const query = useVerificationQuery();
  const shownId = query.verification ?? change.verifications[0]?.id ?? null;
  const read = useVerification(workspaceId, shownId);
  const { resource } = read;
  const verification = read.enabled ? resource.data : null;
  const error =
    read.enabled && resource.status === "error" ? resource.error : null;
  const kpiCode = chosenKpi(verification, query.kpi);
  const actions = useVerdictActions({
    workspaceId,
    changeId: change.id,
    summary: change.summary,
    verificationId: shownId,
    changeStore: props.changeStore,
    verificationStore: read.enabled ? read.store : null,
    words,
    announce: props.announce,
  });
  const loading = read.enabled && !verification && !error;
  const status = (
    <VerificationVerdictStatus
      {...{ change, loading, error, zone, words, access }}
      onRetry={read.retry}
    />
  );
  const buttons = verification ? (
    <VerificationVerdictActions
      verification={verification}
      busy={actions.busy}
      words={words}
      onAccept={() => void actions.accept()}
      onRerun={() => void actions.rerun()}
    />
  ) : null;
  return (
    <>
      <ChangeDetailHeader {...{ workspaceId, change, zone, words }} />
      <ChangeDetailBanners
        {...{ change, verification, zone, words }}
        conflict={actions.conflict}
        onShowLatest={() => query.setVerification(null)}
      />
      <div className="grid grid-cols-1 items-start gap-4 desktop:grid-cols-[minmax(0,2fr)_minmax(0,1fr)] desktop:grid-rows-[auto_1fr]">
        <div className="flex flex-col gap-4 desktop:col-start-2 desktop:row-start-1">
          <VerificationVerdictCard
            {...{ change, verification, zone, words, status, actions: buttons }}
          />
        </div>
        <div className="flex min-w-0 flex-col gap-4 desktop:col-start-1 desktop:row-span-2 desktop:row-start-1">
          <VerificationResults
            {...{ workspaceId, change, verification, kpiCode, error, query }}
            {...{ zone, words }}
            access={access}
            onRetry={read.retry}
          />
        </div>
        <aside
          aria-label={words.facts.aside}
          className="flex min-w-0 flex-col gap-4 desktop:col-start-2 desktop:row-start-2"
        >
          <VerificationMethodCard
            {...{ workspaceId, change, verification, zone, words }}
          />
          <ChangeDetailFactsCard {...{ workspaceId, change, zone, words }} />
          <VerificationHistory
            {...{ change, zone, words }}
            shownId={shownId}
            onOpen={query.setVerification}
          />
        </aside>
      </div>
    </>
  );
}
// D10's body (D10 §4): header and banners, then the Verdict card first, the results column and the side cards, as the columns wrap.
