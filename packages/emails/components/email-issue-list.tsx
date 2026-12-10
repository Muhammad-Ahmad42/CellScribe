import { Link, Text } from "react-email";

export interface EmailIssue {
  id: string;
  title: string;
  detail: string;
  meta: string;
  href?: string;
}

export interface EmailIssueListProps {
  issues: readonly EmailIssue[];
}

export function EmailIssueList({ issues }: EmailIssueListProps) {
  return (
    <ol className="m-0 mt-4 ps-6">
      {issues.map((issue) => (
        <li key={issue.id} className="border-0 border-b border-solid border-border py-2 text-prose text-text">
          <Text className="m-0 text-prose-figure text-text">
            {issue.href === undefined ? (
              issue.title
            ) : (
              <Link href={issue.href} className="text-primary-text underline">
                {issue.title}
              </Link>
            )}
          </Text>
          <Text className="m-0 text-prose text-text tabular-nums">{issue.detail}</Text>
          <Text className="m-0 text-secondary text-text-muted tabular-nums">{issue.meta}</Text>
        </li>
      ))}
    </ol>
  );
}
// Ranked issues as numbered three-line rows: the title (linked when given), the detail and the meta line.
