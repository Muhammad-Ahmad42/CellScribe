import { getMessages, getTranslations } from "next-intl/server";

import { readAccessWords } from "@/components/feedback/read-access-words";
import { RouteGate } from "@/components/layout/route-gate";
import { routeMetadata } from "@/components/layout/route-stub";
import { navEntry } from "@/config/navigation";
import { ChangeProposalScreen, proposalWords } from "@/features/changes";
import { readRejectWords } from "@/lib/approvals/read-reject-words";

type ChangesProposalPageProps = {
  params: Promise<{ workspaceId: string; proposalId: string }>;
};

export function generateMetadata() {
  return routeMetadata("changes.proposal");
}

export default async function ChangesProposalPage({
  params,
}: ChangesProposalPageProps) {
  const { workspaceId, proposalId } = await params;
  const [shell, messages, access, reject] = await Promise.all([
    getTranslations("shell"),
    getMessages(),
    readAccessWords(),
    readRejectWords(),
  ]);
  const page = shell(navEntry("changes.proposal").title);
  return (
    <RouteGate id="changes.proposal" page={page} words={access}>
      <ChangeProposalScreen
        workspaceId={workspaceId}
        proposalId={proposalId}
        page={page}
        words={proposalWords(messages)}
        reject={reject}
        access={access}
      />
    </RouteGate>
  );
}
// The Change proposal route (D14): its words read on the server, the page behind the route guard and its flag, loading its data inside.
