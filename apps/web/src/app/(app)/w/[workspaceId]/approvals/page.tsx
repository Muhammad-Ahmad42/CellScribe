import { getMessages, getTranslations } from "next-intl/server";

import { readAccessWords } from "@/components/feedback/read-access-words";
import { RouteGate } from "@/components/layout/route-gate";
import { routeMetadata } from "@/components/layout/route-stub";
import { navEntry } from "@/config/navigation";
import { ApprovalsScreen, approvalWords } from "@/features/approvals";
import { readRejectWords } from "@/lib/approvals/read-reject-words";

export function generateMetadata() {
  return routeMetadata("approvals.queue");
}

export default async function ApprovalsQueuePage() {
  const [shell, messages, access, reject] = await Promise.all([
    getTranslations("shell"),
    getMessages(),
    readAccessWords(),
    readRejectWords(),
  ]);
  const page = shell(navEntry("approvals.queue").title);
  return (
    <RouteGate id="approvals.queue" page={page} words={access}>
      <ApprovalsScreen
        words={approvalWords(messages)}
        access={access}
        reject={reject}
      />
    </RouteGate>
  );
}
// The Approvals route (E7): its words read on the server, the screen behind the route guard, which loads its data inside it.
