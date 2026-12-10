import { getTranslations } from "next-intl/server";

import { readAccessWords } from "@/components/feedback/read-access-words";
import { RouteGate } from "@/components/layout/route-gate";
import { routeMetadata } from "@/components/layout/route-stub";
import { navEntry } from "@/config/navigation";
import { FaultSignatures, readFaultSignatureWords } from "@/features/worklist";

type FaultSignaturesPageProps = { params: Promise<{ workspaceId: string }> };

export function generateMetadata() {
  return routeMetadata("worklist.faultSignatures");
}

export default async function WorklistFaultSignaturesPage({
  params,
}: FaultSignaturesPageProps) {
  const { workspaceId } = await params;
  const shell = await getTranslations("shell");
  const [words, accessWords] = await Promise.all([
    readFaultSignatureWords(),
    readAccessWords(),
  ]);
  const page = shell(navEntry("worklist.faultSignatures").title);
  return (
    <RouteGate id="worklist.faultSignatures" page={page} words={accessWords}>
      <FaultSignatures
        workspaceId={workspaceId}
        words={words}
        accessWords={accessWords}
      />
    </RouteGate>
  );
}
// The Fault signatures route (D7): its words and A8/A9's read on the server, the route guard, and the screen.
