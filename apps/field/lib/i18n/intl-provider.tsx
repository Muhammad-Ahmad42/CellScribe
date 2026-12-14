import type { ReactNode } from "react";
import { IntlProvider } from "use-intl";

import { WORKSPACE_ZONE } from "@/lib/mock/clock.fixtures";
import { useWorkspaceZone } from "@/lib/session/hooks";

import messages from "../../messages/en.json";

export function FieldIntlProvider({ children }: { children: ReactNode }) {
  const zone = useWorkspaceZone();
  return (
    <IntlProvider
      locale="en-GB"
      messages={messages}
      timeZone={zone ?? WORKSPACE_ZONE}
    >
      {children}
    </IntlProvider>
  );
}
// Copy and formats for the phone: English messages, times in the workspace's zone.
