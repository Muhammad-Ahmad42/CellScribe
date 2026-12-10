import { getMessages, getTranslations } from "next-intl/server";

import { readAccessWords } from "@/components/feedback/read-access-words";
import { RouteGate } from "@/components/layout/route-gate";
import { routeMetadata } from "@/components/layout/route-stub";
import { navEntry } from "@/config/navigation";
import { FieldSessionPage, sessionWords } from "@/features/field";

type FieldSessionRouteProps = {
  params: Promise<{ workspaceId: string; sessionId: string }>;
};

export function generateMetadata() {
  return routeMetadata("field.session");
}

export default async function FieldSessionRoute({
  params,
}: FieldSessionRouteProps) {
  const { workspaceId, sessionId } = await params;
  const [shell, messages, access] = await Promise.all([
    getTranslations("shell"),
    getMessages(),
    readAccessWords(),
  ]);
  const page = shell(navEntry("field.session").title);
  return (
    <RouteGate id="field.session" page={page} words={access}>
      <FieldSessionPage
        workspaceId={workspaceId}
        sessionId={sessionId}
        words={sessionWords(messages.field)}
        access={access}
      />
    </RouteGate>
  );
}
// The Field session route (K14): its words read on the server, the page behind the route guard, which loads its data inside it.
