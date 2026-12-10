import { getMessages, getTranslations } from "next-intl/server";

import { readAccessWords } from "@/components/feedback/read-access-words";
import { RouteGate } from "@/components/layout/route-gate";
import { routeMetadata } from "@/components/layout/route-stub";
import { AREAS, navEntry } from "@/config/navigation";
import { EmailRunScreen, replyWords, runWords } from "@/features/email-agent";
import { FigureSource, readFigureSourceWords } from "@/features/worklist";
import { readRejectWords } from "@/lib/approvals/read-reject-words";

type EmailRunPageProps = {
  params: Promise<{ workspaceId: string; emailId: string }>;
};

export function generateMetadata() {
  return routeMetadata("emailAgent.emailRun");
}

export default async function EmailAgentEmailRunPage({
  params,
}: EmailRunPageProps) {
  const [{ workspaceId, emailId }, shell, messages, access, reject, figure] =
    await Promise.all([
      params,
      getTranslations("shell"),
      getMessages(),
      readAccessWords(),
      readRejectWords(),
      readFigureSourceWords(),
    ]);
  const title = (id: Parameters<typeof navEntry>[0]) =>
    shell(navEntry(id).title);
  const label = shell("titles.breadcrumb");
  const emailAgent = shell(AREAS.emailAgent.title);
  const approvals = title("approvals.queue");
  const document = String(shell.raw("titles.document"));
  const page = title("emailAgent.emailRun");
  const replies = replyWords(messages, {
    page,
    label,
    emailAgent,
    approvals,
    sentReplies: title("emailAgent.replies"),
    complaints: title("emailAgent.complaints"),
    document,
  });
  const run = runWords(messages, {
    label,
    emailAgent,
    emails: title("emailAgent.emails"),
    approvals,
    document,
  });
  return (
    <RouteGate id="emailAgent.emailRun" page={page} words={access}>
      <EmailRunScreen
        emailId={emailId}
        words={run}
        replyWords={replies}
        access={access}
        reject={reject}
      />
      <FigureSource workspaceId={workspaceId} words={figure} />
    </RouteGate>
  );
}
// The Email run route (F3): its words and O5's read on the server, the screen behind the route guard, and O5's host.
