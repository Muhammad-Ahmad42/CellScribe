import { PartError } from "@/components/feedback/part-error";
import { SeverityPill } from "@/components/ui/severity-pill";
import { Skeleton } from "@/components/ui/skeleton";
import type { Resource } from "@/lib/store";

import { dayText } from "../lib/format-figures";
import type { SignatureIssuePage } from "../lib/fault-signature-types";
import type { FaultSignatureWords } from "../lib/fault-signature-words";
import { IssueLink } from "./issue-link";

type SignatureIssuesBodyProps = {
  workspaceId: string;
  resource: Resource<SignatureIssuePage>;
  words: FaultSignatureWords;
  onRetry: () => void;
};

export function SignatureIssuesBody(props: SignatureIssuesBodyProps) {
  const { workspaceId, resource, words, onRetry } = props;
  const { own, shared, states } = words;
  const page = resource.data;
  if (resource.status === "error") {
    return (
      <PartError
        title={own.issuesError}
        error={resource.error}
        access={states}
        onRetry={onRetry}
      />
    );
  }
  if (!page) return <Skeleton className="h-12 w-full" />;
  if (page.data.length === 0) {
    return <p className="text-text-muted">{own.noIssues}</p>;
  }
  return (
    <ul aria-label={own.issuesLabel} className="flex flex-col gap-1">
      {page.data.map((issue) => (
        <li key={issue.id} className="flex flex-wrap items-center gap-x-3">
          <IssueLink workspaceId={workspaceId} issueId={issue.id}>
            {issue.cell_name}
          </IssueLink>
          <span className="text-text-muted">{issue.kpi_name}</span>
          <SeverityPill
            severity={issue.severity}
            words={shared.severity}
            size="sm"
          />
          <span className="text-secondary text-text-muted tabular-nums">
            {dayText(issue.day)}
          </span>
        </li>
      ))}
    </ul>
  );
}
// The body of a rule's issues (D7 §8): the error with Retry, the skeleton, the empty line, or each issue as a link to D4.
