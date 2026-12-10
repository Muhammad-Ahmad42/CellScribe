"use client";

import type { AccessWords } from "@/components/feedback/access-words";
import {
  FailedInPlace,
  showsInPlace,
} from "@/components/feedback/failed-in-place";
import { PageHeader } from "@/components/layout/page-header";
import { fillTemplate } from "@/lib/format";
import { useZoneClock } from "@/lib/reads";
import { useWorkspace } from "@/lib/session";

import { useApiKeys } from "../hooks/use-api-keys";
import { useIntegrations } from "../hooks/use-integrations";
import type { IntegrationsWords } from "../lib/integrations-words";
import { IntegrationsConnections } from "./integrations-connections";
import { IntegrationsKeys } from "./integrations-keys";

export type IntegrationsPageProps = {
  workspaceId: string;
  words: IntegrationsWords;
  access: AccessWords;
};

export function IntegrationsPage(props: IntegrationsPageProps) {
  const { workspaceId, words, access } = props;
  const connections = useIntegrations(workspaceId);
  const keys = useApiKeys(workspaceId);
  const clock = useZoneClock(workspaceId);
  const workspace = useWorkspace(workspaceId);
  const { error, data } = connections.resource;
  if (showsInPlace(error) && !data) {
    return (
      <FailedInPlace {...{ workspaceId, error, access }} page={words.title} />
    );
  }
  return (
    <>
      <PageHeader
        title={words.title}
        description={fillTemplate(words.line, { zone: clock.zone })}
      />
      <IntegrationsConnections
        {...{ workspaceId, words, access }}
        read={connections}
        zone={clock.zone}
      />
      <IntegrationsKeys
        {...{ workspaceId, words, access, clock }}
        workspaceName={workspace?.name ?? ""}
        read={keys}
      />
    </>
  );
}
// J15 Integrations (J15 §4, §8): the header, the two connection cards and the keys card, each on its own read; A8 in place on a 403.
