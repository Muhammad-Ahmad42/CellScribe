import Link from "next/link";

import { TextLink } from "@/components/ui/text-link";
import { hrefFor } from "@/lib/navigation";

type ChangesEmailLinkProps = {
  workspaceId: string;
  emailId: string | null;
  label: string;
  allowed: boolean;
};

export function ChangesEmailLink(props: ChangesEmailLinkProps) {
  const { workspaceId, emailId, label, allowed } = props;
  if (!allowed || !emailId) return <>{label}</>;
  return (
    <TextLink asChild>
      <Link href={hrefFor("emailAgent.emailRun", { workspaceId, emailId })}>
        {label}
      </Link>
    </TextLink>
  );
}
// "change email" (D9 §7): a link to F3 with agent_runs.read, plain text without it.
