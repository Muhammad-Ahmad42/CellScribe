"use client";

import { type ReactNode, useId } from "react";

import type { AccessWords } from "@/components/feedback/access-words";
import { Card } from "@/components/ui/card";

import type { ForecastsScreen } from "../hooks/use-forecasts-screen";
import type { ForecastWords } from "../lib/forecast-words";
import { ForecastBody } from "./forecast-body";
import { ForecastGroupSelect } from "./forecast-group-select";
import { ForecastToolbar } from "./forecast-toolbar";

type ForecastPanelProps = {
  workspaceId: string;
  screen: ForecastsScreen;
  words: ForecastWords;
  access: AccessWords;
  detail: ReactNode;
};

export function ForecastPanel(props: ForecastPanelProps) {
  const { workspaceId, screen, words, access, detail } = props;
  const titleId = useId();
  const { query, forecasts, groups, list, selection } = screen;
  const { resource } = forecasts;
  return (
    <Card
      asChild
      padding="none"
      className="flex min-w-0 grow-2 basis-detail-main flex-col overflow-hidden"
      aria-busy={resource.status === "loading" || undefined}
    >
      <section aria-labelledby={titleId}>
        <ForecastToolbar titleId={titleId} words={words}>
          <ForecastGroupSelect
            groups={groups}
            value={query.group}
            words={words}
            onChange={query.chooseGroup}
          />
        </ForecastToolbar>
        <ForecastBody
          {...{ workspaceId, words, access, resource, list, detail }}
          more={forecasts.more}
          chosen={selection.selected?.cell.id ?? null}
          groupName={screen.groupName}
          onPick={selection.pick}
          onAllGroups={() => query.chooseGroup(null)}
          onRetry={forecasts.retry}
          onMore={forecasts.showMore}
        />
        <p role="status" className="sr-only">
          {screen.heard}
        </p>
      </section>
    </Card>
  );
}
// D8's table card (D8 §4): the toolbar with the "Group" select, the body in its state, and the one polite line.
