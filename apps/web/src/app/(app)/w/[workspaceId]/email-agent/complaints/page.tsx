import { getMessages, getTranslations } from "next-intl/server";

import { readAccessWords } from "@/components/feedback/read-access-words";
import { RouteGate } from "@/components/layout/route-gate";
import { routeMetadata } from "@/components/layout/route-stub";
import { AREAS, navEntry } from "@/config/navigation";
import { ComplaintsPage, complaintWords } from "@/features/email-agent";

type ComplaintsRouteProps = { params: Promise<{ workspaceId: string }> };

export function generateMetadata() {
  return routeMetadata("emailAgent.complaints");
}

export default async function EmailAgentComplaintsPage({
  params,
}: ComplaintsRouteProps) {
  const [{ workspaceId }, shell, messages, access] = await Promise.all([
    params,
    getTranslations("shell"),
    getMessages(),
    readAccessWords(),
  ]);
  const title = (id: Parameters<typeof navEntry>[0]) =>
    shell(navEntry(id).title);
  const words = complaintWords(messages, {
    page: title("emailAgent.complaints"),
    label: shell("titles.breadcrumb"),
    emailAgent: shell(AREAS.emailAgent.title),
    approvals: title("approvals.queue"),
    sentReplies: title("emailAgent.replies"),
    complaints: title("emailAgent.complaints"),
    document: String(shell.raw("titles.document")),
  });
  return (
    <RouteGate
      id="emailAgent.complaints"
      page={title("emailAgent.complaints")}
      words={access}
    >
      <ComplaintsPage workspaceId={workspaceId} words={words} access={access} />
    </RouteGate>
  );
}
// The Complaints route (F8): its words read on the server, the list or one complaint behind the route guard, which loads its data inside.
