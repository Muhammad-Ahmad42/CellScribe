"use client";

import type { PartErrorWords } from "@/components/feedback/access-words";
import { PartError } from "@/components/feedback/part-error";
import type { AppError } from "@/lib/errors";
import { useFlag } from "@/lib/session";

import type { VerificationQuery } from "../hooks/use-verification-query";
import type { ChangeDetail, Verification } from "../lib/verification-types";
import type { VerificationWords } from "../lib/verification-words";
import { VerificationBeforeAfterCard } from "./verification-before-after-card";
import { VerificationCellTable } from "./verification-cell-table";
import { VerificationFieldCard } from "./verification-field-card";
import { VerificationKpiTable } from "./verification-kpi-table";

type VerificationResultsProps = {
  workspaceId: string;
  change: ChangeDetail;
  verification: Verification | null;
  kpiCode: string | null;
  error: AppError | null;
  query: VerificationQuery;
  zone: string;
  words: VerificationWords;
  access: PartErrorWords;
  onRetry: () => void;
};

export function VerificationResults(props: VerificationResultsProps) {
  const { workspaceId, change, verification, kpiCode, words } = props;
  const field = useFlag("field", { workspaceId });
  const row = verification?.kpis.find((each) => each.kpi.code === kpiCode);
  const fieldCard = field ? (
    <VerificationFieldCard
      {...{ workspaceId, words, zone: props.zone }}
      changeId={change.id}
      field={verification?.field_result ?? null}
      waiting={change.verdict_state === "waiting_for_window"}
    />
  ) : null;
  if (props.error) {
    return (
      <PartError
        title={words.verdictError}
        error={props.error}
        access={props.access}
        onRetry={props.onRetry}
      />
    );
  }
  return (
    <>
      <VerificationBeforeAfterCard {...props} />
      {verification && row ? (
        <>
          <VerificationKpiTable verification={verification} words={words} />
          <VerificationCellTable
            {...{ workspaceId, verification, row, words }}
          />
        </>
      ) : null}
      {fieldCard}
    </>
  );
}
// D10's main column (D10 §4): Before and after, By KPI, By cell and Field results, or the verdict's own error with Retry.
