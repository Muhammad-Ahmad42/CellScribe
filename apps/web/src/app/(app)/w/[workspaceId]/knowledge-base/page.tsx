import { getMessages, getTranslations } from "next-intl/server";

import { readAccessWords } from "@/components/feedback/read-access-words";
import { RouteGate } from "@/components/layout/route-gate";
import { routeMetadata } from "@/components/layout/route-stub";
import { navEntry } from "@/config/navigation";
import { KnowledgePage, knowledgeWords } from "@/features/knowledge";

type KnowledgeDocumentsPageProps = {
  params: Promise<{ workspaceId: string }>;
};

export function generateMetadata() {
  return routeMetadata("knowledge.documents");
}

export default async function KnowledgeDocumentsPage({
  params,
}: KnowledgeDocumentsPageProps) {
  const { workspaceId } = await params;
  const [shell, messages, access] = await Promise.all([
    getTranslations("shell"),
    getMessages(),
    readAccessWords(),
  ]);
  const page = shell(navEntry("knowledge.documents").title);
  return (
    <RouteGate id="knowledge.documents" page={page} words={access}>
      <KnowledgePage
        workspaceId={workspaceId}
        words={knowledgeWords(messages.knowledge)}
        access={access}
      />
    </RouteGate>
  );
}
// The Knowledge base route (D12): its words read on the server, the page behind the route guard, which loads its data inside it.
