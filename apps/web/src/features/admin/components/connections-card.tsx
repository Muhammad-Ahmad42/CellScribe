"use client";

import { type ReactNode, useState } from "react";

import { ActionButton } from "@/components/ui/action-button";
import { Card } from "@/components/ui/card";
import { CardHead } from "@/components/ui/card-head";

import type { ConnectRequest } from "../hooks/use-integration-writes";
import type { IntegrationsWords } from "../lib/integrations-words";
import type {
  Integration,
  IntegrationCategory,
  IntegrationList,
} from "../schemas/integrations-schema";
import { ConnectPanel } from "./connect-panel";
import { ConnectionRows } from "./connection-rows";
import { ConnectionsEmpty } from "./connections-empty";

type ConnectionsCardProps = {
  category: IntegrationCategory;
  list: IntegrationList | null;
  state: ReactNode;
  zone: string;
  testing: readonly string[];
  words: IntegrationsWords;
  onTest: (row: Integration) => void;
  onConnect: (request: ConnectRequest) => Promise<boolean>;
};

export function ConnectionsCard(props: ConnectionsCardProps) {
  const { category, list, state, words, onConnect } = props;
  const [open, setOpen] = useState(false);
  const chat = category === "chat";
  const title = chat ? words.cards.chat : words.cards.ticketing;
  const label = chat ? words.cards.connectChat : words.cards.connectTicketing;
  const rows = list?.data.filter((each) => each.category === category) ?? [];
  const kinds = list?.kind_options ?? [];
  const reason = list?.withheld_actions.find(
    (each) => each.action === "connect",
  );
  const connect = (
    <ActionButton
      size="sm"
      allowed={Boolean(list?.allowed_actions.includes("connect")) && !open}
      reason={reason?.reason}
      aria-expanded={open}
      onClick={() => setOpen(true)}
    >
      {label}
    </ActionButton>
  );
  return (
    <div className="flex flex-col gap-page-region">
      {open ? (
        <ConnectPanel
          title={title}
          options={kinds.filter((each) => each.category === category)}
          words={words}
          onConnect={onConnect}
          onClose={() => setOpen(false)}
        />
      ) : null}
      <Card asChild padding="screen" className="flex flex-col gap-4">
        <section aria-label={title}>
          <CardHead title={title}>{list ? connect : null}</CardHead>
          {state ?? (
            <ConnectionsEmpty
              rows={rows}
              chat={chat}
              words={words}
              action={connect}
            >
              <ConnectionRows {...props} rows={rows} kinds={kinds} />
            </ConnectionsEmpty>
          )}
        </section>
      </Card>
    </div>
  );
}
// One kind of connection (J15 §4.4, §4.5): its head with Connect, the panel above, then its rows, its empty line, or its state.
