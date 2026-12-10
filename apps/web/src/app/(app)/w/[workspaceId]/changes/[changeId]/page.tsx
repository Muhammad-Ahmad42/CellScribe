import { getMessages, getTranslations } from "next-intl/server";

import { readAccessWords } from "@/components/feedback/read-access-words";
import { RouteGate } from "@/components/layout/route-gate";
import { routeMetadata } from "@/components/layout/route-stub";
import { navEntry } from "@/config/navigation";
import { ChangeVerification, verificationWords } from "@/features/changes";

type ChangesVerificationPageProps = {
  params: Promise<{ workspaceId: string; changeId: string }>;
};

export function generateMetadata() {
  return routeMetadata("changes.verification");
}

export default async function ChangesVerificationPage({
  params,
}: ChangesVerificationPageProps) {
  const { workspaceId, changeId } = await params;
  const [shell, messages, access] = await Promise.all([
    getTranslations("shell"),
    getMessages(),
    readAccessWords(),
  ]);
  const page = shell(navEntry("changes.verification").title);
  return (
    <RouteGate id="changes.verification" page={page} words={access}>
      <ChangeVerification
        workspaceId={workspaceId}
        changeId={changeId}
        page={page}
        words={verificationWords(messages)}
        access={access}
      />
    </RouteGate>
  );
}
// The Change verification route (D10): its words read on the server, the page behind the route guard and its flag, loading its data inside.
