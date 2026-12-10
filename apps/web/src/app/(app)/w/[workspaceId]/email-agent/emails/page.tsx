import { getMessages, getTranslations } from "next-intl/server";

import { readAccessWords } from "@/components/feedback/read-access-words";
import { RouteGate } from "@/components/layout/route-gate";
import { routeMetadata } from "@/components/layout/route-stub";
import { navEntry } from "@/config/navigation";
import { EmailsPage, emailsWords } from "@/features/email-agent";

type EmailsRouteProps = { params: Promise<{ workspaceId: string }> };

export function generateMetadata() {
  return routeMetadata("emailAgent.emails");
}

export default async function EmailAgentEmailsPage({
  params,
}: EmailsRouteProps) {
  const { workspaceId } = await params;
  const [shell, messages, access] = await Promise.all([
    getTranslations("shell"),
    getMessages(),
    readAccessWords(),
  ]);
  const page = shell(navEntry("emailAgent.emails").title);
  return (
    <RouteGate id="emailAgent.emails" page={page} words={access}>
      <EmailsPage
        workspaceId={workspaceId}
        words={emailsWords(messages["email-agent"])}
        access={access}
      />
    </RouteGate>
  );
}
// The Emails route (F2): its words read on the server, the emails list behind the route guard, which loads its data inside it.
