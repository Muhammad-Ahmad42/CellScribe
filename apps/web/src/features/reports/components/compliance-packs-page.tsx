"use client";

import { useQueryStates } from "nuqs";
import { useState } from "react";

import type { AccessWords } from "@/components/feedback/access-words";
import { showsInPlace } from "@/components/feedback/failed-in-place";
import { VisuallyHidden } from "@/components/ui/visually-hidden";
import type { RejectWords } from "@/lib/approvals";
import { useZoneClock } from "@/lib/reads";

import { useCompliancePacks } from "../hooks/use-compliance-packs";
import { COMPLIANCE_QUERY } from "../lib/compliance-query";
import type { ComplianceWords } from "../lib/compliance-words";
import { CompliancePacksBody } from "./compliance-packs-body";
import { CompliancePacksHeader } from "./compliance-packs-header";
import { ReportsFailure } from "./reports-failure";

export type CompliancePacksPageProps = {
  workspaceId: string;
  words: ComplianceWords;
  access: AccessWords;
  reject: RejectWords;
};

export function CompliancePacksPage(props: CompliancePacksPageProps) {
  const { workspaceId, words, access, reject } = props;
  const [query, setQuery] = useQueryStates(COMPLIANCE_QUERY);
  const packs = useCompliancePacks(workspaceId);
  const clock = useZoneClock(workspaceId);
  const [message, setMessage] = useState("");
  const { error, data } = packs.resource;
  if (showsInPlace(error) || (error && !data)) {
    const failure = {
      workspaceId,
      page: words.title,
      title: words.errors.list,
    };
    return (
      <ReportsFailure
        {...failure}
        {...{ error, access }}
        onRetry={packs.retry}
      />
    );
  }
  return (
    <>
      <CompliancePacksHeader workspaceId={workspaceId} words={words} />
      <VisuallyHidden role="status">{message}</VisuallyHidden>
      <CompliancePacksBody
        {...{ workspaceId, words, access, reject, clock, packs }}
        packId={query.pack ?? data?.defaultId ?? null}
        kpi={query.kpi}
        announce={setMessage}
        onKpi={(slot) => void setQuery({ kpi: slot })}
      />
    </>
  );
}
// G3 Compliance packs (G3 §4): the header and live region over the body; A8 or A9 in place when the list answers 403 or 404.
