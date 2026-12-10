import { getMessages, getTranslations } from "next-intl/server";

import { readAccessWords } from "@/components/feedback/read-access-words";
import { RouteGate } from "@/components/layout/route-gate";
import { routeMetadata } from "@/components/layout/route-stub";
import { navEntry } from "@/config/navigation";
import { SentRepliesPage, sentWords } from "@/features/email-agent";

type RepliesRouteProps = { params: Promise<{ workspaceId: string }> };

export function generateMetadata() {
  return routeMetadata("emailAgent.replies");
}

export default async function EmailAgentRepliesPage({
  params,
}: RepliesRouteProps) {
  const { workspaceId } = await params;
  const [shell, messages, access] = await Promise.all([
    getTranslations("shell"),
    getMessages(),
    readAccessWords(),
  ]);
  const page = shell(navEntry("emailAgent.replies").title);
  return (
    <RouteGate id="emailAgent.replies" page={page} words={access}>
      <SentRepliesPage
        workspaceId={workspaceId}
        words={sentWords(messages["email-agent"])}
        access={access}
      />
    </RouteGate>
  );
}
// The Sent replies route (F6): its words read on the server, the replies list behind the route guard, which loads its data inside it.
