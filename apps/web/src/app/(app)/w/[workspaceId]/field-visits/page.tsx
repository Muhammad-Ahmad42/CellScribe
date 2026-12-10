import { getMessages, getTranslations } from "next-intl/server";

import { readAccessWords } from "@/components/feedback/read-access-words";
import { RouteGate } from "@/components/layout/route-gate";
import { routeMetadata } from "@/components/layout/route-stub";
import { navEntry } from "@/config/navigation";
import { VisitsPage, visitsFormWords, visitsWords } from "@/features/field";

type FieldVisitsPageProps = { params: Promise<{ workspaceId: string }> };

export function generateMetadata() {
  return routeMetadata("field.visits");
}

export default async function FieldVisitsPage({
  params,
}: FieldVisitsPageProps) {
  const { workspaceId } = await params;
  const [shell, messages, access] = await Promise.all([
    getTranslations("shell"),
    getMessages(),
    readAccessWords(),
  ]);
  const page = shell(navEntry("field.visits").title);
  return (
    <RouteGate id="field.visits" page={page} words={access}>
      <VisitsPage
        workspaceId={workspaceId}
        words={visitsWords(messages.field)}
        formWords={visitsFormWords(messages.field)}
        access={access}
      />
    </RouteGate>
  );
}
// The Field visits route (K13): its words read on the server, the page behind the route guard, which loads its data inside it.
