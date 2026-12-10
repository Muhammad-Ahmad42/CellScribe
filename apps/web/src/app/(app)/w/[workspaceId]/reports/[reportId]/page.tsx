import { getMessages, getTranslations } from "next-intl/server";

import { readAccessWords } from "@/components/feedback/read-access-words";
import { RouteGate } from "@/components/layout/route-gate";
import { routeMetadata } from "@/components/layout/route-stub";
import { navEntry } from "@/config/navigation";
import { previewWords, ReportPreview, reportsWords } from "@/features/reports";
import { FigureSource, readFigureSourceWords } from "@/features/worklist";

type PreviewPageProps = {
  params: Promise<{ workspaceId: string; reportId: string }>;
};

export function generateMetadata() {
  return routeMetadata("reports.preview");
}

export default async function ReportsPreviewPage({ params }: PreviewPageProps) {
  const { workspaceId, reportId } = await params;
  const messages = await getMessages();
  const shell = await getTranslations("shell");
  const access = await readAccessWords();
  const words = {
    reports: reportsWords(messages.reports),
    preview: previewWords((messages.reports as { preview: unknown }).preview),
  };
  const page = shell(navEntry("reports.preview").title);
  return (
    <RouteGate id="reports.preview" page={page} words={access}>
      <ReportPreview
        workspaceId={workspaceId}
        reportId={reportId}
        page={page}
        listLabel={shell(navEntry("reports.list").title)}
        words={words}
        access={access}
      />
      <FigureSource
        workspaceId={workspaceId}
        words={await readFigureSourceWords()}
      />
    </RouteGate>
  );
}
// The Report preview route (G2): its words and O5's on the server, the route guard, the report screen and O5's host.
