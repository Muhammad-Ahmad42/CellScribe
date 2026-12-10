import { getMessages, getTranslations } from "next-intl/server";

import { readAccessWords } from "@/components/feedback/read-access-words";
import { RouteGate } from "@/components/layout/route-gate";
import { routeMetadata } from "@/components/layout/route-stub";
import { AREAS, navEntry } from "@/config/navigation";
import { ReplyReviewScreen, replyWords } from "@/features/email-agent";
import { FigureSource, readFigureSourceWords } from "@/features/worklist";
import { readRejectWords } from "@/lib/approvals/read-reject-words";

type ReplyPageProps = {
  params: Promise<{ workspaceId: string; replyId: string }>;
};

export function generateMetadata() {
  return routeMetadata("emailAgent.reply");
}

export default async function EmailAgentReplyPage({ params }: ReplyPageProps) {
  const [{ workspaceId, replyId }, shell, messages, access, reject, figure] =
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
  const words = replyWords(messages, {
    page: title("emailAgent.reply"),
    label: shell("titles.breadcrumb"),
    emailAgent: shell(AREAS.emailAgent.title),
    approvals: title("approvals.queue"),
    sentReplies: title("emailAgent.replies"),
    complaints: title("emailAgent.complaints"),
    document: String(shell.raw("titles.document")),
  });
  return (
    <RouteGate
      id="emailAgent.reply"
      page={title("emailAgent.reply")}
      words={access}
    >
      <ReplyReviewScreen
        replyId={replyId}
        words={words}
        access={access}
        reject={reject}
      />
      <FigureSource workspaceId={workspaceId} words={figure} />
    </RouteGate>
  );
}
// The Reply review route (F5): its words and O5's read on the server, the screen behind the route guard, and O5's host.
