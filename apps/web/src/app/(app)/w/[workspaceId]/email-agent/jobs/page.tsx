import { getMessages, getTranslations } from "next-intl/server";

import { readAccessWords } from "@/components/feedback/read-access-words";
import { RouteGate } from "@/components/layout/route-gate";
import { routeMetadata } from "@/components/layout/route-stub";
import { navEntry } from "@/config/navigation";
import { JobsScreen, jobsWords } from "@/features/email-agent";

type JobsPageProps = { params: Promise<{ workspaceId: string }> };

export function generateMetadata() {
  return routeMetadata("emailAgent.jobs");
}

export default async function EmailAgentJobsPage({ params }: JobsPageProps) {
  const { workspaceId } = await params;
  const [shell, messages, access] = await Promise.all([
    getTranslations("shell"),
    getMessages(),
    readAccessWords(),
  ]);
  const page = shell(navEntry("emailAgent.jobs").title);
  return (
    <RouteGate id="emailAgent.jobs" page={page} words={access}>
      <JobsScreen
        workspaceId={workspaceId}
        words={jobsWords(messages)}
        access={access}
      />
    </RouteGate>
  );
}
// The Processing queue route (F4): its words read on the server, the screen behind the route guard, which loads its data inside it.
