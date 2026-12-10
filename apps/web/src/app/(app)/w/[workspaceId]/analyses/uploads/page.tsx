import { getMessages, getTranslations } from "next-intl/server";

import { readAccessWords } from "@/components/feedback/read-access-words";
import { RouteGate } from "@/components/layout/route-gate";
import { routeMetadata } from "@/components/layout/route-stub";
import { navEntry } from "@/config/navigation";
import { UploadFilesPage, uploadPageWords } from "@/features/analyses";

type UploadsPageProps = { params: Promise<{ workspaceId: string }> };

export function generateMetadata() {
  return routeMetadata("analyses.uploads");
}

export default async function AnalysesUploadsPage({
  params,
}: UploadsPageProps) {
  const { workspaceId } = await params;
  const [messages, access, shell] = await Promise.all([
    getMessages(),
    readAccessWords(),
    getTranslations("shell"),
  ]);
  const words = {
    ...uploadPageWords(messages.analyses),
    crumbs: shell("titles.breadcrumb"),
    listCrumb: shell(navEntry("analyses.list").title),
  };
  return (
    <RouteGate id="analyses.uploads" page={words.title} words={access}>
      <UploadFilesPage
        workspaceId={workspaceId}
        words={words}
        access={access}
      />
    </RouteGate>
  );
}
// The Upload files route (E3): its words read on the server and the page behind the route guard; O11 lives in the workspace layout.
